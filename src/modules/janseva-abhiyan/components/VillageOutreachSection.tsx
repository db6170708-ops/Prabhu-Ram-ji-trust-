import React from 'react';
import { MapPin } from 'lucide-react';
import { JansevaLang, JansevaVillageRecord } from '../data/jansevaTypes';
import { getText } from '../data/jansevaDictionary';

interface VillageOutreachSectionProps {
  lang: JansevaLang;
  villages: JansevaVillageRecord[];
}

export const VillageOutreachSection: React.FC<VillageOutreachSectionProps> = ({
  lang,
  villages,
}) => {
  return (
    <section id="jsa-villages" className="scroll-mt-24 space-y-6">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-800">
          {getText(lang, 'ग्राम जनसंपर्क निर्देशिका', 'Village Outreach Directory')}
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0A3B2C]">
          {getText(lang, 'ग्राम संपर्क एवं सेवा नेटवर्क', 'Village Outreach & Seva Network')}
        </h2>
        <p className="text-sm sm:text-base text-stone-600">
          {getText(
            lang,
            'ग्राम स्तर पर समन्वय करने वाले सत्यापित ग्राम प्रतिनिधियों, संपर्क स्थिति और सेवा गतिविधियों का सार्वजनिक विवरण।',
            'Verified village-level coordination directory showing village representatives, contact status, and active seva tasks.'
          )}
        </p>
      </div>

      {villages.length === 0 ? (
        <div className="jsa-card p-6 text-sm text-stone-600">
          {getText(
            lang,
            'अभी कोई सत्यापित ग्राम अभिलेख सूचीबद्ध नहीं है। एडमिन द्वारा सत्यापित ग्राम जोड़ने पर यहाँ दिखाई देंगे।',
            'No verified village outreach records listed yet.'
          )}
        </div>
      ) : (
        <div className="jsa-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F1EA] text-stone-700 text-xs uppercase tracking-wide">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">{getText(lang, 'ग्राम का नाम', 'Village Name')}</th>
                  <th className="py-3.5 px-4 font-semibold">{getText(lang, 'ग्राम प्रतिनिधि', 'Representative')}</th>
                  <th className="py-3.5 px-4 font-semibold">{getText(lang, 'संपर्क स्थिति', 'Contact Status')}</th>
                  <th className="py-3.5 px-4 font-semibold">{getText(lang, 'सेवा गतिविधियाँ', 'Service Activities')}</th>
                  <th className="py-3.5 px-4 font-semibold text-right">{getText(lang, 'स्वयंसेवक', 'Volunteers')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 bg-white">
                {villages.map((v) => (
                  <tr key={v.id} className="hover:bg-[#FCFBF8]">
                    <td className="py-3.5 px-4 font-bold text-[#0A3B2C] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>{v.village_name}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-stone-800">
                      <div className="font-semibold">{v.representative_name}</div>
                      {v.representative_role && (
                        <div className="text-xs text-stone-500">{v.representative_role}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold text-amber-900">
                      {v.contact_status}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-stone-700 max-w-md">
                      {v.service_activities}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#0A3B2C] jsa-tabular">
                      {v.volunteer_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
