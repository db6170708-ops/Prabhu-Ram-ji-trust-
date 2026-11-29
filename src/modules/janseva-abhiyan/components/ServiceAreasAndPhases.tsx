import React, { useState } from 'react';
import { ArrowUpRight, Calendar } from 'lucide-react';
import { JansevaActivityRecord, JansevaLang } from '../data/jansevaTypes';
import { CAMPAIGN_PHASES, CORE_SERVICE_AREAS, getText } from '../data/jansevaDictionary';

interface ServiceAreasAndPhasesProps {
  lang: JansevaLang;
  activities: JansevaActivityRecord[];
}

export const ServiceAreasAndPhases: React.FC<ServiceAreasAndPhasesProps> = ({
  lang,
  activities,
}) => {
  const [selectedPhase, setSelectedPhase] = useState<0 | 1 | 2 | 3>(0);

  const visibleActivities =
    selectedPhase === 0
      ? activities
      : activities.filter((act) => act.phase_number === selectedPhase);

  return (
    <div className="space-y-16">
      {/* 7 Core Service Areas */}
      <section id="jsa-services" className="scroll-mt-24 space-y-6">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-800">
            {getText(lang, '7 प्रमुख सेवा प्रकल्प', '7 Core Service Areas')}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0A3B2C]">
            {getText(lang, 'जनसेवा एवं दीर्घकालिक निर्माण प्रकल्प', 'Community Seva & Long-Term Projects')}
          </h2>
          <p className="text-sm sm:text-base text-stone-600">
            {getText(
              lang,
              'अभियान के प्रत्येक सेवा क्षेत्र में ग्रामीण सहभागिता, स्थानीय समन्वय और सत्यापित अभिलेखों के साथ कार्य किया जाता है।',
              'Each service area operates with local village coordination and verified field documentation.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CORE_SERVICE_AREAS.map((area) => (
            <a
              key={area.id}
              href={area.targetAnchor}
              className="jsa-card jsa-transition p-6 flex flex-col justify-between gap-4 hover:border-[#0A3B2C] hover:-translate-y-0.5 group"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-amber-800">
                  <span>{area.number}</span>
                  <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-[#0A3B2C] transition-colors" />
                </div>
                <h3 className="text-lg font-bold text-[#0A3B2C]">
                  {getText(lang, area.titleHi, area.titleEn)}
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  {getText(lang, area.descHi, area.descEn)}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#0A3B2C] underline underline-offset-4">
                {getText(lang, 'संबंधित अनुभाग देखें', 'Go to section')}
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* 3 Campaign Phases (90 Days) */}
      <section id="jsa-phases" className="scroll-mt-24 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-800">
              {getText(lang, '90-दिवसीय कार्ययोजना', '90-Day Phased Roadmap')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0A3B2C]">
              {getText(lang, 'अभियान के 3 चरण (30-30 दिवस)', '3 Campaign Phases (30 Days Each)')}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => setSelectedPhase(0)}
              className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                selectedPhase === 0
                  ? 'bg-[#0A3B2C] text-white border-[#0A3B2C]'
                  : 'bg-white text-stone-700 border-stone-300'
              }`}
            >
              {getText(lang, 'सभी चरण', 'All Phases')}
            </button>
            {[1, 2, 3].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPhase(p as 1 | 2 | 3)}
                className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                  selectedPhase === p
                    ? 'bg-[#0A3B2C] text-white border-[#0A3B2C]'
                    : 'bg-white text-stone-700 border-stone-300'
                }`}
              >
                {getText(lang, `चरण ${p}`, `Phase ${p}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {CAMPAIGN_PHASES.map((phase) => (
            <div
              key={phase.phase}
              className={`jsa-card p-6 space-y-3 ${
                selectedPhase === phase.phase ? 'ring-2 ring-[#0A3B2C]' : ''
              }`}
            >
              <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
                {getText(lang, phase.daysLabelHi, phase.daysLabelEn)}
              </div>
              <h3 className="text-lg font-bold text-[#0A3B2C]">
                {getText(lang, phase.titleHi, phase.titleEn)}
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                {getText(lang, phase.focusHi, phase.focusEn)}
              </p>
            </div>
          ))}
        </div>

        {/* Verified Field Activities */}
        <div className="jsa-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0A3B2C] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-700" />
              <span>
                {getText(lang, 'सत्यापित मैदानी सेवा गतिविधियाँ', 'Verified Field Service Activities')}
              </span>
            </h3>
            <span className="text-xs text-stone-500 jsa-tabular">
              {visibleActivities.length} {getText(lang, 'अभिलेख', 'entries')}
            </span>
          </div>

          {visibleActivities.length === 0 ? (
            <p className="text-sm text-stone-600 bg-[#FCFBF8] border border-dashed border-stone-300 rounded-xl p-4">
              {getText(
                lang,
                'अभी इस चरण में कोई सत्यापित सेवा गतिविधि दर्ज नहीं की गई है। कार्य पूर्ण होने पर विवरण यहाँ प्रकाशित होगा।',
                'No verified field activities recorded for this phase yet. Verified updates appear here once logged by the campaign admin.'
              )}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleActivities.map((act) => (
                <div
                  key={act.id}
                  className="bg-[#FCFBF8] border border-stone-200 rounded-xl p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                    <span className="font-semibold text-amber-800">
                      {getText(lang, `चरण ${act.phase_number}`, `Phase ${act.phase_number}`)} ·{' '}
                      {act.service_area}
                    </span>
                    <span className="jsa-tabular">{act.activity_date}</span>
                  </div>
                  <h4 className="text-sm font-bold text-[#0A3B2C]">
                    {getText(lang, act.title_hi, act.title_en)}
                  </h4>
                  <p className="text-xs text-stone-700 leading-relaxed">
                    {getText(lang, act.summary_hi, act.summary_en)}
                  </p>
                  <div className="text-xs text-stone-500 pt-1">
                    {getText(lang, 'ग्राम:', 'Village:')} {act.village_name}
                    {act.beneficiaries_note ? ` · ${act.beneficiaries_note}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
