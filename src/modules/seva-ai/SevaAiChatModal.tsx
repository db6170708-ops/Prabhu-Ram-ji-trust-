import React, { useRef, useState } from 'react';
import { Loader2, MessageSquare, Mic, Send, ShieldCheck, X } from 'lucide-react';
import { SevaAiApi } from '../../utils/sevaAiApi';

interface SevaAiChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  greetingHi: string;
  privacyNoticeHi: string;
  voiceEnabled: boolean;
  micFallbackUsed?: boolean;
  onSwitchToVoice: () => void;
}

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'प्रभु रामजी ट्रस्ट के बारे में बताइए',
  'कूपन का मूल्य और नियम क्या हैं?',
  'भुगतान कैसे और कहाँ करें?',
  'खोया हुआ कूपन वापस कैसे मिलेगा?',
  'क्या लकी ड्रॉ के परिणाम घोषित हुए हैं?',
];

export const SevaAiChatModal: React.FC<SevaAiChatModalProps> = ({
  isOpen,
  onClose,
  greetingHi,
  privacyNoticeHi,
  voiceEnabled,
  micFallbackUsed = false,
  onSwitchToVoice,
}) => {
  const [sessionId] = useState(() => `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const [messages, setMessages] = useState<ChatItem[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text:
        greetingHi ||
        'जय श्री राम! मैं प्रभु रामजी ट्रस्ट AI सेवा सहायक हूँ। कृपया ट्रस्ट सेवा, लकी ड्रॉ नियम, कूपन रिकवरी या भुगतान से जुड़ा प्रश्न पूछें।',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const submitQuestion = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || sending) return;

    setErrorMsg('');
    const userMsg: ChatItem = { id: `u-${Date.now()}`, role: 'user', text: clean };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await SevaAiApi.sendChatMessage({
        message: clean,
        sessionId,
        micFallbackUsed,
        history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: res.reply },
      ]);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (err: any) {
      setErrorMsg(err?.message || 'उत्तर प्राप्त करने में समस्या आई।');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white text-stone-900 rounded-3xl max-w-lg w-full shadow-2xl border-2 border-[#0f4d3a] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#041610] to-[#0f4d3a] px-5 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-400/20 border border-amber-400 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-base text-amber-100">प्रभु रामजी ट्रस्ट AI चैट सहायक</h3>
              <p className="text-[11px] text-emerald-200">केवल एडमिन-सत्यापित ट्रस्ट जानकारी</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {voiceEnabled && (
              <button
                type="button"
                onClick={onSwitchToVoice}
                className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-stone-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer hover:bg-amber-300"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>बोलकर पूछें</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 text-amber-100 cursor-pointer"
              aria-label="बंद करें"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Privacy Banner */}
        <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 flex items-center gap-2 text-[11px] text-emerald-950">
          <ShieldCheck className="w-4 h-4 text-[#0f4d3a] shrink-0" />
          <span>{privacyNoticeHi || 'AI केवल एडमिन द्वारा स्वीकृत आधिकारिक विवरण ही साझा करता है।'}</span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF7F2]">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`p-3 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap max-w-[88%] ${
                m.role === 'user'
                  ? 'ml-auto bg-[#0f4d3a] text-white rounded-br-xs'
                  : 'mr-auto bg-white border border-amber-200 text-stone-800 rounded-bl-xs shadow-xs'
              }`}
            >
              {m.text}
            </div>
          ))}
          {sending && (
            <div className="mr-auto px-3.5 py-2.5 rounded-2xl bg-white border border-amber-200 text-stone-500 text-xs flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0f4d3a]" />
              <span>सत्यापित जानकारी देखी जा रही है...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Quick Questions */}
        <div className="px-4 pt-2.5 pb-1 bg-white border-t border-stone-200 flex gap-1.5 overflow-x-auto">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => submitQuestion(q)}
              className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-amber-50 border border-stone-200 hover:border-amber-300 text-[11px] font-medium text-stone-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="px-4 py-1.5 bg-red-50 text-red-700 text-xs font-medium">{errorMsg}</div>
        )}

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(input);
          }}
          className="p-3 bg-white border-t border-stone-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="अपना प्रश्न हिंदी या अंग्रेज़ी में लिखें..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs sm:text-sm focus:outline-none focus:border-[#0f4d3a]"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#0f4d3a] hover:bg-[#0b3a2b] disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4 text-amber-300" />
            <span>भेजें</span>
          </button>
        </form>
      </div>
    </div>
  );
};
