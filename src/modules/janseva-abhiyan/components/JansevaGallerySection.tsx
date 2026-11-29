import React, { useState } from 'react';
import { Image as ImageIcon, Play, X } from 'lucide-react';
import {
  GALLERY_CATEGORIES,
  GalleryCategory,
  JansevaGalleryItem,
  JansevaLang,
} from '../data/jansevaTypes';
import { getText } from '../data/jansevaDictionary';

interface JansevaGallerySectionProps {
  lang: JansevaLang;
  gallery: JansevaGalleryItem[];
}

const CATEGORY_EN: Record<GalleryCategory, string> = {
  अन्नदान: 'Annadan',
  गौसेवा: 'Gaushala Seva',
  जनसेवा: 'Janseva',
  'नर्मदा सेवा': 'Narmada Seva',
  'आश्रम निर्माण': 'Ashram Construction',
  'मंदिर निर्माण': 'Temple Construction',
  'सामाजिक कार्यक्रम': 'Social Programs',
};

export const JansevaGallerySection: React.FC<JansevaGallerySectionProps> = ({ lang, gallery }) => {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | GalleryCategory>('ALL');
  const [activeItem, setActiveItem] = useState<JansevaGalleryItem | null>(null);

  const filtered =
    selectedCategory === 'ALL'
      ? gallery
      : gallery.filter((item) => item.category === selectedCategory);

  return (
    <section id="jsa-gallery" className="scroll-mt-24 space-y-6">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-800">
          {getText(lang, 'सत्यापित फोटो एवं वीडियो दीर्घा', 'Verified Photo & Video Gallery')}
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0A3B2C]">
          {getText(lang, 'अभियान फोटो व वीडियो गैलरी', 'Campaign Photo & Video Gallery')}
        </h2>
        <p className="text-sm sm:text-base text-stone-600">
          {getText(
            lang,
            'यहाँ केवल वास्तविक एवं ट्रस्ट एडमिन द्वारा सत्यापित फोटो और वीडियो ही प्रदर्शित किए जाते हैं।',
            'Only genuine, field-verified photos and videos uploaded by the Trust Admin are shown here.'
          )}
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        <button
          type="button"
          onClick={() => setSelectedCategory('ALL')}
          className={`px-3.5 py-2 rounded-lg border font-semibold cursor-pointer transition-colors ${
            selectedCategory === 'ALL'
              ? 'bg-[#0A3B2C] text-white border-[#0A3B2C]'
              : 'bg-white text-stone-700 border-stone-300 hover:border-stone-400'
          }`}
        >
          {getText(lang, 'सभी श्रेणियाँ', 'All Categories')}
        </button>

        {GALLERY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-lg border font-semibold cursor-pointer transition-colors ${
              selectedCategory === cat
                ? 'bg-[#0A3B2C] text-white border-[#0A3B2C]'
                : 'bg-white text-stone-700 border-stone-300 hover:border-stone-400'
            }`}
          >
            {lang === 'en' ? CATEGORY_EN[cat] : cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="jsa-card p-8 text-center space-y-2">
          <ImageIcon className="w-8 h-8 text-stone-400 mx-auto" />
          <p className="text-sm font-semibold text-stone-700">
            {getText(
              lang,
              'इस श्रेणी में अभी कोई सत्यापित फोटो या वीडियो अपलोड नहीं किया गया है।',
              'No verified photos or videos uploaded in this category yet.'
            )}
          </p>
          <p className="text-xs text-stone-500">
            {getText(
              lang,
              'अभियान नीति के अनुसार कोई भी काल्पनिक या स्टॉक चित्र प्रदर्शित नहीं किया जाता।',
              'Per trust policy, no placeholder or stock construction photos are displayed.'
            )}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveItem(item)}
              className="jsa-card jsa-transition overflow-hidden text-left hover:border-[#0A3B2C] cursor-pointer group"
            >
              <div className="aspect-[16/10] bg-stone-100 relative overflow-hidden">
                {item.media_type === 'video' ? (
                  <div className="w-full h-full bg-[#0A3B2C] text-white flex flex-col items-center justify-center gap-2 p-4">
                    <Play className="w-9 h-9 text-amber-300" />
                    <span className="text-xs font-semibold">
                      {getText(lang, 'वीडियो लिंक खोलें', 'Open Verified Video')}
                    </span>
                  </div>
                ) : (
                  <img
                    src={item.media_url}
                    alt={getText(lang, item.title_hi, item.title_en)}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    loading="lazy"
                  />
                )}
              </div>
              <div className="p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-amber-800 font-semibold">
                  <span>{lang === 'en' ? CATEGORY_EN[item.category] || item.category : item.category}</span>
                  <span className="text-stone-500 font-mono">{item.project_scope}</span>
                </div>
                <h3 className="text-sm font-bold text-[#0A3B2C] line-clamp-2">
                  {getText(lang, item.title_hi, item.title_en)}
                </h3>
                <div className="text-xs text-stone-500">
                  {item.location_note ? `${item.location_note} · ` : ''}
                  {item.captured_date}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* User-Triggered Lightbox Modal (Closed by default) */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveItem(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-200">
              <div className="text-sm font-bold text-[#0A3B2C] truncate">
                {getText(lang, activeItem.title_hi, activeItem.title_en)}
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-600 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-stone-950 flex items-center justify-center min-h-[260px]">
              {activeItem.media_type === 'video' ? (
                <a
                  href={activeItem.media_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3 rounded-xl bg-amber-600 text-white text-sm font-bold hover:bg-amber-500"
                >
                  ▶ {getText(lang, 'सत्यापित वीडियो देखें', 'Watch Verified Video')}
                </a>
              ) : (
                <img
                  src={activeItem.media_url}
                  alt={getText(lang, activeItem.title_hi, activeItem.title_en)}
                  className="max-h-[70vh] w-auto object-contain rounded"
                />
              )}
            </div>
            <div className="px-5 py-3 bg-[#FCFBF8] text-xs text-stone-600 flex flex-wrap justify-between gap-2">
              <span>{activeItem.location_note || '—'}</span>
              <span>
                {activeItem.project_scope} · {activeItem.captured_date}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
