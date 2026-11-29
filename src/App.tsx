import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { DevoteeServicesFolder } from './components/DevoteeServicesFolder';
import { AshramNirmanSection } from './components/AshramNirmanSection';
import { AboutSection } from './components/AboutSection';
import { ObjectivesSection } from './components/ObjectivesSection';
import { KeyServices } from './components/KeyServices';
import { OfficialsSection } from './components/OfficialsSection';
import { DonationSystem } from './components/DonationSystem';
import { TransparencySection } from './components/TransparencySection';
import { GallerySection } from './components/GallerySection';
import { NewsSection } from './components/NewsSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StorageService } from './utils/storage';
import { useTimeTheme } from './utils/useTimeTheme';
import { TRUST_INFO, DEFAULT_SEVA_PROJECTS } from './data/defaultData';
import { Language, TRANSLATIONS } from './utils/translations';
import { getActiveLanguageCode } from './components/GoogleTranslateWidget';
import { NewsItem, GalleryPhoto, GalleryVideo, TransparencyRecord, Official, DonationReceipt, SevaProject } from './types';
import { MessageCircle, Heart, Phone, ArrowUp, Languages, Globe } from 'lucide-react';

const ReceiptSearchModal = lazy(() =>
  import('./components/ReceiptSearchModal').then((m) => ({ default: m.ReceiptSearchModal }))
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
const LegalModal = lazy(() =>
  import('./components/LegalModals').then((m) => ({ default: m.LegalModal }))
);
const LanguageModal = lazy(() =>
  import('./components/LanguageModal').then((m) => ({ default: m.LanguageModal }))
);
const VolunteerModal = lazy(() =>
  import('./components/VolunteerModal').then((m) => ({ default: m.VolunteerModal }))
);
const CertificateModal = lazy(() =>
  import('./components/CertificateModal').then((m) => ({ default: m.CertificateModal }))
);
const ComplaintFeedbackModal = lazy(() =>
  import('./components/ComplaintFeedbackModal').then((m) => ({ default: m.ComplaintFeedbackModal }))
);
const ConstructionProgressModal = lazy(() =>
  import('./components/ConstructionProgressModal').then((m) => ({ default: m.ConstructionProgressModal }))
);
const ServicesDetailModal = lazy(() =>
  import('./components/ServicesDetailModal').then((m) => ({ default: m.ServicesDetailModal }))
);
const PublicVerifyPage = lazy(() =>
  import('./components/certificates/PublicVerifyPage').then((m) => ({ default: m.PublicVerifyPage }))
);
const CouponVerifyPage = lazy(() =>
  import('./components/luckydraw/CouponVerifyPage').then((m) => ({ default: m.CouponVerifyPage }))
);

function extractVerifyCertFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/verify(?:\/([^/?#]+))?\/?$/i);
  if (!match) return null;
  return match[1] ? decodeURIComponent(match[1]) : '';
}

function extractVerifyCouponFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/verify-coupon(?:\/([^/?#]+))?\/?$/i);
  if (!match) return null;
  return match[1] ? decodeURIComponent(match[1]) : '';
}

export default function App() {
  useTimeTheme();
  const [activeSection, setActiveSection] = useState('home');
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const urlLang = new URLSearchParams(window.location.search).get('lang');
      if (urlLang && urlLang.trim()) {
        return urlLang.trim().toLowerCase() as Language;
      }
      return getActiveLanguageCode() || 'hi';
    } catch {
      return 'hi';
    }
  });
  const t = TRANSLATIONS[language] || TRANSLATIONS['hi'];

  useEffect(() => {
    document.documentElement.lang = language === 'en' ? 'en' : 'hi';
    document.title = 'प्रभु रामजी ट्रस्ट | Prabhu Ram Ji Trust – Official Website';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        language === 'en'
          ? 'Welcome to the official website of Prabhu Ram Ji Trust (प्रभु रामजी ट्रस्ट), Gram Galgaon, Sanawad, MP. Explore cow welfare, daily Narmada Parikrama tea & Saturday annadan, ashram construction, and trust updates.'
          : 'प्रभु रामजी ट्रस्ट (Prabhu Ram Ji Trust), Gram Galgaon, Sanawad (MP) — Official website for गौसेवा (Gaushala), अन्नदान (Annadan), आश्रम निर्माण, Narmada Parikrama seva & trust updates.'
      );
    }
  }, [language]);

  const [news, setNews] = useState<NewsItem[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [videos, setVideos] = useState<GalleryVideo[]>([]);
  const [transparency, setTransparency] = useState<TransparencyRecord[]>([]);
  const [officials, setOfficials] = useState<Official[]>([]);

  // Modals & Panels
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isReceiptSearchOpen, setIsReceiptSearchOpen] = useState(false);
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);
  const [isVolunteerOpen, setIsVolunteerOpen] = useState(false);
  const [isCertificateOpen, setIsCertificateOpen] = useState(false);
  const [isComplaintOpen, setIsComplaintOpen] = useState(false);
  const [isConstructionProgressOpen, setIsConstructionProgressOpen] = useState(false);
  const [selectedProjectForDetail, setSelectedProjectForDetail] = useState<SevaProject | null>(null);
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);
  const [donationCausePreselect, setDonationCausePreselect] = useState<string>('आश्रम एवं मंदिर निर्माण सहयोग');
  const [donationAmountPreselect, setDonationAmountPreselect] = useState<number>(1100);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [verifyRouteCertNo, setVerifyRouteCertNo] = useState<string | null>(() =>
    extractVerifyCertFromPath(window.location.pathname)
  );
  const [verifyRouteCouponNo, setVerifyRouteCouponNo] = useState<string | null>(() =>
    extractVerifyCouponFromPath(window.location.pathname)
  );

  // Switch to any of the 17 languages
  const handleSelectLanguage = (nextLang: Language) => {
    setLanguage(nextLang);
    try {
      localStorage.setItem('prt_language', nextLang);
      localStorage.setItem('prt_google_lang', nextLang);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    if (nextLang === 'ur' || nextLang === 'sd') {
      document.documentElement.dir = 'rtl';
    } else {
      document.documentElement.dir = 'ltr';
    }
  };

  // Load latest state from StorageService
  const refreshData = () => {
    setNews(StorageService.getNews());
    setPhotos(StorageService.getPhotos());
    setVideos(StorageService.getVideos());
    setTransparency(StorageService.getTransparency());
    setOfficials(StorageService.getOfficials());
  };

  useEffect(() => {
    refreshData();

    // Support clean pathname routing and hash navigation for sitemap paths
    const rawPath = window.location.pathname.replace(/^\/+/, '').split('/')[0].toLowerCase();
    const rawHash = window.location.hash.replace(/^#+/, '').toLowerCase();
    const targetSection = rawPath || rawHash;
    const knownSections = ['home', 'ashram-nirman', 'about', 'objectives', 'services', 'officials', 'donate', 'transparency', 'gallery', 'news', 'contact'];
    
    if (targetSection && knownSections.includes(targetSection)) {
      setTimeout(() => {
        scrollToSection(targetSection);
      }, 200);
    }

    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);

      const sections = ['home', 'ashram-nirman', 'about', 'objectives', 'services', 'officials', 'donate', 'transparency', 'gallery', 'news', 'contact'];
      for (const section of sections) {
        const el = document.getElementById(section);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 120 && rect.bottom >= 120) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    const handleLangChanged = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        setLanguage(customEvent.detail);
      }
    };

    const handlePopState = () => {
      setVerifyRouteCertNo(extractVerifyCertFromPath(window.location.pathname));
      setVerifyRouteCouponNo(extractVerifyCouponFromPath(window.location.pathname));
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('prt-language-changed', handleLangChanged);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('prt-language-changed', handleLangChanged);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const scrollToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDonateForCause = (cause: string, amount?: number) => {
    setDonationCausePreselect(cause);
    if (amount && amount > 0) {
      setDonationAmountPreselect(amount);
    }
    scrollToSection('donate');
  };

  const handleOpenPublicVerify = (certNo: string) => {
    const clean = certNo.trim().toUpperCase();
    try {
      window.history.pushState(null, '', `/verify/${encodeURIComponent(clean)}`);
    } catch {}
    setVerifyRouteCouponNo(null);
    setVerifyRouteCertNo(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPublicCouponVerify = (couponNo: string) => {
    const clean = couponNo.trim().toUpperCase();
    try {
      window.history.pushState(null, '', `/verify-coupon/${encodeURIComponent(clean)}`);
    } catch {}
    setVerifyRouteCertNo(null);
    setVerifyRouteCouponNo(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (verifyRouteCouponNo !== null) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#041610] text-amber-100 text-sm font-semibold">कूपन सत्यापन लोड हो रहा है...</div>}>
        <CouponVerifyPage
          initialCouponNumber={verifyRouteCouponNo}
          onGoHome={() => {
            try { window.history.pushState(null, '', '/'); } catch {}
            setVerifyRouteCouponNo(null);
          }}
        />
      </Suspense>
    );
  }

  if (verifyRouteCertNo !== null) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#041610] text-amber-100 text-sm font-semibold">प्रमाणपत्र सत्यापन लोड हो रहा है...</div>}>
        <PublicVerifyPage
          initialCertificateNumber={verifyRouteCertNo}
          onGoHome={() => {
            try { window.history.pushState(null, '', '/'); } catch {}
            setVerifyRouteCertNo(null);
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col time-bg font-sans">
      
      {/* Official Header with Language Switcher */}
      <Header
        activeSection={activeSection}
        onNavigate={scrollToSection}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onOpenReceiptSearch={() => setIsReceiptSearchOpen(true)}
        onOpenVolunteerModal={() => setIsVolunteerOpen(true)}
        onOpenCertificateModal={() => setIsCertificateOpen(true)}
        onOpenComplaintModal={() => setIsComplaintOpen(true)}
        onOpenConstructionProgress={() => setIsConstructionProgressOpen(true)}
      />

      <main className="flex-1 w-full max-w-full overflow-x-hidden">
        
        {/* Section 1: Hero */}
        <div id="home">
          <Hero
            onDonateClick={() => scrollToSection('donate')}
            onAshramClick={() => scrollToSection('ashram-nirman')}
            onExploreClick={() => scrollToSection('services')}
            onOpenReceiptSearch={() => setIsReceiptSearchOpen(true)}
          />
        </div>

        {/* Section 2: Home Page Dedicated Devotee Services Folder (Volunteer, Certificate, Helpline, Receipt) */}
        <DevoteeServicesFolder
          language={language}
          onOpenVolunteerModal={() => setIsVolunteerOpen(true)}
          onOpenCertificateModal={() => setIsCertificateOpen(true)}
          onOpenComplaintModal={() => setIsComplaintOpen(true)}
          onOpenReceiptSearch={() => setIsReceiptSearchOpen(true)}
          onNavigateToTransparency={() => scrollToSection('transparency')}
          onNavigateToContact={() => scrollToSection('contact')}
        />

        {/* Section 3: Dedicated Ashram & Mandir Nirman Campaign Folder */}
        <AshramNirmanSection 
          language={language} 
          onDonateForAshram={handleDonateForCause}
          onOpenProgressReport={() => setIsConstructionProgressOpen(true)}
        />

        {/* Section 3: About Prabhu Ramji Trust */}
        <AboutSection language={language} />

        {/* Section 4: The 8 Objectives */}
        <ObjectivesSection language={language} />

        {/* Section 5: Key Seva Services (Daily Tea Seva, Saturday Evening Bhandara, Gaushala + 10 Projects) */}
        <KeyServices 
          onDonateForCause={(cause) => handleDonateForCause(cause)}
          onSelectProject={(proj) => setSelectedProjectForDetail(proj)}
        />

        {/* Section 6: Trust Officials */}
        <OfficialsSection language={language} officials={officials} />

        {/* Section 7: Online Donation & Digital Receipt Generator */}
        <DonationSystem
          language={language}
          initialCause={donationCausePreselect}
          initialAmount={donationAmountPreselect}
          onReceiptGenerated={(receipt: DonationReceipt) => {
            refreshData();
          }}
        />

        {/* Section 8: Financial Transparency & Open Ledger */}
        <TransparencySection language={language} records={transparency} />

        {/* Section 9: Photo & Video Gallery */}
        <GallerySection language={language} photos={photos} videos={videos} />

        {/* Section 10: News, Updates & Saturday Bhandara */}
        <NewsSection
          news={news}
          onDonateClick={() => handleDonateForCause('शनिवार शाम भंडारा महाप्रसाद')}
        />

        {/* Section 11: Contact & Directions */}
        <ContactSection language={language} />

      </main>

      {/* Official Footer */}
      <Footer
        language={language}
        onNavigate={scrollToSection}
        onOpenPrivacy={() => setLegalModalType('privacy')}
        onOpenTerms={() => setLegalModalType('terms')}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onOpenReceiptSearch={() => setIsReceiptSearchOpen(true)}
        onOpenVolunteerModal={() => setIsVolunteerOpen(true)}
        onOpenCertificateModal={() => setIsCertificateOpen(true)}
        onOpenComplaintModal={() => setIsComplaintOpen(true)}
        onOpenConstructionProgress={() => setIsConstructionProgressOpen(true)}
        onOpenLanguageModal={() => setIsLanguageModalOpen(true)}
      />

      {/* Floating Bilingual Language Switcher (Left Side) */}
      <div className="fixed bottom-4 left-3 sm:bottom-6 sm:left-6 z-40 no-print flex flex-col gap-2">
        <button
          onClick={() => setIsLanguageModalOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-white/95 dark:bg-[#1E1E1E]/95 backdrop-blur-md shadow-xl border-2 border-emerald-700/60 dark:border-amber-500/50 text-[#0f4d3a] dark:text-amber-300 hover:bg-emerald-50 dark:hover:bg-stone-800 transition-all font-bold text-xs sm:text-sm cursor-pointer hover:scale-105 active:scale-95"
          title={t.languageSelectBtn}
          aria-label={t.languageSelectBtn}
        >
          <Languages className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span className="font-bold">🌐 {t.languageSelectBtn}</span>
        </button>
      </div>

      {/* Floating Quick Action Widget for Mobile/Desktop (Right Side) */}
      <div className="fixed bottom-4 right-3 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2.5 no-print pointer-events-none">
        
        {/* Scroll To Top Button */}
        {showScrollTop && (
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="pointer-events-auto w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center bg-white/95 dark:bg-[#1E1E1E]/95 hover:bg-white dark:hover:bg-stone-800 text-stone-700 dark:text-amber-300 rounded-full shadow-md border border-stone-200 dark:border-amber-500/40 transition-all hover:scale-105 active:scale-95 cursor-pointer backdrop-blur-xs"
            title={t.scrollTop}
            aria-label={t.scrollTop}
          >
            <ArrowUp className="w-5 h-5 text-[#0f4d3a] dark:text-amber-300" />
          </button>
        )}

        {/* Floating Quick WhatsApp Chat */}
        <a
          href={TRUST_INFO.whatsappContactUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto flex items-center justify-center w-11 h-11 sm:w-auto sm:px-4 sm:py-3 bg-[#25D366] hover:bg-[#20ba59] active:scale-95 text-white rounded-full shadow-xl transition-all transform hover:scale-105 group font-medium text-xs sm:text-sm"
          title={t.floatingWhatsApp}
          aria-label={t.floatingWhatsApp}
        >
          <MessageCircle className="w-5 h-5 fill-current shrink-0" />
          <span className="hidden sm:inline font-bold">
            {t.floatingWhatsApp}
          </span>
        </a>

      </div>

      <OfflineIndicator />

      {/* Lazy-Loaded Modals */}
      <Suspense fallback={null}>
        {isReceiptSearchOpen && (
          <ReceiptSearchModal
            isOpen={isReceiptSearchOpen}
            onClose={() => setIsReceiptSearchOpen(false)}
            language={language}
          />
        )}

        {isAdminOpen && (
          <AdminPanel
            isOpen={isAdminOpen}
            onClose={() => setIsAdminOpen(false)}
            onDataUpdated={refreshData}
            onOpenPublicVerify={handleOpenPublicVerify}
            onOpenPublicCouponVerify={handleOpenPublicCouponVerify}
          />
        )}

        {legalModalType && (
          <LegalModal
            type={legalModalType}
            onClose={() => setLegalModalType(null)}
          />
        )}

        {isLanguageModalOpen && (
          <LanguageModal
            isOpen={isLanguageModalOpen}
            currentLanguage={language}
            onSelectLanguage={handleSelectLanguage}
            onClose={() => setIsLanguageModalOpen(false)}
          />
        )}

        {isVolunteerOpen && (
          <VolunteerModal
            isOpen={isVolunteerOpen}
            onClose={() => setIsVolunteerOpen(false)}
            language={language}
          />
        )}

        {isCertificateOpen && (
          <CertificateModal
            isOpen={isCertificateOpen}
            onClose={() => setIsCertificateOpen(false)}
            language={language}
          />
        )}

        {isComplaintOpen && (
          <ComplaintFeedbackModal
            isOpen={isComplaintOpen}
            onClose={() => setIsComplaintOpen(false)}
            language={language}
          />
        )}

        {isConstructionProgressOpen && (
          <ConstructionProgressModal
            isOpen={isConstructionProgressOpen}
            onClose={() => setIsConstructionProgressOpen(false)}
            language={language}
            onDonateForConstruction={() => handleDonateForCause('आश्रम एवं मंदिर निर्माण सहयोग')}
          />
        )}

        {selectedProjectForDetail && (
          <ServicesDetailModal
            isOpen={!!selectedProjectForDetail}
            project={selectedProjectForDetail}
            onClose={() => setSelectedProjectForDetail(null)}
            language={language}
            onDonateForProject={(title) => handleDonateForCause(title)}
          />
        )}
      </Suspense>

    </div>
  );
}
