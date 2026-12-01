import { LuckyDrawCoupon, LuckyDrawSample } from './luckyDraw';

export interface PublishedDrawWinner {
  prize_rank: number;
  prize_title: string;
  coupon_number: string;
  buyer_name: string;
  buyer_mobile_masked: string;
}

export interface PublishedDrawSummary {
  id: number;
  drawCode: string;
  drawTitle: string;
  executedAt: string;
  eligibleCountAtDraw: number;
  winners: PublishedDrawWinner[];
}

export interface SevaAiPublicStatus {
  aiVoiceEnabled: boolean;
  aiChatEnabled: boolean;
  myCouponEnabled: boolean;
  testMode: boolean;
  greetingHi: string;
  privacyNoticeHi: string;
  mobileOtpMode: 'test' | 'webhook';
  campaignTitle: string;
  ticketPrice: number;
  publishedDraws: PublishedDrawSummary[];
}

export interface SevaAiSettings {
  aiVoiceEnabled: boolean;
  aiChatEnabled: boolean;
  myCouponEnabled: boolean;
  testMode: boolean;
  voiceName: string;
  greetingHi: string;
  privacyNoticeHi: string;
  storeConversationLogs: boolean;
  storeVoiceAudio: boolean;
  otpExpirySeconds: number;
  otpMaxAttempts: number;
  otpCooldownSeconds: number;
  mobileOtpMode: 'test' | 'webhook';
  mobileTestOtpCode: string;
  smsWebhookUrl: string;
  dailyAiBudgetUsd: number;
  dailyAiRequestLimit: number;
  updatedBy: string;
  updatedAt: string;
}

export type KnowledgeCategory =
  | 'trust_intro'
  | 'campaign_details'
  | 'coupon_price'
  | 'total_quantity'
  | 'prize_list'
  | 'draw_date'
  | 'rules_regulations'
  | 'payment_instructions'
  | 'contact_details'
  | 'faqs';

export interface SevaAiKnowledgeEntry {
  id: number;
  category: KnowledgeCategory;
  title_hi: string;
  content_hi: string;
  content_en: string;
  is_approved: number;
  display_order: number;
  updated_by: string;
  updated_at: string;
}

export interface SevaAiConversation {
  id: number;
  session_id: string;
  channel: 'voice' | 'chat';
  user_message: string;
  assistant_reply: string;
  mic_fallback_used: number;
  created_at: string;
}

export interface SevaAiUsageLog {
  id: number;
  channel: 'voice' | 'chat' | 'otp';
  model_name: string;
  input_tokens: number;
  output_tokens: number;
  duration_seconds: number;
  estimated_cost_usd: number;
  status: 'ok' | 'error';
  error_message: string;
  created_at: string;
}

export interface OtpAuditLog {
  id: number;
  identifier_type: 'mobile' | 'email';
  identifier_value: string;
  attempts: number;
  verified: number;
  ip_address: string;
  created_at: string;
  verified_at: string;
}

export interface BulkPdfJob {
  id: number;
  job_code: string;
  strips_per_page: 3 | 4 | 5;
  total_coupons: number;
  total_pages: number;
  first_coupon_number: string;
  last_coupon_number: string;
  dataset_sha256: string;
  reconciled_eligible_count: number;
  created_by: string;
  created_at: string;
}

export interface LuckyDrawRunRecord {
  id: number;
  draw_code: string;
  draw_title: string;
  eligible_count_at_draw: number;
  pdf_reconciled_count: number;
  reconciled_pdf_job_id: number | null;
  total_prizes: number;
  published_for_ai: number;
  publishedForAi: boolean;
  notes: string;
  executed_by: string;
  executed_at: string;
  winners: Array<{
    id: number;
    draw_id: number;
    prize_rank: number;
    prize_title: string;
    coupon_number: string;
    buyer_name: string;
    buyer_mobile_masked: string;
    selected_at: string;
  }>;
}

export interface SevaAiUsageTotals {
  totalRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalVoiceSeconds: number;
  totalCostUsd: number;
}

export interface SevaAiDashboardData {
  success: boolean;
  settings: SevaAiSettings;
  knowledgeBase: SevaAiKnowledgeEntry[];
  conversations: SevaAiConversation[];
  usageLogs: SevaAiUsageLog[];
  otpLogs: OtpAuditLog[];
  bulkPdfJobs: BulkPdfJob[];
  drawRuns: LuckyDrawRunRecord[];
  metrics: {
    today: SevaAiUsageTotals;
    allTime: SevaAiUsageTotals;
    eligibleCouponCount: number;
    excludedCouponCount: number;
    datasetSha256: string;
  };
}

export interface BulkPdfCouponItem extends LuckyDrawCoupon {
  paymentRef?: string;
  sample?: LuckyDrawSample;
}

export interface BulkPdfPreviewDataset {
  success: boolean;
  eligibleCount: number;
  excludedCount: number;
  datasetSha256: string;
  campaignTitle: string;
  firstCouponNumber: string;
  lastCouponNumber: string;
  coupons: BulkPdfCouponItem[];
}
