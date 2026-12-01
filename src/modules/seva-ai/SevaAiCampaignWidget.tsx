import React, { useEffect, useState } from 'react';
import { Award, MessageSquare, Mic, Sparkles, Ticket } from 'lucide-react';
import { SevaAiApi } from '../../utils/sevaAiApi';
import { SevaAiPublicStatus } from '../../types/sevaAi';
import { SevaAiVoiceModal } from './SevaAiVoiceModal';
import { SevaAiChatModal } from './SevaAiChatModal';
import { MyCouponRecoveryModal } from './MyCouponRecoveryModal';

export const SevaAiCampaignWidget: React.FC = () => {
  const [status, setStatus] = useState<SevaAiPublicStatus | null>(null);
  const [loaded, setLoaded] = useState(false);

  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isMyCouponOpen, setIsMyCouponOpen] = useState(false);
  const [chatFallbackFlag, setChatFallbackFlag] = useState(false);

  const fetchStatus = async () => {
    try {
      const s = await SevaAiApi.getPublicStatus();
      setStatus(s);
    } catch {
      setStatus(null);
    } finally {
      setLoaded(true);
    }
  };

  useEffect(() => {
    fetchStatus();
    const onFocus = () => fetchStatus();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  if (!loaded || !status) return null;

  const hasAnyFeature =
    status.aiVoiceEnabled ||
    status.aiChatEnabled ||
    status.myCouponEnabled ||
    (status.publishedDraws && status.publishedDraws.length > 0);

  // Strict Default OFF rule: completely invisible until Admin turns at least one control ON
  if (!hasAnyFeature) {
    return null;
  }

  return (
    <>
      <div className="mt-6 bg-gradient-to-br from-[#041610] via-[#0a2f22] to-[#041610] rounded-3xl p-5 sm:p-7 border border-amber-400/50 shadow-2xl text-white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>प्रभु रामजी ट्रस्ट AI सेवा सहायक एवं कूपन सहायता</span>
              {status.testMode && (
                <span className="font-mono text-[11px] text-emerald-200 border border-emerald-400/40 px-2 py-0.5 rounded">
                  TEST MODE
                </span>
              )}
            </div>
            <h3 className="font-heading text-lg sm:text-xl font-bold text-amber-100">
              {status.campaignTitle}
            </h3>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl">
              कूपन नियमों, सहयोग प्रक्रिया, और खोए हुए कूपन की रिकवरी के लिए वेबसाइट पर ही हिंदी AI सहायता अथवा MY COUPON का उपयोग करें।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {status.aiVoiceEnabled && (
              <button
                type="button"
                onClick={() => setIsVoiceOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-stone-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg cursor-pointer whitespace-nowrap"
              >
                <Mic className="w-4 h-4" />
                <span>AI से बात करें</span>
              </button>
            )}

            {status.aiChatEnabled && (
              <button
                type="button"
                onClick={() => {
                  setChatFallbackFlag(false);
                  setIsChatOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-amber-300/60 text-amber-100 font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 text-amber-300" />
                <span>AI से चैट करें</span>
              </button>
            )}

            {status.myCouponEnabled && (
              <button
                type="button"
                onClick={() => setIsMyCouponOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 border border-emerald-300/50 text-white font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Ticket className="w-4 h-4 text-amber-300" />
                <span>MY COUPON – मेरा कूपन</span>
              </button>
            )}
          </div>
        </div>

        {/* Officially Published Lucky Draw Winners (Shown strictly after Admin explicitly publishes) */}
        {status.publishedDraws && status.publishedDraws.length > 0 && (
          <div className="mt-5 pt-4 border-t border-white/15 space-y-3">
            {status.publishedDraws.map((draw) => (
              <div key={draw.id} className="bg-white/10 rounded-2xl p-4 border border-amber-300/40">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 text-amber-200 font-bold text-sm">
                    <Award className="w-4 h-4 text-amber-300" />
                    <span>आधिकारिक लकी ड्रॉ परिणाम: {draw.drawTitle}</span>
                  </div>
                  <span className="font-mono text-xs text-emerald-200">
                    {draw.drawCode} · पात्र कूपन: {draw.eligibleCountAtDraw}
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {draw.winners.map((w) => (
                    <div
                      key={`${draw.id}-${w.coupon_number}`}
                      className="bg-emerald-950/80 border border-amber-400/40 rounded-xl p-3 text-xs"
                    >
                      <div className="text-amber-300 font-bold">
                        #{w.prize_rank} · {w.prize_title}
                      </div>
                      <div className="font-mono font-bold text-white mt-1">{w.coupon_number}</div>
                      <div className="text-emerald-200 mt-0.5">
                        {w.buyer_name} ({w.buyer_mobile_masked})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Isolated Modals (Triggered ONLY on explicit button click, NEVER on page load) */}
      <SevaAiVoiceModal
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
        greetingHi={status.greetingHi}
        privacyNoticeHi={status.privacyNoticeHi}
        chatEnabled={status.aiChatEnabled}
        onSwitchToChat={(fallbackFlag) => {
          setIsVoiceOpen(false);
          setChatFallbackFlag(fallbackFlag);
          setIsChatOpen(true);
        }}
      />

      <SevaAiChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        greetingHi={status.greetingHi}
        privacyNoticeHi={status.privacyNoticeHi}
        voiceEnabled={status.aiVoiceEnabled}
        micFallbackUsed={chatFallbackFlag}
        onSwitchToVoice={() => {
          setIsChatOpen(false);
          setIsVoiceOpen(true);
        }}
      />

      <MyCouponRecoveryModal
        isOpen={isMyCouponOpen}
        onClose={() => setIsMyCouponOpen(false)}
        mobileOtpMode={status.mobileOtpMode}
      />
    </>
  );
};
