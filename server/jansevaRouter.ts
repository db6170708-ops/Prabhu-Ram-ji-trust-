import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { db, hashPassword } from './db.js';
import { JANSEVA_CONSTRUCTION_STAGES } from './jansevaDb.js';

const JANSEVA_TOKEN_SECRET =
  process.env.JANSEVA_ADMIN_SECRET ||
  process.env.ADMIN_TOKEN_SECRET ||
  crypto.randomBytes(32).toString('hex');

interface JansevaAdminPayload {
  actor: string;
  role: 'janseva_admin';
  iat: number;
  exp: number;
}

interface JansevaAdminRequest extends Request {
  jansevaAdmin?: JansevaAdminPayload;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || '';
}

function signJansevaToken(payload: JansevaAdminPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', JANSEVA_TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

function verifyJansevaToken(token: string): JansevaAdminPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, providedSig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', JANSEVA_TOKEN_SECRET)
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(providedSig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as JansevaAdminPayload;
    if (!parsed.exp || Date.now() > parsed.exp || parsed.role !== 'janseva_admin') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function requireJansevaAdmin(req: JansevaAdminRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ success: false, error: 'प्रमाणीकरण आवश्यक है (Missing Bearer token).' });
    return;
  }
  const decoded = verifyJansevaToken(token);
  if (!decoded) {
    res.status(401).json({ success: false, error: 'सत्र समाप्त या अमान्य टोकन (Invalid or expired session).' });
    return;
  }
  req.jansevaAdmin = decoded;
  next();
}

function recordJansevaAudit(
  action: string,
  projectScope: string,
  actor: string,
  details: string,
  ipAddress: string
) {
  try {
    db.prepare(
      `INSERT INTO janseva_audit_logs (action, project_scope, actor, actor_role, details, ip_address, created_at)
       VALUES (?, ?, ?, 'janseva_admin', ?, ?, ?)`
    ).run(action, projectScope, actor, details, ipAddress, new Date().toISOString());
  } catch (err) {
    console.error('[Janseva Audit Error]', err);
  }
}

function isSafeUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function buildProjectLedger(projectId: 'PRJ-ASHRAM-01' | 'PRJ-TEMPLE-01' | 'GEN-JANSEVA') {
  const receivedRow = db
    .prepare(
      'SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count FROM janseva_donations WHERE project_scope = ? AND is_verified = 1'
    )
    .get(projectId) as { total: number; count: number };

  const expenseRows = db
    .prepare(
      'SELECT expense_category, COALESCE(SUM(amount), 0) as total FROM janseva_expenses WHERE project_scope = ? AND is_verified = 1 GROUP BY expense_category'
    )
    .all(projectId) as Array<{ expense_category: string; total: number }>;

  let materialSpent = 0;
  let laborSpent = 0;
  let serviceSpent = 0;
  let otherSpent = 0;
  for (const row of expenseRows) {
    if (row.expense_category === 'material') materialSpent = Number(row.total) || 0;
    else if (row.expense_category === 'labor') laborSpent = Number(row.total) || 0;
    else if (row.expense_category === 'service') serviceSpent = Number(row.total) || 0;
    else otherSpent += Number(row.total) || 0;
  }

  const spentAmount = materialSpent + laborSpent + serviceSpent + otherSpent;
  const receivedAmount = Number(receivedRow?.total) || 0;

  return {
    projectScope: projectId,
    receivedAmount,
    verifiedDonationCount: Number(receivedRow?.count) || 0,
    spentAmount,
    materialSpent,
    laborSpent,
    serviceSpent,
    otherSpent,
    currentBalance: Math.max(0, receivedAmount - spentAmount),
  };
}

function mapProjectRow(row: any) {
  const ledger = buildProjectLedger(row.project_id);
  const estimatedCost = Number(row.estimated_cost) || 0;
  const prerequisitesMet = Boolean(
    row.legal_verified && row.land_verified && row.bank_verified && row.accounting_verified
  );

  let purposes: Array<{ hi: string; en: string }> = [];
  try {
    purposes = JSON.parse(row.purposes_list_json || '[]');
  } catch {
    purposes = [];
  }

  return {
    projectId: row.project_id as 'PRJ-ASHRAM-01' | 'PRJ-TEMPLE-01',
    projectType: row.project_type as 'ashram' | 'temple',
    titleHi: row.title_hi,
    titleEn: row.title_en,
    purposeHi: row.purpose_hi,
    purposeEn: row.purpose_en,
    overviewHi: row.overview_hi,
    overviewEn: row.overview_en,
    proposedLocationHi: row.proposed_location_hi,
    proposedLocationEn: row.proposed_location_en,
    landStatusHi: row.land_status_hi,
    landStatusEn: row.land_status_en,
    ownershipDetailsHi: row.ownership_details_hi,
    ownershipDetailsEn: row.ownership_details_en,
    landVerified: Boolean(row.land_verified),
    blueprintUrl: row.blueprint_verified ? row.blueprint_url : '',
    rawBlueprintUrl: row.blueprint_url,
    blueprintVerified: Boolean(row.blueprint_verified),
    constructionStage: row.construction_stage,
    stageStatusNoteHi: row.stage_status_note_hi,
    stageStatusNoteEn: row.stage_status_note_en,
    estimatedCost,
    receivedAmount: ledger.receivedAmount,
    spentAmount: ledger.spentAmount,
    remainingEstimatedAmount: estimatedCost > 0 ? Math.max(0, estimatedCost - ledger.receivedAmount) : 0,
    ledger,
    legalVerified: Boolean(row.legal_verified),
    bankVerified: Boolean(row.bank_verified),
    accountingVerified: Boolean(row.accounting_verified),
    prerequisitesMet,
    voluntarySupportEnabled: Boolean(row.voluntary_support_enabled) && prerequisitesMet,
    supportInfoHi: row.support_info_hi,
    supportInfoEn: row.support_info_en,
    architectureDetailsHi: row.architecture_details_hi,
    architectureDetailsEn: row.architecture_details_en,
    decorDetailsHi: row.decor_details_hi,
    decorDetailsEn: row.decor_details_en,
    campusFacilitiesHi: row.campus_facilities_hi,
    campusFacilitiesEn: row.campus_facilities_en,
    purposes,
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
  };
}

export function createJansevaRouter() {
  const router = express.Router();

  // =========================================================================
  // 1. PUBLIC READ-ONLY CAMPAIGN OVERVIEW (Strictly Verified Data, No PII)
  // =========================================================================
  router.get('/janseva/public/overview', (_req: Request, res: Response) => {
    try {
      const projectRows = db
        .prepare('SELECT * FROM janseva_projects ORDER BY project_type ASC')
        .all() as any[];

      const projects = projectRows.map(mapProjectRow);
      const ashramProject = projects.find((p) => p.projectId === 'PRJ-ASHRAM-01') || null;
      const templeProject = projects.find((p) => p.projectId === 'PRJ-TEMPLE-01') || null;
      const generalLedger = buildProjectLedger('GEN-JANSEVA');

      const totalVerifiedReceived =
        (ashramProject?.receivedAmount || 0) +
        (templeProject?.receivedAmount || 0) +
        generalLedger.receivedAmount;

      const totalVerifiedSpent =
        (ashramProject?.spentAmount || 0) +
        (templeProject?.spentAmount || 0) +
        generalLedger.spentAmount;

      const villages = db
        .prepare(
          `SELECT id, village_name, representative_name, representative_role,
                  contact_status, service_activities, volunteer_count, phase_number, updated_at
           FROM janseva_villages WHERE is_verified = 1 ORDER BY phase_number ASC, id ASC`
        )
        .all();

      const activities = db
        .prepare(
          `SELECT id, title_hi, title_en, phase_number, service_area, village_name,
                  activity_date, summary_hi, summary_en, beneficiaries_note
           FROM janseva_activities WHERE is_verified = 1 ORDER BY activity_date DESC, id DESC`
        )
        .all();

      const gallery = db
        .prepare(
          `SELECT id, title_hi, title_en, category, media_type, media_url,
                  project_scope, location_note, captured_date
           FROM janseva_gallery WHERE is_verified = 1 ORDER BY captured_date DESC, id DESC`
        )
        .all();

      const monthlyReports = db
        .prepare(
          `SELECT id, project_scope, report_month, title_hi, title_en, summary_hi, summary_en, report_url, created_at
           FROM janseva_monthly_reports WHERE is_verified = 1 ORDER BY report_month DESC, id DESC`
        )
        .all();

      const documents = db
        .prepare(
          `SELECT id, project_scope, doc_type, title_hi, title_en, reference_no, doc_url, issue_date
           FROM janseva_documents WHERE is_verified = 1 ORDER BY issue_date DESC, id DESC`
        )
        .all();

      const approvedVolunteersCount = (
        db.prepare("SELECT COUNT(*) as cnt FROM janseva_volunteers WHERE status = 'approved'").get() as {
          cnt: number;
        }
      ).cnt;

      const verifiedExpenses = db
        .prepare(
          `SELECT id, voucher_no, project_scope, expense_category, description_hi, description_en,
                  vendor_name, bill_ref, bill_url, amount, expense_date
           FROM janseva_expenses WHERE is_verified = 1 ORDER BY expense_date DESC, id DESC LIMIT 100`
        )
        .all();

      const verifiedDonations = db
        .prepare(
          `SELECT id, receipt_no, project_scope, donor_village, amount, payment_mode, contribution_date, purpose_note
           FROM janseva_donations WHERE is_verified = 1 ORDER BY contribution_date DESC, id DESC LIMIT 100`
        )
        .all();

      res.json({
        success: true,
        ashramProject,
        templeProject,
        generalLedger,
        transparency: {
          totalVoluntaryContributionsReceived: totalVerifiedReceived,
          totalServiceAndProjectExpenditure: totalVerifiedSpent,
          ashramReceived: ashramProject?.receivedAmount || 0,
          ashramSpent: ashramProject?.spentAmount || 0,
          templeReceived: templeProject?.receivedAmount || 0,
          templeSpent: templeProject?.spentAmount || 0,
          generalSevaReceived: generalLedger.receivedAmount,
          generalSevaSpent: generalLedger.spentAmount,
          approvedVolunteersCount,
          verifiedVillagesCount: villages.length,
        },
        villages,
        activities,
        gallery,
        monthlyReports,
        documents,
        verifiedExpenses,
        verifiedDonations,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Failed to load campaign overview' });
    }
  });

  // =========================================================================
  // 2. PUBLIC VOLUNTEER REGISTRATION SUBMISSION (Validated & Stored for Admin)
  // =========================================================================
  router.post('/janseva/public/volunteers', (req: Request, res: Response) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const village = typeof req.body?.village === 'string' ? req.body.village.trim() : '';
      const rawMobile = typeof req.body?.mobile === 'string' ? req.body.mobile : '';
      const mobile = rawMobile.replace(/\D/g, '').slice(-10);
      const serviceArea = typeof req.body?.serviceArea === 'string' ? req.body.serviceArea.trim() : '';
      const availableTime = typeof req.body?.availableTime === 'string' ? req.body.availableTime.trim() : '';
      const consent = req.body?.consent === true;

      if (!name || name.length < 2) {
        res.status(400).json({ success: false, error: 'कृपया अपना पूरा नाम दर्ज करें।' });
        return;
      }
      if (!village || village.length < 2) {
        res.status(400).json({ success: false, error: 'कृपया अपने गाँव या नगर का नाम दर्ज करें।' });
        return;
      }
      if (mobile.length !== 10) {
        res.status(400).json({ success: false, error: 'कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें।' });
        return;
      }
      if (!serviceArea || !availableTime) {
        res.status(400).json({ success: false, error: 'कृपया सेवा क्षेत्र एवं उपलब्ध समय का चयन करें।' });
        return;
      }
      if (!consent) {
        res.status(400).json({ success: false, error: 'स्वैच्छिक सेवा सहमति चिह्नित करना आवश्यक है।' });
        return;
      }

      const now = new Date().toISOString();
      const regCode = `JSA-VOL-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;

      db.prepare(
        `INSERT INTO janseva_volunteers
         (reg_code, name, village, mobile, service_area, available_time, consent_accepted, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, 'pending', ?, ?)`
      ).run(regCode, name, village, mobile, serviceArea, availableTime, now, now);

      res.status(201).json({
        success: true,
        registrationCode: regCode,
        message: 'आपका स्वयंसेवक पंजीकरण जनसेवा अभियान प्रबंधन के पास सुरक्षित दर्ज हो गया है।',
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Volunteer registration error' });
    }
  });

  // =========================================================================
  // 3. ISOLATED JANSEVA ADMIN AUTHENTICATION
  // =========================================================================
  router.post('/janseva/admin/login', (req: Request, res: Response) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      const actorName =
        typeof req.body?.actor === 'string' && req.body.actor.trim()
          ? req.body.actor.trim().slice(0, 80)
          : 'जनसेवा अभियान व्यवस्थापक';

      if (!password) {
        res.status(400).json({ success: false, error: 'कृपया एडमिन पासवर्ड दर्ज करें।' });
        return;
      }

      const envPass = (process.env.JANSEVA_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || '').trim();
      const storedRow = db
        .prepare('SELECT value FROM admin_settings WHERE key = ?')
        .get('admin_password_hash') as { value: string } | undefined;

      const inputHash = hashPassword(password);
      const matchesDb = storedRow ? storedRow.value === inputHash : false;
      const matchesEnv = envPass ? password === envPass : false;

      if (!matchesDb && !matchesEnv) {
        recordJansevaAudit('LOGIN_FAILED', 'SYSTEM', actorName, 'Invalid password attempt', getClientIp(req));
        res.status(401).json({ success: false, error: 'अमान्य एडमिन पासवर्ड!' });
        return;
      }

      const now = Date.now();
      const exp = now + 8 * 60 * 60 * 1000;
      const token = signJansevaToken({ actor: actorName, role: 'janseva_admin', iat: now, exp });

      recordJansevaAudit('LOGIN_SUCCESS', 'SYSTEM', actorName, 'Authenticated to Janseva Abhiyan Admin', getClientIp(req));

      res.json({
        success: true,
        token,
        actor: actorName,
        role: 'janseva_admin',
        expiresAt: new Date(exp).toISOString(),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Login failed' });
    }
  });

  // =========================================================================
  // 4. PROTECTED ADMIN DASHBOARD DATA & OPERATIONS
  // =========================================================================
  router.get('/janseva/admin/dashboard', requireJansevaAdmin, (_req: JansevaAdminRequest, res: Response) => {
    try {
      const projects = (db.prepare('SELECT * FROM janseva_projects ORDER BY project_type ASC').all() as any[]).map(
        mapProjectRow
      );
      const volunteers = db.prepare('SELECT * FROM janseva_volunteers ORDER BY created_at DESC').all();
      const villages = db.prepare('SELECT * FROM janseva_villages ORDER BY phase_number ASC, id ASC').all();
      const activities = db.prepare('SELECT * FROM janseva_activities ORDER BY activity_date DESC, id DESC').all();
      const gallery = db.prepare('SELECT * FROM janseva_gallery ORDER BY captured_date DESC, id DESC').all();
      const donations = db.prepare('SELECT * FROM janseva_donations ORDER BY contribution_date DESC, id DESC').all();
      const expenses = db.prepare('SELECT * FROM janseva_expenses ORDER BY expense_date DESC, id DESC').all();
      const monthlyReports = db
        .prepare('SELECT * FROM janseva_monthly_reports ORDER BY report_month DESC, id DESC')
        .all();
      const documents = db.prepare('SELECT * FROM janseva_documents ORDER BY issue_date DESC, id DESC').all();
      const auditLogs = db.prepare('SELECT * FROM janseva_audit_logs ORDER BY id DESC LIMIT 120').all();

      const financialSummary = {
        ashram: buildProjectLedger('PRJ-ASHRAM-01'),
        temple: buildProjectLedger('PRJ-TEMPLE-01'),
        general: buildProjectLedger('GEN-JANSEVA'),
      };

      res.json({
        success: true,
        projects,
        volunteers,
        villages,
        activities,
        gallery,
        donations,
        expenses,
        monthlyReports,
        documents,
        auditLogs,
        financialSummary,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Failed to load admin dashboard' });
    }
  });

  // Update Ashram or Temple Project (Enforces separate Project ID & Prerequisite Gate!)
  router.put('/janseva/admin/projects/:projectId', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const projectId = req.params.projectId;
      if (projectId !== 'PRJ-ASHRAM-01' && projectId !== 'PRJ-TEMPLE-01') {
        res.status(400).json({ success: false, error: 'Invalid Project ID.' });
        return;
      }

      const existing = db.prepare('SELECT * FROM janseva_projects WHERE project_id = ?').get(projectId) as any;
      if (!existing) {
        res.status(404).json({ success: false, error: 'Project not found.' });
        return;
      }

      const body = req.body || {};
      const stage = String(body.constructionStage ?? existing.construction_stage);
      if (!JANSEVA_CONSTRUCTION_STAGES.includes(stage as any)) {
        res.status(400).json({ success: false, error: 'अमान्य निर्माण चरण (Invalid construction stage).' });
        return;
      }

      const blueprintUrl = typeof body.blueprintUrl === 'string' ? body.blueprintUrl.trim() : existing.blueprint_url;
      if (!isSafeUrl(blueprintUrl)) {
        res.status(400).json({ success: false, error: 'असुरक्षित या अमान्य नक्शा URL.' });
        return;
      }

      const legalVerified = body.legalVerified !== undefined ? (body.legalVerified ? 1 : 0) : existing.legal_verified;
      const landVerified = body.landVerified !== undefined ? (body.landVerified ? 1 : 0) : existing.land_verified;
      const bankVerified = body.bankVerified !== undefined ? (body.bankVerified ? 1 : 0) : existing.bank_verified;
      const accountingVerified =
        body.accountingVerified !== undefined ? (body.accountingVerified ? 1 : 0) : existing.accounting_verified;
      const requestedSupport =
        body.voluntarySupportEnabled !== undefined
          ? body.voluntarySupportEnabled
            ? 1
            : 0
          : existing.voluntary_support_enabled;

      // Compliance Lock: Never allow enabling support unless all 4 prerequisites are verified
      if (requestedSupport === 1 && !(legalVerified && landVerified && bankVerified && accountingVerified)) {
        recordJansevaAudit(
          'COMPLIANCE_GATE_BLOCKED',
          projectId,
          req.jansevaAdmin?.actor || 'Admin',
          'Blocked voluntary support activation because legal/land/bank/accounting prerequisites are incomplete',
          getClientIp(req)
        );
        res.status(400).json({
          success: false,
          error:
            'स्वैच्छिक सहयोग सक्रिय करने से पूर्व विधिक, भूमि स्वामित्व, बैंक खाता एवं लेखा पूर्वशर्तें सत्यापित होना अनिवार्य है।',
        });
        return;
      }

      const estimatedCost = Math.max(0, Number(body.estimatedCost ?? existing.estimated_cost) || 0);
      const now = new Date().toISOString();

      db.prepare(
        `UPDATE janseva_projects SET
          title_hi = ?, title_en = ?, purpose_hi = ?, purpose_en = ?,
          overview_hi = ?, overview_en = ?, proposed_location_hi = ?, proposed_location_en = ?,
          land_status_hi = ?, land_status_en = ?, ownership_details_hi = ?, ownership_details_en = ?,
          land_verified = ?, blueprint_url = ?, blueprint_verified = ?,
          construction_stage = ?, stage_status_note_hi = ?, stage_status_note_en = ?,
          estimated_cost = ?, legal_verified = ?, bank_verified = ?, accounting_verified = ?,
          voluntary_support_enabled = ?, support_info_hi = ?, support_info_en = ?,
          architecture_details_hi = ?, architecture_details_en = ?,
          decor_details_hi = ?, decor_details_en = ?,
          campus_facilities_hi = ?, campus_facilities_en = ?,
          updated_by = ?, updated_at = ?
         WHERE project_id = ?`
      ).run(
        String(body.titleHi ?? existing.title_hi).trim(),
        String(body.titleEn ?? existing.title_en).trim(),
        String(body.purposeHi ?? existing.purpose_hi).trim(),
        String(body.purposeEn ?? existing.purpose_en).trim(),
        String(body.overviewHi ?? existing.overview_hi).trim(),
        String(body.overviewEn ?? existing.overview_en).trim(),
        String(body.proposedLocationHi ?? existing.proposed_location_hi).trim(),
        String(body.proposedLocationEn ?? existing.proposed_location_en).trim(),
        String(body.landStatusHi ?? existing.land_status_hi).trim(),
        String(body.landStatusEn ?? existing.land_status_en).trim(),
        String(body.ownershipDetailsHi ?? existing.ownership_details_hi).trim(),
        String(body.ownershipDetailsEn ?? existing.ownership_details_en).trim(),
        landVerified,
        blueprintUrl,
        body.blueprintVerified !== undefined ? (body.blueprintVerified ? 1 : 0) : existing.blueprint_verified,
        stage,
        String(body.stageStatusNoteHi ?? existing.stage_status_note_hi).trim(),
        String(body.stageStatusNoteEn ?? existing.stage_status_note_en).trim(),
        estimatedCost,
        legalVerified,
        bankVerified,
        accountingVerified,
        requestedSupport,
        String(body.supportInfoHi ?? existing.support_info_hi).trim(),
        String(body.supportInfoEn ?? existing.support_info_en).trim(),
        String(body.architectureDetailsHi ?? existing.architecture_details_hi).trim(),
        String(body.architectureDetailsEn ?? existing.architecture_details_en).trim(),
        String(body.decorDetailsHi ?? existing.decor_details_hi).trim(),
        String(body.decorDetailsEn ?? existing.decor_details_en).trim(),
        String(body.campusFacilitiesHi ?? existing.campus_facilities_hi).trim(),
        String(body.campusFacilitiesEn ?? existing.campus_facilities_en).trim(),
        req.jansevaAdmin?.actor || 'Admin',
        now,
        projectId
      );

      recordJansevaAudit(
        'PROJECT_UPDATED',
        projectId,
        req.jansevaAdmin?.actor || 'Admin',
        `Updated project settings, stage=${stage}, supportEnabled=${requestedSupport}`,
        getClientIp(req)
      );

      const updated = db.prepare('SELECT * FROM janseva_projects WHERE project_id = ?').get(projectId);
      res.json({ success: true, project: mapProjectRow(updated) });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Project update failed' });
    }
  });

  // Volunteer approval/status update
  router.patch('/janseva/admin/volunteers/:id', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const status = String(req.body?.status || '');
      if (!['pending', 'approved', 'rejected'].includes(status)) {
        res.status(400).json({ success: false, error: 'Invalid status' });
        return;
      }
      const adminNotes = typeof req.body?.adminNotes === 'string' ? req.body.adminNotes.trim() : '';
      const now = new Date().toISOString();
      db.prepare('UPDATE janseva_volunteers SET status = ?, admin_notes = ?, updated_at = ? WHERE id = ?').run(
        status,
        adminNotes,
        now,
        id
      );
      recordJansevaAudit(
        'VOLUNTEER_STATUS',
        'GEN-JANSEVA',
        req.jansevaAdmin?.actor || 'Admin',
        `Volunteer #${id} marked ${status}`,
        getClientIp(req)
      );
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Add/Update Village Outreach record
  router.post('/janseva/admin/villages', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const villageName = String(req.body?.villageName || '').trim();
      const representativeName = String(req.body?.representativeName || '').trim();
      const representativeRole = String(req.body?.representativeRole || 'ग्राम प्रतिनिधि').trim();
      const contactStatus = String(req.body?.contactStatus || 'योजनाबद्ध');
      const serviceActivities = String(req.body?.serviceActivities || '').trim();
      const volunteerCount = Math.max(0, Number(req.body?.volunteerCount) || 0);
      const phaseNumber = [1, 2, 3].includes(Number(req.body?.phaseNumber)) ? Number(req.body?.phaseNumber) : 1;

      if (!villageName || !['सक्रिय संपर्क', 'प्रारंभिक संवाद', 'योजनाबद्ध'].includes(contactStatus)) {
        res.status(400).json({ success: false, error: 'गाँव का नाम और मान्य संपर्क स्थिति दर्ज करें।' });
        return;
      }

      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO janseva_villages
         (village_name, representative_name, representative_role, contact_status, service_activities, volunteer_count, phase_number, is_verified, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
         ON CONFLICT(village_name) DO UPDATE SET
          representative_name = excluded.representative_name,
          representative_role = excluded.representative_role,
          contact_status = excluded.contact_status,
          service_activities = excluded.service_activities,
          volunteer_count = excluded.volunteer_count,
          phase_number = excluded.phase_number,
          updated_at = excluded.updated_at`
      ).run(villageName, representativeName, representativeRole, contactStatus, serviceActivities, volunteerCount, phaseNumber, now);

      recordJansevaAudit(
        'VILLAGE_UPSERT',
        'GEN-JANSEVA',
        req.jansevaAdmin?.actor || 'Admin',
        `Village outreach updated: ${villageName} (${contactStatus})`,
        getClientIp(req)
      );
      res.status(201).json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.delete('/janseva/admin/villages/:id', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      db.prepare('DELETE FROM janseva_villages WHERE id = ?').run(id);
      recordJansevaAudit('VILLAGE_DELETED', 'GEN-JANSEVA', req.jansevaAdmin?.actor || 'Admin', `Deleted village #${id}`, getClientIp(req));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Add/Delete Activity
  router.post('/janseva/admin/activities', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const titleHi = String(req.body?.titleHi || '').trim();
      const titleEn = String(req.body?.titleEn || '').trim();
      const phaseNumber = [1, 2, 3].includes(Number(req.body?.phaseNumber)) ? Number(req.body?.phaseNumber) : 1;
      const serviceArea = String(req.body?.serviceArea || '').trim();
      const villageName = String(req.body?.villageName || '').trim();
      const activityDate = String(req.body?.activityDate || new Date().toISOString().slice(0, 10)).trim();
      const summaryHi = String(req.body?.summaryHi || '').trim();
      const summaryEn = String(req.body?.summaryEn || '').trim();
      const beneficiariesNote = String(req.body?.beneficiariesNote || '').trim();

      if (!titleHi || !serviceArea) {
        res.status(400).json({ success: false, error: 'गतिविधि का शीर्षक और सेवा क्षेत्र आवश्यक है।' });
        return;
      }

      db.prepare(
        `INSERT INTO janseva_activities
         (title_hi, title_en, phase_number, service_area, village_name, activity_date, summary_hi, summary_en, beneficiaries_note, is_verified, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      ).run(
        titleHi,
        titleEn,
        phaseNumber,
        serviceArea,
        villageName,
        activityDate,
        summaryHi,
        summaryEn,
        beneficiariesNote,
        req.jansevaAdmin?.actor || 'Admin',
        new Date().toISOString()
      );

      recordJansevaAudit(
        'ACTIVITY_ADDED',
        'GEN-JANSEVA',
        req.jansevaAdmin?.actor || 'Admin',
        `Added verified activity: ${titleHi}`,
        getClientIp(req)
      );
      res.status(201).json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.delete('/janseva/admin/activities/:id', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      db.prepare('DELETE FROM janseva_activities WHERE id = ?').run(id);
      recordJansevaAudit('ACTIVITY_DELETED', 'GEN-JANSEVA', req.jansevaAdmin?.actor || 'Admin', `Deleted activity #${id}`, getClientIp(req));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Add/Delete Verified Photo/Video Gallery Item
  router.post('/janseva/admin/gallery', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const titleHi = String(req.body?.titleHi || '').trim();
      const titleEn = String(req.body?.titleEn || '').trim();
      const category = String(req.body?.category || '').trim();
      const mediaType = req.body?.mediaType === 'video' ? 'video' : 'photo';
      const mediaUrl = String(req.body?.mediaUrl || '').trim();
      const projectScope = ['PRJ-ASHRAM-01', 'PRJ-TEMPLE-01', 'GEN-JANSEVA'].includes(req.body?.projectScope)
        ? req.body.projectScope
        : 'GEN-JANSEVA';
      const locationNote = String(req.body?.locationNote || '').trim();
      const capturedDate = String(req.body?.capturedDate || new Date().toISOString().slice(0, 10)).trim();

      const validCats = ['अन्नदान', 'गौसेवा', 'जनसेवा', 'नर्मदा सेवा', 'आश्रम निर्माण', 'मंदिर निर्माण', 'सामाजिक कार्यक्रम'];
      if (!titleHi || !validCats.includes(category) || !mediaUrl || !isSafeUrl(mediaUrl)) {
        res.status(400).json({ success: false, error: 'कृपया शीर्षक, मान्य श्रेणी और वैध मीडिया URL दर्ज करें।' });
        return;
      }

      db.prepare(
        `INSERT INTO janseva_gallery
         (title_hi, title_en, category, media_type, media_url, project_scope, location_note, captured_date, is_verified, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      ).run(
        titleHi,
        titleEn,
        category,
        mediaType,
        mediaUrl,
        projectScope,
        locationNote,
        capturedDate,
        req.jansevaAdmin?.actor || 'Admin',
        new Date().toISOString()
      );

      recordJansevaAudit(
        'GALLERY_ADDED',
        projectScope,
        req.jansevaAdmin?.actor || 'Admin',
        `Added verified ${mediaType} in category ${category}: ${titleHi}`,
        getClientIp(req)
      );
      res.status(201).json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.delete('/janseva/admin/gallery/:id', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      db.prepare('DELETE FROM janseva_gallery WHERE id = ?').run(id);
      recordJansevaAudit('GALLERY_DELETED', 'GEN-JANSEVA', req.jansevaAdmin?.actor || 'Admin', `Deleted gallery item #${id}`, getClientIp(req));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Separate Project-Scoped Donation Ledger (No minimum amount; no coupons/prizes)
  router.post('/janseva/admin/donations', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const projectScope = String(req.body?.projectScope || '');
      if (!['PRJ-ASHRAM-01', 'PRJ-TEMPLE-01', 'GEN-JANSEVA'].includes(projectScope)) {
        res.status(400).json({ success: false, error: 'मान्य प्रोजेक्ट कोड आवश्यक है।' });
        return;
      }

      // If Ashram or Temple project, enforce prerequisites check before recording project construction contributions
      if (projectScope === 'PRJ-ASHRAM-01' || projectScope === 'PRJ-TEMPLE-01') {
        const proj = db.prepare('SELECT * FROM janseva_projects WHERE project_id = ?').get(projectScope) as any;
        if (!proj || !(proj.legal_verified && proj.land_verified && proj.bank_verified && proj.accounting_verified)) {
          res.status(400).json({
            success: false,
            error: `प्रोजेक्ट ${projectScope} की विधिक/भूमि/बैंक/लेखा पूर्वशर्तें सत्यापित न होने के कारण निर्माण दान प्रविष्टि अवरुद्ध है।`,
          });
          return;
        }
      }

      const donorName = String(req.body?.donorName || '').trim();
      const donorMobile = String(req.body?.donorMobile || '').replace(/\D/g, '').slice(-10);
      const donorVillage = String(req.body?.donorVillage || '').trim();
      const amount = Number(req.body?.amount);
      const paymentMode = String(req.body?.paymentMode || 'स्वैच्छिक सहयोग').trim();
      const paymentReference = String(req.body?.paymentReference || '').trim();
      const contributionDate = String(req.body?.contributionDate || new Date().toISOString().slice(0, 10)).trim();
      const purposeNote = String(req.body?.purposeNote || '').trim();
      const isVerified = req.body?.isVerified === true ? 1 : 0;

      if (!donorName || Number.isNaN(amount) || amount <= 0) {
        res.status(400).json({ success: false, error: 'दानदाता का नाम और वैध धनराशि (> 0) आवश्यक है।' });
        return;
      }

      const receiptNo = `JSA-${projectScope === 'PRJ-ASHRAM-01' ? 'ASH' : projectScope === 'PRJ-TEMPLE-01' ? 'TMP' : 'GEN'}-${Date.now().toString().slice(-6)}-${crypto.randomInt(10, 99)}`;
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO janseva_donations
         (receipt_no, project_scope, donor_name, donor_mobile, donor_village, amount, payment_mode, payment_reference, contribution_date, purpose_note, is_verified, verified_by, verified_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        receiptNo,
        projectScope,
        donorName,
        donorMobile,
        donorVillage,
        amount,
        paymentMode,
        paymentReference,
        contributionDate,
        purposeNote,
        isVerified,
        isVerified ? req.jansevaAdmin?.actor || 'Admin' : '',
        isVerified ? now : '',
        now
      );

      recordJansevaAudit(
        'DONATION_RECORDED',
        projectScope,
        req.jansevaAdmin?.actor || 'Admin',
        `Receipt ${receiptNo} for ₹${amount} (verified=${isVerified})`,
        getClientIp(req)
      );
      res.status(201).json({ success: true, receiptNo });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.patch('/janseva/admin/donations/:id/verify', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const isVerified = req.body?.isVerified === true ? 1 : 0;
      const now = new Date().toISOString();
      db.prepare('UPDATE janseva_donations SET is_verified = ?, verified_by = ?, verified_at = ? WHERE id = ?').run(
        isVerified,
        isVerified ? req.jansevaAdmin?.actor || 'Admin' : '',
        isVerified ? now : '',
        id
      );
      recordJansevaAudit('DONATION_VERIFY_TOGGLE', 'SYSTEM', req.jansevaAdmin?.actor || 'Admin', `Donation #${id} verified=${isVerified}`, getClientIp(req));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Separate Project-Scoped Expense Ledger (Material / Labor / Service / Other)
  router.post('/janseva/admin/expenses', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const projectScope = String(req.body?.projectScope || '');
      const expenseCategory = String(req.body?.expenseCategory || '');
      const descriptionHi = String(req.body?.descriptionHi || '').trim();
      const descriptionEn = String(req.body?.descriptionEn || '').trim();
      const vendorName = String(req.body?.vendorName || '').trim();
      const billRef = String(req.body?.billRef || '').trim();
      const billUrl = String(req.body?.billUrl || '').trim();
      const amount = Number(req.body?.amount);
      const expenseDate = String(req.body?.expenseDate || new Date().toISOString().slice(0, 10)).trim();
      const isVerified = req.body?.isVerified === true ? 1 : 0;

      if (
        !['PRJ-ASHRAM-01', 'PRJ-TEMPLE-01', 'GEN-JANSEVA'].includes(projectScope) ||
        !['material', 'labor', 'service', 'other'].includes(expenseCategory) ||
        !descriptionHi ||
        Number.isNaN(amount) ||
        amount <= 0 ||
        !isSafeUrl(billUrl)
      ) {
        res.status(400).json({ success: false, error: 'कृपया प्रोजेक्ट, व्यय श्रेणी, विवरण, मान्य धनराशि व बिल विवरण दर्ज करें।' });
        return;
      }

      const voucherNo = `EXP-${projectScope === 'PRJ-ASHRAM-01' ? 'ASH' : projectScope === 'PRJ-TEMPLE-01' ? 'TMP' : 'GEN'}-${Date.now().toString().slice(-6)}-${crypto.randomInt(10, 99)}`;
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO janseva_expenses
         (voucher_no, project_scope, expense_category, description_hi, description_en, vendor_name, bill_ref, bill_url, amount, expense_date, is_verified, verified_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        voucherNo,
        projectScope,
        expenseCategory,
        descriptionHi,
        descriptionEn,
        vendorName,
        billRef,
        billUrl,
        amount,
        expenseDate,
        isVerified,
        isVerified ? req.jansevaAdmin?.actor || 'Admin' : '',
        now
      );

      recordJansevaAudit(
        'EXPENSE_RECORDED',
        projectScope,
        req.jansevaAdmin?.actor || 'Admin',
        `Voucher ${voucherNo} (${expenseCategory}) for ₹${amount} (verified=${isVerified})`,
        getClientIp(req)
      );
      res.status(201).json({ success: true, voucherNo });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Strict Inter-Project Fund Transfer Guard (Never transfer earmarked funds silently)
  router.post('/janseva/admin/transfer-check', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const fromScope = String(req.body?.fromScope || '');
      const toScope = String(req.body?.toScope || '');
      const explicitDonorConsent = req.body?.explicitDonorConsent === true;
      const formalAuthorization = req.body?.formalAuthorization === true;
      const consentRef = String(req.body?.consentRef || '').trim();

      if (fromScope === toScope) {
        res.status(400).json({ success: false, error: 'स्रोत और गंतव्य परियोजना भिन्न होनी चाहिए।' });
        return;
      }

      if (!explicitDonorConsent || !formalAuthorization || consentRef.length < 4) {
        recordJansevaAudit(
          'BLOCKED_FUND_TRANSFER_ATTEMPT',
          `${fromScope}->${toScope}`,
          req.jansevaAdmin?.actor || 'Admin',
          'Blocked inter-project fund transfer: missing explicit donor consent or formal authorization',
          getClientIp(req)
        );
        res.status(403).json({
          success: false,
          blocked: true,
          error:
            'अनुपालन नियम: किसी एक परियोजना (जैसे आश्रम या मंदिर) के लिए प्राप्त धनराशि को दानदाता की स्पष्ट लिखित सहमति एवं ट्रस्ट की औपचारिक स्वीकृति के बिना दूसरी परियोजना में स्थानांतरित नहीं किया जा सकता।',
        });
        return;
      }

      recordJansevaAudit(
        'AUTHORIZED_FUND_TRANSFER_LOGGED',
        `${fromScope}->${toScope}`,
        req.jansevaAdmin?.actor || 'Admin',
        `Authorized transfer check logged with consentRef=${consentRef}`,
        getClientIp(req)
      );
      res.json({
        success: true,
        message: 'स्पष्ट दानदाता सहमति व औपचारिक स्वीकृति संदर्भ ऑडिट लॉग में दर्ज कर लिया गया है।',
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Monthly Reports & Verified Bills / Documents
  router.post('/janseva/admin/monthly-reports', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const projectScope = String(req.body?.projectScope || '');
      const reportMonth = String(req.body?.reportMonth || '').trim();
      const titleHi = String(req.body?.titleHi || '').trim();
      const titleEn = String(req.body?.titleEn || '').trim();
      const summaryHi = String(req.body?.summaryHi || '').trim();
      const summaryEn = String(req.body?.summaryEn || '').trim();
      const reportUrl = String(req.body?.reportUrl || '').trim();

      if (!['PRJ-ASHRAM-01', 'PRJ-TEMPLE-01', 'GEN-JANSEVA'].includes(projectScope) || !reportMonth || !titleHi || !summaryHi || !isSafeUrl(reportUrl)) {
        res.status(400).json({ success: false, error: 'कृपया प्रोजेक्ट, माह, शीर्षक और रिपोर्ट सारांश दर्ज करें।' });
        return;
      }

      db.prepare(
        `INSERT INTO janseva_monthly_reports
         (project_scope, report_month, title_hi, title_en, summary_hi, summary_en, report_url, is_verified, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      ).run(projectScope, reportMonth, titleHi, titleEn, summaryHi, summaryEn, reportUrl, req.jansevaAdmin?.actor || 'Admin', new Date().toISOString());

      recordJansevaAudit('MONTHLY_REPORT_ADDED', projectScope, req.jansevaAdmin?.actor || 'Admin', `Published report ${reportMonth}: ${titleHi}`, getClientIp(req));
      res.status(201).json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.post('/janseva/admin/documents', requireJansevaAdmin, (req: JansevaAdminRequest, res: Response) => {
    try {
      const projectScope = String(req.body?.projectScope || '');
      const docType = String(req.body?.docType || 'bill');
      const titleHi = String(req.body?.titleHi || '').trim();
      const titleEn = String(req.body?.titleEn || '').trim();
      const referenceNo = String(req.body?.referenceNo || '').trim();
      const docUrl = String(req.body?.docUrl || '').trim();
      const issueDate = String(req.body?.issueDate || new Date().toISOString().slice(0, 10)).trim();

      if (
        !['PRJ-ASHRAM-01', 'PRJ-TEMPLE-01', 'GEN-JANSEVA'].includes(projectScope) ||
        !['bill', 'land_record', 'legal_approval', 'audit_report', 'other'].includes(docType) ||
        !titleHi ||
        !isSafeUrl(docUrl)
      ) {
        res.status(400).json({ success: false, error: 'कृपया मान्य दस्तावेज प्रकार, प्रोजेक्ट, शीर्षक व URL दर्ज करें।' });
        return;
      }

      db.prepare(
        `INSERT INTO janseva_documents
         (project_scope, doc_type, title_hi, title_en, reference_no, doc_url, issue_date, is_verified, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      ).run(projectScope, docType, titleHi, titleEn, referenceNo, docUrl, issueDate, req.jansevaAdmin?.actor || 'Admin', new Date().toISOString());

      recordJansevaAudit('DOCUMENT_ADDED', projectScope, req.jansevaAdmin?.actor || 'Admin', `Added verified document (${docType}): ${titleHi}`, getClientIp(req));
      res.status(201).json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  return router;
}
