import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { BulkPdfCouponItem } from '../types/sevaAi';
import { getCouponVerifyUrl } from './luckyDrawApi';

export interface BulkPdfProgress {
  processed: number;
  total: number;
  currentPage: number;
  totalPages: number;
  percent: number;
}

export interface BulkPdfBuildResult {
  blob: Blob;
  blobUrl: string;
  fileName: string;
  totalCoupons: number;
  totalPages: number;
  stripsPerPage: 3 | 4 | 5;
}

const imageCache = new Map<string, HTMLImageElement>();

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  if (imageCache.has(src)) {
    return Promise.resolve(imageCache.get(src)!);
  }
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => resolve());
      } else {
        resolve();
      }
    }, 0);
  });
}

function maskMobile(mob: string): string {
  const digits = String(mob || '').replace(/\D/g, '');
  if (digits.length >= 10) {
    return `${digits.slice(0, 2)}••••${digits.slice(-4)}`;
  }
  return mob || '—';
}

/**
 * Generates an A4 Portrait print-ready PDF preserving 1+1 Coupon Book + Counterfoil layout.
 * Non-blocking chunked canvas rendering keeps UI responsive even for hundreds of coupons.
 */
export async function generateBulkA4CounterfoilPdf(params: {
  coupons: BulkPdfCouponItem[];
  campaignTitle: string;
  stripsPerPage: 3 | 4 | 5;
  onProgress?: (p: BulkPdfProgress) => void;
  shouldCancel?: () => boolean;
}): Promise<BulkPdfBuildResult> {
  const { coupons, campaignTitle, stripsPerPage, onProgress, shouldCancel } = params;

  if (!coupons.length) {
    throw new Error('PDF बनाने के लिए कोई सत्यापित कूपन उपलब्ध नहीं है।');
  }

  // Deduplicate defensively on client as well, keeping exact ascending order
  const seen = new Set<string>();
  const orderedCoupons = coupons
    .filter((c) => {
      const k = String(c.couponNumber || '').trim().toUpperCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => (a.serialSeq || 0) - (b.serialSeq || 0));

  const totalCoupons = orderedCoupons.length;
  const totalPages = Math.ceil(totalCoupons / stripsPerPage);

  // A4 Portrait @ ~150 DPI equivalent for crisp Hindi Devanagari text & QR print quality
  const pageW = 1240;
  const pageH = 1754;
  const marginX = 44;
  const headerH = 82;
  const footerH = 44;
  const usableW = pageW - marginX * 2;
  const usableH = pageH - headerH - footerH - 20;
  const gapY = 14;
  const stripH = Math.floor((usableH - gapY * (stripsPerPage - 1)) / stripsPerPage);
  const counterfoilW = Math.round(usableW * 0.285);
  const mainCouponW = usableW - counterfoilW;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const canvas = document.createElement('canvas');
  canvas.width = pageW;
  canvas.height = pageH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context उपलब्ध नहीं है।');
  }

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  let processed = 0;

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    if (shouldCancel?.()) {
      throw new Error('CANCELLED');
    }

    if (pageIdx > 0) {
      pdf.addPage('a4', 'portrait');
    }

    // Crisp white A4 sheet
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageW, pageH);

    const startSlice = pageIdx * stripsPerPage;
    const pageCoupons = orderedCoupons.slice(startSlice, startSlice + stripsPerPage);

    // Page Print Header
    ctx.fillStyle = '#041610';
    ctx.fillRect(marginX, 24, usableW, 48);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px "Noto Sans Devanagari", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`प्रभु रामजी ट्रस्ट — ${campaignTitle}`, marginX + 16, 54);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      `1+1 BOOK & COUNTERFOIL | COUPONS: ${totalCoupons} | PAGE ${pageIdx + 1}/${totalPages}`,
      marginX + usableW - 16,
      54
    );

    for (let sIdx = 0; sIdx < pageCoupons.length; sIdx++) {
      if (shouldCancel?.()) {
        throw new Error('CANCELLED');
      }

      const coupon = pageCoupons[sIdx];
      const y = headerH + sIdx * (stripH + gapY);

      // Outer Cut Border for 1+1 Strip
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(marginX, y, usableW, stripH);
      ctx.strokeStyle = '#0f4d3a';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(marginX, y, usableW, stripH);

      // --- LEFT: COUNTERFOIL STUB (1+1 BOOK RECORD) ---
      ctx.fillStyle = '#F3FAF6';
      ctx.fillRect(marginX + 2, y + 2, counterfoilW - 4, stripH - 4);

      ctx.fillStyle = '#0f4d3a';
      ctx.fillRect(marginX + 2, y + 2, counterfoilW - 4, 34);
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 13px "Noto Sans Devanagari", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('प्रतिकृति / COUNTERFOIL', marginX + counterfoilW / 2, y + 24);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#57534e';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('कूपन क्र. / COUPON NO:', marginX + 14, y + 58);

      ctx.fillStyle = '#0f4d3a';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(coupon.couponNumber, marginX + 14, y + 80);

      ctx.fillStyle = '#1c1917';
      ctx.font = 'bold 13px "Noto Sans Devanagari", sans-serif';
      ctx.fillText(`नाम: ${coupon.buyerName.slice(0, 24)}`, marginX + 14, y + 108);

      ctx.fillStyle = '#44403c';
      ctx.font = '12px monospace';
      ctx.fillText(`मोबाइल: ${maskMobile(coupon.buyerMobile)}`, marginX + 14, y + 130);
      ctx.fillText(`राशि: Rs.${coupon.amount}/- (Verified)`, marginX + 14, y + 150);

      if (stripH >= 200) {
        ctx.fillStyle = '#78716c';
        ctx.font = '11px monospace';
        const dateStr = new Date(coupon.issuedAt).toLocaleDateString('en-IN');
        ctx.fillText(`दिनांक: ${dateStr} · बुक #${coupon.serialSeq}`, marginX + 14, y + 174);
        ctx.fillText(`Ref: ${(coupon.paymentRef || coupon.orderId).slice(0, 22)}`, marginX + 14, y + 194);
      }

      ctx.fillStyle = '#92400e';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('प्रभु रामजी ट्रस्ट · गलगाँव', marginX + 14, y + stripH - 14);

      // Vertical Perforated Tear Line between Counterfoil & Main Coupon
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(marginX + counterfoilW, y + 4);
      ctx.lineTo(marginX + counterfoilW, y + stripH - 4);
      ctx.stroke();
      ctx.restore();

      // --- RIGHT: MAIN DEVOTEE COUPON (PRESERVING SAMPLE DESIGN) ---
      const mainX = marginX + counterfoilW + 6;
      const mainY = y + 4;
      const innerW = mainCouponW - 10;
      const innerH = stripH - 8;

      if (coupon.sample?.sampleFileType === 'image' && coupon.sample.sampleDataUrl) {
        const bgImg = await loadImage(coupon.sample.sampleDataUrl);
        if (bgImg) {
          ctx.drawImage(bgImg, mainX, mainY, innerW, innerH);
        }
      } else {
        // Sacred Trust Heritage Card Frame
        const grad = ctx.createLinearGradient(mainX, mainY, mainX + innerW, mainY + innerH);
        grad.addColorStop(0, '#FFFDF7');
        grad.addColorStop(1, '#FEF3D6');
        ctx.fillStyle = grad;
        ctx.fillRect(mainX, mainY, innerW, innerH);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;
        ctx.strokeRect(mainX + 4, mainY + 4, innerW - 8, innerH - 8);

        ctx.fillStyle = '#0f4d3a';
        ctx.font = 'bold 20px "Noto Sans Devanagari", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('प्रभु रामजी ट्रस्ट · आधिकारिक लकी ड्रॉ कूपन', mainX + 18, mainY + 38);

        ctx.fillStyle = '#78350f';
        ctx.font = '13px "Noto Sans Devanagari", sans-serif';
        ctx.fillText('ग्राम गलगाँव, तहसील सनावद, जिला खरगोन (म.प्र.) - 451111', mainX + 18, mainY + 62);
      }

      // Overlay Dynamic Serial, Buyer Name & Verification QR matching active sample coordinates
      const sCfg = coupon.sample;
      const serX = mainX + ((sCfg?.serialXPct ?? 78) / 100) * innerW;
      const serY = mainY + ((sCfg?.serialYPct ?? 24) / 100) * innerH;
      const nameX = mainX + ((sCfg?.nameXPct ?? 42) / 100) * innerW;
      const nameY = mainY + ((sCfg?.nameYPct ?? 58) / 100) * innerH;

      // Crisp pill-free backing box for serial legibility on uploaded backgrounds
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(serX - 115, serY - 18, 230, 32);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(serX - 115, serY - 18, 230, 32);

      ctx.fillStyle = sCfg?.serialColor || '#0f4d3a';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(coupon.couponNumber, serX, serY + 4);

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(nameX - 140, nameY - 16, 280, 28);
      ctx.fillStyle = sCfg?.nameColor || '#1c1917';
      ctx.font = 'bold 16px "Noto Sans Devanagari", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(coupon.buyerName.slice(0, 32), nameX, nameY + 4);

      // Verification QR Code
      if (sCfg?.showQr !== false) {
        const qrDataUrl = await QRCode.toDataURL(getCouponVerifyUrl(coupon.couponNumber), {
          width: 140,
          margin: 1,
          color: { dark: '#0f4d3a', light: '#ffffff' },
        });
        const qrImg = await loadImage(qrDataUrl);
        if (qrImg) {
          const qrSize = Math.min(84, Math.max(54, Math.round(innerH * 0.34)));
          const qX = mainX + ((sCfg?.qrXPct ?? 86) / 100) * innerW - qrSize / 2;
          const qY = mainY + ((sCfg?.qrYPct ?? 68) / 100) * innerH - qrSize / 2;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(qX - 3, qY - 3, qrSize + 6, qrSize + 6);
          ctx.drawImage(qrImg, qX, qY, qrSize, qrSize);
        }
      }

      // Horizontal dashed cut guide between strips
      if (sIdx < pageCoupons.length - 1) {
        const cutY = y + stripH + Math.floor(gapY / 2);
        ctx.save();
        ctx.setLineDash([10, 8]);
        ctx.strokeStyle = '#9ca3af';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(marginX, cutY);
        ctx.lineTo(marginX + usableW, cutY);
        ctx.stroke();
        ctx.restore();
      }

      processed++;
      onProgress?.({
        processed,
        total: totalCoupons,
        currentPage: pageIdx + 1,
        totalPages,
        percent: Math.round((processed / totalCoupons) * 100),
      });

      // Yield every 2 coupons so browser stays buttery smooth
      if (processed % 2 === 0) {
        await yieldFrame();
      }
    }

    // Page Print Footer
    ctx.fillStyle = '#57534e';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `Range: ${pageCoupons[0].couponNumber} -> ${pageCoupons[pageCoupons.length - 1].couponNumber} | Verified Paid Coupons Only`,
      marginX,
      pageH - 18
    );
    ctx.textAlign = 'right';
    ctx.fillText(
      `Page ${pageIdx + 1} of ${totalPages} · prabhuramjitrustram.ai.studio`,
      marginX + usableW,
      pageH - 18
    );

    const pageImgData = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(pageImgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    await yieldFrame();
  }

  const blob = pdf.output('blob');
  const blobUrl = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `prabhu_ramji_trust_all_coupons_a4_${stripsPerPage}perpage_${stamp}.pdf`;

  return {
    blob,
    blobUrl,
    fileName,
    totalCoupons,
    totalPages,
    stripsPerPage,
  };
}
