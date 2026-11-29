import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  CONSTRUCTION_STAGES,
  GALLERY_CATEGORIES,
  JansevaAdminDashboardResponse,
  JansevaLang,
  JansevaProjectRecord,
  ProjectScopeId,
  VOLUNTEER_SERVICE_AREAS,
} from '../data/jansevaTypes';
import { getText } from '../data/jansevaDictionary';
import { JansevaApi, getJansevaAdminToken } from '../services/jansevaApi';

interface JansevaAdminConsoleProps {
  lang: JansevaLang;
  onDataChanged: () => void;
}

type AdminTab =
  | 'volunteers'
  | 'villages'
  | 'activities'
  | 'ashram'
  | 'temple'
  | 'gallery'
  | 'finance'
  | 'reports';

function formatINR(v: number): string {
  return `₹${Number(v || 0).toLocaleString('en-IN')}`;
}

const ProjectEditorCard: React.FC<{
  project: JansevaProjectRecord;
  lang: JansevaLang;
  onSaved: () => Promise<void>;
  onError: (msg: string) => void;
  onStatus: (msg: string) => void;
}> = ({ project, lang, onSaved, onError, onStatus }) => {
  const [form, setForm] = useState<JansevaProjectRecord>(project);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(project);
  }, [project]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    onError('');
    onStatus('');
    try {
      await JansevaApi.updateProject(project.projectId, {
        titleHi: form.titleHi,
        titleEn: form.titleEn,
        purposeHi: form.purposeHi,
        purposeEn: form.purposeEn,
        overviewHi: form.overviewHi,
        overviewEn: form.overviewEn,
        proposedLocationHi: form.proposedLocationHi,
        proposedLocationEn: form.proposedLocationEn,
        landStatusHi: form.landStatusHi,
        landStatusEn: form.landStatusEn,
        ownershipDetailsHi: form.ownershipDetailsHi,
        ownershipDetailsEn: form.ownershipDetailsEn,
        landVerified: form.landVerified,
        blueprintUrl: form.rawBlueprintUrl ?? form.blueprintUrl,
        blueprintVerified: form.blueprintVerified,
        constructionStage: form.constructionStage,
        stageStatusNoteHi: form.stageStatusNoteHi,
        stageStatusNoteEn: form.stageStatusNoteEn,
        estimatedCost: Number(form.estimatedCost) || 0,
        legalVerified: form.legalVerified,
        bankVerified: form.bankVerified,
        accountingVerified: form.accountingVerified,
        voluntarySupportEnabled: form.voluntarySupportEnabled,
        supportInfoHi: form.supportInfoHi,
        supportInfoEn: form.supportInfoEn,
        architectureDetailsHi: form.architectureDetailsHi,
        architectureDetailsEn: form.architectureDetailsEn,
        decorDetailsHi: form.decorDetailsHi,
        decorDetailsEn: form.decorDetailsEn,
        campusFacilitiesHi: form.campusFacilitiesHi,
        campusFacilitiesEn: form.campusFacilitiesEn,
      });
      onStatus(`${project.projectId} updated successfully.`);
      await onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="jsa-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-4">
        <div>
          <div className="text-xs font-mono font-bold text-amber-800">
            Project ID: {project.projectId}
          </div>
          <h3 className="text-xl font-bold text-[#0A3B2C]">
            {getText(lang, form.titleHi, form.titleEn)}
          </h3>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-[#F4F1EA] border border-stone-200">
          {form.constructionStage}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Title (Hindi)</span>
          <input
            type="text"
            value={form.titleHi}
            onChange={(e) => setForm({ ...form, titleHi: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Title (English)</span>
          <input
            type="text"
            value={form.titleEn}
            onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
          />
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Construction Stage (6 Stages)</span>
          <select
            value={form.constructionStage}
            onChange={(e) =>
              setForm({
                ...form,
                constructionStage: e.target.value as JansevaProjectRecord['constructionStage'],
              })
            }
            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
          >
            {CONSTRUCTION_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Estimated Cost (INR, 0 if pending)</span>
          <input
            type="number"
            min={0}
            value={form.estimatedCost}
            onChange={(e) => setForm({ ...form, estimatedCost: Number(e.target.value) || 0 })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8] jsa-tabular"
          />
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Proposed Location (HI)</span>
          <input
            type="text"
            value={form.proposedLocationHi}
            onChange={(e) => setForm({ ...form, proposedLocationHi: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Land Status (HI)</span>
          <input
            type="text"
            value={form.landStatusHi}
            onChange={(e) => setForm({ ...form, landStatusHi: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
          />
        </label>

        <label className="space-y-1 md:col-span-2">
          <span className="font-semibold text-stone-700">Ownership Details (HI)</span>
          <input
            type="text"
            value={form.ownershipDetailsHi}
            onChange={(e) => setForm({ ...form, ownershipDetailsHi: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
          />
        </label>

        <label className="space-y-1 md:col-span-2">
          <span className="font-semibold text-stone-700">Stage Status Note (HI)</span>
          <textarea
            rows={2}
            value={form.stageStatusNoteHi}
            onChange={(e) => setForm({ ...form, stageStatusNoteHi: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
          />
        </label>

        <label className="space-y-1 md:col-span-2">
          <span className="font-semibold text-stone-700">Verified Blueprint URL (https:// or /assets/...)</span>
          <input
            type="text"
            value={form.rawBlueprintUrl ?? form.blueprintUrl}
            onChange={(e) =>
              setForm({ ...form, rawBlueprintUrl: e.target.value, blueprintUrl: e.target.value })
            }
            placeholder="https://..."
            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
          />
        </label>

        {project.projectId === 'PRJ-TEMPLE-01' && (
          <>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-stone-700">Temple Architecture Details (HI)</span>
              <textarea
                rows={2}
                value={form.architectureDetailsHi}
                onChange={(e) => setForm({ ...form, architectureDetailsHi: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-stone-700">Shri Ram Theme Decor (HI)</span>
              <textarea
                rows={2}
                value={form.decorDetailsHi}
                onChange={(e) => setForm({ ...form, decorDetailsHi: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-stone-700">Campus Facilities (HI)</span>
              <textarea
                rows={2}
                value={form.campusFacilitiesHi}
                onChange={(e) => setForm({ ...form, campusFacilitiesHi: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
            </label>
          </>
        )}
      </div>

      {/* Compliance Prerequisites Gate */}
      <div className="bg-[#F4F1EA] border border-stone-300 rounded-xl p-4 space-y-3 text-xs">
        <div className="font-bold text-[#0A3B2C] flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-800" />
          <span>4 Mandatory Compliance Prerequisites (Server-Enforced Gate)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.legalVerified}
              onChange={(e) => setForm({ ...form, legalVerified: e.target.checked })}
            />
            <span>Legal Verified</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.landVerified}
              onChange={(e) => setForm({ ...form, landVerified: e.target.checked })}
            />
            <span>Land Verified</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.bankVerified}
              onChange={(e) => setForm({ ...form, bankVerified: e.target.checked })}
            />
            <span>Bank Verified</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.accountingVerified}
              onChange={(e) => setForm({ ...form, accountingVerified: e.target.checked })}
            />
            <span>Accounting Verified</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.blueprintVerified}
              onChange={(e) => setForm({ ...form, blueprintVerified: e.target.checked })}
            />
            <span>Blueprint Verified</span>
          </label>
        </div>

        <label className="flex items-center gap-2 pt-2 border-t border-stone-300 font-bold text-[#0A3B2C] cursor-pointer">
          <input
            type="checkbox"
            checked={form.voluntarySupportEnabled}
            onChange={(e) => setForm({ ...form, voluntarySupportEnabled: e.target.checked })}
          />
          <span>
            Enable Voluntary Support Info (Server blocks enabling unless all 4 prerequisites above are checked)
          </span>
        </label>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2.5 rounded-xl bg-[#0A3B2C] text-white text-xs font-bold hover:bg-[#11513D] disabled:opacity-60 cursor-pointer"
      >
        {saving ? 'Saving...' : `Save ${project.projectId}`}
      </button>
    </form>
  );
};

export const JansevaAdminConsole: React.FC<JansevaAdminConsoleProps> = ({
  lang,
  onDataChanged,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(Boolean(getJansevaAdminToken()));
  const [actorName, setActorName] = useState('Trust Coordinator');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [dashboard, setDashboard] = useState<JansevaAdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<AdminTab>('volunteers');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Inline confirmation modal state (user-triggered only)
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Form states for Villages, Activities, Gallery, Donations, Expenses, Reports/Docs, Transfer Check
  const [villageForm, setVillageForm] = useState({
    villageName: '',
    representativeName: '',
    representativeRole: 'ग्राम प्रतिनिधि',
    contactStatus: 'प्रारंभिक संवाद' as 'सक्रिय संपर्क' | 'प्रारंभिक संवाद' | 'योजनाबद्ध',
    serviceActivities: '',
    volunteerCount: 0,
    phaseNumber: 1 as 1 | 2 | 3,
  });

  const [activityForm, setActivityForm] = useState({
    titleHi: '',
    phaseNumber: 1 as 1 | 2 | 3,
    serviceArea: VOLUNTEER_SERVICE_AREAS[0] as string,
    villageName: 'ग्राम गलगाँव',
    activityDate: new Date().toISOString().slice(0, 10),
    summaryHi: '',
    beneficiariesNote: '',
  });

  const [galleryForm, setGalleryForm] = useState({
    titleHi: '',
    category: GALLERY_CATEGORIES[0] as string,
    mediaType: 'photo' as 'photo' | 'video',
    mediaUrl: '',
    projectScope: 'GEN-JANSEVA' as ProjectScopeId,
    locationNote: '',
    capturedDate: new Date().toISOString().slice(0, 10),
  });

  const [donationForm, setDonationForm] = useState({
    projectScope: 'GEN-JANSEVA' as ProjectScopeId,
    donorName: '',
    donorMobile: '',
    donorVillage: '',
    amount: 0,
    paymentMode: 'UPI / Bank',
    paymentReference: '',
    contributionDate: new Date().toISOString().slice(0, 10),
    purposeNote: '',
    isVerified: false,
  });

  const [expenseForm, setExpenseForm] = useState({
    projectScope: 'GEN-JANSEVA' as ProjectScopeId,
    expenseCategory: 'service' as 'material' | 'labor' | 'service' | 'other',
    descriptionHi: '',
    vendorName: '',
    billRef: '',
    billUrl: '',
    amount: 0,
    expenseDate: new Date().toISOString().slice(0, 10),
    isVerified: true,
  });

  const [transferCheckForm, setTransferCheckForm] = useState({
    fromScope: 'PRJ-ASHRAM-01' as ProjectScopeId,
    toScope: 'PRJ-TEMPLE-01' as ProjectScopeId,
    explicitDonorConsent: false,
    formalAuthorization: false,
    consentRef: '',
  });

  const [reportForm, setReportForm] = useState({
    projectScope: 'PRJ-ASHRAM-01' as ProjectScopeId,
    reportMonth: new Date().toISOString().slice(0, 7),
    titleHi: '',
    summaryHi: '',
    reportUrl: '',
  });

  const [docForm, setDocForm] = useState({
    projectScope: 'PRJ-ASHRAM-01' as ProjectScopeId,
    docType: 'bill' as 'bill' | 'land_record' | 'legal_approval' | 'audit_report' | 'other',
    titleHi: '',
    referenceNo: '',
    docUrl: '',
    issueDate: new Date().toISOString().slice(0, 10),
  });

  const loadDashboard = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await JansevaApi.getAdminDashboard();
      setDashboard(data);
      onDataChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      void loadDashboard();
    }
  }, [isAuthenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      await JansevaApi.adminLogin(password, actorName.trim() || 'Trust Coordinator');
      setPassword('');
      setIsAuthenticated(true);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Invalid admin password.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    JansevaApi.adminLogout();
    setIsAuthenticated(false);
    setDashboard(null);
  };

  if (!isAuthenticated) {
    return (
      <section className="max-w-lg mx-auto py-12 px-4">
        <div className="jsa-card p-7 space-y-5 shadow-sm">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
              <ShieldCheck className="w-4 h-4 text-[#0A3B2C]" />
              <span>{getText(lang, 'पृथक अभियान एडमिन पोर्टल', 'Isolated Janseva Admin Console')}</span>
            </div>
            <h2 className="text-2xl font-bold text-[#0A3B2C]">
              {getText(lang, 'जनसेवा महाअभियान प्रबंधन लॉगिन', 'Campaign Admin Sign-In')}
            </h2>
            <p className="text-xs text-stone-600">
              {getText(
                lang,
                'यह एडमिन पैनल मुख्य वेबसाइट एडमिन से पूर्णतः पृथक है और केवल जनसेवा अभियान, आश्रम व मंदिर प्रोजेक्ट लेखा हेतु है।',
                'Strictly isolated from main site admin panel; manages only Janseva Abhiyan, Ashram, and Temple project records.'
              )}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">
                {getText(lang, 'प्रशासक नाम', 'Coordinator Name')}
              </span>
              <input
                type="text"
                value={actorName}
                onChange={(e) => setActorName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FCFBF8] text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-stone-700">
                {getText(lang, 'एडमिन पासवर्ड', 'Admin Password')}
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FCFBF8] text-sm"
              />
            </label>

            {loginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-[#0A3B2C] text-white text-sm font-bold hover:bg-[#11513D] disabled:opacity-60 cursor-pointer"
            >
              {loggingIn
                ? getText(lang, 'सत्यापन जारी है...', 'Verifying...')
                : getText(lang, 'सुरक्षित लॉगिन करें', 'Sign In to Campaign Admin')}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const ashramProject = dashboard?.projects.find((p) => p.projectId === 'PRJ-ASHRAM-01') || null;
  const templeProject = dashboard?.projects.find((p) => p.projectId === 'PRJ-TEMPLE-01') || null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Admin Control Strip */}
      <div className="jsa-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
            {getText(lang, 'अभियान प्रबंधन डैशबोर्ड', 'Janseva Abhiyan Admin Console')}
          </div>
          <h2 className="text-xl font-bold text-[#0A3B2C]">
            {getText(
              lang,
              'परियोजना-वार लेखा, स्वयंसेवक एवं सत्यापन नियंत्रण',
              'Project-Wise Ledgers, Volunteers & Verification Control'
            )}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold hover:bg-stone-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{getText(lang, 'रीफ्रेश', 'Refresh')}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{getText(lang, 'लॉगआउट', 'Logout')}</span>
          </button>
        </div>
      </div>

      {/* Feedback Messages */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Quick Separate Financial Strip */}
      {dashboard && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 jsa-tabular">
          <div className="jsa-card p-4">
            <div className="text-xs text-stone-500 font-semibold">GEN-JANSEVA</div>
            <div className="text-sm font-bold text-[#0A3B2C] mt-1">
              Received: {formatINR(dashboard.financialSummary.general.receivedAmount)} · Spent:{' '}
              {formatINR(dashboard.financialSummary.general.spentAmount)}
            </div>
          </div>
          <div className="jsa-card p-4">
            <div className="text-xs text-stone-500 font-semibold">PRJ-ASHRAM-01</div>
            <div className="text-sm font-bold text-[#0A3B2C] mt-1">
              Received: {formatINR(dashboard.financialSummary.ashram.receivedAmount)} · Spent:{' '}
              {formatINR(dashboard.financialSummary.ashram.spentAmount)}
            </div>
          </div>
          <div className="jsa-card p-4">
            <div className="text-xs text-stone-500 font-semibold">PRJ-TEMPLE-01</div>
            <div className="text-sm font-bold text-[#0A3B2C] mt-1">
              Received: {formatINR(dashboard.financialSummary.temple.receivedAmount)} · Spent:{' '}
              {formatINR(dashboard.financialSummary.temple.spentAmount)}
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        {(
          [
            ['volunteers', 'Volunteers'],
            ['villages', 'Villages'],
            ['activities', 'Activities'],
            ['ashram', 'Ashram (PRJ-ASHRAM-01)'],
            ['temple', 'Temple (PRJ-TEMPLE-01)'],
            ['gallery', 'Gallery'],
            ['finance', 'Donations, Expenses & Lock'],
            ['reports', 'Reports, Docs & Audit'],
          ] as Array<[AdminTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 rounded-lg border font-semibold cursor-pointer ${
              tab === id
                ? 'bg-[#0A3B2C] text-white border-[#0A3B2C]'
                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: VOLUNTEERS */}
      {tab === 'volunteers' && dashboard && (
        <div className="jsa-card overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F4F1EA] border-b border-stone-200 font-bold text-sm text-[#0A3B2C]">
            Volunteer Applications ({dashboard.volunteers.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FCFBF8] border-b border-stone-200 text-stone-600">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Name & Mobile</th>
                  <th className="py-3 px-4">Village</th>
                  <th className="py-3 px-4">Service Area & Time</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 bg-white">
                {dashboard.volunteers.map((v) => (
                  <tr key={v.id}>
                    <td className="py-3 px-4 font-mono">{v.reg_code}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#0A3B2C]">{v.name}</div>
                      <div className="text-stone-500 jsa-tabular">{v.mobile}</div>
                    </td>
                    <td className="py-3 px-4">{v.village}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold">{v.service_area}</div>
                      <div className="text-stone-500">{v.available_time}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold uppercase">{v.status}</td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            title: 'Approve Volunteer',
                            message: `Approve ${v.name} (${v.village}) for ${v.service_area}?`,
                            onConfirm: async () => {
                              await JansevaApi.updateVolunteerStatus(v.id, 'approved');
                              setStatusMsg(`Volunteer ${v.name} approved.`);
                              await loadDashboard();
                            },
                          })
                        }
                        className="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            title: 'Reject Volunteer',
                            message: `Mark ${v.name} (${v.reg_code}) as rejected?`,
                            onConfirm: async () => {
                              await JansevaApi.updateVolunteerStatus(v.id, 'rejected');
                              setStatusMsg(`Volunteer ${v.name} marked rejected.`);
                              await loadDashboard();
                            },
                          })
                        }
                        className="px-2.5 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: VILLAGES */}
      {tab === 'villages' && dashboard && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setErrorMsg('');
              try {
                await JansevaApi.upsertVillage(villageForm);
                setStatusMsg(`Village "${villageForm.villageName}" saved.`);
                setVillageForm({ ...villageForm, villageName: '', representativeName: '', serviceActivities: '' });
                await loadDashboard();
              } catch (err) {
                setErrorMsg(err instanceof Error ? err.message : 'Failed to save village.');
              }
            }}
            className="jsa-card p-5 space-y-4 text-xs"
          >
            <div className="font-bold text-sm text-[#0A3B2C] flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>Add / Update Village Outreach Entry</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Village Name"
                value={villageForm.villageName}
                onChange={(e) => setVillageForm({ ...villageForm, villageName: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <input
                type="text"
                required
                placeholder="Representative Name"
                value={villageForm.representativeName}
                onChange={(e) =>
                  setVillageForm({ ...villageForm, representativeName: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <select
                value={villageForm.contactStatus}
                onChange={(e) =>
                  setVillageForm({
                    ...villageForm,
                    contactStatus: e.target.value as typeof villageForm.contactStatus,
                  })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              >
                <option value="सक्रिय संपर्क">सक्रिय संपर्क</option>
                <option value="प्रारंभिक संवाद">प्रारंभिक संवाद</option>
                <option value="योजनाबद्ध">योजनाबद्ध</option>
              </select>
              <input
                type="text"
                placeholder="Service Activities"
                value={villageForm.serviceActivities}
                onChange={(e) =>
                  setVillageForm({ ...villageForm, serviceActivities: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8] sm:col-span-2"
              />
              <input
                type="number"
                min={0}
                placeholder="Volunteer Count"
                value={villageForm.volunteerCount}
                onChange={(e) =>
                  setVillageForm({ ...villageForm, volunteerCount: Number(e.target.value) || 0 })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0A3B2C] text-white font-bold cursor-pointer"
            >
              Save Village
            </button>
          </form>

          <div className="jsa-card overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4F1EA] text-stone-700">
                <tr>
                  <th className="py-2.5 px-4">Village</th>
                  <th className="py-2.5 px-4">Representative</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 bg-white">
                {dashboard.villages.map((v) => (
                  <tr key={v.id}>
                    <td className="py-2.5 px-4 font-bold">{v.village_name}</td>
                    <td className="py-2.5 px-4">{v.representative_name}</td>
                    <td className="py-2.5 px-4">{v.contact_status}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            title: 'Delete Village',
                            message: `Remove ${v.village_name} from outreach directory?`,
                            onConfirm: async () => {
                              await JansevaApi.deleteVillage(v.id);
                              setStatusMsg(`Village ${v.village_name} removed.`);
                              await loadDashboard();
                            },
                          })
                        }
                        className="text-red-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ACTIVITIES */}
      {tab === 'activities' && dashboard && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setErrorMsg('');
              try {
                await JansevaApi.addActivity(activityForm);
                setStatusMsg('Field activity added.');
                setActivityForm({ ...activityForm, titleHi: '', summaryHi: '', beneficiariesNote: '' });
                await loadDashboard();
              } catch (err) {
                setErrorMsg(err instanceof Error ? err.message : 'Failed to add activity.');
              }
            }}
            className="jsa-card p-5 space-y-4 text-xs"
          >
            <div className="font-bold text-sm text-[#0A3B2C]">Add Verified Field Activity</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Activity Title (Hindi)"
                value={activityForm.titleHi}
                onChange={(e) => setActivityForm({ ...activityForm, titleHi: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <select
                value={activityForm.phaseNumber}
                onChange={(e) =>
                  setActivityForm({ ...activityForm, phaseNumber: Number(e.target.value) as 1 | 2 | 3 })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              >
                <option value={1}>Phase 1 (Days 1–30)</option>
                <option value={2}>Phase 2 (Days 31–60)</option>
                <option value={3}>Phase 3 (Days 61–90)</option>
              </select>
              <input
                type="date"
                required
                value={activityForm.activityDate}
                onChange={(e) => setActivityForm({ ...activityForm, activityDate: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <select
                value={activityForm.serviceArea}
                onChange={(e) => setActivityForm({ ...activityForm, serviceArea: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              >
                {VOLUNTEER_SERVICE_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Village Name"
                value={activityForm.villageName}
                onChange={(e) => setActivityForm({ ...activityForm, villageName: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <input
                type="text"
                placeholder="Beneficiaries Note"
                value={activityForm.beneficiariesNote}
                onChange={(e) =>
                  setActivityForm({ ...activityForm, beneficiariesNote: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <textarea
                required
                rows={2}
                placeholder="Summary (Hindi)"
                value={activityForm.summaryHi}
                onChange={(e) => setActivityForm({ ...activityForm, summaryHi: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8] sm:col-span-3"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0A3B2C] text-white font-bold cursor-pointer"
            >
              Add Activity
            </button>
          </form>

          <div className="jsa-card p-5 space-y-2 text-xs">
            {dashboard.activities.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between border-b border-stone-200 py-2 gap-3"
              >
                <div>
                  <span className="font-bold text-[#0A3B2C]">{a.title_hi}</span>{' '}
                  <span className="text-stone-500">
                    (Phase {a.phase_number} · {a.village_name} · {a.activity_date})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await JansevaApi.deleteActivity(a.id);
                    setStatusMsg('Activity deleted.');
                    await loadDashboard();
                  }}
                  className="text-red-700 font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ASHRAM PROJECT */}
      {tab === 'ashram' && ashramProject && (
        <ProjectEditorCard
          project={ashramProject}
          lang={lang}
          onSaved={loadDashboard}
          onError={setErrorMsg}
          onStatus={setStatusMsg}
        />
      )}

      {/* TAB 5: TEMPLE PROJECT */}
      {tab === 'temple' && templeProject && (
        <ProjectEditorCard
          project={templeProject}
          lang={lang}
          onSaved={loadDashboard}
          onError={setErrorMsg}
          onStatus={setStatusMsg}
        />
      )}

      {/* TAB 6: GALLERY */}
      {tab === 'gallery' && dashboard && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setErrorMsg('');
              try {
                await JansevaApi.addGalleryItem(galleryForm);
                setStatusMsg('Verified media item added to gallery.');
                setGalleryForm({ ...galleryForm, titleHi: '', mediaUrl: '', locationNote: '' });
                await loadDashboard();
              } catch (err) {
                setErrorMsg(err instanceof Error ? err.message : 'Failed to add gallery item.');
              }
            }}
            className="jsa-card p-5 space-y-4 text-xs"
          >
            <div className="font-bold text-sm text-[#0A3B2C]">Upload Verified Photo / Video Link</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Title (Hindi)"
                value={galleryForm.titleHi}
                onChange={(e) => setGalleryForm({ ...galleryForm, titleHi: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <select
                value={galleryForm.category}
                onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              >
                {GALLERY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={galleryForm.projectScope}
                onChange={(e) =>
                  setGalleryForm({ ...galleryForm, projectScope: e.target.value as ProjectScopeId })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              >
                <option value="GEN-JANSEVA">GEN-JANSEVA</option>
                <option value="PRJ-ASHRAM-01">PRJ-ASHRAM-01</option>
                <option value="PRJ-TEMPLE-01">PRJ-TEMPLE-01</option>
              </select>
              <select
                value={galleryForm.mediaType}
                onChange={(e) =>
                  setGalleryForm({
                    ...galleryForm,
                    mediaType: e.target.value as 'photo' | 'video',
                  })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              >
                <option value="photo">Photo</option>
                <option value="video">Video</option>
              </select>
              <input
                type="text"
                required
                placeholder="Media URL (https:// or /assets/...)"
                value={galleryForm.mediaUrl}
                onChange={(e) => setGalleryForm({ ...galleryForm, mediaUrl: e.target.value })}
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8] sm:col-span-2"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0A3B2C] text-white font-bold cursor-pointer"
            >
              Add to Gallery
            </button>
          </form>

          <div className="jsa-card p-5 space-y-2 text-xs">
            {dashboard.gallery.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between border-b border-stone-200 py-2"
              >
                <span>
                  <strong>[{g.category}]</strong> {g.title_hi} ({g.project_scope})
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await JansevaApi.deleteGalleryItem(g.id);
                    setStatusMsg('Gallery item deleted.');
                    await loadDashboard();
                  }}
                  className="text-red-700 font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: FINANCE (DONATIONS, EXPENSES & TRANSFER LOCK) */}
      {tab === 'finance' && dashboard && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Donation */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setErrorMsg('');
                try {
                  const res = await JansevaApi.addDonation(donationForm);
                  setStatusMsg(`Donation receipt ${res.receiptNo} saved.`);
                  setDonationForm({ ...donationForm, donorName: '', amount: 0, paymentReference: '' });
                  await loadDashboard();
                } catch (err) {
                  setErrorMsg(err instanceof Error ? err.message : 'Failed to record donation.');
                }
              }}
              className="jsa-card p-5 space-y-3 text-xs"
            >
              <div className="font-bold text-sm text-[#0A3B2C]">Add Project-Scoped Contribution</div>
              <select
                value={donationForm.projectScope}
                onChange={(e) =>
                  setDonationForm({ ...donationForm, projectScope: e.target.value as ProjectScopeId })
                }
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              >
                <option value="GEN-JANSEVA">GEN-JANSEVA (General Seva)</option>
                <option value="PRJ-ASHRAM-01">PRJ-ASHRAM-01 (Ashram)</option>
                <option value="PRJ-TEMPLE-01">PRJ-TEMPLE-01 (Temple)</option>
              </select>
              <input
                type="text"
                required
                placeholder="Donor Name"
                value={donationForm.donorName}
                onChange={(e) => setDonationForm({ ...donationForm, donorName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Amount (INR)"
                  value={donationForm.amount || ''}
                  onChange={(e) =>
                    setDonationForm({ ...donationForm, amount: Number(e.target.value) || 0 })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                />
                <input
                  type="date"
                  required
                  value={donationForm.contributionDate}
                  onChange={(e) =>
                    setDonationForm({ ...donationForm, contributionDate: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                />
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={donationForm.isVerified}
                  onChange={(e) => setDonationForm({ ...donationForm, isVerified: e.target.checked })}
                />
                <span>Verified in Bank Statement</span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0A3B2C] text-white font-bold cursor-pointer"
              >
                Record Contribution
              </button>
            </form>

            {/* Add Expense */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setErrorMsg('');
                try {
                  const res = await JansevaApi.addExpense(expenseForm);
                  setStatusMsg(`Expense voucher ${res.voucherNo} saved.`);
                  setExpenseForm({ ...expenseForm, descriptionHi: '', billRef: '', amount: 0 });
                  await loadDashboard();
                } catch (err) {
                  setErrorMsg(err instanceof Error ? err.message : 'Failed to record expense.');
                }
              }}
              className="jsa-card p-5 space-y-3 text-xs"
            >
              <div className="font-bold text-sm text-[#0A3B2C]">Add Project-Scoped Expense Voucher</div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={expenseForm.projectScope}
                  onChange={(e) =>
                    setExpenseForm({ ...expenseForm, projectScope: e.target.value as ProjectScopeId })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                >
                  <option value="GEN-JANSEVA">GEN-JANSEVA</option>
                  <option value="PRJ-ASHRAM-01">PRJ-ASHRAM-01</option>
                  <option value="PRJ-TEMPLE-01">PRJ-TEMPLE-01</option>
                </select>
                <select
                  value={expenseForm.expenseCategory}
                  onChange={(e) =>
                    setExpenseForm({
                      ...expenseForm,
                      expenseCategory: e.target.value as 'material' | 'labor' | 'service' | 'other',
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                >
                  <option value="material">Material</option>
                  <option value="labor">Labor</option>
                  <option value="service">Service</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Description (Hindi)"
                value={expenseForm.descriptionHi}
                onChange={(e) => setExpenseForm({ ...expenseForm, descriptionHi: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Amount (INR)"
                  value={expenseForm.amount || ''}
                  onChange={(e) =>
                    setExpenseForm({ ...expenseForm, amount: Number(e.target.value) || 0 })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                />
                <input
                  type="text"
                  placeholder="Bill Ref No"
                  value={expenseForm.billRef}
                  onChange={(e) => setExpenseForm({ ...expenseForm, billRef: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                />
                <input
                  type="date"
                  required
                  value={expenseForm.expenseDate}
                  onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0A3B2C] text-white font-bold cursor-pointer"
              >
                Record Expense Voucher
              </button>
            </form>
          </div>

          {/* Inter-Project Fund Transfer Guard Verification */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setErrorMsg('');
              setStatusMsg('');
              try {
                const res = await JansevaApi.checkInterProjectTransfer(transferCheckForm);
                setStatusMsg(res.message);
                await loadDashboard();
              } catch (err) {
                setErrorMsg(err instanceof Error ? err.message : 'Inter-project transfer blocked.');
              }
            }}
            className="jsa-card p-5 space-y-3 text-xs border-amber-300"
          >
            <div className="font-bold text-sm text-[#0A3B2C] flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-800" />
              <span>Inter-Project Fund Isolation Guard</span>
            </div>
            <p className="text-stone-600">
              Server blocks transfers between PRJ-ASHRAM-01, PRJ-TEMPLE-01, and GEN-JANSEVA unless explicit donor consent + formal authorization + consent reference are provided.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={transferCheckForm.fromScope}
                onChange={(e) =>
                  setTransferCheckForm({
                    ...transferCheckForm,
                    fromScope: e.target.value as ProjectScopeId,
                  })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              >
                <option value="PRJ-ASHRAM-01">From: PRJ-ASHRAM-01</option>
                <option value="PRJ-TEMPLE-01">From: PRJ-TEMPLE-01</option>
                <option value="GEN-JANSEVA">From: GEN-JANSEVA</option>
              </select>
              <select
                value={transferCheckForm.toScope}
                onChange={(e) =>
                  setTransferCheckForm({
                    ...transferCheckForm,
                    toScope: e.target.value as ProjectScopeId,
                  })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              >
                <option value="PRJ-TEMPLE-01">To: PRJ-TEMPLE-01</option>
                <option value="PRJ-ASHRAM-01">To: PRJ-ASHRAM-01</option>
                <option value="GEN-JANSEVA">To: GEN-JANSEVA</option>
              </select>
              <input
                type="text"
                placeholder="Donor Consent Ref (if authorized)"
                value={transferCheckForm.consentRef}
                onChange={(e) =>
                  setTransferCheckForm({ ...transferCheckForm, consentRef: e.target.value })
                }
                className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={transferCheckForm.explicitDonorConsent}
                  onChange={(e) =>
                    setTransferCheckForm({
                      ...transferCheckForm,
                      explicitDonorConsent: e.target.checked,
                    })
                  }
                />
                <span>Explicit Donor Consent Verified</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={transferCheckForm.formalAuthorization}
                  onChange={(e) =>
                    setTransferCheckForm({
                      ...transferCheckForm,
                      formalAuthorization: e.target.checked,
                    })
                  }
                />
                <span>Formal Trust Board Authorization</span>
              </label>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-amber-800 text-white font-bold cursor-pointer"
            >
              Validate Inter-Project Transfer Rule
            </button>
          </form>
        </div>
      )}

      {/* TAB 8: REPORTS, DOCS & AUDIT LOGS */}
      {tab === 'reports' && dashboard && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await JansevaApi.addMonthlyReport(reportForm);
                setStatusMsg('Monthly report added.');
                setReportForm({ ...reportForm, titleHi: '', summaryHi: '', reportUrl: '' });
                await loadDashboard();
              }}
              className="jsa-card p-5 space-y-3 text-xs"
            >
              <div className="font-bold text-sm text-[#0A3B2C]">Add Monthly Project Report</div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={reportForm.projectScope}
                  onChange={(e) =>
                    setReportForm({ ...reportForm, projectScope: e.target.value as ProjectScopeId })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                >
                  <option value="PRJ-ASHRAM-01">PRJ-ASHRAM-01</option>
                  <option value="PRJ-TEMPLE-01">PRJ-TEMPLE-01</option>
                  <option value="GEN-JANSEVA">GEN-JANSEVA</option>
                </select>
                <input
                  type="month"
                  required
                  value={reportForm.reportMonth}
                  onChange={(e) => setReportForm({ ...reportForm, reportMonth: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Report Title (Hindi)"
                value={reportForm.titleHi}
                onChange={(e) => setReportForm({ ...reportForm, titleHi: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <textarea
                required
                rows={2}
                placeholder="Report Summary (Hindi)"
                value={reportForm.summaryHi}
                onChange={(e) => setReportForm({ ...reportForm, summaryHi: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0A3B2C] text-white font-bold cursor-pointer"
              >
                Publish Monthly Report
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await JansevaApi.addDocument(docForm);
                setStatusMsg('Verified document added.');
                setDocForm({ ...docForm, titleHi: '', referenceNo: '', docUrl: '' });
                await loadDashboard();
              }}
              className="jsa-card p-5 space-y-3 text-xs"
            >
              <div className="font-bold text-sm text-[#0A3B2C]">Upload Verified Bill / Legal Document</div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={docForm.projectScope}
                  onChange={(e) =>
                    setDocForm({ ...docForm, projectScope: e.target.value as ProjectScopeId })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                >
                  <option value="PRJ-ASHRAM-01">PRJ-ASHRAM-01</option>
                  <option value="PRJ-TEMPLE-01">PRJ-TEMPLE-01</option>
                  <option value="GEN-JANSEVA">GEN-JANSEVA</option>
                </select>
                <select
                  value={docForm.docType}
                  onChange={(e) =>
                    setDocForm({
                      ...docForm,
                      docType: e.target.value as typeof docForm.docType,
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
                >
                  <option value="bill">Bill</option>
                  <option value="land_record">Land Record</option>
                  <option value="legal_approval">Legal Approval</option>
                  <option value="audit_report">Audit Report</option>
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Document Title (Hindi)"
                value={docForm.titleHi}
                onChange={(e) => setDocForm({ ...docForm, titleHi: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <input
                type="text"
                placeholder="Reference No / URL"
                value={docForm.referenceNo}
                onChange={(e) => setDocForm({ ...docForm, referenceNo: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-[#FCFBF8]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0A3B2C] text-white font-bold cursor-pointer"
              >
                Add Verified Document
              </button>
            </form>
          </div>

          <div className="jsa-card p-5 space-y-3">
            <div className="font-bold text-sm text-[#0A3B2C] flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-amber-800" />
              <span>Server Audit Logs (Latest 100)</span>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-stone-200 text-xs">
              {dashboard.auditLogs.map((log) => (
                <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-[#0A3B2C]">{log.action}</span> ·{' '}
                    <span className="font-mono text-stone-600">{log.project_scope}</span> —{' '}
                    <span>{log.details}</span>
                  </div>
                  <div className="text-stone-500 jsa-tabular">
                    {log.actor} · {log.created_at.slice(0, 19).replace('T', ' ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* User-Triggered Confirmation Dialog (Never auto-opens) */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0A3B2C]">{confirmAction.title}</h3>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-stone-700">{confirmAction.message}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-lg border border-stone-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmAction.onConfirm;
                  setConfirmAction(null);
                  await fn();
                }}
                className="px-4 py-2 rounded-lg bg-[#0A3B2C] text-white text-xs font-bold cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
