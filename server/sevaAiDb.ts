import crypto from 'crypto';
import { db } from './db.js';

export interface SevaAiSettingsRow {
  id: number;
  ai_voice_enabled: number;
  ai_chat_enabled: number;
  my_coupon_enabled: number;
  test_mode: number;
  voice_name: string;
  greeting_hi: string;
  privacy_notice_hi: string;
  store_conversation_logs: number;
  store_voice_audio: number;
  otp_expiry_seconds: number;
  otp_max_attempts: number;
  otp_cooldown_seconds: number;
  mobile_otp_mode: 'test' | 'webhook';
  mobile_test_otp_code: string;
  sms_webhook_url: string;
  daily_ai_budget_usd: number;
  daily_ai_request_limit: number;
  updated_by: string;
  updated_at: string;
}

export function initializeSevaAiDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS seva_ai_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      ai_voice_enabled INTEGER NOT NULL DEFAULT 0,
      ai_chat_enabled INTEGER NOT NULL DEFAULT 0,
      my_coupon_enabled INTEGER NOT NULL DEFAULT 0,
      test_mode INTEGER NOT NULL DEFAULT 1,
      voice_name TEXT NOT NULL DEFAULT 'Kore',
      greeting_hi TEXT NOT NULL DEFAULT 'जय श्री राम! मैं प्रभु रामजी ट्रस्ट AI सेवा सहायक हूँ। आप मुझसे ट्रस्ट, लकी ड्रॉ कूपन, नियमों और सहयोग के बारे में हिंदी में पूछ सकते हैं।',
      privacy_notice_hi TEXT NOT NULL DEFAULT 'यह केवल वेबसाइट-आधारित AI सेवा है (किसी व्यक्तिगत मोबाइल पर कॉल नहीं होती)। आपकी आवाज़ की रिकॉर्डिंग बिना अनुमति सेव नहीं की जाती।',
      store_conversation_logs INTEGER NOT NULL DEFAULT 1,
      store_voice_audio INTEGER NOT NULL DEFAULT 0,
      otp_expiry_seconds INTEGER NOT NULL DEFAULT 300,
      otp_max_attempts INTEGER NOT NULL DEFAULT 5,
      otp_cooldown_seconds INTEGER NOT NULL DEFAULT 45,
      mobile_otp_mode TEXT NOT NULL DEFAULT 'test' CHECK (mobile_otp_mode IN ('test', 'webhook')),
      mobile_test_otp_code TEXT NOT NULL DEFAULT '123456',
      sms_webhook_url TEXT NOT NULL DEFAULT '',
      daily_ai_budget_usd REAL NOT NULL DEFAULT 5.0,
      daily_ai_request_limit INTEGER NOT NULL DEFAULT 500,
      updated_by TEXT NOT NULL DEFAULT 'System Seed',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS seva_ai_knowledge_base (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL CHECK (
        category IN (
          'trust_intro',
          'campaign_details',
          'coupon_price',
          'total_quantity',
          'prize_list',
          'draw_date',
          'rules_regulations',
          'payment_instructions',
          'contact_details',
          'faqs'
        )
      ),
      title_hi TEXT NOT NULL,
      content_hi TEXT NOT NULL,
      content_en TEXT NOT NULL DEFAULT '',
      is_approved INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 0,
      updated_by TEXT NOT NULL DEFAULT 'System Seed',
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_seva_kb_cat ON seva_ai_knowledge_base(category, is_approved);

    CREATE TABLE IF NOT EXISTS seva_ai_conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      channel TEXT NOT NULL CHECK (channel IN ('voice', 'chat')),
      user_message TEXT NOT NULL,
      assistant_reply TEXT NOT NULL,
      mic_fallback_used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_seva_conv_created ON seva_ai_conversations(created_at DESC);

    CREATE TABLE IF NOT EXISTS seva_ai_usage_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL CHECK (channel IN ('voice', 'chat', 'otp')),
      model_name TEXT NOT NULL DEFAULT '',
      input_tokens INTEGER NOT NULL DEFAULT 0,
      output_tokens INTEGER NOT NULL DEFAULT 0,
      duration_seconds REAL NOT NULL DEFAULT 0,
      estimated_cost_usd REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'ok' CHECK (status IN ('ok', 'error')),
      error_message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_seva_usage_created ON seva_ai_usage_logs(created_at DESC);

    CREATE TABLE IF NOT EXISTS coupon_otp_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      identifier_type TEXT NOT NULL CHECK (identifier_type IN ('mobile', 'email')),
      identifier_value TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      verified INTEGER NOT NULL DEFAULT 0,
      session_token_hash TEXT NOT NULL DEFAULT '',
      session_expires_at TEXT NOT NULL DEFAULT '',
      ip_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      verified_at TEXT NOT NULL DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_otp_identifier ON coupon_otp_sessions(identifier_type, identifier_value, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_otp_token_hash ON coupon_otp_sessions(session_token_hash);

    CREATE TABLE IF NOT EXISTS coupon_bulk_pdf_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_code TEXT NOT NULL UNIQUE,
      strips_per_page INTEGER NOT NULL DEFAULT 4 CHECK (strips_per_page BETWEEN 3 AND 5),
      total_coupons INTEGER NOT NULL DEFAULT 0,
      total_pages INTEGER NOT NULL DEFAULT 0,
      first_coupon_number TEXT NOT NULL DEFAULT '',
      last_coupon_number TEXT NOT NULL DEFAULT '',
      dataset_sha256 TEXT NOT NULL DEFAULT '',
      reconciled_eligible_count INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL DEFAULT 'Super Admin',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_bulk_pdf_created ON coupon_bulk_pdf_jobs(created_at DESC);

    CREATE TABLE IF NOT EXISTS lucky_draw_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      draw_code TEXT NOT NULL UNIQUE,
      draw_title TEXT NOT NULL,
      eligible_count_at_draw INTEGER NOT NULL DEFAULT 0,
      pdf_reconciled_count INTEGER NOT NULL DEFAULT 0,
      reconciled_pdf_job_id INTEGER DEFAULT NULL,
      total_prizes INTEGER NOT NULL DEFAULT 0,
      published_for_ai INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      executed_by TEXT NOT NULL DEFAULT 'Super Admin',
      executed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lucky_draw_winners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      draw_id INTEGER NOT NULL,
      prize_rank INTEGER NOT NULL,
      prize_title TEXT NOT NULL,
      coupon_number TEXT NOT NULL,
      buyer_name TEXT NOT NULL,
      buyer_mobile_masked TEXT NOT NULL DEFAULT '',
      selected_at TEXT NOT NULL,
      FOREIGN KEY (draw_id) REFERENCES lucky_draw_runs(id) ON DELETE CASCADE,
      UNIQUE (draw_id, coupon_number)
    );

    CREATE INDEX IF NOT EXISTS idx_ld_winners_draw ON lucky_draw_winners(draw_id, prize_rank);
  `);

  const now = new Date().toISOString();

  db.prepare(
    `INSERT OR IGNORE INTO seva_ai_settings (
      id, ai_voice_enabled, ai_chat_enabled, my_coupon_enabled, test_mode, updated_at
    ) VALUES (1, 0, 0, 0, 1, ?)`
  ).run(now);

  const kbCount = (db.prepare('SELECT COUNT(*) as cnt FROM seva_ai_knowledge_base').get() as { cnt: number }).cnt;
  if (kbCount === 0) {
    const ins = db.prepare(`
      INSERT INTO seva_ai_knowledge_base (
        category, title_hi, content_hi, content_en, is_approved, display_order, updated_by, updated_at
      ) VALUES (?, ?, ?, ?, 1, ?, 'System Seed', ?)
    `);

    const seedItems: Array<[string, string, string, string, number]> = [
      [
        'trust_intro',
        'प्रभु रामजी ट्रस्ट परिचय',
        'प्रभु रामजी ट्रस्ट (Prabhu Ram Ji Trust), ग्राम गलगाँव, तहसील सनावद, जिला खरगोन (मध्य प्रदेश - 451111) में माँ नर्मदा परिक्रमा मार्ग पर स्थित एक समर्पित धार्मिक एवं जनसेवा न्यास है। यहाँ प्रतिदिन प्रातः 6 बजे से निःशुल्क चाय सेवा, प्रत्येक शनिवार शाम महाभंडारा, निराश्रित गौसेवा एवं आश्रम निर्माण कार्य संचालित हैं। अध्यक्ष: श्री गुलाबचंद जी, सचिव: श्री दिनेश जी, कोषाध्यक्ष: श्रीमती चम्पा बाई।',
        'Prabhu Ram Ji Trust is located in Gram Galgaon, Tehsil Sanawad, Dist. Khargone (MP 451111) along the Maa Narmada Parikrama route, dedicated to daily free tea seva, Saturday bhandara, Gaushala care, and Ashram construction.',
        1,
      ],
      [
        'campaign_details',
        'पावन सेवा लकी ड्रॉ कूपन अभियान',
        'ट्रस्ट के आश्रम, मंदिर एवं गौसेवा निर्माण प्रकल्पों के सहायतार्थ लकी ड्रॉ कूपन अभियान एडमिन नियंत्रण में संचालित होता है। कूपन बुकिंग व कूपन जनरेशन केवल तभी सक्रिय होते हैं जब ट्रस्ट एडमिन इन्हें आधिकारिक रूप से चालू (ON) करता है।',
        'The Lucky Draw Coupon Campaign supports Ashram and Gaushala services and is strictly controlled by Trust Admin toggles.',
        2,
      ],
      [
        'coupon_price',
        'कूपन सहयोग राशि',
        'प्रत्येक सेवा कूपन की निर्धारित सहयोग राशि ट्रस्ट एडमिन सेटिंग के अनुसार ₹200 प्रति कूपन है (वर्तमान लाइव मूल्य सिस्टम से सत्यापित होता है)।',
        'Each Lucky Draw coupon contribution is configured by Trust Admin (default ₹200 per coupon).',
        3,
      ],
      [
        'total_quantity',
        'कुल कूपन संख्या एवं सीरियल व्यवस्था',
        'प्रत्येक सत्यापित भुगतान पर अद्वितीय क्रमिक कूपन नंबर (जैसे PRRT-LD-2026-0001) जारी होता है। कुल जारी कूपन संख्या एडमिन द्वारा नियंत्रित होती है।',
        'Each verified payment generates unique sequential coupon numbers controlled by Trust Admin.',
        4,
      ],
      [
        'prize_list',
        'पुरस्कार सूची (Admin Approved Only)',
        'पुरस्कारों की आधिकारिक सूची केवल ट्रस्ट एडमिन द्वारा अनुमोदित व प्रकाशित किए जाने पर ही लागू होती है। बिना एडमिन अनुमोदन के कोई भी पुरस्कार घोषित नहीं माना जाता।',
        'Official prize list applies strictly as approved and published by Trust Admin.',
        5,
      ],
      [
        'draw_date',
        'लकी ड्रॉ तिथि एवं परिणाम घोषणा',
        'लकी ड्रॉ की आधिकारिक तिथि व विजेता परिणाम केवल ट्रस्ट एडमिन द्वारा निर्धारित व प्रकाशित किए जाते हैं। वेबसाइट पर केवल एडमिन द्वारा प्रकाशित आधिकारिक परिणाम ही मान्य होते हैं।',
        'Lucky Draw dates and winner results are valid only when officially set and published by Trust Admin.',
        6,
      ],
      [
        'rules_regulations',
        'नियम एवं शर्तें (Rules & Compliance)',
        'केवल पूर्णतः सत्यापित भुगतान (Verified Payment) वाले वैध कूपन ही लकी ड्रॉ में शामिल किए जाते हैं। पेंडिंग या असफल भुगतान शामिल नहीं होते। एक कूपन एक ड्रॉ में केवल एक बार ही पात्र होता है।',
        'Only valid coupons with server-verified payments are eligible for Lucky Draw; pending or failed payments are excluded and duplicate entries are strictly blocked.',
        7,
      ],
      [
        'payment_instructions',
        'आधिकारिक भुगतान निर्देश',
        'श्रद्धालु वेबसाइट के आधिकारिक दान एवं कूपन अनुभाग में प्रदर्शित ट्रस्ट UPI ID (dineshbirla312@ybl), QR कोड अथवा IDBI बैंक खाता (A/c: 1285104000034520, IFSC: IBKL0001285, सनावद शाखा) के माध्यम से ही सहयोग करें।',
        'Devotees should pay only through the official Trust UPI (dineshbirla312@ybl), QR code, or IDBI Bank account (A/c: 1285104000034520, IFSC: IBKL0001285).',
        8,
      ],
      [
        'contact_details',
        'संपर्क व कूपन सहायता',
        'आधिकारिक ईमेल: dineshbirla312@gmail.com | हेल्पलाइन: +91 95753 01233, +91 97538 46104 | पता: ग्राम गलगाँव, सनावद, जिला खरगोन (म.प्र.) - 451111। खोया हुआ कूपन "MY COUPON – मेरा कूपन" में OTP सत्यापन द्वारा पुनः डाउनलोड किया जा सकता है।',
        'Official Email: dineshbirla312@gmail.com | Helpline: +91 95753 01233. Lost verified coupons can be recovered securely via OTP in My Coupon.',
        9,
      ],
      [
        'faqs',
        'सामान्य प्रश्न (FAQs)',
        '1. क्या मेरा कूपन खो जाए तो वापस मिलेगा? हाँ, यदि भुगतान सत्यापित है तो MY COUPON – मेरा कूपन में पंजीकृत मोबाइल या ईमेल OTP से कूपन डाउनलोड किया जा सकता है।\n2. क्या दोबारा डाउनलोड करने पर नया कूपन नंबर बनता है? नहीं, हमेशा आपका वही मूल कूपन नंबर डाउनलोड होता है।',
        'Lost verified coupons can be re-downloaded via My Coupon OTP without generating duplicate numbers or duplicate draw entries.',
        10,
      ],
    ];

    db.transaction(() => {
      for (const [cat, title, hi, en, order] of seedItems) {
        ins.run(cat, title, hi, en, order, now);
      }
    })();
  }
}

export function getSevaAiSettings(): SevaAiSettingsRow {
  return db.prepare('SELECT * FROM seva_ai_settings WHERE id = 1').get() as SevaAiSettingsRow;
}

export function hashOtpValue(value: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(value.trim()).digest('hex');
}

export function getTodayUsageSummary() {
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const row = db
    .prepare(
      `SELECT
        COUNT(*) as totalRequests,
        COALESCE(SUM(input_tokens), 0) as totalInputTokens,
        COALESCE(SUM(output_tokens), 0) as totalOutputTokens,
        COALESCE(SUM(duration_seconds), 0) as totalVoiceSeconds,
        COALESCE(SUM(estimated_cost_usd), 0) as totalCostUsd
      FROM seva_ai_usage_logs
      WHERE created_at LIKE ?`
    )
    .get(`${todayPrefix}%`) as {
    totalRequests: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    totalVoiceSeconds: number;
    totalCostUsd: number;
  };
  return row;
}

export function recordSevaAiUsage(params: {
  channel: 'voice' | 'chat' | 'otp';
  modelName: string;
  inputTokens?: number;
  outputTokens?: number;
  durationSeconds?: number;
  estimatedCostUsd?: number;
  status?: 'ok' | 'error';
  errorMessage?: string;
}) {
  try {
    db.prepare(
      `INSERT INTO seva_ai_usage_logs (
        channel, model_name, input_tokens, output_tokens, duration_seconds,
        estimated_cost_usd, status, error_message, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      params.channel,
      params.modelName,
      Math.max(0, Math.round(params.inputTokens || 0)),
      Math.max(0, Math.round(params.outputTokens || 0)),
      Math.max(0, Number(params.durationSeconds || 0)),
      Math.max(0, Number(params.estimatedCostUsd || 0)),
      params.status || 'ok',
      params.errorMessage || '',
      new Date().toISOString()
    );
  } catch (err) {
    console.error('[SevaAI Usage Log Error]', err);
  }
}

export function recordSevaAiConversation(params: {
  sessionId: string;
  channel: 'voice' | 'chat';
  userMessage: string;
  assistantReply: string;
  micFallbackUsed?: boolean;
}) {
  try {
    const settings = getSevaAiSettings();
    if (!settings?.store_conversation_logs) return;
    const cleanUser = params.userMessage.trim();
    const cleanAssistant = params.assistantReply.trim();
    if (!cleanUser && !cleanAssistant) return;

    db.prepare(
      `INSERT INTO seva_ai_conversations (
        session_id, channel, user_message, assistant_reply, mic_fallback_used, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      params.sessionId.slice(0, 80),
      params.channel,
      cleanUser.slice(0, 2000),
      cleanAssistant.slice(0, 3000),
      params.micFallbackUsed ? 1 : 0,
      new Date().toISOString()
    );
  } catch (err) {
    console.error('[SevaAI Conversation Log Error]', err);
  }
}

export function buildVerifiedKnowledgeContext(): string {
  const ldSettings = db.prepare('SELECT * FROM lucky_draw_settings WHERE id = 1').get() as any;
  const kbRows = db
    .prepare(
      'SELECT category, title_hi, content_hi, content_en FROM seva_ai_knowledge_base WHERE is_approved = 1 ORDER BY display_order ASC, id ASC'
    )
    .all() as Array<{ category: string; title_hi: string; content_hi: string; content_en: string }>;

  const publishedRuns = db
    .prepare('SELECT * FROM lucky_draw_runs WHERE published_for_ai = 1 ORDER BY executed_at DESC LIMIT 5')
    .all() as any[];

  const eligibleStats = db
    .prepare(
      `SELECT COUNT(DISTINCT c.coupon_number) as eligibleCount
       FROM lucky_draw_coupons c
       INNER JOIN lucky_draw_payments p ON c.payment_id = p.id
       WHERE p.payment_status = 'verified' AND c.status = 'valid'`
    )
    .get() as { eligibleCount: number };

  const lines: string[] = [
    '=== LIVE ADMIN SYSTEM STATUS (SOURCE OF TRUTH) ===',
    `Lucky Draw Master Status: ${ldSettings?.master_enabled ? 'ON' : 'OFF'}`,
    `Booking Open: ${ldSettings?.booking_enabled ? 'YES' : 'NO'}`,
    `Ticket Price: ₹${Number(ldSettings?.ticket_price) || 200}`,
    `Campaign Title: ${ldSettings?.campaign_title || 'प्रभु रामजी ट्रस्ट · पावन सेवा लकी ड्रॉ कूपन 2026'}`,
    `Campaign Subtitle: ${ldSettings?.campaign_subtitle || ''}`,
    `Total Verified Eligible Coupons Issued So Far: ${eligibleStats?.eligibleCount || 0}`,
    '',
    '=== ADMIN-APPROVED VERIFIED KNOWLEDGE BASE ===',
  ];

  for (const row of kbRows) {
    lines.push(`[${row.category}] ${row.title_hi}: ${row.content_hi}`);
    if (row.content_en) {
      lines.push(`(EN): ${row.content_en}`);
    }
  }

  lines.push('');
  lines.push('=== OFFICIALLY PUBLISHED LUCKY DRAW WINNERS (BY ADMIN) ===');
  if (publishedRuns.length === 0) {
    lines.push('No Lucky Draw results have been published by Trust Admin yet. Clearly tell users that official draw results are not published yet.');
  } else {
    for (const run of publishedRuns) {
      const winners = db
        .prepare('SELECT prize_rank, prize_title, coupon_number, buyer_name FROM lucky_draw_winners WHERE draw_id = ? ORDER BY prize_rank ASC')
        .all(run.id) as any[];
      lines.push(`Draw "${run.draw_title}" (${run.draw_code}, Date: ${run.executed_at}):`);
      for (const w of winners) {
        lines.push(`  - Rank ${w.prize_rank} (${w.prize_title}): Coupon ${w.coupon_number} — ${w.buyer_name}`);
      }
    }
  }

  return lines.join('\n');
}

export function getEligibleCouponsForPrintAndDraw() {
  const rows = db
    .prepare(
      `SELECT
        c.id, c.coupon_number, c.serial_seq, c.sample_id, c.number_prefix,
        c.payment_id, c.order_id, c.buyer_name, c.buyer_mobile, c.buyer_email,
        c.amount, c.status, c.issued_at,
        p.payment_status, p.payment_ref, p.verified_at
      FROM lucky_draw_coupons c
      INNER JOIN lucky_draw_payments p ON c.payment_id = p.id
      WHERE p.payment_status = 'verified' AND c.status = 'valid'
      ORDER BY c.serial_seq ASC, c.id ASC`
    )
    .all() as any[];

  // Strict deduplication guarantee by coupon_number
  const seen = new Set<string>();
  const uniqueCoupons: any[] = [];
  for (const r of rows) {
    const key = String(r.coupon_number || '').trim().toUpperCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    uniqueCoupons.push(r);
  }

  const excludedStats = db
    .prepare(
      `SELECT COUNT(*) as excludedCount
       FROM lucky_draw_coupons c
       INNER JOIN lucky_draw_payments p ON c.payment_id = p.id
       WHERE p.payment_status != 'verified' OR c.status != 'valid'`
    )
    .get() as { excludedCount: number };

  const pendingPaymentsCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM lucky_draw_payments WHERE payment_status != 'verified'").get() as {
      cnt: number;
    }
  ).cnt;

  const digestSource = uniqueCoupons.map((c) => `${c.coupon_number}:${c.payment_id}:${c.serial_seq}`).join('|');
  const datasetSha256 = crypto.createHash('sha256').update(digestSource).digest('hex');

  return {
    uniqueCoupons,
    eligibleCount: uniqueCoupons.length,
    excludedCount: (excludedStats?.excludedCount || 0) + pendingPaymentsCount,
    datasetSha256,
  };
}
