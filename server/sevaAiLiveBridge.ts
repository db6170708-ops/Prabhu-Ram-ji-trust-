import { Server as HttpServer, IncomingMessage } from 'http';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import {
  buildVerifiedKnowledgeContext,
  getSevaAiSettings,
  getTodayUsageSummary,
  recordSevaAiConversation,
  recordSevaAiUsage,
} from './sevaAiDb.js';

export function attachSevaAiLiveWebSocket(server: HttpServer) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request: IncomingMessage, socket, head) => {
    const urlPath = (request.url || '').split('?')[0];
    if (urlPath === '/api/seva-ai/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', async (clientWs: WebSocket, req: IncomingMessage) => {
    const settings = getSevaAiSettings();
    const sessionId = `voice-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const startedAt = Date.now();
    let liveSession: any = null;
    let userTranscriptBuffer = '';
    let assistantTranscriptBuffer = '';
    let closed = false;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        try {
          clientWs.send(JSON.stringify(payload));
        } catch {
          // Ignore write after close
        }
      }
    };

    const cleanup = () => {
      if (closed) return;
      closed = true;
      const durationSeconds = Math.max(0.5, (Date.now() - startedAt) / 1000);
      const estimatedCost = Number(((durationSeconds / 60) * 0.015).toFixed(5));
      recordSevaAiUsage({
        channel: 'voice',
        modelName: 'gemini-3.8-live',
        durationSeconds,
        estimatedCostUsd: estimatedCost,
        status: 'ok',
      });
      if (userTranscriptBuffer.trim() || assistantTranscriptBuffer.trim()) {
        recordSevaAiConversation({
          sessionId,
          channel: 'voice',
          userMessage: userTranscriptBuffer.trim() || '[Hindi Voice Input]',
          assistantReply: assistantTranscriptBuffer.trim() || '[Hindi Voice Response]',
        });
      }
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // Ignore close error
        }
        liveSession = null;
      }
    };

    if (!settings?.ai_voice_enabled) {
      sendSafe({
        type: 'error',
        code: 'VOICE_DISABLED',
        message: 'प्रभु रामजी ट्रस्ट AI वॉयस सहायक वर्तमान में एडमिन द्वारा बंद (OFF) है।',
      });
      clientWs.close(1008, 'Voice disabled');
      return;
    }

    const todayUsage = getTodayUsageSummary();
    if (
      todayUsage.totalRequests >= (settings.daily_ai_request_limit || 500) ||
      todayUsage.totalCostUsd >= (settings.daily_ai_budget_usd || 5)
    ) {
      sendSafe({
        type: 'error',
        code: 'BUDGET_LIMIT',
        message: 'दैनिक AI उपयोग सीमा पूर्ण हो गई है। कृपया टेक्स्ट चैट या हेल्पलाइन का उपयोग करें।',
      });
      clientWs.close(1008, 'Daily limit reached');
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      sendSafe({
        type: 'error',
        code: 'MISSING_API_KEY',
        message: 'सर्वर पर GEMINI_API_KEY कॉन्फ़िगर नहीं है। कृपया Settings > Secrets जांचें।',
      });
      clientWs.close(1011, 'Missing Gemini API Key');
      return;
    }

    try {
      const urlParams = new URL(req.url || '/api/seva-ai/live', 'http://localhost').searchParams;
      const lang = urlParams.get('lang') === 'en' ? 'en' : 'hi';

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const verifiedContext = buildVerifiedKnowledgeContext();
      const systemInstruction = `You are "Prabhu Ramji Trust AI Seva Assistant" (प्रभु रामजी ट्रस्ट AI सेवा सहायक), a respectful, warm, pure-Hindi voice assistant embedded inside the official website https://prabhuramjitrustram.ai.studio/.

STRICT RULES (NEVER VIOLATE):
1. Reply primarily in clear, natural, polite Hindi (Devanagari). If the user speaks English, you may answer politely in simple English or Hindi as appropriate, prioritizing Hindi (${lang}).
2. Answer STRICTLY from the ADMIN-APPROVED VERIFIED DATA provided below.
3. NEVER fabricate or guess prizes, Lucky Draw dates, winners, ticket quantities, or payment confirmations. If any detail (such as a draw date or winner) is not listed as officially published below, politely state that Trust Admin has not published that detail yet.
4. Never claim you can call anyone's personal phone or trigger Admin/payment actions. This is strictly an in-website voice conversation.
5. Keep voice answers concise, warm, and conversational (2–4 sentences unless asked for details).
6. For lost coupons, guide devotees politely to use the "MY COUPON – मेरा कूपन" OTP recovery option on the website when active, or contact official helpline +91 95753 01233 / dineshbirla312@gmail.com.

${verifiedContext}`;

      liveSession = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: settings.voice_name || 'Kore',
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction,
        },
        callbacks: {
          onopen: () => {
            sendSafe({
              type: 'ready',
              sessionId,
              greeting: settings.greeting_hi,
            });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.interrupted) {
              sendSafe({ type: 'interrupted' });
            }
            if (content?.inputTranscription?.text) {
              userTranscriptBuffer += ` ${content.inputTranscription.text}`;
              sendSafe({
                type: 'input_transcript',
                text: content.inputTranscription.text,
              });
            }
            if (content?.outputTranscription?.text) {
              assistantTranscriptBuffer += content.outputTranscription.text;
              sendSafe({
                type: 'output_transcript',
                text: content.outputTranscription.text,
              });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendSafe({
                  type: 'audio',
                  data: part.inlineData.data,
                });
              }
            }
            if (content?.turnComplete) {
              sendSafe({ type: 'turn_complete' });
              if (userTranscriptBuffer.trim() || assistantTranscriptBuffer.trim()) {
                recordSevaAiConversation({
                  sessionId,
                  channel: 'voice',
                  userMessage: userTranscriptBuffer.trim() || '[Hindi Voice]',
                  assistantReply: assistantTranscriptBuffer.trim(),
                });
                userTranscriptBuffer = '';
                assistantTranscriptBuffer = '';
              }
            }
          },
          onerror: (err: any) => {
            recordSevaAiUsage({
              channel: 'voice',
              modelName: 'gemini-3.8-live',
              status: 'error',
              errorMessage: err?.message || 'Live session error',
            });
            sendSafe({
              type: 'error',
              code: 'LIVE_ERROR',
              message: 'AI वॉयस कनेक्शन में अस्थायी बाधा आई। आप "AI से चैट करें" का उपयोग कर सकते हैं।',
            });
          },
          onclose: () => {
            sendSafe({ type: 'closed' });
            cleanup();
          },
        },
      });
    } catch (err: any) {
      recordSevaAiUsage({
        channel: 'voice',
        modelName: 'gemini-3.8-live',
        status: 'error',
        errorMessage: err?.message || 'Failed to connect Live API',
      });
      sendSafe({
        type: 'error',
        code: 'CONNECT_FAILED',
        message: 'AI वॉयस सेवा से जुड़ने में समस्या आई। कृपया टेक्स्ट चैट ("AI से चैट करें") आज़माएँ।',
      });
      clientWs.close(1011, 'Live connection failed');
      return;
    }

    clientWs.on('message', (rawData) => {
      if (!liveSession) return;
      try {
        const msg = JSON.parse(rawData.toString());
        if (msg?.type === 'audio' && typeof msg.audio === 'string' && msg.audio.length > 0) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (msg?.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
          liveSession.sendRealtimeInput({
            text: msg.text.trim(),
          });
        } else if (msg?.type === 'stop') {
          cleanup();
          clientWs.close(1000, 'Stopped by user');
        }
      } catch {
        // Ignore malformed websocket frame
      }
    });

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);
  });
}
