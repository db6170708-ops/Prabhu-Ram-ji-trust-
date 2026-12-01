import express, { Request, Response } from 'express';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { GoogleGenAI } from '@google/genai';
import { db } from './db.js';
import { AuthenticatedRequest, getClientIp, requireAdmin } from './certificatesRouter.js';
import {
  buildVerifiedKnowledgeContext,
  getEligibleCouponsForPrintAndDraw,
  getSevaAiSettings,
  getTodayUsageSummary,
  hashOtpValue,
  recordSevaAiConversation,
  recordSevaAiUsage,
} from './sevaAiDb.js';

function recordSevaAudit(action: string, actor: string, actorRole: string, details: string, ip: string) {
  try {
    db.prepare(
      `INSERT INTO lucky_draw_audit_logs
       (action, actor, actor_role, previous_state, new_state, details, ip_address, created_at)
       VALUES (?, ?, ?, '', '', ?, ?, ?)`
    ).run(action, actor, actorRole, details, ip, new Date().toISOString());
  } catch (err) {
    console.error('[SevaAI Audit Error]', err);
  }
}

function mapSettings(row: any) {
  return {
    aiVoiceEnabled: Boolean(row.ai_voice_enabled),
    aiChatEnabled: Boolean(row.ai_chat_enabled),
    myCouponEnabled: Boolean(row.my_coupon_enabled),
    testMode: Boolean(row.test_mode),
    voiceName: row.voice_name || 'Kore',
    greetingHi: row.greeting_hi || '',
    privacyNoticeHi: row.privacy_notice_hi || '',
    storeConversationLogs: Boolean(row.store_conversation_logs),
    storeVoiceAudio: Boolean(row.store_voice_audio),
    otpExpirySeconds: Number(row.otp_expiry_seconds) || 300,
    otpMaxAttempts: Number(row.otp_max_attempts) || 5,
    otpCooldownSeconds: Number(row.otp_cooldown_seconds) || 45,
    mobileOtpMode: row.mobile_otp_mode === 'webhook' ? 'webhook' : 'test',
    mobileTestOtpCode: row.mobile_test_otp_code || '123456',
    smsWebhookUrl: row.sms_webhook_url || '',
    dailyAiBudgetUsd: Number(row.daily_ai_budget_usd) || 5.0,
    dailyAiRequestLimit: Number(row.daily_ai_request_limit) || 500,
    updatedBy: row.updated_by || 'System',
    updatedAt: row.updated_at || '',
  };
}

function mapSample(row: any) {
  if (!row) return undefined;
  return {
    id: row.id,
    name: row.name,
    sampleFileType: row.sample_file_type,
    sampleDataUrl: row.sample_data_url,
    widthPx: row.width_px,
    heightPx: row.height_px,
    numberPrefix: row.number_prefix,
    padLength: row.pad_length,
    startNumber: row.start_number,
    serialXPct: row.serial_x_pct,
    serialYPct: row.serial_y_pct,
    serialFontSize: row.serial_font_size,
    serialColor: row.serial_color,
    nameXPct: row.name_x_pct,
    nameYPct: row.name_y_pct,
    nameFontSize: row.name_font_size,
    nameColor: row.name_color,
    showQr: Boolean(row.show_qr),
    qrXPct: row.qr_x_pct,
    qrYPct: row.qr_y_pct,
    qrSizePx: row.qr_size_px,
    isActive: Boolean(row.is_active),
  };
}

async function sendOtpEmail(recipientEmail: string, otpCode: string, expiryMinutes: number): Promise<boolean> {
  const smtpUser = process.env.SMTP_USER || 'dineshbirla312@gmail.com';
  const smtpPass = (process.env.SMTP_PASS || 'njkaykwmupdsqznj').replace(/\s+/g, '');
  const fromAddress = process.env.SMTP_FROM || `"${process.env.SMTP_FROM_NAME || 'प्रभु रामजी ट्रस्ट'}" <${smtpUser}>`;

  if (!smtpPass) return false;

  const port = Number(process.env.SMTP_PORT) || 465;
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const transporter = nodemailer.createTransport(
    host.includes('gmail')
      ? { service: 'gmail', auth: { user: smtpUser, pass: smtpPass } }
      : { host, port, secure: port === 465, auth: { user: smtpUser, pass: smtpPass }, tls: { rejectUnauthorized: false } }
  );

  await transporter.sendMail({
    from: fromAddress,
    to: recipientEmail,
    subject: `मेरा कूपन सत्यापन OTP: ${otpCode} — प्रभु रामजी ट्रस्ट`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;border:2px solid #0f4d3a;border-radius:16px;overflow:hidden;">
        <div style="background:#041610;color:#fef3c7;padding:20px;text-align:center;">
          <h2 style="margin:0;">प्रभु रामजी ट्रस्ट — कूपन रिकवरी सत्यापन</h2>
          <p style="margin:6px 0 0;font-size:12px;color:#a7f3d0;">ग्राम गलगाँव, सनावद, खरगोन (म.प्र.)</p>
        </div>
        <div style="padding:24px;background:#ffffff;color:#1c1917;">
          <p>आपके <strong>MY COUPON – मेरा कूपन</strong> सत्यापन हेतु वन-टाइम पासवर्ड (OTP) नीचे दिया गया है:</p>
          <div style="margin:18px 0;padding:16px;text-align:center;background:#FAF7F2;border:2px dashed #d97706;border-radius:12px;">
            <span style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#0f4d3a;font-family:monospace;">${otpCode}</span>
          </div>
          <p style="font-size:13px;color:#57534e;">यह OTP अगले <strong>${expiryMinutes} मिनट</strong> तक मान्य है। इसे किसी अनजान व्यक्ति के साथ साझा न करें।</p>
        </div>
      </div>
    `,
  });
  return true;
}

export function createSevaAiRouter() {
  const router = express.Router();

  // =========================================================================
  // 1. PUBLIC STATUS & PUBLISHED DRAW RESULTS (STRICTLY DEFAULT OFF)
  // =========================================================================
  router.get('/public/seva-ai/status', (_req: Request, res: Response) => {
    try {
      const settings = getSevaAiSettings();
      const ldSettings = db.prepare('SELECT * FROM lucky_draw_settings WHERE id = 1').get() as any;

      const publishedDraws = db
        .prepare('SELECT * FROM lucky_draw_runs WHERE published_for_ai = 1 ORDER BY executed_at DESC LIMIT 5')
        .all() as any[];

      const drawsWithWinners = publishedDraws.map((run) => ({
        id: run.id,
        drawCode: run.draw_code,
        drawTitle: run.draw_title,
        executedAt: run.executed_at,
        eligibleCountAtDraw: run.eligible_count_at_draw,
        winners: db
          .prepare('SELECT prize_rank, prize_title, coupon_number, buyer_name, buyer_mobile_masked FROM lucky_draw_winners WHERE draw_id = ? ORDER BY prize_rank ASC')
          .all(run.id),
      }));

      res.json({
        success: true,
        status: {
          aiVoiceEnabled: Boolean(settings?.ai_voice_enabled),
          aiChatEnabled: Boolean(settings?.ai_chat_enabled),
          myCouponEnabled: Boolean(settings?.my_coupon_enabled),
          testMode: Boolean(settings?.test_mode),
          greetingHi: settings?.greeting_hi || '',
          privacyNoticeHi: settings?.privacy_notice_hi || '',
          mobileOtpMode: settings?.mobile_otp_mode === 'webhook' ? 'webhook' : 'test',
          campaignTitle: ldSettings?.campaign_title || 'प्रभु रामजी ट्रस्ट · पावन सेवा लकी ड्रॉ कूपन 2026',
          ticketPrice: Number(ldSettings?.ticket_price) || 200,
          publishedDraws: drawsWithWinners,
        },
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // =========================================================================
  // 2. PUBLIC AI TEXT CHATBOT (STRICTLY GROUNDED TO VERIFIED ADMIN KB)
  // =========================================================================
  router.post('/public/seva-ai/chat', async (req: Request, res: Response) => {
    try {
      const settings = getSevaAiSettings();
      if (!settings?.ai_chat_enabled) {
        res.status(403).json({
          success: false,
          error: 'AI टेक्स्ट चैट वर्तमान में एडमिन द्वारा बंद (OFF) है।',
        });
        return;
      }

      const todayUsage = getTodayUsageSummary();
      if (
        todayUsage.totalRequests >= (settings.daily_ai_request_limit || 500) ||
        todayUsage.totalCostUsd >= (settings.daily_ai_budget_usd || 5)
      ) {
        res.status(429).json({
          success: false,
          error: 'आज की AI उपयोग सीमा पूरी हो चुकी है। कृपया हेल्पलाइन +91 95753 01233 पर संपर्क करें।',
        });
        return;
      }

      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      const sessionId = typeof req.body?.sessionId === 'string' && req.body.sessionId.trim()
        ? req.body.sessionId.trim()
        : `chat-${Date.now()}`;
      const micFallbackUsed = Boolean(req.body?.micFallbackUsed);
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

      if (!message) {
        res.status(400).json({ success: false, error: 'कृपया अपना प्रश्न लिखें।' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          success: false,
          error: 'सर्वर पर GEMINI_API_KEY कॉन्फ़िगर नहीं है। कृपया Settings > Secrets की जांच करें।',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const verifiedContext = buildVerifiedKnowledgeContext();
      const historyText = history
        .map((h: any) => `${h?.role === 'assistant' ? 'Assistant' : 'Devotee'}: ${String(h?.text || '').slice(0, 400)}`)
        .join('\n');

      const systemInstruction = `You are "Prabhu Ramji Trust AI Seva Assistant" (प्रभु रामजी ट्रस्ट AI सेवा सहायक) for https://prabhuramjitrustram.ai.studio/.

MANDATORY GROUNDING RULES:
1. Respond in clear, polite Hindi (Devanagari) by default, or simple English if the user asks exclusively in English.
2. Answer ONLY from the ADMIN-APPROVED VERIFIED KNOWLEDGE BASE and OFFICIALLY PUBLISHED WINNERS below.
3. NEVER invent, estimate, or promise prizes, Lucky Draw dates, winners, or payment confirmations. If information is missing or not yet published by Admin, clearly say: "यह जानकारी अभी ट्रस्ट एडमिन द्वारा आधिकारिक रूप से प्रकाशित नहीं की गई है।"
4. Never trigger or claim authority over admin tasks or payments. Tell users this is purely website-based AI help (no calls to any personal mobile).
5. If asked how to recover a lost coupon, direct them to "MY COUPON – मेरा कूपन" using their registered mobile or email OTP.

${verifiedContext}`;

      const prompt = historyText
        ? `Previous conversation:\n${historyText}\n\nDevotee current question: ${message}`
        : message;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      const replyText = (response.text || '').trim() || 'क्षमा करें, अभी उत्तर प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।';
      const usageMeta: any = (response as any).usageMetadata || {};
      const inputTokens = Number(usageMeta.promptTokenCount || Math.ceil((systemInstruction.length + prompt.length) / 4));
      const outputTokens = Number(usageMeta.candidatesTokenCount || Math.ceil(replyText.length / 4));
      const estimatedCostUsd = Number((((inputTokens * 0.15) + (outputTokens * 0.6)) / 1_000_000).toFixed(6));

      recordSevaAiUsage({
        channel: 'chat',
        modelName: 'gemini-4-hydrogen',
        inputTokens,
        outputTokens,
        estimatedCostUsd,
        status: 'ok',
      });

      recordSevaAiConversation({
        sessionId,
        channel: 'chat',
        userMessage: message,
        assistantReply: replyText,
        micFallbackUsed,
      });

      res.json({
        success: true,
        reply: replyText,
        sessionId,
      });
    } catch (error: any) {
      recordSevaAiUsage({
        channel: 'chat',
        modelName: 'gemini-4-hydrogen',
        status: 'error',
        errorMessage: error?.message || 'Chat failure',
      });
      res.status(500).json({
        success: false,
        error: 'AI सेवा से उत्तर प्राप्त करने में अस्थायी समस्या आई। कृपया पुनः प्रयास करें।',
      });
    }
  });

  // =========================================================================
  // 3. PUBLIC MY COUPON OTP RECOVERY (RATE-LIMITED, ISOLATED, VERIFIED ONLY)
  // =========================================================================
  router.post('/public/my-coupon/request-otp', async (req: Request, res: Response) => {
    try {
      const settings = getSevaAiSettings();
      if (!settings?.my_coupon_enabled) {
        res.status(403).json({
          success: false,
          error: 'MY COUPON – मेरा कूपन सेवा वर्तमान में एडमिन द्वारा बंद (OFF) है।',
        });
        return;
      }

      const identifierType = req.body?.identifierType === 'email' ? 'email' : 'mobile';
      const rawIdentifier = typeof req.body?.identifierValue === 'string' ? req.body.identifierValue.trim() : '';

      let normalizedValue = '';
      if (identifierType === 'mobile') {
        normalizedValue = rawIdentifier.replace(/\D/g, '').slice(-10);
        if (normalizedValue.length < 10) {
          res.status(400).json({ success: false, error: 'कृपया 10 अंकों का पंजीकृत मोबाइल नंबर दर्ज करें।' });
          return;
        }
      } else {
        normalizedValue = rawIdentifier.toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedValue)) {
          res.status(400).json({ success: false, error: 'कृपया वैध पंजीकृत ईमेल पता दर्ज करें।' });
          return;
        }
      }

      // Rate limit & cooldown check
      const lastOtp = db
        .prepare(
          'SELECT * FROM coupon_otp_sessions WHERE identifier_type = ? AND identifier_value = ? ORDER BY id DESC LIMIT 1'
        )
        .get(identifierType, normalizedValue) as any;

      const cooldownMs = Math.max(15, Number(settings.otp_cooldown_seconds) || 45) * 1000;
      if (lastOtp && Date.now() - new Date(lastOtp.created_at).getTime() < cooldownMs) {
        const waitSec = Math.ceil((cooldownMs - (Date.now() - new Date(lastOtp.created_at).getTime())) / 1000);
        res.status(429).json({
          success: false,
          error: `कृपया ${waitSec} सेकंड प्रतीक्षा करने के बाद नया OTP माँगें।`,
        });
        return;
      }

      // Ensure matching payment-verified coupons exist before sending external OTP
      const matchingCoupons = db
        .prepare(
          identifierType === 'mobile'
            ? `SELECT COUNT(*) as cnt FROM lucky_draw_coupons c
               INNER JOIN lucky_draw_payments p ON c.payment_id = p.id
               WHERE SUBSTR(c.buyer_mobile, -10) = ? AND p.payment_status = 'verified' AND c.status = 'valid'`
            : `SELECT COUNT(*) as cnt FROM lucky_draw_coupons c
               INNER JOIN lucky_draw_payments p ON c.payment_id = p.id
               WHERE LOWER(TRIM(c.buyer_email)) = ? AND p.payment_status = 'verified' AND c.status = 'valid'`
        )
        .get(normalizedValue) as { cnt: number };

      if (!matchingCoupons || matchingCoupons.cnt === 0) {
        res.status(404).json({
          success: false,
          error: 'इस विवरण पर कोई सत्यापित भुगतान (Verified Payment) वाला कूपन नहीं मिला। पेंडिंग या असफल भुगतान शामिल नहीं किए जाते।',
        });
        return;
      }

      const otpCode =
        identifierType === 'mobile' && settings.mobile_otp_mode === 'test'
          ? String(settings.mobile_test_otp_code || '123456').trim()
          : String(crypto.randomInt(100000, 999999));

      const salt = crypto.randomBytes(16).toString('hex');
      const otpHash = hashOtpValue(otpCode, salt);
      const expirySeconds = Math.max(60, Number(settings.otp_expiry_seconds) || 300);
      const expiresAt = new Date(Date.now() + expirySeconds * 1000).toISOString();

      if (identifierType === 'email') {
        try {
          await sendOtpEmail(normalizedValue, otpCode, Math.round(expirySeconds / 60));
        } catch (mailErr: any) {
          res.status(500).json({
            success: false,
            error: `ईमेल OTP भेजने में त्रुटि: ${mailErr?.message || 'SMTP Error'}`,
          });
          return;
        }
      } else if (settings.mobile_otp_mode === 'webhook' && settings.sms_webhook_url) {
        try {
          await fetch(settings.sms_webhook_url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mobile: normalizedValue, otp: otpCode }),
          });
        } catch {
          res.status(502).json({
            success: false,
            error: 'SMS गेटवे द्वारा OTP भेजने में तकनीकी त्रुटि हुई।',
          });
          return;
        }
      }

      db.prepare(
        `INSERT INTO coupon_otp_sessions (
          identifier_type, identifier_value, otp_hash, salt, expires_at,
          attempts, verified, ip_address, created_at
        ) VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?)`
      ).run(
        identifierType,
        normalizedValue,
        otpHash,
        salt,
        expiresAt,
        getClientIp(req),
        new Date().toISOString()
      );

      recordSevaAiUsage({
        channel: 'otp',
        modelName: identifierType === 'email' ? 'smtp-email-otp' : `mobile-${settings.mobile_otp_mode}-otp`,
        status: 'ok',
      });

      const isTestMobileHint =
        identifierType === 'mobile' && settings.mobile_otp_mode === 'test' && Boolean(settings.test_mode);

      res.json({
        success: true,
        expiresInSeconds: expirySeconds,
        deliveryMode: identifierType === 'email' ? 'email_smtp' : settings.mobile_otp_mode,
        testModeHint: isTestMobileHint ? `Test Mode मोबाइल OTP: ${otpCode}` : undefined,
        message:
          identifierType === 'email'
            ? `आपके ईमेल (${normalizedValue}) पर 6-अंकीय OTP भेज दिया गया है।`
            : settings.mobile_otp_mode === 'test'
              ? 'टेस्ट मोड मोबाइल OTP तैयार है। कृपया सत्यापित OTP दर्ज करें।'
              : `आपके मोबाइल (${normalizedValue}) पर OTP भेज दिया गया है।`,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message || 'OTP अनुरोध विफल रहा।' });
    }
  });

  router.post('/public/my-coupon/verify-otp', (req: Request, res: Response) => {
    try {
      const settings = getSevaAiSettings();
      if (!settings?.my_coupon_enabled) {
        res.status(403).json({ success: false, error: 'MY COUPON सेवा वर्तमान में बंद (OFF) है।' });
        return;
      }

      const identifierType = req.body?.identifierType === 'email' ? 'email' : 'mobile';
      const rawIdentifier = typeof req.body?.identifierValue === 'string' ? req.body.identifierValue.trim() : '';
      const otpInput = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';

      const normalizedValue =
        identifierType === 'mobile'
          ? rawIdentifier.replace(/\D/g, '').slice(-10)
          : rawIdentifier.toLowerCase();

      if (!normalizedValue || otpInput.length < 4) {
        res.status(400).json({ success: false, error: 'कृपया पंजीकृत विवरण और वैध OTP दर्ज करें।' });
        return;
      }

      const session = db
        .prepare(
          'SELECT * FROM coupon_otp_sessions WHERE identifier_type = ? AND identifier_value = ? ORDER BY id DESC LIMIT 1'
        )
        .get(identifierType, normalizedValue) as any;

      if (!session) {
        res.status(404).json({ success: false, error: 'कोई सक्रिय OTP सत्र नहीं मिला। कृपया पुनः OTP मँगवाएँ।' });
        return;
      }

      if (new Date(session.expires_at).getTime() < Date.now()) {
        res.status(410).json({ success: false, error: 'OTP की समय-सीमा समाप्त हो चुकी है। कृपया नया OTP अनुरोध करें।' });
        return;
      }

      const maxAttempts = Math.max(3, Number(settings.otp_max_attempts) || 5);
      if (Number(session.attempts) >= maxAttempts) {
        res.status(429).json({
          success: false,
          error: 'अधिकतम गलत प्रयास पूर्ण हो चुके हैं। सुरक्षा हेतु कृपया कूलडाउन के बाद नया OTP मँगवाएँ।',
        });
        return;
      }

      const candidateHash = hashOtpValue(otpInput, session.salt);
      const valid =
        candidateHash.length === session.otp_hash.length &&
        crypto.timingSafeEqual(Buffer.from(candidateHash), Buffer.from(session.otp_hash));

      if (!valid) {
        db.prepare('UPDATE coupon_otp_sessions SET attempts = attempts + 1 WHERE id = ?').run(session.id);
        const remaining = maxAttempts - (Number(session.attempts) + 1);
        res.status(401).json({
          success: false,
          error: `गलत OTP दर्ज किया गया। शेष प्रयास: ${Math.max(0, remaining)}`,
        });
        return;
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const sessionExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      db.prepare(
        `UPDATE coupon_otp_sessions
         SET verified = 1, session_token_hash = ?, session_expires_at = ?, verified_at = ?
         WHERE id = ?`
      ).run(tokenHash, sessionExpiresAt, new Date().toISOString(), session.id);

      res.json({
        success: true,
        recoveryToken: rawToken,
        expiresInSeconds: 900,
        message: 'OTP सत्यापन सफल! अब आप अपने सत्यापित कूपन डाउनलोड कर सकते हैं।',
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message || 'OTP सत्यापन विफल रहा।' });
    }
  });

  // Strict account-isolated verified-only coupon fetch (never generates new serials or draw entries)
  router.get('/public/my-coupon/coupons', (req: Request, res: Response) => {
    try {
      const settings = getSevaAiSettings();
      if (!settings?.my_coupon_enabled) {
        res.status(403).json({ success: false, error: 'MY COUPON सेवा वर्तमान में बंद (OFF) है।' });
        return;
      }

      const rawToken = String(req.headers['x-recovery-token'] || '').trim();
      if (!rawToken) {
        res.status(401).json({ success: false, error: 'कृपया पहले OTP सत्यापन पूरा करें।' });
        return;
      }

      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const session = db
        .prepare('SELECT * FROM coupon_otp_sessions WHERE session_token_hash = ? AND verified = 1')
        .get(tokenHash) as any;

      if (!session || new Date(session.session_expires_at).getTime() < Date.now()) {
        res.status(401).json({ success: false, error: 'रिकवरी सत्र समाप्त हो गया है। कृपया पुनः OTP सत्यापित करें।' });
        return;
      }

      const rows = db
        .prepare(
          session.identifier_type === 'mobile'
            ? `SELECT c.*, p.payment_status, p.verified_at
               FROM lucky_draw_coupons c
               INNER JOIN lucky_draw_payments p ON c.payment_id = p.id
               WHERE SUBSTR(c.buyer_mobile, -10) = ? AND p.payment_status = 'verified' AND c.status = 'valid'
               ORDER BY c.serial_seq ASC, c.id ASC`
            : `SELECT c.*, p.payment_status, p.verified_at
               FROM lucky_draw_coupons c
               INNER JOIN lucky_draw_payments p ON c.payment_id = p.id
               WHERE LOWER(TRIM(c.buyer_email)) = ? AND p.payment_status = 'verified' AND c.status = 'valid'
               ORDER BY c.serial_seq ASC, c.id ASC`
        )
        .all(session.identifier_value) as any[];

      const samplesById = new Map<number, any>();
      const coupons = rows.map((row) => {
        let sample = samplesById.get(row.sample_id);
        if (!sample) {
          sample = db.prepare('SELECT * FROM lucky_draw_samples WHERE id = ?').get(row.sample_id);
          if (sample) samplesById.set(row.sample_id, sample);
        }
        return {
          id: row.id,
          couponNumber: row.coupon_number,
          serialSeq: row.serial_seq,
          sampleId: row.sample_id,
          numberPrefix: row.number_prefix,
          paymentId: row.payment_id,
          orderId: row.order_id,
          buyerName: row.buyer_name,
          buyerMobile: row.buyer_mobile,
          buyerEmail: row.buyer_email || '',
          amount: Number(row.amount),
          status: row.status,
          issuedAt: row.issued_at,
          verifyUrl: `https://prabhuramjitrustram.ai.studio/verify-coupon/${encodeURIComponent(row.coupon_number)}`,
          sample: mapSample(sample),
        };
      });

      res.json({
        success: true,
        verifiedIdentifier: session.identifier_value,
        identifierType: session.identifier_type,
        coupons,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message || 'कूपन प्राप्त करने में त्रुटि हुई।' });
    }
  });

  // =========================================================================
  // 4. ADMIN DASHBOARD & ALL 11 MANAGEMENT CONTROLS (PROTECTED)
  // =========================================================================
  router.get('/admin/seva-ai/dashboard', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    try {
      const settings = getSevaAiSettings();
      const knowledgeBase = db
        .prepare('SELECT * FROM seva_ai_knowledge_base ORDER BY display_order ASC, id ASC')
        .all();
      const conversations = db
        .prepare('SELECT * FROM seva_ai_conversations ORDER BY id DESC LIMIT 100')
        .all();
      const usageLogs = db
        .prepare('SELECT * FROM seva_ai_usage_logs ORDER BY id DESC LIMIT 120')
        .all();
      const otpLogs = db
        .prepare(
          'SELECT id, identifier_type, identifier_value, attempts, verified, ip_address, created_at, verified_at FROM coupon_otp_sessions ORDER BY id DESC LIMIT 60'
        )
        .all();
      const bulkPdfJobs = db
        .prepare('SELECT * FROM coupon_bulk_pdf_jobs ORDER BY id DESC LIMIT 40')
        .all();
      const drawRuns = db
        .prepare('SELECT * FROM lucky_draw_runs ORDER BY id DESC LIMIT 25')
        .all()
        .map((run: any) => ({
          ...run,
          publishedForAi: Boolean(run.published_for_ai),
          winners: db
            .prepare('SELECT * FROM lucky_draw_winners WHERE draw_id = ? ORDER BY prize_rank ASC')
            .all(run.id),
        }));

      const todayUsage = getTodayUsageSummary();
      const allTimeUsage = db
        .prepare(
          `SELECT
            COUNT(*) as totalRequests,
            COALESCE(SUM(input_tokens), 0) as totalInputTokens,
            COALESCE(SUM(output_tokens), 0) as totalOutputTokens,
            COALESCE(SUM(duration_seconds), 0) as totalVoiceSeconds,
            COALESCE(SUM(estimated_cost_usd), 0) as totalCostUsd
          FROM seva_ai_usage_logs`
        )
        .get() as any;

      const eligibleSummary = getEligibleCouponsForPrintAndDraw();

      res.json({
        success: true,
        settings: mapSettings(settings),
        knowledgeBase,
        conversations,
        usageLogs,
        otpLogs,
        bulkPdfJobs,
        drawRuns,
        metrics: {
          today: todayUsage,
          allTime: allTimeUsage,
          eligibleCouponCount: eligibleSummary.eligibleCount,
          excludedCouponCount: eligibleSummary.excludedCount,
          datasetSha256: eligibleSummary.datasetSha256,
        },
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  router.put('/admin/seva-ai/settings', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    try {
      const current = getSevaAiSettings();
      const b = req.body || {};
      const actor = req.admin?.actor || 'Super Admin';
      const now = new Date().toISOString();

      const next = {
        ai_voice_enabled: b.aiVoiceEnabled !== undefined ? (b.aiVoiceEnabled ? 1 : 0) : current.ai_voice_enabled,
        ai_chat_enabled: b.aiChatEnabled !== undefined ? (b.aiChatEnabled ? 1 : 0) : current.ai_chat_enabled,
        my_coupon_enabled: b.myCouponEnabled !== undefined ? (b.myCouponEnabled ? 1 : 0) : current.my_coupon_enabled,
        test_mode: b.testMode !== undefined ? (b.testMode ? 1 : 0) : current.test_mode,
        voice_name: typeof b.voiceName === 'string' && b.voiceName.trim() ? b.voiceName.trim() : current.voice_name,
        greeting_hi: typeof b.greetingHi === 'string' ? b.greetingHi.trim() : current.greeting_hi,
        privacy_notice_hi: typeof b.privacyNoticeHi === 'string' ? b.privacyNoticeHi.trim() : current.privacy_notice_hi,
        store_conversation_logs:
          b.storeConversationLogs !== undefined ? (b.storeConversationLogs ? 1 : 0) : current.store_conversation_logs,
        store_voice_audio:
          b.storeVoiceAudio !== undefined ? (b.storeVoiceAudio ? 1 : 0) : current.store_voice_audio,
        otp_expiry_seconds:
          b.otpExpirySeconds !== undefined ? Math.min(Math.max(Number(b.otpExpirySeconds) || 300, 60), 900) : current.otp_expiry_seconds,
        otp_max_attempts:
          b.otpMaxAttempts !== undefined ? Math.min(Math.max(Number(b.otpMaxAttempts) || 5, 2), 10) : current.otp_max_attempts,
        otp_cooldown_seconds:
          b.otpCooldownSeconds !== undefined ? Math.min(Math.max(Number(b.otpCooldownSeconds) || 45, 15), 300) : current.otp_cooldown_seconds,
        mobile_otp_mode: b.mobileOtpMode === 'webhook' ? 'webhook' : b.mobileOtpMode === 'test' ? 'test' : current.mobile_otp_mode,
        mobile_test_otp_code:
          typeof b.mobileTestOtpCode === 'string' && b.mobileTestOtpCode.trim().length >= 4
            ? b.mobileTestOtpCode.trim().slice(0, 8)
            : current.mobile_test_otp_code,
        sms_webhook_url: typeof b.smsWebhookUrl === 'string' ? b.smsWebhookUrl.trim() : current.sms_webhook_url,
        daily_ai_budget_usd:
          b.dailyAiBudgetUsd !== undefined ? Math.max(0.5, Number(b.dailyAiBudgetUsd) || 5) : current.daily_ai_budget_usd,
        daily_ai_request_limit:
          b.dailyAiRequestLimit !== undefined ? Math.max(10, Number(b.dailyAiRequestLimit) || 500) : current.daily_ai_request_limit,
      };

      db.prepare(
        `UPDATE seva_ai_settings SET
          ai_voice_enabled = ?, ai_chat_enabled = ?, my_coupon_enabled = ?, test_mode = ?,
          voice_name = ?, greeting_hi = ?, privacy_notice_hi = ?,
          store_conversation_logs = ?, store_voice_audio = ?,
          otp_expiry_seconds = ?, otp_max_attempts = ?, otp_cooldown_seconds = ?,
          mobile_otp_mode = ?, mobile_test_otp_code = ?, sms_webhook_url = ?,
          daily_ai_budget_usd = ?, daily_ai_request_limit = ?,
          updated_by = ?, updated_at = ?
         WHERE id = 1`
      ).run(
        next.ai_voice_enabled,
        next.ai_chat_enabled,
        next.my_coupon_enabled,
        next.test_mode,
        next.voice_name,
        next.greeting_hi,
        next.privacy_notice_hi,
        next.store_conversation_logs,
        next.store_voice_audio,
        next.otp_expiry_seconds,
        next.otp_max_attempts,
        next.otp_cooldown_seconds,
        next.mobile_otp_mode,
        next.mobile_test_otp_code,
        next.sms_webhook_url,
        next.daily_ai_budget_usd,
        next.daily_ai_request_limit,
        actor,
        now
      );

      recordSevaAudit(
        'SEVA_AI_SETTINGS_UPDATED',
        actor,
        req.admin?.role || 'super_admin',
        `Voice=${next.ai_voice_enabled}, Chat=${next.ai_chat_enabled}, MyCoupon=${next.my_coupon_enabled}, TestMode=${next.test_mode}`,
        getClientIp(req)
      );

      res.json({
        success: true,
        settings: mapSettings(getSevaAiSettings()),
        message: 'AI सेवा, OTP और सुरक्षा नियंत्रण सफलतापूर्वक अपडेट किए गए।',
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Knowledge Base CRUD
  router.post('/admin/seva-ai/knowledge', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    try {
      const { category, titleHi, contentHi, contentEn, isApproved, displayOrder } = req.body || {};
      if (!category || !titleHi || !contentHi) {
        res.status(400).json({ success: false, error: 'श्रेणी, शीर्षक और हिंदी विवरण आवश्यक है।' });
        return;
      }
      const actor = req.admin?.actor || 'Super Admin';
      const now = new Date().toISOString();
      const ins = db
        .prepare(
          `INSERT INTO seva_ai_knowledge_base
           (category, title_hi, content_hi, content_en, is_approved, display_order, updated_by, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          String(category),
          String(titleHi).trim(),
          String(contentHi).trim(),
          String(contentEn || '').trim(),
          isApproved === false ? 0 : 1,
          Number(displayOrder) || 99,
          actor,
          now
        );

      recordSevaAudit('SEVA_KB_CREATED', actor, req.admin?.role || 'super_admin', `Added KB #${ins.lastInsertRowid}: ${titleHi}`, getClientIp(req));
      res.status(201).json({ success: true, message: 'नया Knowledge Base विवरण जोड़ा गया।' });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  router.put('/admin/seva-ai/knowledge/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const existing = db.prepare('SELECT * FROM seva_ai_knowledge_base WHERE id = ?').get(id) as any;
      if (!existing) {
        res.status(404).json({ success: false, error: 'Knowledge Base प्रविष्टि नहीं मिली।' });
        return;
      }
      const { category, titleHi, contentHi, contentEn, isApproved, displayOrder } = req.body || {};
      const actor = req.admin?.actor || 'Super Admin';
      db.prepare(
        `UPDATE seva_ai_knowledge_base SET
          category = ?, title_hi = ?, content_hi = ?, content_en = ?, is_approved = ?, display_order = ?, updated_by = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        category || existing.category,
        typeof titleHi === 'string' && titleHi.trim() ? titleHi.trim() : existing.title_hi,
        typeof contentHi === 'string' && contentHi.trim() ? contentHi.trim() : existing.content_hi,
        typeof contentEn === 'string' ? contentEn.trim() : existing.content_en,
        isApproved !== undefined ? (isApproved ? 1 : 0) : existing.is_approved,
        displayOrder !== undefined ? Number(displayOrder) : existing.display_order,
        actor,
        new Date().toISOString(),
        id
      );

      recordSevaAudit('SEVA_KB_UPDATED', actor, req.admin?.role || 'super_admin', `Updated KB #${id}`, getClientIp(req));
      res.json({ success: true, message: 'Knowledge Base डेटा अपडेट किया गया। AI अब तुरंत इसी अपडेटेड डेटा का उपयोग करेगा।' });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  router.delete('/admin/seva-ai/knowledge/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      db.prepare('DELETE FROM seva_ai_knowledge_base WHERE id = ?').run(id);
      recordSevaAudit('SEVA_KB_DELETED', req.admin?.actor || 'Super Admin', req.admin?.role || 'super_admin', `Deleted KB #${id}`, getClientIp(req));
      res.json({ success: true, message: 'Knowledge Base प्रविष्टि हटाई गई।' });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Admin My Coupon Lookup (read-only)
  router.get('/admin/seva-ai/my-coupon/lookup', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    try {
      const q = String(req.query.q || '').trim();
      if (!q) {
        res.status(400).json({ success: false, error: 'कृपया मोबाइल, ईमेल या कूपन संख्या दर्ज करें।' });
        return;
      }
      const like = `%${q}%`;
      const rows = db
        .prepare(
          `SELECT c.*, p.payment_status, p.payment_ref, p.verified_at
           FROM lucky_draw_coupons c
           INNER JOIN lucky_draw_payments p ON c.payment_id = p.id
           WHERE c.buyer_mobile LIKE ? OR LOWER(c.buyer_email) LIKE LOWER(?) OR UPPER(c.coupon_number) LIKE UPPER(?) OR c.buyer_name LIKE ?
           ORDER BY c.serial_seq ASC LIMIT 100`
        )
        .all(like, like, like, like) as any[];

      const samplesById = new Map<number, any>();
      const coupons = rows.map((row) => {
        let sample = samplesById.get(row.sample_id);
        if (!sample) {
          sample = db.prepare('SELECT * FROM lucky_draw_samples WHERE id = ?').get(row.sample_id);
          if (sample) samplesById.set(row.sample_id, sample);
        }
        return {
          ...row,
          sample: mapSample(sample),
        };
      });

      res.json({ success: true, coupons });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Bulk PDF Dataset Preparation & Reconciliation Preview (Sorted ascending, Verified-only, Deduplicated)
  router.get('/admin/seva-ai/bulk-pdf/preview', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    try {
      const { uniqueCoupons, eligibleCount, excludedCount, datasetSha256 } = getEligibleCouponsForPrintAndDraw();
      const ldSettings = db.prepare('SELECT * FROM lucky_draw_settings WHERE id = 1').get() as any;
      const samplesById = new Map<number, any>();

      const mapped = uniqueCoupons.map((row) => {
        let sample = samplesById.get(row.sample_id);
        if (!sample) {
          sample = db.prepare('SELECT * FROM lucky_draw_samples WHERE id = ?').get(row.sample_id);
          if (sample) samplesById.set(row.sample_id, sample);
        }
        return {
          id: row.id,
          couponNumber: row.coupon_number,
          serialSeq: row.serial_seq,
          sampleId: row.sample_id,
          orderId: row.order_id,
          buyerName: row.buyer_name,
          buyerMobile: row.buyer_mobile,
          buyerEmail: row.buyer_email || '',
          amount: Number(row.amount),
          status: row.status,
          issuedAt: row.issued_at,
          paymentRef: row.payment_ref || '',
          verifyUrl: `https://prabhuramjitrustram.ai.studio/verify-coupon/${encodeURIComponent(row.coupon_number)}`,
          sample: mapSample(sample),
        };
      });

      res.json({
        success: true,
        eligibleCount,
        excludedCount,
        datasetSha256,
        campaignTitle: ldSettings?.campaign_title || 'प्रभु रामजी ट्रस्ट · पावन सेवा लकी ड्रॉ कूपन 2026',
        firstCouponNumber: mapped[0]?.couponNumber || '',
        lastCouponNumber: mapped[mapped.length - 1]?.couponNumber || '',
        coupons: mapped,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  router.post('/admin/seva-ai/bulk-pdf/jobs', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    try {
      const stripsPerPage = Math.min(Math.max(Number(req.body?.stripsPerPage) || 4, 3), 5);
      const { uniqueCoupons, eligibleCount, datasetSha256 } = getEligibleCouponsForPrintAndDraw();
      if (eligibleCount === 0) {
        res.status(400).json({
          success: false,
          error: 'PDF जनरेट करने हेतु कोई सत्यापित एवं वैध कूपन उपलब्ध नहीं है।',
        });
        return;
      }

      const totalPages = Math.ceil(eligibleCount / stripsPerPage);
      const jobCode = `PDF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const actor = req.admin?.actor || 'Super Admin';
      const now = new Date().toISOString();

      const ins = db
        .prepare(
          `INSERT INTO coupon_bulk_pdf_jobs (
            job_code, strips_per_page, total_coupons, total_pages,
            first_coupon_number, last_coupon_number, dataset_sha256,
            reconciled_eligible_count, created_by, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          jobCode,
          stripsPerPage,
          eligibleCount,
          totalPages,
          uniqueCoupons[0].coupon_number,
          uniqueCoupons[uniqueCoupons.length - 1].coupon_number,
          datasetSha256,
          eligibleCount,
          actor,
          now
        );

      recordSevaAudit(
        'BULK_PDF_GENERATED',
        actor,
        req.admin?.role || 'super_admin',
        `Job ${jobCode}: ${eligibleCount} coupons, ${totalPages} A4 pages (${stripsPerPage}/page)`,
        getClientIp(req)
      );

      const job = db.prepare('SELECT * FROM coupon_bulk_pdf_jobs WHERE id = ?').get(ins.lastInsertRowid);
      res.status(201).json({ success: true, job });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Lucky Draw Execution with Strict Verification & Reconciliation Guard
  router.post('/admin/seva-ai/lucky-draw/execute', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    try {
      const { drawTitle, prizes, reconciledPdfJobId, confirmDrawExecution, notes } = req.body || {};
      if (confirmDrawExecution !== true) {
        res.status(400).json({
          success: false,
          error: 'लकी ड्रॉ चलाने हेतु एडमिन की स्पष्ट पुष्टि (Explicit Confirmation) अनिवार्य है।',
        });
        return;
      }

      const cleanTitle = typeof drawTitle === 'string' && drawTitle.trim()
        ? drawTitle.trim()
        : `पावन सेवा लकी ड्रॉ (${new Date().toLocaleDateString('hi-IN')})`;

      const prizeList = Array.isArray(prizes)
        ? prizes
            .filter((p: any) => p && String(p.prizeTitle || '').trim())
            .map((p: any, idx: number) => ({
              prizeRank: Number(p.prizeRank) || idx + 1,
              prizeTitle: String(p.prizeTitle).trim(),
            }))
        : [];

      if (prizeList.length === 0) {
        res.status(400).json({ success: false, error: 'कम से कम एक पुरस्कार श्रेणी दर्ज करना आवश्यक है।' });
        return;
      }

      const { uniqueCoupons, eligibleCount } = getEligibleCouponsForPrintAndDraw();
      if (eligibleCount === 0) {
        res.status(400).json({
          success: false,
          error: 'ड्रॉ के लिए कोई भुगतान-सत्यापित वैध कूपन उपलब्ध नहीं है।',
        });
        return;
      }

      if (prizeList.length > eligibleCount) {
        res.status(400).json({
          success: false,
          error: `पुरस्कार संख्या (${prizeList.length}) पात्र कूपन संख्या (${eligibleCount}) से अधिक नहीं हो सकती।`,
        });
        return;
      }

      let pdfReconciledCount = eligibleCount;
      if (reconciledPdfJobId) {
        const pdfJob = db.prepare('SELECT * FROM coupon_bulk_pdf_jobs WHERE id = ?').get(Number(reconciledPdfJobId)) as any;
        if (!pdfJob) {
          res.status(404).json({ success: false, error: 'चयनित Bulk PDF रिकॉर्ड नहीं मिला।' });
          return;
        }
        if (Number(pdfJob.total_coupons) !== eligibleCount) {
          res.status(409).json({
            success: false,
            error: `काउंट मिलान त्रुटि: PDF कूपन (${pdfJob.total_coupons}) और वर्तमान पात्र कूपन (${eligibleCount}) भिन्न हैं। कृपया पहले नया Bulk PDF जनरेट/मिलान करें।`,
          });
          return;
        }
        pdfReconciledCount = Number(pdfJob.total_coupons);
      }

      // CSPRNG Fisher-Yates selection on deduplicated eligible pool (1 entry per coupon max)
      const pool = [...uniqueCoupons];
      const winners: Array<{
        prizeRank: number;
        prizeTitle: string;
        couponNumber: string;
        buyerName: string;
        buyerMobileMasked: string;
      }> = [];

      for (const prize of prizeList) {
        const randIdx = crypto.randomInt(0, pool.length);
        const picked = pool.splice(randIdx, 1)[0];
        const mob = String(picked.buyer_mobile || '');
        const masked = mob.length >= 4 ? `${'*'.repeat(Math.max(2, mob.length - 4))}${mob.slice(-4)}` : '••••';
        winners.push({
          prizeRank: prize.prizeRank,
          prizeTitle: prize.prizeTitle,
          couponNumber: picked.coupon_number,
          buyerName: picked.buyer_name,
          buyerMobileMasked: masked,
        });
      }

      const drawCode = `DRAW-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const actor = req.admin?.actor || 'Super Admin';
      const now = new Date().toISOString();

      const drawId = db.transaction(() => {
        const runIns = db
          .prepare(
            `INSERT INTO lucky_draw_runs (
              draw_code, draw_title, eligible_count_at_draw, pdf_reconciled_count,
              reconciled_pdf_job_id, total_prizes, published_for_ai, notes, executed_by, executed_at
            ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
          )
          .run(
            drawCode,
            cleanTitle,
            eligibleCount,
            pdfReconciledCount,
            reconciledPdfJobId ? Number(reconciledPdfJobId) : null,
            winners.length,
            String(notes || '').trim(),
            actor,
            now
          );

        const createdDrawId = Number(runIns.lastInsertRowid);
        const winStmt = db.prepare(
          `INSERT INTO lucky_draw_winners (
            draw_id, prize_rank, prize_title, coupon_number, buyer_name, buyer_mobile_masked, selected_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        );
        for (const w of winners) {
          winStmt.run(createdDrawId, w.prizeRank, w.prizeTitle, w.couponNumber, w.buyerName, w.buyerMobileMasked, now);
        }
        return createdDrawId;
      })();

      recordSevaAudit(
        'LUCKY_DRAW_EXECUTED',
        actor,
        req.admin?.role || 'super_admin',
        `Executed Draw ${drawCode} with ${eligibleCount} eligible coupons & ${winners.length} winner(s)`,
        getClientIp(req)
      );

      res.status(201).json({
        success: true,
        drawId,
        drawCode,
        winners,
        message: `लकी ड्रॉ (${drawCode}) सफलतापूर्वक संपन्न हुआ (${eligibleCount} पात्र कूपन)। AI घोषणा हेतु अलग से "Publish Results" दबाएँ।`,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message || 'Lucky Draw execution failed' });
    }
  });

  router.patch(
    '/admin/seva-ai/lucky-draw/runs/:drawId/publish',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      try {
        const drawId = Number(req.params.drawId);
        const run = db.prepare('SELECT * FROM lucky_draw_runs WHERE id = ?').get(drawId) as any;
        if (!run) {
          res.status(404).json({ success: false, error: 'ड्रॉ रिकॉर्ड नहीं मिला।' });
          return;
        }
        const nextPub = req.body?.publishedForAi ? 1 : 0;
        db.prepare('UPDATE lucky_draw_runs SET published_for_ai = ? WHERE id = ?').run(nextPub, drawId);
        recordSevaAudit(
          nextPub ? 'DRAW_RESULTS_PUBLISHED' : 'DRAW_RESULTS_UNPUBLISHED',
          req.admin?.actor || 'Super Admin',
          req.admin?.role || 'super_admin',
          `Draw ${run.draw_code} published_for_ai=${nextPub}`,
          getClientIp(req)
        );
        res.json({
          success: true,
          message: nextPub
            ? 'परिणाम आधिकारिक रूप से प्रकाशित हो गए हैं — अब AI केवल यही परिणाम बताएगा।'
            : 'परिणाम प्रकाशन से हटाए गए।',
        });
      } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
      }
    }
  );

  return router;
}
