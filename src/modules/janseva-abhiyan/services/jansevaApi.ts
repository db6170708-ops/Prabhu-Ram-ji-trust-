import {
  JansevaAdminDashboardResponse,
  JansevaOverviewResponse,
  JansevaProjectRecord,
  ProjectScopeId,
} from '../data/jansevaTypes';

// Security Rule: Hold Bearer token strictly in module memory (never localStorage or sessionStorage)
let inMemoryJansevaToken = '';

export function getJansevaAdminToken(): string {
  return inMemoryJansevaToken;
}

export function setJansevaAdminToken(token: string): void {
  inMemoryJansevaToken = token || '';
}

async function fetchJson<T>(url: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (auth && inMemoryJansevaToken) {
    headers['Authorization'] = `Bearer ${inMemoryJansevaToken}`;
  }

  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export const JansevaApi = {
  getPublicOverview: () => fetchJson<JansevaOverviewResponse>('/api/janseva/public/overview'),

  submitVolunteer: (payload: {
    name: string;
    village: string;
    mobile: string;
    serviceArea: string;
    availableTime: string;
    consent: boolean;
  }) =>
    fetchJson<{ success: boolean; registrationCode: string; message: string }>(
      '/api/janseva/public/volunteers',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  adminLogin: async (password: string, actor?: string) => {
    const res = await fetchJson<{
      success: boolean;
      token: string;
      actor: string;
      role: string;
      expiresAt: string;
    }>('/api/janseva/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password, actor }),
    });
    setJansevaAdminToken(res.token);
    return res;
  },

  adminLogout: () => {
    setJansevaAdminToken('');
  },

  getAdminDashboard: () =>
    fetchJson<JansevaAdminDashboardResponse>('/api/janseva/admin/dashboard', {}, true),

  updateProject: (
    projectId: 'PRJ-ASHRAM-01' | 'PRJ-TEMPLE-01',
    payload: Partial<JansevaProjectRecord>
  ) =>
    fetchJson<{ success: boolean; project: JansevaProjectRecord }>(
      `/api/janseva/admin/projects/${encodeURIComponent(projectId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      true
    ),

  updateVolunteerStatus: (id: number, status: 'pending' | 'approved' | 'rejected', adminNotes = '') =>
    fetchJson<{ success: boolean }>(
      `/api/janseva/admin/volunteers/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, adminNotes }),
      },
      true
    ),

  upsertVillage: (payload: {
    villageName: string;
    representativeName: string;
    representativeRole: string;
    contactStatus: 'सक्रिय संपर्क' | 'प्रारंभिक संवाद' | 'योजनाबद्ध';
    serviceActivities: string;
    volunteerCount: number;
    phaseNumber: 1 | 2 | 3;
  }) =>
    fetchJson<{ success: boolean }>(
      '/api/janseva/admin/villages',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    ),

  deleteVillage: (id: number) =>
    fetchJson<{ success: boolean }>(`/api/janseva/admin/villages/${id}`, { method: 'DELETE' }, true),

  addActivity: (payload: {
    titleHi: string;
    titleEn?: string;
    phaseNumber: 1 | 2 | 3;
    serviceArea: string;
    villageName: string;
    activityDate: string;
    summaryHi: string;
    summaryEn?: string;
    beneficiariesNote?: string;
  }) =>
    fetchJson<{ success: boolean }>(
      '/api/janseva/admin/activities',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    ),

  deleteActivity: (id: number) =>
    fetchJson<{ success: boolean }>(`/api/janseva/admin/activities/${id}`, { method: 'DELETE' }, true),

  addGalleryItem: (payload: {
    titleHi: string;
    titleEn?: string;
    category: string;
    mediaType: 'photo' | 'video';
    mediaUrl: string;
    projectScope: ProjectScopeId;
    locationNote?: string;
    capturedDate: string;
  }) =>
    fetchJson<{ success: boolean }>(
      '/api/janseva/admin/gallery',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    ),

  deleteGalleryItem: (id: number) =>
    fetchJson<{ success: boolean }>(`/api/janseva/admin/gallery/${id}`, { method: 'DELETE' }, true),

  addDonation: (payload: {
    projectScope: ProjectScopeId;
    donorName: string;
    donorMobile?: string;
    donorVillage?: string;
    amount: number;
    paymentMode: string;
    paymentReference?: string;
    contributionDate: string;
    purposeNote?: string;
    isVerified: boolean;
  }) =>
    fetchJson<{ success: boolean; receiptNo: string }>(
      '/api/janseva/admin/donations',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    ),

  toggleDonationVerify: (id: number, isVerified: boolean) =>
    fetchJson<{ success: boolean }>(
      `/api/janseva/admin/donations/${id}/verify`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isVerified }),
      },
      true
    ),

  addExpense: (payload: {
    projectScope: ProjectScopeId;
    expenseCategory: 'material' | 'labor' | 'service' | 'other';
    descriptionHi: string;
    descriptionEn?: string;
    vendorName?: string;
    billRef?: string;
    billUrl?: string;
    amount: number;
    expenseDate: string;
    isVerified: boolean;
  }) =>
    fetchJson<{ success: boolean; voucherNo: string }>(
      '/api/janseva/admin/expenses',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    ),

  checkInterProjectTransfer: (payload: {
    fromScope: ProjectScopeId;
    toScope: ProjectScopeId;
    explicitDonorConsent: boolean;
    formalAuthorization: boolean;
    consentRef: string;
  }) =>
    fetchJson<{ success: boolean; message: string }>(
      '/api/janseva/admin/transfer-check',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    ),

  addMonthlyReport: (payload: {
    projectScope: ProjectScopeId;
    reportMonth: string;
    titleHi: string;
    titleEn?: string;
    summaryHi: string;
    summaryEn?: string;
    reportUrl?: string;
  }) =>
    fetchJson<{ success: boolean }>(
      '/api/janseva/admin/monthly-reports',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    ),

  addDocument: (payload: {
    projectScope: ProjectScopeId;
    docType: 'bill' | 'land_record' | 'legal_approval' | 'audit_report' | 'other';
    titleHi: string;
    titleEn?: string;
    referenceNo?: string;
    docUrl?: string;
    issueDate: string;
  }) =>
    fetchJson<{ success: boolean }>(
      '/api/janseva/admin/documents',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    ),
};
