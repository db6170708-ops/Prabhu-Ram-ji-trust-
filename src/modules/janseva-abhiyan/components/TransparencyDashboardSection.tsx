import React from 'react';
import { FileCheck2, Shield } from 'lucide-react';
import {
  JansevaDocumentRecord,
  JansevaExpenseRecord,
  JansevaLang,
  JansevaMonthlyReport,
  JansevaProjectRecord,
  JansevaPublicDonationRecord,
  JansevaTransparencyTotals,
  ProjectLedgerSummary,
} from '../data/jansevaTypes';
import { STAGE_LABELS_EN, getText } from '../data/jansevaDictionary';

interface TransparencyDashboardSectionProps {
  lang: JansevaLang;
  transparency: JansevaTransparencyTotals;
  generalLedger: ProjectLedgerSummary;
  ashramProject: JansevaProjectRecord | null;
  templeProject: JansevaProjectRecord | null;
  monthlyReports: JansevaMonthlyReport[];
  documents: JansevaDocumentRecord[];
  verifiedExpenses: JansevaExpenseRecord[];
  verifiedDonations: JansevaPublicDonationRecord[];
}

function formatINR(value: number): string {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

export const TransparencyDashboardSection: React.FC<TransparencyDashboardSectionProps> = ({
  lang,
  transparency,
  generalLedger,
  ashramProject,
  templeProject,
  monthlyReports,
  documents,
  verifiedExpenses,
  verifiedDonations,
}) => {
  const scopeRows = [
    {
      scope: 'GEN-JANSEVA',
      labelHi: 'सामान्य जनसेवा एवं भंडारा/गौसेवा',
      labelEn: 'General Janseva, Annadan & Gaushala',
      received: generalLedger.receivedAmount,
      spent: generalLedger.spentAmount,
      balance: generalLedger.currentBalance,
      stage: getText(lang, 'नियमित सेवा सक्रिय', 'Ongoing Seva Active'),
    },
    {
      scope: 'PRJ-ASHRAM-01',
      labelHi: 'आश्रम निर्माण परियोजना',
      labelEn: 'Ashram Construction Project',
      received: transparency.ashramReceived,
      spent: transparency.ashramSpent,
      balance: ashramProject?.ledger.currentBalance ?? 0,
      stage: ashramProject
        ? lang === 'en'
          ? STAGE_LABELS_EN[ashramProject.constructionStage] || ashramProject.constructionStage
          : ashramProject.constructionStage
        : '—',
    },
    {
      scope: 'PRJ-TEMPLE-01',
      labelHi: 'मंदिर निर्माण परियोजना',
      labelEn: 'Temple Construction Project',
      received: transparency.templeReceived,
      spent: transparency.templeSpent,
      balance: templeProject?.ledger.currentBalance ?? 0,
      stage: templeProject
        ? lang === 'en'
          ? STAGE_LABELS_EN[templeProject.constructionStage] || templeProject.constructionStage
          : templeProject.constructionStage
        : '—',
    },
  ];

  return (
    <section id="jsa-transparency" className="scroll-mt-24 space-y-6">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-800">
          {getText(lang, 'सार्वजनिक वित्तीय पारदर्शिता', 'Public Financial Transparency')}
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0A3B2C]">
          {getText(
            lang,
            'पृथक प्रोजेक्ट-वार पारदर्शिता डैशबोर्ड',
            'Separate Project-Wise Transparency Dashboard'
          )}
        </h2>
        <p className="text-sm sm:text-base text-stone-600">
          {getText(
            lang,
            'प्रत्येक परियोजना का आय-व्यय खाता पूर्णतः पृथक है। बिना दानकर्ता की स्पष्ट लिखित सहमति एवं औपचारिक स्वीकृति के एक परियोजना की राशि दूसरे में अंतरित नहीं की जा सकती।',
            'Each project maintains a strictly isolated financial ledger. Cross-project transfers are blocked on the server without explicit donor consent and formal authorization.'
          )}
        </p>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 jsa-tabular">
        <div className="jsa-card p-5 space-y-1">
          <div className="text-xs font-semibold text-stone-500">
            {getText(lang, 'कुल सत्यापित स्वैच्छिक सहयोग', 'Total Verified Contributions')}
          </div>
          <div className="text-2xl font-bold text-[#0A3B2C]">
            {formatINR(transparency.totalVoluntaryContributionsReceived)}
          </div>
        </div>

        <div className="jsa-card p-5 space-y-1">
          <div className="text-xs font-semibold text-stone-500">
            {getText(lang, 'कुल सत्यापित सेवा/निर्माण व्यय', 'Total Verified Expenditure')}
          </div>
          <div className="text-2xl font-bold text-amber-800">
            {formatINR(transparency.totalServiceAndProjectExpenditure)}
          </div>
        </div>

        <div className="jsa-card p-5 space-y-1">
          <div className="text-xs font-semibold text-stone-500">
            {getText(lang, 'आश्रम (प्राप्त / व्यय)', 'Ashram (Received / Spent)')}
          </div>
          <div className="text-lg font-bold text-[#0A3B2C]">
            {formatINR(transparency.ashramReceived)} /{' '}
            <span className="text-amber-800">{formatINR(transparency.ashramSpent)}</span>
          </div>
        </div>

        <div className="jsa-card p-5 space-y-1">
          <div className="text-xs font-semibold text-stone-500">
            {getText(lang, 'मंदिर (प्राप्त / व्यय)', 'Temple (Received / Spent)')}
          </div>
          <div className="text-lg font-bold text-[#0A3B2C]">
            {formatINR(transparency.templeReceived)} /{' '}
            <span className="text-amber-800">{formatINR(transparency.templeSpent)}</span>
          </div>
        </div>
      </div>

      {/* Project-wise Breakdown Table */}
      <div className="jsa-card overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F4F1EA] border-b border-stone-200 flex items-center justify-between">
          <span className="text-sm font-bold text-[#0A3B2C] flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-700" />
            <span>
              {getText(lang, 'प्रोजेक्ट-वार पृथक खाता तुलना', 'Project-Wise Isolated Ledger Breakdown')}
            </span>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm jsa-tabular">
            <thead className="bg-[#FCFBF8] text-stone-600 text-xs uppercase border-b border-stone-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Project ID</th>
                <th className="py-3 px-4 font-semibold">{getText(lang, 'परियोजना / प्रभाग', 'Project / Wing')}</th>
                <th className="py-3 px-4 font-semibold">{getText(lang, 'स्थिति', 'Status')}</th>
                <th className="py-3 px-4 font-semibold text-right">{getText(lang, 'प्राप्त सहयोग', 'Received')}</th>
                <th className="py-3 px-4 font-semibold text-right">{getText(lang, 'कुल व्यय', 'Spent')}</th>
                <th className="py-3 px-4 font-semibold text-right">{getText(lang, 'शेष राशि', 'Balance')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 bg-white">
              {scopeRows.map((row) => (
                <tr key={row.scope}>
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-stone-700">
                    {row.scope}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#0A3B2C]">
                    {getText(lang, row.labelHi, row.labelEn)}
                  </td>
                  <td className="py-3 px-4 text-xs text-stone-700">{row.stage}</td>
                  <td className="py-3 px-4 text-right font-semibold text-[#0A3B2C]">
                    {formatINR(row.received)}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-amber-800">
                    {formatINR(row.spent)}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-stone-900">
                    {formatINR(row.balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verified Receipts, Expenses, Monthly Reports & Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="jsa-card p-5 space-y-3">
          <h3 className="text-base font-bold text-[#0A3B2C]">
            {getText(lang, 'सत्यापित सहयोग रसीदें (गोपनीयता-सुरक्षित)', 'Verified Contribution Receipts')}
          </h3>
          {verifiedDonations.length === 0 ? (
            <p className="text-xs text-stone-600 bg-[#FCFBF8] border border-dashed border-stone-300 rounded-xl p-4">
              {getText(
                lang,
                'अभी कोई सत्यापित सहयोग रसीद दर्ज नहीं हुई है।',
                'No verified contribution receipts recorded yet.'
              )}
            </p>
          ) : (
            <div className="overflow-x-auto border border-stone-200 rounded-xl">
              <table className="w-full text-left text-xs jsa-tabular">
                <thead className="bg-[#F4F1EA] text-stone-700">
                  <tr>
                    <th className="py-2 px-3">Receipt</th>
                    <th className="py-2 px-3">Scope</th>
                    <th className="py-2 px-3">{getText(lang, 'दिनांक', 'Date')}</th>
                    <th className="py-2 px-3 text-right">{getText(lang, 'राशि', 'Amount')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 bg-white">
                  {verifiedDonations.slice(0, 10).map((d) => (
                    <tr key={d.id}>
                      <td className="py-2 px-3 font-mono">{d.receipt_no}</td>
                      <td className="py-2 px-3 font-mono text-stone-600">{d.project_scope}</td>
                      <td className="py-2 px-3 text-stone-600">{d.contribution_date}</td>
                      <td className="py-2 px-3 text-right font-semibold text-[#0A3B2C]">
                        {formatINR(d.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="jsa-card p-5 space-y-3">
          <h3 className="text-base font-bold text-[#0A3B2C] flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-amber-700" />
            <span>
              {getText(
                lang,
                'सत्यापित व्यय वाउचर, बिल व मासिक रिपोर्ट',
                'Verified Expense Vouchers, Bills & Monthly Reports'
              )}
            </span>
          </h3>
          {verifiedExpenses.length === 0 && monthlyReports.length === 0 && documents.length === 0 ? (
            <p className="text-xs text-stone-600 bg-[#FCFBF8] border border-dashed border-stone-300 rounded-xl p-4">
              {getText(
                lang,
                'अभी कोई सत्यापित खर्च वाउचर या मासिक रिपोर्ट प्रकाशित नहीं की गई है।',
                'No verified expense vouchers or monthly reports published yet.'
              )}
            </p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {verifiedExpenses.slice(0, 6).map((exp) => (
                <div
                  key={`exp-${exp.id}`}
                  className="bg-[#FCFBF8] border border-stone-200 rounded-xl p-3 flex items-center justify-between gap-2 jsa-tabular"
                >
                  <div>
                    <div className="font-semibold text-[#0A3B2C]">
                      [{exp.project_scope}] {getText(lang, exp.description_hi, exp.description_en)}
                    </div>
                    <div className="text-stone-500">
                      {exp.voucher_no} · {exp.expense_date}
                      {exp.bill_ref ? ` · Bill: ${exp.bill_ref}` : ''}
                    </div>
                  </div>
                  <div className="font-bold text-amber-800 shrink-0">{formatINR(exp.amount)}</div>
                </div>
              ))}
              {monthlyReports.slice(0, 4).map((rep) => (
                <div
                  key={`mrep-${rep.id}`}
                  className="bg-[#FCFBF8] border border-stone-200 rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-[#0A3B2C]">
                      [{rep.project_scope} · {rep.report_month}]{' '}
                      {getText(lang, rep.title_hi, rep.title_en)}
                    </div>
                    <div className="text-stone-600">
                      {getText(lang, rep.summary_hi, rep.summary_en)}
                    </div>
                  </div>
                  {rep.report_url && (
                    <a
                      href={rep.report_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-amber-800 underline shrink-0"
                    >
                      PDF
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
