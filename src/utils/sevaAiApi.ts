import { getStoredAdminToken } from './certificateApi';
import { LuckyDrawCoupon } from '../types/luckyDraw';
import {
  BulkPdfJob,
  BulkPdfPreviewDataset,
  KnowledgeCategory,
  SevaAiDashboardData,
  SevaAiPublicStatus,
  SevaAiSettings,
} from '../types/sevaAi';

async function sevaRequest<T>(
  url: string,
  options: RequestInit = {},
  requiresAuth = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (requiresAuth) {
    const token = getStoredAdminToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const msg =
      typeof data === 'object' && data && 'error' in data
        ? String((data as any).error)
        : `HTTP ${res.status}`;
    throw new Error(msg);
  }

  return data as T;
}

export const SevaAiApi = {
  // Public Endpoints
  async getPublicStatus(): Promise<SevaAiPublicStatus> {
    const data = await sevaRequest<{ success: boolean; status: SevaAiPublicStatus }>(
      '/api/public/seva-ai/status'
    );
    return data.status;
  },

  async sendChatMessage(payload: {
    message: string;
    sessionId: string;
    history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    micFallbackUsed?: boolean;
  }): Promise<{ success: boolean; reply: string; sessionId: string }> {
    return sevaRequest('/api/public/seva-ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async requestCouponOtp(payload: {
    identifierType: 'mobile' | 'email';
    identifierValue: string;
  }): Promise<{
    success: boolean;
    expiresInSeconds: number;
    deliveryMode: string;
    testModeHint?: string;
    message: string;
  }> {
    return sevaRequest('/api/public/my-coupon/request-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async verifyCouponOtp(payload: {
    identifierType: 'mobile' | 'email';
    identifierValue: string;
    otp: string;
  }): Promise<{
    success: boolean;
    recoveryToken: string;
    expiresInSeconds: number;
    message: string;
  }> {
    return sevaRequest('/api/public/my-coupon/verify-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async fetchRecoveredCoupons(recoveryToken: string): Promise<{
    success: boolean;
    verifiedIdentifier: string;
    identifierType: 'mobile' | 'email';
    coupons: LuckyDrawCoupon[];
  }> {
    return sevaRequest('/api/public/my-coupon/coupons', {
      headers: {
        'x-recovery-token': recoveryToken,
      },
    });
  },

  // Protected Admin Endpoints
  async getDashboard(): Promise<SevaAiDashboardData> {
    return sevaRequest('/api/admin/seva-ai/dashboard', {}, true);
  },

  async updateSettings(payload: Partial<SevaAiSettings>): Promise<{
    success: boolean;
    settings: SevaAiSettings;
    message: string;
  }> {
    return sevaRequest(
      '/api/admin/seva-ai/settings',
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      true
    );
  },

  async createKnowledgeEntry(payload: {
    category: KnowledgeCategory;
    titleHi: string;
    contentHi: string;
    contentEn?: string;
    isApproved?: boolean;
    displayOrder?: number;
  }): Promise<{ success: boolean; message: string }> {
    return sevaRequest(
      '/api/admin/seva-ai/knowledge',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    );
  },

  async updateKnowledgeEntry(
    id: number,
    payload: Partial<{
      category: KnowledgeCategory;
      titleHi: string;
      contentHi: string;
      contentEn: string;
      isApproved: boolean;
      displayOrder: number;
    }>
  ): Promise<{ success: boolean; message: string }> {
    return sevaRequest(
      `/api/admin/seva-ai/knowledge/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      true
    );
  },

  async deleteKnowledgeEntry(id: number): Promise<{ success: boolean; message: string }> {
    return sevaRequest(
      `/api/admin/seva-ai/knowledge/${id}`,
      { method: 'DELETE' },
      true
    );
  },

  async adminLookupCoupons(query: string): Promise<{ success: boolean; coupons: any[] }> {
    return sevaRequest(
      `/api/admin/seva-ai/my-coupon/lookup?q=${encodeURIComponent(query)}`,
      {},
      true
    );
  },

  async getBulkPdfPreview(): Promise<BulkPdfPreviewDataset> {
    return sevaRequest('/api/admin/seva-ai/bulk-pdf/preview', {}, true);
  },

  async recordBulkPdfJob(stripsPerPage: 3 | 4 | 5): Promise<{ success: boolean; job: BulkPdfJob }> {
    return sevaRequest(
      '/api/admin/seva-ai/bulk-pdf/jobs',
      {
        method: 'POST',
        body: JSON.stringify({ stripsPerPage }),
      },
      true
    );
  },

  async executeLuckyDraw(payload: {
    drawTitle: string;
    prizes: Array<{ prizeRank: number; prizeTitle: string }>;
    reconciledPdfJobId?: number | null;
    confirmDrawExecution: boolean;
    notes?: string;
  }): Promise<{
    success: boolean;
    drawId: number;
    drawCode: string;
    winners: any[];
    message: string;
  }> {
    return sevaRequest(
      '/api/admin/seva-ai/lucky-draw/execute',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    );
  },

  async togglePublishDraw(drawId: number, publishedForAi: boolean): Promise<{ success: boolean; message: string }> {
    return sevaRequest(
      `/api/admin/seva-ai/lucky-draw/runs/${drawId}/publish`,
      {
        method: 'PATCH',
        body: JSON.stringify({ publishedForAi }),
      },
      true
    );
  },
};
