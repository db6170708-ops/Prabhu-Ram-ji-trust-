import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { JansevaLang, VOLUNTEER_SERVICE_AREAS } from '../data/jansevaTypes';
import { getText } from '../data/jansevaDictionary';
import { JansevaApi } from '../services/jansevaApi';

interface VolunteerFormSectionProps {
  lang: JansevaLang;
}

export const VolunteerFormSection: React.FC<VolunteerFormSectionProps> = ({ lang }) => {
  const [name, setName] = useState('');
  const [village, setVillage] = useState('');
  const [mobile, setMobile] = useState('');
  const [serviceArea, setServiceArea] = useState<string>(VOLUNTEER_SERVICE_AREAS[0]);
  const [availableTime, setAvailableTime] = useState('');
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState<{ code: string; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessInfo(null);

    const cleanMobile = mobile.replace(/\D/g, '');
    if (name.trim().length < 2) {
      setError(getText(lang, 'कृपया अपना पूरा नाम दर्ज करें।', 'Please enter your full name.'));
      return;
    }
    if (village.trim().length < 2) {
      setError(getText(lang, 'कृपया अपने ग्राम या नगर का नाम दर्ज करें।', 'Please enter your village or town name.'));
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      setError(
        getText(
          lang,
          'कृपया 10 अंकों का मान्य मोबाइल नंबर दर्ज करें।',
          'Please enter a valid 10-digit Indian mobile number.'
        )
      );
      return;
    }
    if (!availableTime.trim()) {
      setError(
        getText(
          lang,
          'कृपया अपनी उपलब्ध सेवा का समय लिखें (जैसे: शनिवार सायं / प्रातः 6–8)।',
          'Please mention your available time (e.g., Weekends / Morning 6–8).'
        )
      );
      return;
    }
    if (!consent) {
      setError(
        getText(
          lang,
          'कृपया स्वैच्छिक सेवा एवं संपर्क सहमति बॉक्स पर टिक करें।',
          'Please check the voluntary participation and contact consent box.'
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await JansevaApi.submitVolunteer({
        name: name.trim(),
        village: village.trim(),
        mobile: cleanMobile,
        serviceArea,
        availableTime: availableTime.trim(),
        consent: true,
      });
      setSuccessInfo({ code: res.registrationCode, message: res.message });
      setName('');
      setVillage('');
      setMobile('');
      setAvailableTime('');
      setConsent(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : getText(lang, 'पंजीकरण सहेजने में त्रुटि हुई।', 'Failed to submit registration.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="jsa-volunteer" className="scroll-mt-24">
      <div className="jsa-card p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-800">
            {getText(lang, 'जन-सहभागिता एवं श्रमदान', 'Community Participation')}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0A3B2C]">
            {getText(lang, 'स्वयंसेवक पंजीकरण फॉर्म', 'Volunteer Registration Form')}
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            {getText(
              lang,
              'आप अन्नदान, गौसेवा, जनसेवा, आश्रम निर्माण श्रमदान, मंदिर निर्माण श्रमदान, सोशल मीडिया या ग्राम संपर्क में अपनी सुविधा के अनुसार निःस्वार्थ सेवा दे सकते हैं।',
              'Join according to your schedule across Annadan, Gaushala care, Janseva, Ashram/Temple shramdaan, social media awareness, or village outreach.'
            )}
          </p>

          <div className="bg-[#F4F1EA] border border-stone-200 rounded-xl p-4 text-xs text-stone-700 space-y-1.5">
            <div className="font-bold text-[#0A3B2C]">
              {getText(lang, 'डेटा गोपनीयता आश्वासन', 'Privacy Assurance')}
            </div>
            <p>
              {getText(
                lang,
                'आपका मोबाइल नंबर सार्वजनिक वेबसाइट पर कभी प्रकाशित नहीं किया जाता। यह केवल ट्रस्ट के अधिकृत अभियान समन्वय हेतु सुरक्षित रखा जाता है।',
                'Your mobile number is never displayed publicly and is accessible only to authorized Trust coordinators.'
              )}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-stone-700">
                {getText(lang, 'पूरा नाम *', 'Full Name *')}
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder={getText(lang, 'आपका नाम', 'Enter full name')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FCFBF8] text-sm text-stone-900 focus:outline-none focus:border-[#0A3B2C]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-stone-700">
                {getText(lang, 'ग्राम / नगर का नाम *', 'Village / Town *')}
              </span>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                required
                placeholder={getText(lang, 'जैसे: ग्राम गलगाँव, सनावद', 'e.g. Gram Galgaon, Sanawad')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FCFBF8] text-sm text-stone-900 focus:outline-none focus:border-[#0A3B2C]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-stone-700">
                {getText(lang, 'मोबाइल नंबर (10 अंक) *', 'Mobile Number (10 digits) *')}
              </span>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
                maxLength={12}
                placeholder="98XXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FCFBF8] text-sm text-stone-900 jsa-tabular focus:outline-none focus:border-[#0A3B2C]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-stone-700">
                {getText(lang, 'सेवा का क्षेत्र चुनें *', 'Preferred Service Area *')}
              </span>
              <select
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FCFBF8] text-sm text-stone-900 focus:outline-none focus:border-[#0A3B2C]"
              >
                {VOLUNTEER_SERVICE_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-stone-700">
              {getText(lang, 'उपलब्ध समय / दिन *', 'Available Time / Days *')}
            </span>
            <input
              type="text"
              value={availableTime}
              onChange={(e) => setAvailableTime(e.target.value)}
              required
              placeholder={getText(
                lang,
                'उदाहरण: प्रत्येक शनिवार सायं 5–8 बजे / प्रातःकाल 1 घंटा',
                'Example: Saturday evenings 5–8 PM / Daily 1 hour morning'
              )}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FCFBF8] text-sm text-stone-900 focus:outline-none focus:border-[#0A3B2C]"
            />
          </label>

          <label className="flex items-start gap-2.5 text-xs text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 rounded border-stone-400 text-[#0A3B2C] focus:ring-[#0A3B2C]"
            />
            <span>
              {getText(
                lang,
                'मैं पूर्णतः स्वेच्छा एवं निःस्वार्थ भाव से प्रभु श्रीराम जी ट्रस्ट के जनसेवा अभियान में सहयोग हेतु सहमत हूँ तथा समन्वय हेतु संपर्क करने की अनुमति देता/देती हूँ।',
                'I voluntarily consent to participate in the Janseva Abhiyan and allow Trust coordinators to contact me regarding seva schedules.'
              )}
            </span>
          </label>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
              {error}
            </div>
          )}

          {successInfo && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-950 space-y-1">
              <div className="flex items-center gap-2 font-bold text-[#0A3B2C]">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>{successInfo.message}</span>
              </div>
              <div className="font-mono text-xs">
                {getText(lang, 'पंजीकरण क्रमांक:', 'Registration Code:')}{' '}
                <strong>{successInfo.code}</strong>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0A3B2C] hover:bg-[#11513D] disabled:opacity-60 text-white text-sm font-bold cursor-pointer transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting
                ? getText(lang, 'पंजीकरण सहेजा जा रहा है...', 'Submitting...')
                : getText(lang, 'स्वयंसेवक आवेदन भेजें', 'Submit Volunteer Registration')}
            </span>
          </button>
        </form>
      </div>
    </section>
  );
};
