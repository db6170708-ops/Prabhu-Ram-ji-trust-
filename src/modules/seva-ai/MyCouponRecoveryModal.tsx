import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileDown,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  Ticket,
  X,
} from 'lucide-react';
import { SevaAiApi } from '../../utils/sevaAiApi';
import { exportCouponDomToPdf, exportCouponDomToPng } from '../../utils/luckyDrawApi';
import { LuckyDrawCoupon } from '../../types/luckyDraw';
import { CouponRenderer } from '../../components/luckydraw/CouponRenderer';

interface MyCouponRecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  mobileOtpMode: 'test' | 'webhook';
}

export const MyCouponRecoveryModal: React.FC<MyCouponRecoveryModalProps> = ({
  isOpen,
  onClose,
  mobileOtpMode,
}) => {
  const [identifierType, setIdentifierType] = useState<'mobile' | 'email'>('mobile');
  const [identifierValue, setIdentifierValue] = useState('');
  const [step, setStep] = useState<'request' | 'verify' | 'coupons'>('request');
  const [otpInput, setOtpInput] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [testHint, setTestHint] = useState('');
  const [coupons, setCoupons] = useState<LuckyDrawCoupon[]>([]);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const couponRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  useEffect(() => {
    if (!isOpen) {
      setStep('request');
      setOtpInput('');
      setErrorMsg('');
      setInfoMsg('');
      setTestHint('');
      setCoupons([]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setTestHint('');
    setLoading(true);
    try {
      const res = await SevaAiApi.requestCouponOtp({
        identifierType,
        identifierValue: identifierValue.trim(),
      });
      setInfoMsg(res.message);
      if (res.testModeHint) {
        setTestHint(res.testModeHint);
      }
      setCooldown(45);
      setStep('verify');
    } catch (err: any) {
      setErrorMsg(err?.message || 'OTP भेजने में त्रुटि हुई।');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await SevaAiApi.verifyCouponOtp({
        identifierType,
        identifierValue: identifierValue.trim(),
        otp: otpInput.trim(),
      });
      const fetched = await SevaAiApi.fetchRecoveredCoupons(res.recoveryToken);
      setCoupons(fetched.coupons || []);
      setStep('coupons');
      setInfoMsg(res.message);
    } catch (err: any) {
      setErrorMsg(err?.message || 'OTP सत्यापन विफल रहा।');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadAll = async () => {
    if (!coupons.length || downloadingAll) return;
    setDownloadingAll(true);
    try {
      for (const coupon of coupons) {
        const el = couponRefs.current[coupon.couponNumber];
        if (el) {
          await exportCouponDomToPdf(
            el,
            `${coupon.couponNumber}.pdf`,
            coupon.sample?.widthPx,
            coupon.sample?.heightPx
          );
        }
      }
    } finally {
      setDownloadingAll(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white text-stone-900 rounded-3xl max-w-2xl w-full shadow-2xl border-2 border-[#0f4d3a] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#041610] to-[#0f4d3a] px-5 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-400/20 border border-amber-400 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-base text-amber-100">MY COUPON – मेरा कूपन रिकवरी</h3>
              <p className="text-[11px] text-emerald-200">
                OTP सत्यापन द्वारा केवल अपने भुगतान-सत्यापित कूपन पुनः डाउनलोड करें
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-amber-100 cursor-pointer"
            aria-label="बंद करें"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-950">
            <ShieldCheck className="w-4 h-4 text-[#0f4d3a] shrink-0 mt-0.5" />
            <span>
              सुरक्षा नियम: यहाँ कभी नया कूपन नंबर नहीं बनता और न ही डुप्लिकेट लकी ड्रॉ एंट्री होती है। केवल आपके सत्यापित भुगतान वाले मूल कूपन ही दिखेंगे।
            </span>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-semibold">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-xs sm:text-sm text-[#0f4d3a] font-semibold">
              {infoMsg}
            </div>
          )}

          {testHint && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 font-mono font-bold">
              {testHint}
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setIdentifierType('mobile');
                    setIdentifierValue('');
                    setErrorMsg('');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    identifierType === 'mobile'
                      ? 'bg-[#0f4d3a] text-white shadow-xs'
                      : 'text-stone-700 hover:bg-white'
                  }`}
                >
                  <Phone className="w-4 h-4" />
                  <span>पंजीकृत मोबाइल</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifierType('email');
                    setIdentifierValue('');
                    setErrorMsg('');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    identifierType === 'email'
                      ? 'bg-[#0f4d3a] text-white shadow-xs'
                      : 'text-stone-700 hover:bg-white'
                  }`}
                >
                  <Mail className="w-4 h-4" />
                  <span>पंजीकृत ईमेल (SMTP OTP)</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {identifierType === 'mobile'
                    ? '10 अंकों का पंजीकृत मोबाइल नंबर दर्ज करें:'
                    : 'पंजीकृत ईमेल पता (Email Address) दर्ज करें:'}
                </label>
                <input
                  type={identifierType === 'mobile' ? 'tel' : 'email'}
                  required
                  value={identifierValue}
                  onChange={(e) => setIdentifierValue(e.target.value)}
                  placeholder={identifierType === 'mobile' ? 'उदा. 9575301233' : 'उदा. devotee@example.com'}
                  className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm font-mono focus:outline-none focus:border-[#0f4d3a]"
                />
                {identifierType === 'mobile' && mobileOtpMode === 'test' && (
                  <p className="text-[11px] text-amber-800 mt-1.5">
                    नोट: मोबाइल OTP अभी टेस्ट मोड में है (लाइव ईमेल OTP के लिए ईमेल विकल्प चुनें)।
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || cooldown > 0}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0f4d3a] to-[#0b3a2b] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4 text-amber-300" />}
                <span>
                  {cooldown > 0 ? `कृपया ${cooldown}s प्रतीक्षा करें` : 'सत्यापन OTP भेजें'}
                </span>
              </button>
            </form>
          )}

          {step === 'verify' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  प्राप्त 6-अंकीय OTP दर्ज करें ({identifierValue}):
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="6 अंकों का OTP"
                  className="w-full px-4 py-3 rounded-xl border-2 border-amber-400 text-center text-xl tracking-[0.4em] font-mono font-bold focus:outline-none focus:border-[#0f4d3a]"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStep('request');
                    setOtpInput('');
                    setErrorMsg('');
                  }}
                  className="px-4 py-3 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 cursor-pointer"
                >
                  वापस बदलें
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 rounded-xl bg-[#0f4d3a] hover:bg-[#0b3a2b] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4 text-amber-300" />}
                  <span>OTP सत्यापित करें व कूपन देखें</span>
                </button>
              </div>
            </form>
          )}

          {step === 'coupons' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
                <div>
                  <div className="text-xs text-stone-500">कुल भुगतान-सत्यापित कूपन</div>
                  <div className="text-xl font-mono font-extrabold text-[#0f4d3a]">
                    {coupons.length} कूपन
                  </div>
                </div>
                {coupons.length > 0 && (
                  <button
                    type="button"
                    disabled={downloadingAll}
                    onClick={handleDownloadAll}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {downloadingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
                    <span>सभी कूपन डाउनलोड करें ({coupons.length})</span>
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {coupons.map((coupon) => (
                  <div key={coupon.id} className="border border-amber-300 rounded-2xl p-4 bg-[#FAF7F2] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-stone-500 block">सत्यापित कूपन संख्या</span>
                        <span className="font-mono font-extrabold text-base text-[#0f4d3a]">
                          {coupon.couponNumber}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const el = couponRefs.current[coupon.couponNumber];
                            if (el) exportCouponDomToPng(el, `${coupon.couponNumber}.png`);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-stone-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const el = couponRefs.current[coupon.couponNumber];
                            if (el) {
                              exportCouponDomToPdf(
                                el,
                                `${coupon.couponNumber}.pdf`,
                                coupon.sample?.widthPx,
                                coupon.sample?.heightPx
                              );
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-[#0f4d3a] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5 text-amber-300" />
                          <span>मेरा कूपन डाउनलोड करें</span>
                        </button>
                      </div>
                    </div>

                    {coupon.sample ? (
                      <CouponRenderer
                        forwardRef={(el) => {
                          couponRefs.current[coupon.couponNumber] = el;
                        }}
                        config={coupon.sample}
                        couponNumber={coupon.couponNumber}
                        buyerName={coupon.buyerName}
                        issuedAt={coupon.issuedAt}
                      />
                    ) : (
                      <div
                        ref={(el) => {
                          couponRefs.current[coupon.couponNumber] = el;
                        }}
                        className="p-4 rounded-xl bg-white border border-emerald-700 text-sm"
                      >
                        <div className="font-bold text-[#0f4d3a]">{coupon.buyerName}</div>
                        <div className="font-mono text-xs text-stone-600">
                          कूपन: {coupon.couponNumber} · ₹{coupon.amount}/- (Verified)
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
