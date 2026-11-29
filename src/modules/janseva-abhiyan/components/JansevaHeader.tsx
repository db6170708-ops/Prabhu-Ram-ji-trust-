import React, { useState } from 'react';
import { ArrowLeft, Menu, X } from 'lucide-react';
import { JansevaLang } from '../data/jansevaTypes';
import { getText } from '../data/jansevaDictionary';

interface JansevaHeaderProps {
  lang: JansevaLang;
  onToggleLang: (lang: JansevaLang) => void;
  isAdminView: boolean;
  onToggleAdminView: () => void;
}

export const JansevaHeader: React.FC<JansevaHeaderProps> = ({
  lang,
  onToggleLang,
  isAdminView,
  onToggleAdminView,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: '#jsa-services', hi: 'सेवा क्षेत्र', en: 'Services' },
    { href: '#jsa-phases', hi: '90-दिवसीय चरण', en: 'Phases' },
    { href: '#jsa-ashram-project', hi: 'आश्रम निर्माण', en: 'Ashram' },
    { href: '#jsa-temple-project', hi: 'मंदिर निर्माण', en: 'Temple' },
    { href: '#jsa-transparency', hi: 'पारदर्शिता लेखा', en: 'Transparency' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FCFBF8]/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand / Home Return */}
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#0A3B2C] whitespace-nowrap transition-colors"
            title={getText(lang, 'मुख्य वेबसाइट पर जाएँ', 'Back to Main Website')}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{getText(lang, 'मुख्य साइट', 'Main Site')}</span>
          </a>
          <span aria-hidden="true" className="text-stone-300">|</span>
          <a
            href="#jsa-top"
            className="text-sm sm:text-base font-bold text-[#0A3B2C] truncate"
          >
            {getText(lang, '90-दिवसीय जनसेवा महाअभियान', '90-Day Janseva Abhiyan')}
          </a>
        </div>

        {/* Zone 2: Single-Row Navigation (max 5 links, whitespace-nowrap) */}
        {!isAdminView && (
          <nav className="hidden lg:flex items-center gap-5" aria-label="Janseva Navigation">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-stone-700 hover:text-[#0A3B2C] whitespace-nowrap transition-colors"
              >
                {getText(lang, item.hi, item.en)}
              </a>
            ))}
          </nav>
        )}

        {/* Zone 3: Language Switch + Primary CTA */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <div className="inline-flex rounded-lg border border-stone-300 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onToggleLang('hi')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                lang === 'hi' ? 'bg-[#0A3B2C] text-white' : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              हिन्दी
            </button>
            <button
              type="button"
              onClick={() => onToggleLang('en')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                lang === 'en' ? 'bg-[#0A3B2C] text-white' : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              English
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleAdminView}
            className="text-xs font-semibold text-stone-700 hover:text-[#0A3B2C] px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white cursor-pointer whitespace-nowrap transition-colors"
          >
            {isAdminView
              ? getText(lang, 'सार्वजनिक पृष्ठ', 'Public View')
              : getText(lang, 'अभियान एडमिन', 'Abhiyan Admin')}
          </button>

          {!isAdminView && (
            <a
              href="#jsa-volunteer"
              className="px-4 py-2 rounded-lg bg-[#0A3B2C] text-white text-xs sm:text-sm font-semibold hover:bg-[#11513D] whitespace-nowrap transition-colors"
            >
              {getText(lang, 'स्वयंसेवक बनें', 'Volunteer')}
            </a>
          )}
        </div>

        {/* Mobile Menu Trigger (never auto-opens) */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg border border-stone-300 text-stone-700 bg-white cursor-pointer"
          aria-label={getText(lang, 'मेनू खोलें', 'Toggle Menu')}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#FCFBF8] px-4 py-4 space-y-3">
          {!isAdminView && (
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-stone-800"
                >
                  {getText(lang, item.hi, item.en)}
                </a>
              ))}
              <a
                href="#jsa-volunteer"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg bg-[#0A3B2C] text-white text-xs font-semibold text-center"
              >
                {getText(lang, 'स्वयंसेवक बनें', 'Join Volunteer')}
              </a>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-200">
            <div className="inline-flex rounded-lg border border-stone-300 bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => onToggleLang('hi')}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  lang === 'hi' ? 'bg-[#0A3B2C] text-white' : 'text-stone-700'
                }`}
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => onToggleLang('en')}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  lang === 'en' ? 'bg-[#0A3B2C] text-white' : 'text-stone-700'
                }`}
              >
                English
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onToggleAdminView();
                setMobileMenuOpen(false);
              }}
              className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-800 cursor-pointer"
            >
              {isAdminView
                ? getText(lang, 'सार्वजनिक पृष्ठ', 'Public View')
                : getText(lang, 'अभियान एडमिन', 'Abhiyan Admin')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
