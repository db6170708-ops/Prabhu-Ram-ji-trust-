export type JansevaLang = 'hi' | 'en';

export type ProjectScopeId = 'PRJ-ASHRAM-01' | 'PRJ-TEMPLE-01' | 'GEN-JANSEVA';

export const CONSTRUCTION_STAGES = [
  'प्रस्तावित',
  'भूमि संबंधी प्रक्रिया जारी',
  'स्वीकृतियां लंबित',
  'निर्माण की तैयारी',
  'निर्माण कार्य जारी',
  'निर्माण पूर्ण',
] as const;

export type ConstructionStage = (typeof CONSTRUCTION_STAGES)[number];

export const GALLERY_CATEGORIES = [
  'अन्नदान',
  'गौसेवा',
  'जनसेवा',
  'नर्मदा सेवा',
  'आश्रम निर्माण',
  'मंदिर निर्माण',
  'सामाजिक कार्यक्रम',
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export const VOLUNTEER_SERVICE_AREAS = [
  'अन्नदान',
  'गौसेवा',
  'जनसेवा',
  'आश्रम निर्माण में श्रमदान',
  'मंदिर निर्माण में श्रमदान',
  'सोशल मीडिया प्रचार',
  'गांव संपर्क अभियान',
] as const;

export interface ProjectLedgerSummary {
  projectScope: ProjectScopeId;
  receivedAmount: number;
  verifiedDonationCount: number;
  spentAmount: number;
  materialSpent: number;
  laborSpent: number;
  serviceSpent: number;
  otherSpent: number;
  currentBalance: number;
}

export interface JansevaProjectRecord {
  projectId: 'PRJ-ASHRAM-01' | 'PRJ-TEMPLE-01';
  projectType: 'ashram' | 'temple';
  titleHi: string;
  titleEn: string;
  purposeHi: string;
  purposeEn: string;
  overviewHi: string;
  overviewEn: string;
  proposedLocationHi: string;
  proposedLocationEn: string;
  landStatusHi: string;
  landStatusEn: string;
  ownershipDetailsHi: string;
  ownershipDetailsEn: string;
  landVerified: boolean;
  blueprintUrl: string;
  rawBlueprintUrl?: string;
  blueprintVerified: boolean;
  constructionStage: ConstructionStage;
  stageStatusNoteHi: string;
  stageStatusNoteEn: string;
  estimatedCost: number;
  receivedAmount: number;
  spentAmount: number;
  remainingEstimatedAmount: number;
  ledger: ProjectLedgerSummary;
  legalVerified: boolean;
  bankVerified: boolean;
  accountingVerified: boolean;
  prerequisitesMet: boolean;
  voluntarySupportEnabled: boolean;
  supportInfoHi: string;
  supportInfoEn: string;
  architectureDetailsHi: string;
  architectureDetailsEn: string;
  decorDetailsHi: string;
  decorDetailsEn: string;
  campusFacilitiesHi: string;
  campusFacilitiesEn: string;
  purposes: Array<{ hi: string; en: string }>;
  updatedBy: string;
  updatedAt: string;
}

export interface JansevaVillageRecord {
  id: number;
  village_name: string;
  representative_name: string;
  representative_role: string;
  contact_status: 'सक्रिय संपर्क' | 'प्रारंभिक संवाद' | 'योजनाबद्ध';
  service_activities: string;
  volunteer_count: number;
  phase_number: 1 | 2 | 3;
  updated_at: string;
}

export interface JansevaActivityRecord {
  id: number;
  title_hi: string;
  title_en: string;
  phase_number: 1 | 2 | 3;
  service_area: string;
  village_name: string;
  activity_date: string;
  summary_hi: string;
  summary_en: string;
  beneficiaries_note: string;
}

export interface JansevaGalleryItem {
  id: number;
  title_hi: string;
  title_en: string;
  category: GalleryCategory;
  media_type: 'photo' | 'video';
  media_url: string;
  project_scope: ProjectScopeId;
  location_note: string;
  captured_date: string;
}

export interface JansevaMonthlyReport {
  id: number;
  project_scope: ProjectScopeId;
  report_month: string;
  title_hi: string;
  title_en: string;
  summary_hi: string;
  summary_en: string;
  report_url: string;
  created_at: string;
}

export interface JansevaDocumentRecord {
  id: number;
  project_scope: ProjectScopeId;
  doc_type: 'bill' | 'land_record' | 'legal_approval' | 'audit_report' | 'other';
  title_hi: string;
  title_en: string;
  reference_no: string;
  doc_url: string;
  issue_date: string;
}

export interface JansevaExpenseRecord {
  id: number;
  voucher_no: string;
  project_scope: ProjectScopeId;
  expense_category: 'material' | 'labor' | 'service' | 'other';
  description_hi: string;
  description_en: string;
  vendor_name: string;
  bill_ref: string;
  bill_url: string;
  amount: number;
  expense_date: string;
  is_verified?: number;
}

export interface JansevaPublicDonationRecord {
  id: number;
  receipt_no: string;
  project_scope: ProjectScopeId;
  donor_village: string;
  amount: number;
  payment_mode: string;
  contribution_date: string;
  purpose_note: string;
}

export interface JansevaTransparencyTotals {
  totalVoluntaryContributionsReceived: number;
  totalServiceAndProjectExpenditure: number;
  ashramReceived: number;
  ashramSpent: number;
  templeReceived: number;
  templeSpent: number;
  generalSevaReceived: number;
  generalSevaSpent: number;
  approvedVolunteersCount: number;
  verifiedVillagesCount: number;
}

export interface JansevaOverviewResponse {
  success: boolean;
  ashramProject: JansevaProjectRecord | null;
  templeProject: JansevaProjectRecord | null;
  generalLedger: ProjectLedgerSummary;
  transparency: JansevaTransparencyTotals;
  villages: JansevaVillageRecord[];
  activities: JansevaActivityRecord[];
  gallery: JansevaGalleryItem[];
  monthlyReports: JansevaMonthlyReport[];
  documents: JansevaDocumentRecord[];
  verifiedExpenses: JansevaExpenseRecord[];
  verifiedDonations: JansevaPublicDonationRecord[];
}

export interface JansevaVolunteerAdminRow {
  id: number;
  reg_code: string;
  name: string;
  village: string;
  mobile: string;
  service_area: string;
  available_time: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes: string;
  created_at: string;
}

export interface JansevaDonationAdminRow extends JansevaPublicDonationRecord {
  donor_name: string;
  donor_mobile: string;
  payment_reference: string;
  is_verified: number;
  verified_by: string;
}

export interface JansevaAuditLogRow {
  id: number;
  action: string;
  project_scope: string;
  actor: string;
  actor_role: string;
  details: string;
  ip_address: string;
  created_at: string;
}

export interface JansevaAdminDashboardResponse {
  success: boolean;
  projects: JansevaProjectRecord[];
  volunteers: JansevaVolunteerAdminRow[];
  villages: JansevaVillageRecord[];
  activities: JansevaActivityRecord[];
  gallery: JansevaGalleryItem[];
  donations: JansevaDonationAdminRow[];
  expenses: JansevaExpenseRecord[];
  monthlyReports: JansevaMonthlyReport[];
  documents: JansevaDocumentRecord[];
  auditLogs: JansevaAuditLogRow[];
  financialSummary: {
    ashram: ProjectLedgerSummary;
    temple: ProjectLedgerSummary;
    general: ProjectLedgerSummary;
  };
}
