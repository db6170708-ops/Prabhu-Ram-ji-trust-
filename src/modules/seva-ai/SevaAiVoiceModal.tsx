import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from 'lucide-react';

interface SevaAiVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToChat: (micFallbackUsed: boolean) => void;
  greetingHi: string;
  privacyNoticeHi: string;
  chatEnabled: boolean;
}

type VoiceState = 'consent' | 'connecting' | 'listening' | 'speaking' | 'stopped' | 'mic_error';

interface TranscriptLine {
  id: string;
  speaker: 'user' | 'ai';
  text: string;
}

function float32ToInt16Base64(float32: Float32Array): { base64: string; rms: number } {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  let sumSq = 0;
  for (let i = 0; i < float32.length; i++) {
    const sample = Math.max(-1, Math.min(1, float32[i]));
    sumSq += sample * sample;
    view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return {
    base64: btoa(binary),
    rms: Math.sqrt(sumSq / Math.max(1, float32.length)),
  };
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = new Float32Array(Math.floor(len / 2));
  for (let i = 0; i < samples.length; i++) {
    samples[i] = view.getInt16(i * 2, true) / 32768;
  }
  return samples;
}

export const SevaAiVoiceModal: React.FC<SevaAiVoiceModalProps> = ({
  isOpen,
  onClose,
  onSwitchToChat,
  greetingHi,
  privacyNoticeHi,
  chatEnabled,
}) => {
  const [voiceState, setVoiceState] = useState<VoiceState>('consent');
  const [errorText, setErrorText] = useState('');
  const [transcripts, setTranscripts] = useState<TranscriptLine[]>([]);
  const [liveDraftAi, setLiveDraftAi] = useState('');
  const [liveDraftUser, setLiveDraftUser] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isAiSpeakingRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(false);

  const stopPlaybackQueue = () => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    });
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextPlayTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextPlayTimeRef.current = 0;
    }
    isAiSpeakingRef.current = false;
  };

  const teardownSession = () => {
    stopPlaybackQueue();
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {}
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'stop' }));
        }
        wsRef.current.close();
      } catch {}
      wsRef.current = null;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      teardownSession();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      teardownSession();
      setVoiceState('consent');
      setErrorText('');
      setTranscripts([]);
      setLiveDraftAi('');
      setLiveDraftUser('');
    }
  }, [isOpen]);

  const scheduleAudioChunk = (base64Pcm: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx || ctx.state === 'closed') return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const samples = base64Pcm16ToFloat32(base64Pcm);
    if (!samples.length) return;

    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startTime = Math.max(ctx.currentTime + 0.02, nextPlayTimeRef.current);
    source.start(startTime);
    nextPlayTimeRef.current = startTime + buffer.duration;
    isAiSpeakingRef.current = true;
    activeSourcesRef.current.add(source);

    if (mountedRef.current) {
      setVoiceState('speaking');
    }

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0 && mountedRef.current) {
        isAiSpeakingRef.current = false;
        setVoiceState((prev) => (prev === 'speaking' ? 'listening' : prev));
      }
    };
  };

  const startVoiceConversation = async () => {
    setErrorText('');

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setVoiceState('mic_error');
      setErrorText('यह ब्राउज़र या डिवाइस माइक्रोफ़ोन वॉयस सुविधा का समर्थन नहीं करता। कृपया टेक्स्ट चैट का उपयोग करें।');
      return;
    }

    teardownSession();
    setVoiceState('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const inputCtx = new AudioCtx({ sampleRate: 16000 });
      const outputCtx = new AudioCtx({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextPlayTimeRef.current = outputCtx.currentTime;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/api/seva-ai/live?lang=hi`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        if (!mountedRef.current) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ready') {
            setVoiceState('listening');
            if (msg.greeting) {
              setTranscripts((prev) => [
                ...prev,
                { id: `greet-${Date.now()}`, speaker: 'ai', text: String(msg.greeting) },
              ]);
            }
          } else if (msg.type === 'audio' && msg.data) {
            scheduleAudioChunk(msg.data);
          } else if (msg.type === 'interrupted') {
            stopPlaybackQueue();
            setVoiceState('listening');
          } else if (msg.type === 'input_transcript' && msg.text) {
            setLiveDraftUser((prev) => `${prev} ${msg.text}`.trim());
          } else if (msg.type === 'output_transcript' && msg.text) {
            setLiveDraftAi((prev) => `${prev}${msg.text}`);
          } else if (msg.type === 'turn_complete') {
            setLiveDraftUser((u) => {
              if (u.trim()) {
                setTranscripts((prev) => [
                  ...prev,
                  { id: `u-${Date.now()}`, speaker: 'user', text: u.trim() },
                ]);
              }
              return '';
            });
            setLiveDraftAi((a) => {
              if (a.trim()) {
                setTranscripts((prev) => [
                  ...prev,
                  { id: `a-${Date.now()}`, speaker: 'ai', text: a.trim() },
                ]);
              }
              return '';
            });
          } else if (msg.type === 'error') {
            setErrorText(String(msg.message || 'AI वॉयस सेवा में समस्या आई।'));
            teardownSession();
            setVoiceState('mic_error');
          }
        } catch {
          // Ignore parse issues
        }
      };

      ws.onerror = () => {
        if (!mountedRef.current) return;
        setErrorText('वॉयस सर्वर से जुड़ने में बाधा आई। कृपया "AI से चैट करें" का उपयोग करें।');
        teardownSession();
        setVoiceState('mic_error');
      };

      ws.onopen = () => {
        if (!inputCtxRef.current || !streamRef.current) return;
        const source = inputCtxRef.current.createMediaStreamSource(streamRef.current);
        const processor = inputCtxRef.current.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (ev) => {
          if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
          const channelData = ev.inputBuffer.getChannelData(0);
          const { base64, rms } = float32ToInt16Base64(channelData);
          // Immediate local barge-in feedback when user speaks clearly over AI voice
          if (isAiSpeakingRef.current && rms > 0.05) {
            stopPlaybackQueue();
            if (mountedRef.current) {
              setVoiceState('listening');
            }
          }
          wsRef.current.send(JSON.stringify({ type: 'audio', audio: base64 }));
        };

        source.connect(processor);
        processor.connect(inputCtxRef.current.destination);
      };
    } catch (err: any) {
      teardownSession();
      setVoiceState('mic_error');
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setErrorText('माइक्रोफ़ोन अनुमति अस्वीकार की गई है। आप नीचे दिए बटन से टेक्स्ट चैट ("AI से चैट करें") शुरू कर सकते हैं।');
      } else {
        setErrorText('माइक्रोफ़ोन प्रारंभ नहीं हो सका। कृपया टेक्स्ट चैट ("AI से चैट करें") का उपयोग करें।');
      }
    }
  };

  const handleStop = () => {
    teardownSession();
    setVoiceState('stopped');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white text-stone-900 rounded-3xl max-w-lg w-full shadow-2xl border-2 border-[#0f4d3a] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#041610] to-[#0f4d3a] px-5 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-400/20 border border-amber-400 flex items-center justify-center">
              <Volume2 className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-base text-amber-100">प्रभु रामजी ट्रस्ट AI सेवा सहायक</h3>
              <p className="text-[11px] text-emerald-200">हिंदी लाइव वॉयस सहायता (केवल वेबसाइट आधारित)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              teardownSession();
              onClose();
            }}
            className="p-2 rounded-full hover:bg-white/10 text-amber-100 cursor-pointer"
            aria-label="बंद करें"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-950">
            <ShieldCheck className="w-4 h-4 text-[#0f4d3a] shrink-0 mt-0.5" />
            <span>
              {privacyNoticeHi ||
                'यह केवल वेबसाइट-आधारित AI सेवा है। किसी व्यक्तिगत मोबाइल नंबर पर कॉल नहीं जाती और बिना अनुमति ऑडियो रिकॉर्डिंग सेव नहीं होती।'}
            </span>
          </div>

          {voiceState === 'consent' && (
            <div className="py-4 text-center space-y-4">
              <div className="w-20 h-20 mx-auto rounded-full bg-[#0f4d3a]/10 border-2 border-[#0f4d3a] flex items-center justify-center">
                <Mic className="w-9 h-9 text-[#0f4d3a]" />
              </div>
              <div className="space-y-1.5">
                <h4 className="font-bold text-lg text-[#0f4d3a]">माइक्रोफ़ोन अनुमति एवं लाइव हिंदी संवाद</h4>
                <p className="text-xs sm:text-sm text-stone-600 max-w-sm mx-auto leading-relaxed">
                  {greetingHi ||
                    'जय श्री राम! आप ट्रस्ट सेवा, कूपन नियम, सहयोग राशि और आधिकारिक जानकारी के बारे में सीधे हिंदी में बात कर सकते हैं। बोलते समय आप AI को बीच में रोक भी सकते हैं।'}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
                <button
                  type="button"
                  onClick={startVoiceConversation}
                  className="px-6 py-3 rounded-xl bg-[#0f4d3a] hover:bg-[#0b3a2b] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Mic className="w-4 h-4 text-amber-300" />
                  <span>माइक्रोफ़ोन अनुमति दें व बात शुरू करें</span>
                </button>
                {chatEnabled && (
                  <button
                    type="button"
                    onClick={() => onSwitchToChat(false)}
                    className="px-5 py-3 rounded-xl border border-amber-500 text-amber-900 bg-amber-50 hover:bg-amber-100 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>AI से चैट करें</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {(voiceState === 'connecting' || voiceState === 'listening' || voiceState === 'speaking' || voiceState === 'stopped') && (
            <div className="space-y-4">
              {/* Live Voice Status Card */}
              <div className="p-4 rounded-2xl bg-[#041610] text-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center ${
                      voiceState === 'speaking'
                        ? 'bg-amber-400 text-stone-950 animate-pulse'
                        : voiceState === 'listening'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-stone-700 text-stone-300'
                    }`}
                  >
                    {voiceState === 'speaking' ? <Volume2 className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-amber-200">
                      {voiceState === 'connecting' && 'AI वॉयस जुड़ रहा है...'}
                      {voiceState === 'listening' && 'आपकी बात सुनी जा रही है (हिंदी में बोलें)...'}
                      {voiceState === 'speaking' && 'AI बोल रहा है (रोकने के लिए बोलें)...'}
                      {voiceState === 'stopped' && 'वॉयस संवाद रोका गया'}
                    </div>
                    <div className="text-[11px] text-emerald-200">
                      बोलते समय AI अपने-आप रुककर आपकी नई बात सुनेगा
                    </div>
                  </div>
                </div>
              </div>

              {/* Transcript Feed */}
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3.5 min-h-[160px] max-h-60 overflow-y-auto space-y-2.5 text-xs sm:text-sm">
                {transcripts.length === 0 && !liveDraftUser && !liveDraftAi && (
                  <p className="text-stone-400 text-center py-8">
                    माइक्रोफ़ोन पर अपना प्रश्न हिंदी में पूछें...
                  </p>
                )}
                {transcripts.map((line) => (
                  <div
                    key={line.id}
                    className={`p-2.5 rounded-xl max-w-[90%] ${
                      line.speaker === 'user'
                        ? 'ml-auto bg-emerald-100 text-emerald-950 font-medium'
                        : 'mr-auto bg-white border border-amber-200 text-stone-800'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase text-stone-500 mb-0.5">
                      {line.speaker === 'user' ? 'आप' : 'AI सहायक'}
                    </span>
                    {line.text}
                  </div>
                ))}
                {liveDraftUser && (
                  <div className="ml-auto p-2 rounded-xl bg-emerald-50 text-emerald-900 max-w-[85%] italic">
                    {liveDraftUser}...
                  </div>
                )}
                {liveDraftAi && (
                  <div className="mr-auto p-2 rounded-xl bg-amber-50 border border-amber-200 text-stone-800 max-w-[90%]">
                    {liveDraftAi}
                  </div>
                )}
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-2">
                {voiceState !== 'stopped' ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    <span>बातचीत रोकें (Stop)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startVoiceConversation}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#0f4d3a] hover:bg-[#0b3a2b] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>फिर से शुरू करें (Restart)</span>
                  </button>
                )}
                {chatEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      teardownSession();
                      onSwitchToChat(false);
                    }}
                    className="py-2.5 px-4 rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>AI से चैट करें</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {voiceState === 'mic_error' && (
            <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-amber-200 text-amber-900 flex items-center justify-center">
                <MicOff className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-stone-900 flex items-center justify-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>माइक्रोफ़ोन उपलब्ध नहीं या अस्वीकृत</span>
                </h4>
                <p className="text-xs sm:text-sm text-stone-700">{errorText}</p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                <button
                  type="button"
                  onClick={startVoiceConversation}
                  className="px-4 py-2.5 rounded-xl border border-[#0f4d3a] text-[#0f4d3a] font-bold text-xs cursor-pointer hover:bg-emerald-50"
                >
                  पुनः प्रयास करें
                </button>
                {chatEnabled && (
                  <button
                    type="button"
                    onClick={() => onSwitchToChat(true)}
                    className="px-5 py-2.5 rounded-xl bg-[#0f4d3a] hover:bg-[#0b3a2b] text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4 text-amber-300" />
                    <span>टेक्स्ट चैट पर जाएँ (AI से चैट करें)</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
