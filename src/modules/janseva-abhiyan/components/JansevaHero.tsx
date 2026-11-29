import React from 'react';
import { ArrowRight, ShieldCheck, Users } from 'lucide-react';
import { JansevaLang, JansevaTransparencyTotals } from '../data/jansevaTypes';
import { CAMPAIGN_META, getText } from '../data/jansevaDictionary';

interface JansevaHeroProps {
  lang: JansevaLang;
  transparency: JansevaTransparencyTotals;
  onOpenAdmin: () => void;
}

export const JansevaHero: React.FC<JansevaHeroProps> = ({
  lang,
  transparency,
  onOpenAdmin,
}) => {
  return (
    <section id="jsa-top" className="jsa-hero-backdrop text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-8 space-y-6">
            <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-amber-300">
              {getText(lang, CAMPAIGN_META.sloganHi, CAMPAIGN_META.sloganEn)} ·{' '}
              {getText(lang, 'स्वतंत्र जनसेवा प्रभाग', 'Independent Outreach Wing')}
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-white">
              {getText(lang, CAMPAIGN_META.titleHi, CAMPAIGN_META.titleEn)}
            </h1>

            <p className="text-base sm:text-lg text-emerald-50/90 max-w-2xl leading-relaxed">
              {getText(
                lang,
                'ग्राम गलगाँव, सनावद अंचल एवं आसपास के ग्रामों में अन्नदान, गौसेवा, नर्मदा परिक्रमा यात्री सेवा, जरूरतमंद सहायता तथा पारदर्शी दीर्घकालिक आश्रम व मंदिर निर्माण परियोजनाओं का समर्पित अभियान।',
                'A dedicated 90-day grassroots initiative across Gram Galgaon and the Sanawad region for food seva, cow welfare, Narmada Parikrama pilgrim care, and separately audited Ashram & Temple planning.'
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#jsa-volunteer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold shadow-sm transition-colors"
              >
                <Users className="w-4 h-4" />
                <span>{getText(lang, 'स्वयंसेवक पंजीकरण करें', 'Register as Volunteer')}</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#jsa-transparency"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors"
              >
                <span>{getText(lang, 'सार्वजनिक पारदर्शिता डैशबोर्ड', 'Transparency Ledger')}</span>
              </a>

              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-amber-300/40 text-amber-200 hover:bg-white/10 text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{getText(lang, 'अभियान प्रबंधन', 'Abhiyan Admin')}</span>
              </button>
            </div>
          </div>

          {/* Grounded Live Verified Metrics Card */}
          <div className="lg:col-span-4 bg-white/10 border border-white/15 rounded-2xl p-6 space-y-4 backdrop-blur-sm jsa-tabular">
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              {getText(lang, 'सत्यापित अभियान सार', 'Verified Campaign Snapshot')}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="border-b border-white/10 pb-3">
                <div className="text-2xl font-bold text-white">7</div>
                <div className="text-xs text-emerald-100/80">
                  {getText(lang, 'प्रमुख सेवा क्षेत्र', 'Core Service Areas')}
                </div>
              </div>
              <div className="border-b border-white/10 pb-3">
                <div className="text-2xl font-bold text-white">3</div>
                <div className="text-xs text-emerald-100/80">
                  {getText(lang, '30-30 दिवस के चरण', '30-Day Phases')}
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold text-amber-300">
                  {transparency.verifiedVillagesCount}
                </div>
                <div className="text-xs text-emerald-100/80">
                  {getText(lang, 'संपर्कित ग्राम', 'Outreach Villages')}
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold text-amber-300">
                  {transparency.approvedVolunteersCount}
                </div>
                <div className="text-xs text-emerald-100/80">
                  {getText(lang, 'सत्यापित स्वयंसेवक', 'Verified Volunteers')}
                </div>
              </div>
            </div>

            <p className="text-xs text-emerald-100/80 leading-relaxed pt-1 border-t border-white/10">
              {getText(
                lang,
                'सभी आंकड़े केवल डेटाबेस में सत्यापित प्रविष्टियों से प्रदर्शित होते हैं।',
                'All numbers shown are derived strictly from server-verified records.'
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
