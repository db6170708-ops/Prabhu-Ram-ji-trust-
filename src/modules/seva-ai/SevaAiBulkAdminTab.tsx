import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Cpu,
  DollarSign,
  Download,
  Eye,
  FileDown,
  FileText,
  History,
  KeyRound,
  Loader2,
  MessageSquare,
  Mic,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Trophy,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  BulkPdfBuildResult,
  BulkPdfProgress,
  generateBulkA4CounterfoilPdf,
} from '../../utils/bulkCouponPdf';
import { SevaAiApi } from '../../utils/sevaAiApi';
import {
  BulkPdfJob,
  KnowledgeCategory,
  SevaAiDashboardData,
  SevaAiKnowledgeEntry,
  SevaAiSettings,
} from '../../types/sevaAi';

interface SevaAiBulkAdminTabProps {
  onNotify: (msg: string, type: 'success' | 'error') => void;
}

type AdminSubSection =
  | 'controls'
  | 'knowledge'
  | 'my_coupon_otp'
  | 'bulk_pdf'
  | 'lucky_draw'
  | 'reports_cost';

const KNOWLEDGE_CATEGORIES: Array<{ value: KnowledgeCategory; labelHi: string }> = [
  { value: 'trust_intro', labelHi: '1. ट्रस्ट परिचय (Trust Intro)' },
  { value: 'campaign_details', labelHi: '2. अभियान विवरण (Campaign Details)' },
  { value: 'coupon_price', labelHi: '3. कूपन मूल्य (Coupon Price)' },
  { value: 'total_quantity', labelHi: '4. कुल कूपन संख्या (Total Quantity)' },
  { value: 'prize_list', labelHi: '5. पुरस्कार सूची (Prize List)' },
  { value: 'draw_date', labelHi: '6. ड्रॉ तिथि (Draw Date)' },
  { value: 'rules_regulations', labelHi: '7. नियम व शर्तें (Rules & Regulations)' },
  { value: 'payment_instructions', labelHi: '8. भुगतान निर्देश (Payment Instructions)' },
  { value: 'contact_details', labelHi: '9. संपर्क विवरण (Contact Details)' },
  { value: 'faqs', labelHi: '10. सामान्य प्रश्न (FAQs)' },
];

export const SevaAiBulkAdminTab: React.FC<SevaAiBulkAdminTabProps> = ({ onNotify }) => {
  const [dashboard, setDashboard] = useState<SevaAiDashboardData | null>(null);
  const [settingsForm, setSettingsForm] = useState<SevaAiSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [activeSection, setActiveSection] = useState<AdminSubSection>('controls');

  // Knowledge Base State
  const [kbFilter, setKbFilter] = useState<'all' | KnowledgeCategory>('all');
  const [editingKbId, setEditingKbId] = useState<number | null>(null);
  const [kbDraft, setKbDraft] = useState<{
    category: KnowledgeCategory;
    titleHi: string;
    contentHi: string;
    contentEn: string;
    isApproved: boolean;
    displayOrder: number;
  }>({
    category: 'faqs',
    titleHi: '',
    contentHi: '',
    contentEn: '',
    isApproved: true,
    displayOrder: 11,
  });
  const [isAddingKb, setIsAddingKb] = useState(false);

  // My Coupon Admin Lookup State
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResults, setLookupResults] = useState<any[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);

  // Bulk PDF State
  const [stripsPerPage, setStripsPerPage] = useState<3 | 4 | 5>(4);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<BulkPdfProgress | null>(null);
  const cancelPdfRef = useRef(false);
  const [lastBuiltPdf, setLastBuiltPdf] = useState<BulkPdfBuildResult | null>(null);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);

  // Lucky Draw Execution State
  const [drawTitle, setDrawTitle] = useState('प्रभु रामजी ट्रस्ट — पावन सेवा लकी ड्रॉ 2026');
  const [selectedReconciledJobId, setSelectedReconciledJobId] = useState<string>('');
  const [drawNotes, setDrawNotes] = useState('');
  const [prizeRows, setPrizeRows] = useState<Array<{ prizeRank: number; prizeTitle: string }>>([
    { prizeRank: 1, prizeTitle: 'प्रथम पुरस्कार — श्री राम दरबार स्मृति सम्मान' },
    { prizeRank: 2, prizeTitle: 'द्वितीय पुरस्कार — चाँदी का सिक्का व धर्मग्रंथ' },
    { prizeRank: 3, prizeTitle: 'तृतीय पुरस्कार — पावन प्रसाद एवं स्मृति चिह्न' },
  ]);
  const [isDrawConfirmModalOpen, setIsDrawConfirmModalOpen] = useState(false);
  const [drawConfirmChecked, setDrawConfirmChecked] = useState(false);
  const [executingDraw, setExecutingDraw] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const data = await SevaAiApi.getDashboard();
      setDashboard(data);
      setSettingsForm(data.settings);
      if (data.bulkPdfJobs.length > 0 && !selectedReconciledJobId) {
        setSelectedReconciledJobId(String(data.bulkPdfJobs[0].id));
      }
    } catch (err: any) {
      onNotify(err.message || 'AI व बल्क PDF डैशबोर्ड लोड करने में त्रुटि हुई।', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    return () => {
      if (lastBuiltPdf?.blobUrl) {
        URL.revokeObjectURL(lastBuiltPdf.blobUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveSettings = async (patch?: Partial<SevaAiSettings>) => {
    if (!settingsForm) return;
    setSavingSettings(true);
    try {
      const merged = patch ? { ...settingsForm, ...patch } : settingsForm;
      const res = await SevaAiApi.updateSettings(merged);
      setSettingsForm(res.settings);
      await loadDashboard();
      onNotify(res.message, 'success');
    } catch (err: any) {
      onNotify(err.message || 'सेटिंग्स सेव नहीं हो सकीं।', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleQuickSwitch = async (
    key: 'aiVoiceEnabled' | 'aiChatEnabled' | 'myCouponEnabled' | 'testMode' | 'storeConversationLogs' | 'storeVoiceAudio',
    nextVal: boolean
  ) => {
    await handleSaveSettings({ [key]: nextVal });
  };

  const startEditKb = (entry: SevaAiKnowledgeEntry) => {
    setEditingKbId(entry.id);
    setIsAddingKb(false);
    setKbDraft({
      category: entry.category,
      titleHi: entry.title_hi,
      contentHi: entry.content_hi,
      contentEn: entry.content_en || '',
      isApproved: Boolean(entry.is_approved),
      displayOrder: entry.display_order || 10,
    });
  };

  const handleSaveKb = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingKbId) {
        const res = await SevaAiApi.updateKnowledgeEntry(editingKbId, kbDraft);
        onNotify(res.message, 'success');
      } else {
        const res = await SevaAiApi.createKnowledgeEntry(kbDraft);
        onNotify(res.message, 'success');
      }
      setEditingKbId(null);
      setIsAddingKb(false);
      await loadDashboard();
    } catch (err: any) {
      onNotify(err.message || 'Knowledge Base सेव विफल रहा।', 'error');
    }
  };

  const handleDeleteKb = async (id: number) => {
    try {
      const res = await SevaAiApi.deleteKnowledgeEntry(id);
      onNotify(res.message, 'success');
      await loadDashboard();
    } catch (err: any) {
      onNotify(err.message || 'Knowledge Base हटाने में त्रुटि।', 'error');
    }
  };

  const handleLookupCoupons = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupQuery.trim()) return;
    setLookupLoading(true);
    try {
      const res = await SevaAiApi.adminLookupCoupons(lookupQuery.trim());
      setLookupResults(res.coupons || []);
    } catch (err: any) {
      onNotify(err.message || 'कूपन खोजने में त्रुटि।', 'error');
    } finally {
      setLookupLoading(false);
    }
  };

  const triggerBlobDownload = (blobUrl: string, fileName: string) => {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const runBulkPdfGeneration = async (options: {
    strips: 3 | 4 | 5;
    recordNewJob: boolean;
    openPreviewOnly?: boolean;
  }) => {
    setIsGeneratingPdf(true);
    cancelPdfRef.current = false;
    setPdfProgress({
      processed: 0,
      total: dashboard?.metrics.eligibleCouponCount || 1,
      currentPage: 1,
      totalPages: 1,
      percent: 0,
    });

    try {
      const dataset = await SevaAiApi.getBulkPdfPreview();
      if (!dataset.coupons || dataset.coupons.length === 0) {
        onNotify('PDF बनाने हेतु कोई सत्यापित एवं वैध कूपन उपलब्ध नहीं है।', 'error');
        return;
      }

      const built = await generateBulkA4CounterfoilPdf({
        coupons: dataset.coupons,
        campaignTitle: dataset.campaignTitle,
        stripsPerPage: options.strips,
        onProgress: (p) => setPdfProgress(p),
        shouldCancel: () => cancelPdfRef.current,
      });

      if (lastBuiltPdf?.blobUrl) {
        URL.revokeObjectURL(lastBuiltPdf.blobUrl);
      }
      setLastBuiltPdf(built);

      if (options.recordNewJob) {
        await SevaAiApi.recordBulkPdfJob(options.strips);
        await loadDashboard();
      }

      if (options.openPreviewOnly) {
        setIsPdfPreviewOpen(true);
      } else {
        triggerBlobDownload(built.blobUrl, built.fileName);
        onNotify(
          `${built.totalCoupons} सत्यापित कूपनों का ${built.totalPages} A4 पन्नों का 1+1 प्रिंट PDF सफलतापूर्वक डाउनलोड हुआ।`,
          'success'
        );
      }
    } catch (err: any) {
      if (err?.message === 'CANCELLED') {
        onNotify('Bulk PDF जनरेशन उपयोगकर्ता द्वारा रद्द किया गया।', 'error');
      } else {
        onNotify(err?.message || 'Bulk PDF जनरेट करने में त्रुटि हुई।', 'error');
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleReDownloadHistoryJob = async (job: BulkPdfJob) => {
    await runBulkPdfGeneration({
      strips: (job.strips_per_page === 3 || job.strips_per_page === 5 ? job.strips_per_page : 4) as 3 | 4 | 5,
      recordNewJob: false,
      openPreviewOnly: false,
    });
  };

  const handleExecuteLuckyDraw = async () => {
    if (!drawConfirmChecked) return;
    setExecutingDraw(true);
    try {
      const res = await SevaAiApi.executeLuckyDraw({
        drawTitle: drawTitle.trim(),
        prizes: prizeRows.filter((p) => p.prizeTitle.trim()),
        reconciledPdfJobId: selectedReconciledJobId ? Number(selectedReconciledJobId) : null,
        confirmDrawExecution: true,
        notes: drawNotes.trim(),
      });
      onNotify(res.message, 'success');
      setIsDrawConfirmModalOpen(false);
      setDrawConfirmChecked(false);
      await loadDashboard();
    } catch (err: any) {
      onNotify(err.message || 'लकी ड्रॉ चलाने में त्रुटि हुई।', 'error');
    } finally {
      setExecutingDraw(false);
    }
  };

  const handleTogglePublishDraw = async (drawId: number, nextPublished: boolean) => {
    try {
      const res = await SevaAiApi.togglePublishDraw(drawId, nextPublished);
      onNotify(res.message, 'success');
      await loadDashboard();
    } catch (err: any) {
      onNotify(err.message || 'प्रकाशन स्थिति अपडेट विफल।', 'error');
    }
  };

  if (loading || !dashboard || !settingsForm) {
    return (
      <div className="p-10 flex flex-col items-center justify-center gap-3 text-emerald-900">
        <Loader2 className="w-7 h-7 animate-spin text-amber-600" />
        <p className="text-sm font-bold">AI, कूपन रिकवरी व Bulk PDF कंट्रोल सेंटर लोड हो रहा है...</p>
      </div>
    );
  }

  const filteredKb =
    kbFilter === 'all'
      ? dashboard.knowledgeBase
      : dashboard.knowledgeBase.filter((k) => k.category === kbFilter);

  const todayBudgetPct = Math.min(
    100,
    Math.round(
      (Number(dashboard.metrics.today.totalCostUsd || 0) /
        Math.max(0.1, Number(settingsForm.dailyAiBudgetUsd || 5))) *
        100
    )
  );

  return (
    <div className="space-y-5">
      {/* Top Banner + Sub-section Navigation */}
      <div className="bg-gradient-to-r from-[#041610] via-[#0a2d20] to-[#041610] text-white rounded-2xl p-4 sm:p-5 border border-amber-400/50 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Sparkles className="w-4 h-4" />
              <span>प्रभु रामजी ट्रस्ट — एकीकृत AI सेवा, MY COUPON, Bulk PDF एवं लकी ड्रॉ कंसोल (11 नियंत्रण)</span>
            </div>
            <p className="text-xs text-emerald-100/85 mt-1">
              सभी पब्लिक AI व कूपन रिकवरी बटन डिफ़ॉल्ट रूप से बंद (OFF / Test Mode) रहते हैं — केवल एडमिन अनुमति पर चालू होंगे।
            </p>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-amber-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>डेटा रीफ्रेश करें</span>
          </button>
        </div>

        {/* KPI Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs mb-4">
          <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
            <span className="text-emerald-200 block text-[11px]">AI Voice</span>
            <span className={`font-mono font-bold text-sm ${settingsForm.aiVoiceEnabled ? 'text-emerald-300' : 'text-amber-300'}`}>
              {settingsForm.aiVoiceEnabled ? 'ON (सक्रिय)' : 'OFF (सुरक्षित)'}
            </span>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
            <span className="text-emerald-200 block text-[11px]">AI Chat</span>
            <span className={`font-mono font-bold text-sm ${settingsForm.aiChatEnabled ? 'text-emerald-300' : 'text-amber-300'}`}>
              {settingsForm.aiChatEnabled ? 'ON (सक्रिय)' : 'OFF (सुरक्षित)'}
            </span>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
            <span className="text-emerald-200 block text-[11px]">My Coupon</span>
            <span className={`font-mono font-bold text-sm ${settingsForm.myCouponEnabled ? 'text-emerald-300' : 'text-amber-300'}`}>
              {settingsForm.myCouponEnabled ? 'ON (सक्रिय)' : 'OFF (सुरक्षित)'}
            </span>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
            <span className="text-emerald-200 block text-[11px]">पात्र सत्यापित कूपन</span>
            <span className="font-mono tabular-nums font-bold text-sm text-white">
              {dashboard.metrics.eligibleCouponCount}
            </span>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
            <span className="text-emerald-200 block text-[11px]">बाहर किए गए (Pending/Void)</span>
            <span className="font-mono tabular-nums font-bold text-sm text-amber-200">
              {dashboard.metrics.excludedCouponCount}
            </span>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
            <span className="text-emerald-200 block text-[11px]">आज का AI खर्च</span>
            <span className="font-mono tabular-nums font-bold text-sm text-emerald-300">
              ${Number(dashboard.metrics.today.totalCostUsd || 0).toFixed(4)}
            </span>
          </div>
        </div>

        {/* 6 Focused Groups Covering All 11 Controls */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'controls', label: '1-2. AI Voice व Chat नियंत्रण', icon: Mic },
            { id: 'knowledge', label: '3. AI Knowledge Base (10 श्रेणियाँ)', icon: BookOpen },
            { id: 'my_coupon_otp', label: '4-5. My Coupon व OTP सेटिंग्स', icon: KeyRound },
            { id: 'bulk_pdf', label: '6-7. Bulk 1+1 PDF व प्रिंट इतिहास', icon: Printer },
            { id: 'lucky_draw', label: '8. लकी ड्रॉ निष्पादन व प्रकाशन', icon: Trophy },
            { id: 'reports_cost', label: '9-11. संवाद, API व लागत निगरानी', icon: DollarSign },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id as AdminSubSection)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-400 text-stone-950 shadow'
                    : 'bg-white/10 text-emerald-100 hover:bg-white/20'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1 & 2: AI VOICE & AI CHAT CONTROLS */}
      {activeSection === 'controls' && (
        <div className="grid lg:grid-cols-2 gap-4">
          {/* 1. AI Voice ON/OFF & Voice Model Settings */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-heading font-bold text-base text-[#0f4d3a] flex items-center gap-2">
                  <Mic className="w-4 h-4 text-amber-600" />
                  <span>1. AI Voice ON/OFF नियंत्रण (Gemini Live Audio)</span>
                </h4>
                <p className="text-xs text-stone-600 mt-1">
                  वेबसाइट पर सीधा हिंदी वॉयस-टू-वॉयस संवाद (बिना किसी व्यक्तिगत फोन कॉल के)।
                </p>
              </div>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => handleToggleQuickSwitch('aiVoiceEnabled', !settingsForm.aiVoiceEnabled)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0 ${
                  settingsForm.aiVoiceEnabled
                    ? 'bg-emerald-700 text-white'
                    : 'bg-stone-200 text-stone-800'
                }`}
              >
                {settingsForm.aiVoiceEnabled ? 'ON (चालू)' : 'OFF (बंद)'}
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Voice Persona (आवाज़)</label>
                <select
                  value={settingsForm.voiceName}
                  onChange={(e) => setSettingsForm({ ...settingsForm, voiceName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-semibold"
                >
                  <option value="Kore">Kore (शांत व सौम्य हिंदी)</option>
                  <option value="Zephyr">Zephyr (स्पष्ट व मधुर)</option>
                  <option value="Puck">Puck (सहज संवादात्मक)</option>
                  <option value="Charon">Charon (गंभीर)</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-stone-700 block mb-1">ऑपरेशन मोड (Mode)</label>
                <button
                  type="button"
                  onClick={() => handleToggleQuickSwitch('testMode', !settingsForm.testMode)}
                  className={`w-full px-3 py-2 rounded-lg border font-bold text-left cursor-pointer ${
                    settingsForm.testMode
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  }`}
                >
                  {settingsForm.testMode ? 'TEST MODE (परीक्षण मोड सक्रिय)' : 'PRODUCTION LIVE MODE'}
                </button>
              </div>
            </div>

            <div className="text-xs">
              <label className="font-bold text-stone-700 block mb-1">स्वागत अभिवादन (Greeting in Hindi)</label>
              <textarea
                rows={2}
                value={settingsForm.greetingHi}
                onChange={(e) => setSettingsForm({ ...settingsForm, greetingHi: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300"
              />
            </div>

            <div className="text-xs">
              <label className="font-bold text-stone-700 block mb-1">माइक गोपनीयता सूचना (Privacy Notice)</label>
              <input
                type="text"
                value={settingsForm.privacyNoticeHi}
                onChange={(e) => setSettingsForm({ ...settingsForm, privacyNoticeHi: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300"
              />
            </div>
          </div>

          {/* 2. AI Chat ON/OFF & Privacy Controls */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-heading font-bold text-base text-[#0f4d3a] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-amber-600" />
                  <span>2. AI Chat ON/OFF व गोपनीयता नियंत्रण</span>
                </h4>
                <p className="text-xs text-stone-600 mt-1">
                  माइक उपलब्ध न होने पर स्वचालित टेक्स्ट चैट फ़ॉलबैक व स्वतंत्र चैट सहायता बटन।
                </p>
              </div>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => handleToggleQuickSwitch('aiChatEnabled', !settingsForm.aiChatEnabled)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0 ${
                  settingsForm.aiChatEnabled
                    ? 'bg-emerald-700 text-white'
                    : 'bg-stone-200 text-stone-800'
                }`}
              >
                {settingsForm.aiChatEnabled ? 'ON (चालू)' : 'OFF (बंद)'}
              </button>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-950 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>सख्त ग्राउंडिंग नियम (Strict Grounding Lock)</span>
              </div>
              <p>
                AI केवल स्वीकृत Knowledge Base डेटा एवं प्रकाशित ड्रॉ परिणाम ही बताएगा। कोई काल्पनिक राशि, तारीख, विजेता या निजी फोन नंबर साझा नहीं किया जाएगा।
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-center justify-between p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                <span>संवाद टेक्स्ट लॉग सुरक्षित रखें (AI Conversation Reports हेतु)</span>
                <input
                  type="checkbox"
                  checked={settingsForm.storeConversationLogs}
                  onChange={(e) => setSettingsForm({ ...settingsForm, storeConversationLogs: e.target.checked })}
                  className="w-4 h-4 accent-[#0f4d3a]"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                <span>भक्तों की रॉ ऑडियो रिकॉर्डिंग सेव न करें (Default सुरक्षित)</span>
                <input
                  type="checkbox"
                  checked={!settingsForm.storeVoiceAudio}
                  onChange={(e) => setSettingsForm({ ...settingsForm, storeVoiceAudio: !e.target.checked })}
                  className="w-4 h-4 accent-[#0f4d3a]"
                />
              </label>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => handleSaveSettings()}
                className="px-4 py-2 rounded-xl bg-[#0f4d3a] hover:bg-emerald-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {savingSettings ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>AI Voice व Chat सेटिंग्स सेव करें</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: AI KNOWLEDGE BASE MANAGEMENT */}
      {activeSection === 'knowledge' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-heading font-bold text-base text-[#0f4d3a] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-600" />
                <span>3. AI Knowledge Base प्रबंधन (लाइव संपादन व अनुमोदन)</span>
              </h4>
              <p className="text-xs text-stone-600 mt-0.5">
                यहाँ से अपडेट किया गया कोई भी तथ्य तुरंत AI Voice और AI Chat के उत्तरों में लागू होता है।
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingKbId(null);
                setIsAddingKb(true);
                setKbDraft({
                  category: kbFilter === 'all' ? 'faqs' : kbFilter,
                  titleHi: '',
                  contentHi: '',
                  contentEn: '',
                  isApproved: true,
                  displayOrder: dashboard.knowledgeBase.length + 1,
                });
              }}
              className="px-3.5 py-2 rounded-xl bg-[#0f4d3a] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-amber-300" />
              <span>नया विवरण जोड़ें</span>
            </button>
          </div>

          {/* Category Filter Chips (Clean Buttons, No Pills) */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setKbFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                kbFilter === 'all' ? 'bg-[#0f4d3a] text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              सभी ({dashboard.knowledgeBase.length})
            </button>
            {KNOWLEDGE_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setKbFilter(cat.value)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  kbFilter === cat.value
                    ? 'bg-[#0f4d3a] text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {cat.labelHi}
              </button>
            ))}
          </div>

          {/* Add / Edit KB Form */}
          {(isAddingKb || editingKbId !== null) && (
            <form onSubmit={handleSaveKb} className="bg-amber-50/70 border border-amber-300 rounded-2xl p-4 space-y-3 text-xs">
              <div className="font-bold text-amber-950 text-sm">
                {editingKbId ? 'Knowledge Base प्रविष्टि संपादित करें' : 'नई Knowledge Base प्रविष्टि जोड़ें'}
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">श्रेणी (Category)</label>
                  <select
                    value={kbDraft.category}
                    onChange={(e) => setKbDraft({ ...kbDraft, category: e.target.value as KnowledgeCategory })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white"
                  >
                    {KNOWLEDGE_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.labelHi}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">शीर्षक (हिंदी)</label>
                  <input
                    type="text"
                    required
                    value={kbDraft.titleHi}
                    onChange={(e) => setKbDraft({ ...kbDraft, titleHi: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white"
                  />
                </div>
                <div className="flex items-end gap-3">
                  <label className="flex items-center gap-2 font-bold text-stone-800 pb-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={kbDraft.isApproved}
                      onChange={(e) => setKbDraft({ ...kbDraft, isApproved: e.target.checked })}
                      className="w-4 h-4 accent-[#0f4d3a]"
                    />
                    <span>AI द्वारा उपयोग स्वीकृत (Approved)</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">सत्यापित हिंदी सामग्री (AI मुख्य स्रोत)</label>
                <textarea
                  rows={3}
                  required
                  value={kbDraft.contentHi}
                  onChange={(e) => setKbDraft({ ...kbDraft, contentHi: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">English Reference (वैकल्पिक)</label>
                <textarea
                  rows={2}
                  value={kbDraft.contentEn}
                  onChange={(e) => setKbDraft({ ...kbDraft, contentEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingKbId(null);
                    setIsAddingKb(false);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white font-bold text-stone-700 cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#0f4d3a] text-white font-bold cursor-pointer flex items-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>सुरक्षित करें</span>
                </button>
              </div>
            </form>
          )}

          {/* KB Entries List */}
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {filteredKb.map((entry) => (
              <div
                key={entry.id}
                className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1 text-xs flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded">
                      {entry.category}
                    </span>
                    <span className="font-bold text-sm text-[#0f4d3a]">{entry.title_hi}</span>
                    {!entry.is_approved && (
                      <span className="text-[11px] font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded">
                        अस्वीकृत (AI से छिपा)
                      </span>
                    )}
                  </div>
                  <p className="text-stone-800 leading-relaxed">{entry.content_hi}</p>
                  {entry.content_en && <p className="text-stone-500">{entry.content_en}</p>}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditKb(entry)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-300 text-stone-800 text-xs font-bold hover:bg-stone-100 cursor-pointer"
                  >
                    संपादित करें
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteKb(entry.id)}
                    className="p-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 cursor-pointer"
                    title="हटाएँ"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 4 & 5: MY COUPON MANAGEMENT & OTP SETTINGS */}
      {activeSection === 'my_coupon_otp' && (
        <div className="grid lg:grid-cols-2 gap-4">
          {/* 4. My Coupon Management & Admin Lookup */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-heading font-bold text-base text-[#0f4d3a] flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-amber-600" />
                  <span>4. My Coupon रिकवरी प्रबंधन (ON/OFF + एडमिन खोज)</span>
                </h4>
                <p className="text-xs text-stone-600 mt-1">
                  केवल भुगतान-सत्यापित व वैध कूपन ही संबंधित भक्त के OTP सत्यापन के बाद दिखाई देंगे।
                </p>
              </div>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => handleToggleQuickSwitch('myCouponEnabled', !settingsForm.myCouponEnabled)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0 ${
                  settingsForm.myCouponEnabled ? 'bg-emerald-700 text-white' : 'bg-stone-200 text-stone-800'
                }`}
              >
                {settingsForm.myCouponEnabled ? 'ON (चालू)' : 'OFF (बंद)'}
              </button>
            </div>

            <form onSubmit={handleLookupCoupons} className="flex gap-2">
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="मोबाइल, ईमेल, नाम या कूपन नंबर से खोजें..."
                className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-4 py-2 rounded-xl bg-[#0f4d3a] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {lookupLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>खोजें</span>
              </button>
            </form>

            <div className="max-h-72 overflow-y-auto space-y-2">
              {lookupResults.length === 0 ? (
                <p className="text-xs text-stone-500 py-4 text-center">
                  भक्त का कूपन व भुगतान स्थिति जाँचने के लिए ऊपर खोजें।
                </p>
              ) : (
                lookupResults.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-[#0f4d3a]">{c.coupon_number}</div>
                      <div className="text-stone-700">
                        {c.buyer_name} · {c.buyer_mobile}
                      </div>
                      {c.buyer_email && <div className="text-stone-500">{c.buyer_email}</div>}
                    </div>
                    <div className="text-right">
                      <span
                        className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                          c.payment_status === 'verified' && c.status === 'valid'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {c.payment_status} / {c.status}
                      </span>
                      <div className="font-mono text-[11px] text-stone-500 mt-1">₹{c.amount}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 5. OTP Settings & Audit Log */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <h4 className="font-heading font-bold text-base text-[#0f4d3a] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-600" />
              <span>5. OTP सुरक्षा सेटिंग्स (Email SMTP Live + Mobile Test/SMS)</span>
            </h4>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-950">
              <span className="font-bold">ईमेल OTP:</span> लाइव SMTP (dineshbirla312@gmail.com) द्वारा वास्तविक 6-अंकीय कोड भेजा जाता है।
            </div>

            <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">OTP वैधता (सेकंड)</label>
                <input
                  type="number"
                  min={60}
                  max={900}
                  value={settingsForm.otpExpirySeconds}
                  onChange={(e) => setSettingsForm({ ...settingsForm, otpExpirySeconds: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700 block mb-1">अधिकतम गलत प्रयास</label>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={settingsForm.otpMaxAttempts}
                  onChange={(e) => setSettingsForm({ ...settingsForm, otpMaxAttempts: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700 block mb-1">कूलडाउन (सेकंड)</label>
                <input
                  type="number"
                  min={15}
                  max={300}
                  value={settingsForm.otpCooldownSeconds}
                  onChange={(e) => setSettingsForm({ ...settingsForm, otpCooldownSeconds: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">मोबाइल OTP मोड</label>
                <select
                  value={settingsForm.mobileOtpMode}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, mobileOtpMode: e.target.value as 'test' | 'webhook' })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-semibold"
                >
                  <option value="test">Test Mode OTP (SMS Gateway बिना)</option>
                  <option value="webhook">External SMS Gateway Webhook</option>
                </select>
              </div>
              {settingsForm.mobileOtpMode === 'test' ? (
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Test मोबाइल OTP कोड</label>
                  <input
                    type="text"
                    value={settingsForm.mobileTestOtpCode}
                    onChange={(e) => setSettingsForm({ ...settingsForm, mobileTestOtpCode: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono"
                  />
                </div>
              ) : (
                <div>
                  <label className="font-bold text-stone-700 block mb-1">SMS Webhook URL</label>
                  <input
                    type="url"
                    value={settingsForm.smsWebhookUrl}
                    onChange={(e) => setSettingsForm({ ...settingsForm, smsWebhookUrl: e.target.value })}
                    placeholder="https://sms-gateway.example.com/send"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => handleSaveSettings()}
                className="px-4 py-2 rounded-xl bg-[#0f4d3a] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>OTP सेटिंग्स सेव करें</span>
              </button>
            </div>

            {/* Recent OTP Audit Table */}
            <div className="border-t border-stone-200 pt-3">
              <div className="text-xs font-bold text-stone-700 mb-2">हाल के OTP सत्यापन लॉग ({dashboard.otpLogs.length})</div>
              <div className="max-h-36 overflow-y-auto space-y-1 text-[11px] font-mono">
                {dashboard.otpLogs.slice(0, 12).map((log) => (
                  <div key={log.id} className="flex items-center justify-between px-2.5 py-1.5 rounded bg-stone-50 border border-stone-200">
                    <span>
                      [{log.identifier_type}] {log.identifier_value}
                    </span>
                    <span className={log.verified ? 'text-emerald-700 font-bold' : 'text-amber-700'}>
                      {log.verified ? 'VERIFIED' : `ATTEMPTS:${log.attempts}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6 & 7: BULK 1+1 PDF DOWNLOAD & PDF PRINT HISTORY */}
      {activeSection === 'bulk_pdf' && (
        <div className="space-y-4">
          {/* 6. Bulk PDF Download */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="font-heading font-bold text-base text-[#0f4d3a] flex items-center gap-2">
                  <Printer className="w-4 h-4 text-amber-600" />
                  <span>6. Bulk PDF Download (A4 Portrait 1+1 कूपन बुक एवं प्रतिकृति)</span>
                </h4>
                <p className="text-xs text-stone-600 mt-1">
                  केवल भुगतान-सत्यापित (Verified Paid) एवं वैध कूपन बढ़ते क्रम (Serial ASC) में, बिना किसी डुप्लीकेट के, कटिंग गाइडलाइन सहित।
                </p>
              </div>
              <div className="text-right font-mono text-xs bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                <div className="font-bold text-emerald-950">
                  पात्र कूपन: <span className="tabular-nums">{dashboard.metrics.eligibleCouponCount}</span>
                </div>
                <div className="text-stone-600 text-[11px]">
                  Pending/Excluded: {dashboard.metrics.excludedCouponCount}
                </div>
              </div>
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 text-xs">
                <span className="font-bold text-stone-800 block">A4 Portrait प्रति पृष्ठ स्ट्रिप्स (1+1 Coupon + Counterfoil):</span>
                <div className="flex gap-2">
                  {([3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={isGeneratingPdf}
                      onClick={() => setStripsPerPage(n)}
                      className={`px-3 py-1.5 rounded-lg font-mono font-bold text-xs cursor-pointer ${
                        stripsPerPage === n
                          ? 'bg-[#0f4d3a] text-white'
                          : 'bg-white border border-stone-300 text-stone-700'
                      }`}
                    >
                      {n} कूपन / पृष्ठ
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isGeneratingPdf || dashboard.metrics.eligibleCouponCount === 0}
                  onClick={() =>
                    runBulkPdfGeneration({ strips: stripsPerPage, recordNewJob: false, openPreviewOnly: true })
                  }
                  className="px-4 py-2.5 rounded-xl bg-white border border-emerald-400 text-[#0f4d3a] font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Eye className="w-4 h-4" />
                  <span>Preview PDF (प्रीव्यू देखें)</span>
                </button>

                <button
                  type="button"
                  disabled={isGeneratingPdf || dashboard.metrics.eligibleCouponCount === 0}
                  onClick={() =>
                    runBulkPdfGeneration({ strips: stripsPerPage, recordNewJob: true, openPreviewOnly: false })
                  }
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0f4d3a] to-emerald-800 hover:from-emerald-900 hover:to-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                  ) : (
                    <FileDown className="w-4 h-4 text-amber-300" />
                  )}
                  <span>DOWNLOAD ALL COUPONS – PRINT ALL PDF</span>
                </button>
              </div>
            </div>

            {/* Non-blocking Progress Indicator + Cancel */}
            {isGeneratingPdf && pdfProgress && (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between font-bold text-amber-950">
                  <span>
                    प्रिंट-रेडी A4 PDF तैयार हो रहा है: पृष्ठ {pdfProgress.currentPage}/{pdfProgress.totalPages} ({pdfProgress.processed}/{pdfProgress.total} कूपन)
                  </span>
                  <span className="font-mono tabular-nums">{pdfProgress.percent}%</span>
                </div>
                <div className="w-full h-2.5 bg-amber-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0f4d3a] transition-all duration-150"
                    style={{ width: `${pdfProgress.percent}%` }}
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      cancelPdfRef.current = true;
                    }}
                    className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>रद्द करें (Cancel)</span>
                  </button>
                </div>
              </div>
            )}

            <div className="text-[11px] font-mono text-stone-500">
              Dataset SHA-256: {dashboard.metrics.datasetSha256 || '—'} · नोट: Bulk PDF डाउनलोड से लकी ड्रॉ अपने-आप नहीं चलता।
            </div>
          </div>

          {/* 7. PDF Print History */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3">
            <h4 className="font-heading font-bold text-base text-[#0f4d3a] flex items-center gap-2">
              <History className="w-4 h-4 text-amber-600" />
              <span>7. PDF Print History (प्रिंट इतिहास व पुनः डाउनलोड)</span>
            </h4>

            {dashboard.bulkPdfJobs.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">
                अभी तक कोई Bulk Print PDF जॉब जनरेट नहीं हुई है।
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-stone-100 text-stone-700 border-b border-stone-200">
                      <th className="p-2.5">Job Code</th>
                      <th className="p-2.5">कूपन रेंज</th>
                      <th className="p-2.5">कूपन / A4 पृष्ठ</th>
                      <th className="p-2.5">SHA-256 (लघु)</th>
                      <th className="p-2.5">दिनांक व एडमिन</th>
                      <th className="p-2.5 text-right">कार्रवाई</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 font-mono">
                    {dashboard.bulkPdfJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-stone-50">
                        <td className="p-2.5 font-bold text-[#0f4d3a]">{job.job_code}</td>
                        <td className="p-2.5">
                          {job.first_coupon_number} → {job.last_coupon_number}
                        </td>
                        <td className="p-2.5 tabular-nums">
                          {job.total_coupons} कूपन / {job.total_pages} पृष्ठ ({job.strips_per_page}/p)
                        </td>
                        <td className="p-2.5 text-stone-500">{job.dataset_sha256.slice(0, 12)}…</td>
                        <td className="p-2.5 text-stone-600">
                          {new Date(job.created_at).toLocaleString('en-IN')} ({job.created_by})
                        </td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            disabled={isGeneratingPdf}
                            onClick={() => handleReDownloadHistoryJob(job)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 font-sans font-bold text-xs hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Re-Download</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 8: LUCKY DRAW EXECUTION & PUBLICATION CONTROL */}
      {activeSection === 'lucky_draw' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="font-heading font-bold text-base text-[#0f4d3a] flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-600" />
                  <span>8. Lucky Draw Management (सख्त काउंट मिलान व स्पष्ट एडमिन पुष्टि)</span>
                </h4>
                <p className="text-xs text-stone-600 mt-1">
                  निष्पक्ष CSPRNG रैंडम चयन केवल भुगतान-सत्यापित व डुप्लीकेट-रहित कूपन पूल से। परिणाम पब्लिक AI में तभी जाएँगे जब आप अलग से "Publish Results" दबाएँगे।
                </p>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 text-xs font-mono">
                पात्र पूल: <span className="font-bold text-[#0f4d3a] tabular-nums">{dashboard.metrics.eligibleCouponCount}</span> कूपन
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">ड्रॉ का नाम (Draw Title)</label>
                <input
                  type="text"
                  value={drawTitle}
                  onChange={(e) => setDrawTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  प्रिंटेड Bulk PDF काउंट मिलान (Reconciliation Check)
                </label>
                <select
                  value={selectedReconciledJobId}
                  onChange={(e) => setSelectedReconciledJobId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono"
                >
                  <option value="">-- प्रत्यक्ष पात्र कूपन पूल ({dashboard.metrics.eligibleCouponCount}) से मिलान --</option>
                  {dashboard.bulkPdfJobs.map((j) => (
                    <option key={j.id} value={String(j.id)}>
                      {j.job_code} — {j.total_coupons} कूपन ({j.total_pages} पृष्ठ)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Prize Tiers */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <label className="font-bold text-stone-800">पुरस्कार श्रेणियाँ (Prize Tiers)</label>
                <button
                  type="button"
                  onClick={() =>
                    setPrizeRows([
                      ...prizeRows,
                      { prizeRank: prizeRows.length + 1, prizeTitle: `पुरस्कार #${prizeRows.length + 1}` },
                    ])
                  }
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 font-bold text-stone-800 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>पुरस्कार जोड़ें</span>
                </button>
              </div>

              {prizeRows.map((p, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="font-mono font-bold px-2.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-950">
                    #{p.prizeRank}
                  </span>
                  <input
                    type="text"
                    value={p.prizeTitle}
                    onChange={(e) => {
                      const copy = [...prizeRows];
                      copy[idx].prizeTitle = e.target.value;
                      setPrizeRows(copy);
                    }}
                    className="flex-1 px-3 py-2 rounded-lg border border-stone-300"
                  />
                  {prizeRows.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPrizeRows(
                          prizeRows
                            .filter((_, i) => i !== idx)
                            .map((row, newIdx) => ({ ...row, prizeRank: newIdx + 1 }))
                        )
                      }
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="text-xs">
              <label className="font-bold text-stone-700 block mb-1">साक्षी / टिप्पणी (Audit Notes)</label>
              <input
                type="text"
                value={drawNotes}
                onChange={(e) => setDrawNotes(e.target.value)}
                placeholder="जैसे: ट्रस्ट पदाधिकारियों की उपस्थिति में सम्पन्न..."
                className="w-full px-3 py-2 rounded-lg border border-stone-300"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={dashboard.metrics.eligibleCouponCount === 0}
                onClick={() => {
                  setDrawConfirmChecked(false);
                  setIsDrawConfirmModalOpen(true);
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-bold text-xs shadow cursor-pointer flex items-center gap-2 disabled:opacity-50"
              >
                <Award className="w-4 h-4" />
                <span>लकी ड्रॉ प्रारंभ करें (Run Official Draw)</span>
              </button>
            </div>
          </div>

          {/* Draw Runs & Publish Switches */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3">
            <h4 className="font-heading font-bold text-sm text-[#0f4d3a]">
              संपन्न लकी ड्रॉ रिकॉर्ड ({dashboard.drawRuns.length})
            </h4>
            {dashboard.drawRuns.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">अभी कोई लकी ड्रॉ संचालित नहीं किया गया है।</p>
            ) : (
              <div className="space-y-3">
                {dashboard.drawRuns.map((run) => (
                  <div key={run.id} className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-[#0f4d3a] mr-2">{run.draw_code}</span>
                        <span className="font-bold text-stone-900">{run.draw_title}</span>
                        <div className="text-stone-500 font-mono text-[11px] mt-0.5">
                          पात्र कूपन: {run.eligible_count_at_draw} · दिनांक: {new Date(run.executed_at).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTogglePublishDraw(run.id, !run.publishedForAi)}
                        className={`px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer ${
                          run.publishedForAi
                            ? 'bg-emerald-700 text-white'
                            : 'bg-amber-100 text-amber-950 border border-amber-300 hover:bg-amber-200'
                        }`}
                      >
                        {run.publishedForAi ? 'प्रकाशित है (Unpublish करें)' : 'AI में परिणाम प्रकाशित करें (Publish Results)'}
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-2">
                      {run.winners.map((w) => (
                        <div key={w.id} className="bg-white border border-stone-200 rounded-lg p-2.5">
                          <div className="font-bold text-amber-800">
                            #{w.prize_rank} · {w.prize_title}
                          </div>
                          <div className="font-mono font-bold text-[#0f4d3a] mt-0.5">{w.coupon_number}</div>
                          <div className="text-stone-600">
                            {w.buyer_name} ({w.buyer_mobile_masked})
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 9, 10 & 11: AI CONVERSATION REPORTS, API USAGE & COST MONITORING */}
      {activeSection === 'reports_cost' && (
        <div className="space-y-4">
          {/* 11. AI Cost Monitoring & Cap Controls */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <h4 className="font-heading font-bold text-base text-[#0f4d3a] flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-amber-600" />
              <span>11. AI Cost Monitoring व दैनिक बजट सीमा (Budget Caps)</span>
            </h4>

            <div className="grid sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-emerald-800 block">आज का कुल खर्च</span>
                <span className="font-mono font-bold text-lg text-[#0f4d3a] tabular-nums">
                  ${Number(dashboard.metrics.today.totalCostUsd || 0).toFixed(4)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <span className="text-amber-800 block">आज के कुल अनुरोध</span>
                <span className="font-mono font-bold text-lg text-amber-950 tabular-nums">
                  {dashboard.metrics.today.totalRequests} / {settingsForm.dailyAiRequestLimit}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                <span className="text-stone-600 block">कुल संचयी खर्च (All-Time)</span>
                <span className="font-mono font-bold text-lg text-stone-900 tabular-nums">
                  ${Number(dashboard.metrics.allTime.totalCostUsd || 0).toFixed(4)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                <span className="text-stone-600 block">कुल Voice मिनट</span>
                <span className="font-mono font-bold text-lg text-stone-900 tabular-nums">
                  {(Number(dashboard.metrics.allTime.totalVoiceSeconds || 0) / 60).toFixed(1)} min
                </span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between font-bold text-stone-700">
                <span>दैनिक USD बजट उपयोग ({todayBudgetPct}%)</span>
                <span className="font-mono">सीमा: ${settingsForm.dailyAiBudgetUsd} USD/दिन</span>
              </div>
              <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                <div
                  className={`h-full ${todayBudgetPct >= 85 ? 'bg-red-600' : 'bg-emerald-600'}`}
                  style={{ width: `${todayBudgetPct}%` }}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-xs items-end">
              <div>
                <label className="font-bold text-stone-700 block mb-1">दैनिक AI बजट कैप (USD)</label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  value={settingsForm.dailyAiBudgetUsd}
                  onChange={(e) => setSettingsForm({ ...settingsForm, dailyAiBudgetUsd: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-stone-700 block mb-1">दैनिक अधिकतम अनुरोध सीमा</label>
                <input
                  type="number"
                  min={10}
                  value={settingsForm.dailyAiRequestLimit}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, dailyAiRequestLimit: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono"
                />
              </div>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => handleSaveSettings()}
                className="px-4 py-2 rounded-xl bg-[#0f4d3a] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>बजट सीमा सेव करें</span>
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            {/* 9. AI Conversation Reports */}
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3">
              <h4 className="font-heading font-bold text-sm text-[#0f4d3a] flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-amber-600" />
                <span>9. AI Conversation Reports ({dashboard.conversations.length})</span>
              </h4>
              <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
                {dashboard.conversations.length === 0 ? (
                  <p className="text-stone-500 text-center py-6">अभी तक कोई AI संवाद दर्ज नहीं हुआ है।</p>
                ) : (
                  dashboard.conversations.map((c) => (
                    <div key={c.id} className="p-3 rounded-xl border border-stone-200 bg-stone-50 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono text-stone-500">
                        <span>
                          [{c.channel.toUpperCase()}] {c.mic_fallback_used ? '· Mic Fallback' : ''}
                        </span>
                        <span>{new Date(c.created_at).toLocaleString('en-IN')}</span>
                      </div>
                      <div className="font-semibold text-stone-900">प्र: {c.user_message}</div>
                      <div className="text-emerald-900">उ: {c.assistant_reply}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 10. API Usage Reports */}
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3">
              <h4 className="font-heading font-bold text-sm text-[#0f4d3a] flex items-center gap-2">
                <Cpu className="w-4 h-4 text-amber-600" />
                <span>10. API Usage Reports ({dashboard.usageLogs.length})</span>
              </h4>
              <div className="max-h-72 overflow-y-auto space-y-1.5 text-[11px] font-mono">
                {dashboard.usageLogs.length === 0 ? (
                  <p className="font-sans text-xs text-stone-500 text-center py-6">कोई API लॉग अभी उपलब्ध नहीं है।</p>
                ) : (
                  dashboard.usageLogs.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-stone-200 bg-stone-50"
                    >
                      <div>
                        <span className="font-bold text-[#0f4d3a] uppercase">{u.channel}</span> · {u.model_name}
                        <div className="text-stone-500">
                          In:{u.input_tokens} Out:{u.output_tokens} · {u.duration_seconds}s
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={u.status === 'ok' ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold'}>
                          ${Number(u.estimated_cost_usd || 0).toFixed(5)}
                        </span>
                        <div className="text-stone-400">{new Date(u.created_at).toLocaleTimeString('en-IN')}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL FOR BULK 1+1 A4 PDF */}
      {isPdfPreviewOpen && lastBuiltPdf && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-amber-400">
            <div className="bg-[#041610] text-white px-5 py-3 flex items-center justify-between">
              <div className="text-xs sm:text-sm font-bold flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-300" />
                <span>
                  1+1 प्रिंट प्रीव्यू — {lastBuiltPdf.totalCoupons} कूपन ({lastBuiltPdf.totalPages} A4 पृष्ठ, {lastBuiltPdf.stripsPerPage}/पृष्ठ)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(lastBuiltPdf.blobUrl, lastBuiltPdf.fileName)}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF डाउनलोड करें</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPdfPreviewOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              title="Bulk 1+1 Coupon PDF Preview"
              src={lastBuiltPdf.blobUrl}
              className="flex-1 w-full bg-stone-200"
            />
          </div>
        </div>
      )}

      {/* EXPLICIT LUCKY DRAW CONFIRMATION MODAL */}
      {isDrawConfirmModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border-2 border-amber-400 space-y-4">
            <div className="flex items-center gap-2.5 text-amber-900">
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
              <h4 className="font-heading font-bold text-lg">आधिकारिक लकी ड्रॉ निष्पादन पुष्टि</h4>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs space-y-1.5 text-stone-800">
              <div>
                <span className="font-bold">शीर्षक:</span> {drawTitle}
              </div>
              <div>
                <span className="font-bold">पात्र सत्यापित कूपन:</span>{' '}
                <span className="font-mono font-bold text-[#0f4d3a]">
                  {dashboard.metrics.eligibleCouponCount}
                </span>
              </div>
              <div>
                <span className="font-bold">पुरस्कार संख्या:</span> {prizeRows.length}
              </div>
              <div>
                <span className="font-bold">Bulk PDF मिलान:</span>{' '}
                {selectedReconciledJobId ? `Job ID #${selectedReconciledJobId}` : 'प्रत्यक्ष पात्र पूल'}
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs font-semibold text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={drawConfirmChecked}
                onChange={(e) => setDrawConfirmChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0f4d3a]"
              />
              <span>
                मैं पुष्टि करता/करती हूँ कि सभी भौतिक/Bulk PDF कूपन संख्या का सत्यापन हो चुका है और मैं CSPRNG द्वारा निष्पक्ष विजेता चयन प्रारंभ करना चाहता/चाहती हूँ।
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDrawConfirmModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="button"
                disabled={!drawConfirmChecked || executingDraw}
                onClick={handleExecuteLuckyDraw}
                className="px-4 py-2 rounded-xl bg-[#0f4d3a] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {executingDraw ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span>पुष्टि करें व ड्रॉ चलाएँ</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
