import React from 'react';
import { SacredArchIcon } from '../assets/JansevaEmblems';
import {
  JansevaDocumentRecord,
  JansevaExpenseRecord,
  JansevaGalleryItem,
  JansevaLang,
  JansevaMonthlyReport,
  JansevaProjectRecord,
} from '../data/jansevaTypes';
import { getText } from '../data/jansevaDictionary';
import { ProjectComplianceBlock } from './ProjectComplianceBlock';

interface TempleProjectSectionProps {
  project: JansevaProjectRecord | null;
  lang: JansevaLang;
  gallery: JansevaGalleryItem[];
  monthlyReports: JansevaMonthlyReport[];
  documents: JansevaDocumentRecord[];
  expenses: JansevaExpenseRecord[];
}

export const TempleProjectSection: React.FC<TempleProjectSectionProps> = ({
  project,
  lang,
  gallery,
  monthlyReports,
  documents,
  expenses,
}) => {
  if (!project) return null;

  const extraContent = (
    <div className="bg-[#F4F1EA] border border-stone-200 rounded-xl p-5 space-y-4">
      <h4 className="text-base font-bold text-[#0A3B2C]">
        {getText(
          lang,
          'प्रस्तावित वास्तुकला, श्रीराम सज्जा एवं परिसर सुविधाएँ',
          'Proposed Temple Architecture, Shri Ram Theme & Campus Facilities'
        )}
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            {getText(lang, 'वास्तुकला स्वरूप', 'Architecture Details')}
          </div>
          <p className="text-stone-700 leading-relaxed">
            {getText(lang, project.architectureDetailsHi, project.architectureDetailsEn)}
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            {getText(lang, 'प्रभु श्रीराम सज्जा', 'Shri Ram Theme Decor')}
          </div>
          <p className="text-stone-700 leading-relaxed">
            {getText(lang, project.decorDetailsHi, project.decorDetailsEn)}
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            {getText(lang, 'भक्त एवं परिसर सुविधाएँ', 'Campus Facilities')}
          </div>
          <p className="text-stone-700 leading-relaxed">
            {getText(lang, project.campusFacilitiesHi, project.campusFacilitiesEn)}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <section id="jsa-temple-project" className="scroll-mt-24 space-y-6">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-800">
          {getText(lang, 'परियोजना खंड 02 · पृथक लेखा', 'Project Wing 02 · Separate Ledger')}
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0A3B2C]">
          {getText(lang, 'प्रभु श्रीराम जी मंदिर निर्माण परियोजना', 'Prabhu Shri Ram Ji Temple Construction Project')}
        </h2>
        <p className="text-sm sm:text-base text-stone-600">
          {getText(
            lang,
            'प्रभु श्रीराम दरबार एवं आध्यात्मिक-सांस्कृतिक परिसर हेतु स्वतंत्र प्रोजेक्ट ID (PRJ-TEMPLE-01), पृथक लागत एवं पृथक रिपोर्टिंग।',
            'Independent temple construction wing (PRJ-TEMPLE-01) with separate costing, ledger, and compliance tracking.'
          )}
        </p>
      </div>

      <ProjectComplianceBlock
        project={project}
        lang={lang}
        gallery={gallery}
        monthlyReports={monthlyReports}
        documents={documents}
        expenses={expenses}
        icon={<SacredArchIcon className="w-5 h-5" />}
        accentLabelHi="मंदिर निर्माण खंड"
        accentLabelEn="Temple Wing"
        extraContent={extraContent}
      />
    </section>
  );
};
