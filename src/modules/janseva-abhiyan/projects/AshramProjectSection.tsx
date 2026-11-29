import React from 'react';
import { AshramShelterIcon } from '../assets/JansevaEmblems';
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

interface AshramProjectSectionProps {
  project: JansevaProjectRecord | null;
  lang: JansevaLang;
  gallery: JansevaGalleryItem[];
  monthlyReports: JansevaMonthlyReport[];
  documents: JansevaDocumentRecord[];
  expenses: JansevaExpenseRecord[];
}

export const AshramProjectSection: React.FC<AshramProjectSectionProps> = ({
  project,
  lang,
  gallery,
  monthlyReports,
  documents,
  expenses,
}) => {
  if (!project) return null;

  return (
    <section id="jsa-ashram-project" className="scroll-mt-24 space-y-6">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-800">
          {getText(lang, 'परियोजना खंड 01 · पृथक लेखा', 'Project Wing 01 · Separate Ledger')}
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0A3B2C]">
          {getText(lang, 'आश्रम निर्माण परियोजना', 'Ashram Construction Project')}
        </h2>
        <p className="text-sm sm:text-base text-stone-600">
          {getText(
            lang,
            'संतों, यात्रियों एवं निराश्रितों के आश्रय तथा जनसेवा कार्यों के लिए समर्पित स्वतंत्र प्रोजेक्ट।',
            'Dedicated independent project for pilgrim shelter, saint accommodation, and year-round seva operations.'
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
        icon={<AshramShelterIcon className="w-5 h-5" />}
        accentLabelHi="आश्रम निर्माण खंड"
        accentLabelEn="Ashram Wing"
      />
    </section>
  );
};
