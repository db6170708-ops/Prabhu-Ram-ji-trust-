import React, { useCallback, useEffect, useState } from 'react';
import '../styles/janseva.css';
import { JansevaLang, JansevaOverviewResponse } from '../data/jansevaTypes';
import { CAMPAIGN_META, getText } from '../data/jansevaDictionary';
import { JansevaApi } from '../services/jansevaApi';
import { JansevaHeader } from '../components/JansevaHeader';
import { JansevaHero } from '../components/JansevaHero';
import { ServiceAreasAndPhases } from '../components/ServiceAreasAndPhases';
import { AshramProjectSection } from '../projects/AshramProjectSection';
import { TempleProjectSection } from '../projects/TempleProjectSection';
import { JansevaGallerySection } from '../components/JansevaGallerySection';
import { VillageOutreachSection } from '../components/VillageOutreachSection';
import { VolunteerFormSection } from '../components/VolunteerFormSection';
import { TransparencyDashboardSection } from '../components/TransparencyDashboardSection';
import { JansevaAdminConsole } from '../admin/JansevaAdminConsole';

const EMPTY_OVERVIEW: JansevaOverviewResponse = {
  success: true,
  ashramProject: null,
  templeProject: null,
  generalLedger: {
    projectScope: 'GEN-JANSEVA',
    receivedAmount: 0,
    verifiedDonationCount: 0,
    spentAmount: 0,
    materialSpent: 0,
    laborSpent: 0,
    serviceSpent: 0,
    otherSpent: 0,
    currentBalance: 0,
  },
  transparency: {
    totalVoluntaryContributionsReceived: 0,
    totalServiceAndProjectExpenditure: 0,
    ashramReceived: 0,
    ashramSpent: 0,
    templeReceived: 0,
    templeSpent: 0,
    generalSevaReceived: 0,
    generalSevaSpent: 0,
    approvedVolunteersCount: 0,
    verifiedVillagesCount: 0,
  },
  villages: [],
  activities: [],
  gallery: [],
  monthlyReports: [],
  documents: [],
  verifiedExpenses: [],
  verifiedDonations: [],
};

export const JansevaAbhiyanPage: React.FC = () => {
  const [lang, setLang] = useState<JansevaLang>('hi');
  const [isAdminView, setIsAdminView] = useState(false);
  const [overview, setOverview] = useState<JansevaOverviewResponse>(EMPTY_OVERVIEW);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const fetchOverview = useCallback(async () => {
    try {
      const data = await JansevaApi.getPublicOverview();
      setOverview(data);
      setLoadError('');
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'जनसेवा अभियान विवरण लोड करने में अस्थायी समस्या आई।'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = CAMPAIGN_META.titleHi;
    void fetchOverview();
  }, [fetchOverview]);

  return (
    <div className="janseva-module-root min-h-screen flex flex-col">
      <JansevaHeader
        lang={lang}
        onToggleLang={setLang}
        isAdminView={isAdminView}
        onToggleAdminView={() => setIsAdminView((prev) => !prev)}
      />

      <main className="flex-1">
        {isAdminView ? (
          <JansevaAdminConsole lang={lang} onDataChanged={() => void fetchOverview()} />
        ) : (
          <>
            <JansevaHero
              lang={lang}
              transparency={overview.transparency}
              onOpenAdmin={() => setIsAdminView(true)}
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-20">
              {loadError && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs sm:text-sm text-amber-900">
                  {loadError}
                </div>
              )}

              {loading ? (
                <div className="jsa-card p-8 text-center text-sm text-stone-600">
                  {getText(
                    lang,
                    'सत्यापित जनसेवा अभियान विवरण लोड हो रहा है...',
                    'Loading verified Janseva Abhiyan records...'
                  )}
                </div>
              ) : (
                <>
                  <ServiceAreasAndPhases lang={lang} activities={overview.activities} />

                  <AshramProjectSection
                    project={overview.ashramProject}
                    lang={lang}
                    gallery={overview.gallery}
                    monthlyReports={overview.monthlyReports}
                    documents={overview.documents}
                    expenses={overview.verifiedExpenses}
                  />

                  <TempleProjectSection
                    project={overview.templeProject}
                    lang={lang}
                    gallery={overview.gallery}
                    monthlyReports={overview.monthlyReports}
                    documents={overview.documents}
                    expenses={overview.verifiedExpenses}
                  />

                  <JansevaGallerySection lang={lang} gallery={overview.gallery} />

                  <VillageOutreachSection lang={lang} villages={overview.villages} />

                  <VolunteerFormSection lang={lang} />

                  <TransparencyDashboardSection
                    lang={lang}
                    transparency={overview.transparency}
                    generalLedger={overview.generalLedger}
                    ashramProject={overview.ashramProject}
                    templeProject={overview.templeProject}
                    monthlyReports={overview.monthlyReports}
                    documents={overview.documents}
                    verifiedExpenses={overview.verifiedExpenses}
                    verifiedDonations={overview.verifiedDonations}
                  />
                </>
              )}
            </div>
          </>
        )}
      </main>

      <footer className="bg-[#0A3B2C] text-emerald-50 border-t border-emerald-900 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <div className="font-bold text-amber-300 text-sm">
              {getText(lang, CAMPAIGN_META.titleHi, CAMPAIGN_META.titleEn)}
            </div>
            <div className="text-emerald-100/80">
              {getText(lang, CAMPAIGN_META.sloganHi, CAMPAIGN_META.sloganEn)} ·{' '}
              {getText(
                lang,
                'ग्राम गलगाँव, सनावद अंचल — पृथक परियोजना-वार पारदर्शी लेखा प्रणाली',
                'Gram Galgaon, Sanawad Region — Separate Project-Wise Transparent Accounting'
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a href="/" className="underline underline-offset-4 hover:text-amber-300">
              {getText(lang, 'प्रभु रामजी ट्रस्ट मुख्य वेबसाइट', 'Prabhu Ram Ji Trust Main Website')}
            </a>
            <button
              type="button"
              onClick={() => setIsAdminView((prev) => !prev)}
              className="underline underline-offset-4 hover:text-amber-300 cursor-pointer"
            >
              {isAdminView
                ? getText(lang, 'सार्वजनिक पृष्ठ', 'Public Page')
                : getText(lang, 'अभियान एडमिन', 'Campaign Admin')}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default JansevaAbhiyanPage;
