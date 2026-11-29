import React from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  MapPin,
  ShieldCheck,
  Unlock,
  ExternalLink,
} from 'lucide-react';
import {
  CONSTRUCTION_STAGES,
  JansevaDocumentRecord,
  JansevaExpenseRecord,
  JansevaGalleryItem,
  JansevaLang,
  JansevaMonthlyReport,
  JansevaProjectRecord,
} from '../data/jansevaTypes';
import { STAGE_LABELS_EN, getText } from '../data/jansevaDictionary';

interface ProjectComplianceBlockProps {
  project: JansevaProjectRecord;
  lang: JansevaLang;
  gallery: JansevaGalleryItem[];
  monthlyReports: JansevaMonthlyReport[];
  documents: JansevaDocumentRecord[];
  expenses: JansevaExpenseRecord[];
  icon: React.ReactNode;
  accentLabelHi: string;
  accentLabelEn: string;
  extraContent?: React.ReactNode;
}

function formatINR(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export const ProjectComplianceBlock: React.FC<ProjectComplianceBlockProps> = ({
  project,
  lang,
  gallery,
  monthlyReports,
  documents,
  expenses,
  icon,
  accentLabelHi,
  accentLabelEn,
  extraContent,
}) => {
  const projectGallery = gallery.filter((g) => g.project_scope === project.projectId);
  const projectReports = monthlyReports.filter((r) => r.project_scope === project.projectId);
  const projectDocs = documents.filter((d) => d.project_scope === project.projectId);
  const projectExpenses = expenses.filter((e) => e.project_scope === project.projectId);

  const activeStageIndex = Math.max(
    0,
    CONSTRUCTION_STAGES.findIndex((s) => s === project.constructionStage)
  );

  const prerequisites = [
    {
      key: 'legal',
      ok: project.legalVerified,
      hi: 'कानूनी एवं ट्रस्ट स्वीकृति सत्यापन',
      en: 'Legal & Trust Authorization',
    },
    {
      key: 'land',
      ok: project.landVerified,
      hi: 'भूमि स्वामित्व / अनुबंध सत्यापन',
      en: 'Land Ownership / Agreement Verification',
    },
    {
      key: 'bank',
      ok: project.bankVerified,
      hi: 'पृथक बैंक खाता मैपिंग सत्यापन',
      en: 'Separate Bank Account Verification',
    },
    {
      key: 'accounting',
      ok: project.accountingVerified,
      hi: 'प्रथक लेखा एवं ऑडिट प्रणाली तैयार',
      en: 'Separate Accounting & Audit Readiness',
    },
  ];

  return (
    <article className="jsa-card p-6 sm:p-8 lg:p-10 space-y-8 shadow-sm">
      {/* Project Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 border-b border-stone-200 pb-6">
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider text-amber-800">
            <span className="inline-flex items-center gap-1.5 text-[#0A3B2C]">
              {icon}
              <span>{getText(lang, accentLabelHi, accentLabelEn)}</span>
            </span>
            <span aria-hidden="true" className="text-stone-300">|</span>
            <span className="font-mono text-stone-700">Project ID: {project.projectId}</span>
            <span aria-hidden="true" className="text-stone-300">|</span>
            <span className="text-[#0A3B2C]">
              {lang === 'en'
                ? STAGE_LABELS_EN[project.constructionStage] || project.constructionStage
                : project.constructionStage}
            </span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-bold text-[#0A3B2C] leading-tight">
            {getText(lang, project.titleHi, project.titleEn)}
          </h3>
          <p className="text-base text-stone-700 leading-relaxed">
            {getText(lang, project.purposeHi, project.purposeEn)}
          </p>
          <p className="text-sm text-stone-600 leading-relaxed">
            {getText(lang, project.overviewHi, project.overviewEn)}
          </p>
        </div>

        <div className="shrink-0 bg-[#F4F1EA] border border-stone-200 rounded-xl p-4 sm:min-w-[260px] space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            {getText(lang, 'वर्तमान प्रोजेक्ट स्थिति', 'Current Project Stage')}
          </div>
          <div className="text-lg font-bold text-[#0A3B2C]">
            {lang === 'en'
              ? STAGE_LABELS_EN[project.constructionStage] || project.constructionStage
              : project.constructionStage}
          </div>
          <p className="text-xs text-stone-600 leading-relaxed">
            {getText(lang, project.stageStatusNoteHi, project.stageStatusNoteEn)}
          </p>
        </div>
      </div>

      {/* Purposes & Land / Blueprint Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#FCFBF8] border border-stone-200 rounded-xl p-5 space-y-4">
          <h4 className="text-base font-bold text-[#0A3B2C]">
            {getText(lang, 'प्रमुख सेवा एवं निर्माण उद्देश्य', 'Core Project Purposes')}
          </h4>
          {project.purposes.length > 0 ? (
            <ul className="space-y-2.5">
              {project.purposes.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-stone-700">
                  <CheckCircle2 className="w-4 h-4 text-[#0A3B2C] shrink-0 mt-0.5" />
                  <span>{getText(lang, item.hi, item.en)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-stone-500">
              {getText(lang, 'उद्देश्य विवरण अद्यतन किया जा रहा है।', 'Purpose details are being updated.')}
            </p>
          )}
        </div>

        <div className="lg:col-span-6 bg-[#FCFBF8] border border-stone-200 rounded-xl p-5 space-y-4">
          <h4 className="text-base font-bold text-[#0A3B2C] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-700" />
            <span>
              {getText(lang, 'प्रस्तावित स्थान, भूमि स्थिति एवं ब्लूप्रिंट', 'Proposed Location, Land & Blueprint')}
            </span>
          </h4>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                {getText(lang, 'प्रस्तावित क्षेत्र', 'Proposed Location')}
              </dt>
              <dd className="text-stone-800 mt-0.5">
                {getText(lang, project.proposedLocationHi, project.proposedLocationEn)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                {getText(lang, 'भूमि एवं स्वामित्व स्थिति', 'Land & Ownership Status')}
              </dt>
              <dd className="text-stone-800 mt-0.5">
                {getText(lang, project.landStatusHi, project.landStatusEn)}
              </dd>
              <dd className="text-xs text-stone-600 mt-1">
                {getText(lang, project.ownershipDetailsHi, project.ownershipDetailsEn)}
              </dd>
              <dd className="text-xs font-medium mt-1 text-amber-800">
                {project.landVerified
                  ? getText(lang, '✓ भूमि अभिलेख सत्यापित', '✓ Land record verified by Trust Admin')
                  : getText(
                      lang,
                      'असत्यापित / प्रक्रियाधीन — बिना सत्यापन कोई भूमि दावा प्रकाशित नहीं किया जाता।',
                      'Pending Verification — No unverified land ownership claims are published.'
                    )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                {getText(lang, 'प्रोजेक्ट ब्लूप्रिंट / मानचित्र', 'Project Blueprint / Plan')}
              </dt>
              <dd className="mt-1">
                {project.blueprintVerified && project.blueprintUrl ? (
                  <a
                    href={project.blueprintUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A3B2C] underline underline-offset-4 hover:text-amber-800"
                  >
                    <span>{getText(lang, 'सत्यापित ब्लूप्रिंट देखें', 'View Verified Blueprint')}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-stone-600">
                    {getText(
                      lang,
                      'सत्यापित ब्लूप्रिंट अपलोड होने के बाद ही यहाँ उपलब्ध होगा (कोई काल्पनिक नक्शा नहीं)।',
                      'Published only after verified architectural blueprint upload (no placeholder maps).'
                    )}
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Optional Project-Specific Extra Details (e.g., Temple Architecture/Decor/Facilities) */}
      {extraContent}

      {/* 6-Stage Construction Progress Tracker */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-base font-bold text-[#0A3B2C]">
            {getText(lang, 'निर्माण प्रगति चरण (6-चरणीय ट्रैकर)', 'Construction Progress (6-Stage Tracker)')}
          </h4>
          <span className="text-xs text-stone-500">
            {getText(lang, 'अंतिम अद्यतन:', 'Last updated:')}{' '}
            {project.updatedAt ? project.updatedAt.slice(0, 10) : '—'}
          </span>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          {CONSTRUCTION_STAGES.map((stage, idx) => {
            const isCompleted = idx < activeStageIndex;
            const isCurrent = idx === activeStageIndex;
            return (
              <li
                key={stage}
                className={`rounded-xl border p-3 text-xs transition-colors ${
                  isCurrent
                    ? 'bg-[#0A3B2C] text-white border-[#0A3B2C]'
                    : isCompleted
                    ? 'bg-emerald-50 text-[#0A3B2C] border-emerald-200'
                    : 'bg-[#FCFBF8] text-stone-600 border-stone-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-semibold mb-1">
                  <span>0{idx + 1}</span>
                  {isCurrent ? (
                    <Clock className="w-3.5 h-3.5 text-amber-300" />
                  ) : isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  ) : null}
                </div>
                <div className="font-semibold leading-snug">
                  {lang === 'en' ? STAGE_LABELS_EN[stage] || stage : stage}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Separate Financial Ledger Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-base font-bold text-[#0A3B2C]">
            {getText(
              lang,
              `पृथक वित्तीय लेखा (${project.projectId})`,
              `Independent Financial Ledger (${project.projectId})`
            )}
          </h4>
          <span className="text-xs text-stone-600">
            {getText(
              lang,
              'केवल सत्यापित अभिलेखों की गणना — अन्य किसी प्रोजेक्ट से राशि मिश्रित नहीं।',
              'Verified entries only — strictly isolated from other project accounts.'
            )}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 jsa-tabular">
          <div className="bg-[#FCFBF8] border border-stone-200 rounded-xl p-4">
            <div className="text-xs text-stone-500">
              {getText(lang, 'अनुमानित लागत', 'Estimated Cost')}
            </div>
            <div className="text-lg font-bold text-stone-900 mt-1">
              {project.estimatedCost > 0
                ? formatINR(project.estimatedCost)
                : getText(lang, 'लंबित (₹0)', 'Pending (₹0)')}
            </div>
          </div>

          <div className="bg-[#FCFBF8] border border-stone-200 rounded-xl p-4">
            <div className="text-xs text-stone-500">
              {getText(lang, 'प्राप्त सहयोग', 'Received Amount')}
            </div>
            <div className="text-lg font-bold text-[#0A3B2C] mt-1">
              {formatINR(project.receivedAmount)}
            </div>
          </div>

          <div className="bg-[#FCFBF8] border border-stone-200 rounded-xl p-4">
            <div className="text-xs text-stone-500">
              {getText(lang, 'कुल खर्च राशि', 'Total Spent')}
            </div>
            <div className="text-lg font-bold text-amber-800 mt-1">
              {formatINR(project.spentAmount)}
            </div>
          </div>

          <div className="bg-[#FCFBF8] border border-stone-200 rounded-xl p-4">
            <div className="text-xs text-stone-500">
              {getText(lang, 'शेष उपलब्ध राशि', 'Available Balance')}
            </div>
            <div className="text-lg font-bold text-[#0A3B2C] mt-1">
              {formatINR(project.ledger.currentBalance)}
            </div>
          </div>

          <div className="bg-[#FCFBF8] border border-stone-200 rounded-xl p-4 col-span-2 lg:col-span-1">
            <div className="text-xs text-stone-500">
              {getText(lang, 'शेष अनुमानित आवश्यकता', 'Remaining Estimate')}
            </div>
            <div className="text-lg font-bold text-stone-800 mt-1">
              {project.estimatedCost > 0
                ? formatINR(project.remainingEstimatedAmount)
                : getText(lang, 'लागत तय होने पर', 'Upon Costing')}
            </div>
          </div>
        </div>

        {/* Material / Labor / Service Breakdown */}
        <div className="bg-[#F4F1EA] border border-stone-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-stone-700 jsa-tabular">
          <span>
            <strong>{getText(lang, 'सामग्री खर्च:', 'Material:') }</strong>{' '}
            {formatINR(project.ledger.materialSpent)}
          </span>
          <span>
            <strong>{getText(lang, 'श्रम / कारीगर:', 'Labor:')}</strong>{' '}
            {formatINR(project.ledger.laborSpent)}
          </span>
          <span>
            <strong>{getText(lang, 'सेवा कार्य:', 'Services:')}</strong>{' '}
            {formatINR(project.ledger.serviceSpent)}
          </span>
          <span>
            <strong>{getText(lang, 'अन्य व्यय:', 'Other:')}</strong>{' '}
            {formatINR(project.ledger.otherSpent)}
          </span>
        </div>

        {projectExpenses.length > 0 && (
          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-left text-xs jsa-tabular">
              <thead className="bg-[#F4F1EA] text-stone-700">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">{getText(lang, 'वाउचर', 'Voucher')}</th>
                  <th className="py-2.5 px-3 font-semibold">{getText(lang, 'दिनांक', 'Date')}</th>
                  <th className="py-2.5 px-3 font-semibold">{getText(lang, 'विवरण', 'Description')}</th>
                  <th className="py-2.5 px-3 font-semibold">{getText(lang, 'बिल संदर्भ', 'Bill Ref')}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{getText(lang, 'राशि', 'Amount')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 bg-white">
                {projectExpenses.slice(0, 6).map((exp) => (
                  <tr key={exp.id}>
                    <td className="py-2.5 px-3 font-mono text-stone-700">{exp.voucher_no}</td>
                    <td className="py-2.5 px-3 text-stone-600">{exp.expense_date}</td>
                    <td className="py-2.5 px-3 text-stone-800">
                      {getText(lang, exp.description_hi, exp.description_en)}
                    </td>
                    <td className="py-2.5 px-3 text-stone-600">{exp.bill_ref || '—'}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-stone-900">
                      {formatINR(exp.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Verified Project Photos / Videos & Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-[#0A3B2C]">
            {getText(lang, 'प्रोजेक्ट सत्यापित फोटो एवं वीडियो', 'Verified Project Photos & Videos')}
          </h4>
          {projectGallery.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {projectGallery.slice(0, 4).map((media) => (
                <div
                  key={media.id}
                  className="border border-stone-200 rounded-xl overflow-hidden bg-white"
                >
                  {media.media_type === 'video' ? (
                    <a
                      href={media.media_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block p-4 bg-stone-900 text-amber-200 text-xs font-semibold hover:bg-stone-800"
                    >
                      ▶ {getText(lang, media.title_hi, media.title_en)}
                    </a>
                  ) : (
                    <img
                      src={media.media_url}
                      alt={getText(lang, media.title_hi, media.title_en)}
                      className="w-full h-32 object-cover"
                      loading="lazy"
                    />
                  )}
                  <div className="p-2.5 text-xs text-stone-700">
                    <div className="font-semibold line-clamp-1">
                      {getText(lang, media.title_hi, media.title_en)}
                    </div>
                    <div className="text-stone-500 mt-0.5">{media.captured_date}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#FCFBF8] border border-dashed border-stone-300 rounded-xl p-4 text-xs text-stone-600">
              {getText(
                lang,
                'अभी कोई सत्यापित निर्माण फोटो या वीडियो अपलोड नहीं है। केवल वास्तविक कार्य प्रारंभ होने पर ही सत्यापित मीडिया जोड़ा जाएगा।',
                'No verified construction photos or videos uploaded yet. Only real, verified field media will appear here.'
              )}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-bold text-[#0A3B2C]">
            {getText(lang, 'मासिक रिपोर्ट एवं सत्यापित दस्तावेज़', 'Monthly Reports & Verified Bills')}
          </h4>
          {projectReports.length === 0 && projectDocs.length === 0 ? (
            <div className="bg-[#FCFBF8] border border-dashed border-stone-300 rounded-xl p-4 text-xs text-stone-600">
              {getText(
                lang,
                'इस प्रोजेक्ट के लिए अभी कोई मासिक रिपोर्ट या बिल दस्तावेज़ प्रकाशित नहीं हुआ है।',
                'No monthly reports or verified documents published for this project yet.'
              )}
            </div>
          ) : (
            <ul className="space-y-2">
              {projectReports.map((rep) => (
                <li
                  key={`rep-${rep.id}`}
                  className="bg-[#FCFBF8] border border-stone-200 rounded-xl p-3 text-xs flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-[#0A3B2C]">
                      [{rep.report_month}] {getText(lang, rep.title_hi, rep.title_en)}
                    </div>
                    <p className="text-stone-600 mt-0.5">
                      {getText(lang, rep.summary_hi, rep.summary_en)}
                    </p>
                  </div>
                  {rep.report_url && (
                    <a
                      href={rep.report_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 font-semibold text-amber-800 underline"
                    >
                      PDF
                    </a>
                  )}
                </li>
              ))}
              {projectDocs.map((doc) => (
                <li
                  key={`doc-${doc.id}`}
                  className="bg-[#FCFBF8] border border-stone-200 rounded-xl p-3 text-xs flex items-center justify-between gap-3"
                >
                  <span className="flex items-center gap-2 text-stone-800">
                    <FileText className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>
                      {getText(lang, doc.title_hi, doc.title_en)}
                      {doc.reference_no ? ` (${doc.reference_no})` : ''}
                    </span>
                  </span>
                  {doc.doc_url && (
                    <a
                      href={doc.doc_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 font-semibold text-[#0A3B2C] underline"
                    >
                      {getText(lang, 'देखें', 'View')}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Compliance-Gated Voluntary Support Box */}
      <div
        className={`rounded-xl border p-5 space-y-4 ${
          project.voluntarySupportEnabled
            ? 'bg-emerald-50/70 border-emerald-200'
            : 'bg-[#F4F1EA] border-stone-300'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-[#0A3B2C]">
            {project.voluntarySupportEnabled ? (
              <Unlock className="w-4 h-4 text-emerald-700" />
            ) : (
              <Lock className="w-4 h-4 text-amber-800" />
            )}
            <span>
              {project.voluntarySupportEnabled
                ? getText(
                    lang,
                    'स्वैच्छिक सहयोग जानकारी (सभी 4 अनुपालन शर्तें सत्यापित)',
                    'Voluntary Support Details (All 4 Compliance Prerequisites Verified)'
                  )
                : getText(
                    lang,
                    'स्वैच्छिक सहयोग संग्रह अभी निष्क्रिय है (अनुपालन लॉक सक्रिय)',
                    'Voluntary Financial Support Locked Pending Compliance Verification'
                  )}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700">
            <ShieldCheck className="w-4 h-4 text-[#0A3B2C]" />
            <span>{project.projectId}</span>
          </span>
        </div>

        {/* 4 Prerequisites Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {prerequisites.map((pre) => (
            <div
              key={pre.key}
              className={`rounded-lg border px-3 py-2 flex items-center gap-2 ${
                pre.ok
                  ? 'bg-white border-emerald-200 text-emerald-900'
                  : 'bg-white/80 border-stone-200 text-stone-600'
              }`}
            >
              {pre.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-amber-700 shrink-0" />
              )}
              <span>{getText(lang, pre.hi, pre.en)}</span>
            </div>
          ))}
        </div>

        <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
          {project.voluntarySupportEnabled
            ? getText(lang, project.supportInfoHi, project.supportInfoEn)
            : getText(
                lang,
                'यह परियोजना अभी योजना/प्रारंभिक सत्यापन चरण में है। जब तक कानूनी, भूमि, पृथक बैंक एवं पृथक लेखा सत्यापन पूर्ण नहीं होते, इस प्रोजेक्ट के लिए कोई वित्तीय संग्रह या पेमेंट गेटवे सक्रिय नहीं किया जाएगा।',
                'This project is currently in planning/verification stage. Financial contribution workflows remain disabled until legal, land, separate bank, and separate accounting verifications are completed.'
              )}
        </p>

        {/* Mandatory Compliance Safeguards */}
        <div className="border-t border-stone-300/70 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-stone-600">
          <div>
            • {getText(lang, 'कोई न्यूनतम राशि बाध्यता नहीं (पूर्णतः स्वैच्छिक)', 'No fixed minimum donation amount')}
          </div>
          <div>
            • {getText(lang, 'कोई लकी ड्रॉ, कूपन, इनाम या लॉटरी नहीं', 'No lucky draw, coupons, prizes, or rewards')}
          </div>
          <div>
            •{' '}
            {getText(
              lang,
              'कोई नया पेमेंट गेटवे, QR या बैंक खाता स्वतः निर्मित नहीं',
              'No auto-created payment gateways, QR codes, or bank accounts'
            )}
          </div>
          <div>
            •{' '}
            {getText(
              lang,
              '80G स्वीकृति से पूर्व कोई कर-छूट दावा नहीं',
              'No 80G tax-exemption claim prior to official approval'
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
