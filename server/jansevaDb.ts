import { db } from './db.js';

export const JANSEVA_CONSTRUCTION_STAGES = [
  'प्रस्तावित',
  'भूमि संबंधी प्रक्रिया जारी',
  'स्वीकृतियां लंबित',
  'निर्माण की तैयारी',
  'निर्माण कार्य जारी',
  'निर्माण पूर्ण',
] as const;

export type JansevaConstructionStage = (typeof JANSEVA_CONSTRUCTION_STAGES)[number];

export function initializeJansevaDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS janseva_projects (
      project_id TEXT PRIMARY KEY CHECK (project_id IN ('PRJ-ASHRAM-01', 'PRJ-TEMPLE-01')),
      project_type TEXT NOT NULL CHECK (project_type IN ('ashram', 'temple')),
      title_hi TEXT NOT NULL,
      title_en TEXT NOT NULL,
      purpose_hi TEXT NOT NULL,
      purpose_en TEXT NOT NULL,
      overview_hi TEXT NOT NULL,
      overview_en TEXT NOT NULL,
      proposed_location_hi TEXT NOT NULL DEFAULT '',
      proposed_location_en TEXT NOT NULL DEFAULT '',
      land_status_hi TEXT NOT NULL DEFAULT 'भूमि एवं स्वामित्व सत्यापन प्रक्रियाधीन',
      land_status_en TEXT NOT NULL DEFAULT 'Land & ownership verification pending',
      ownership_details_hi TEXT NOT NULL DEFAULT 'केवल सत्यापित अभिलेख उपलब्ध होने पर प्रदर्शित किया जाएगा',
      ownership_details_en TEXT NOT NULL DEFAULT 'Displayed only once verified ownership records are uploaded',
      land_verified INTEGER NOT NULL DEFAULT 0,
      blueprint_url TEXT NOT NULL DEFAULT '',
      blueprint_verified INTEGER NOT NULL DEFAULT 0,
      construction_stage TEXT NOT NULL DEFAULT 'प्रस्तावित' CHECK (
        construction_stage IN (
          'प्रस्तावित',
          'भूमि संबंधी प्रक्रिया जारी',
          'स्वीकृतियां लंबित',
          'निर्माण की तैयारी',
          'निर्माण कार्य जारी',
          'निर्माण पूर्ण'
        )
      ),
      stage_status_note_hi TEXT NOT NULL DEFAULT 'प्रारंभिक योजना एवं सत्यापन चरण',
      stage_status_note_en TEXT NOT NULL DEFAULT 'Initial proposal and verification stage',
      estimated_cost REAL NOT NULL DEFAULT 0,
      legal_verified INTEGER NOT NULL DEFAULT 0,
      bank_verified INTEGER NOT NULL DEFAULT 0,
      accounting_verified INTEGER NOT NULL DEFAULT 0,
      voluntary_support_enabled INTEGER NOT NULL DEFAULT 0,
      support_info_hi TEXT NOT NULL DEFAULT '',
      support_info_en TEXT NOT NULL DEFAULT '',
      architecture_details_hi TEXT NOT NULL DEFAULT '',
      architecture_details_en TEXT NOT NULL DEFAULT '',
      decor_details_hi TEXT NOT NULL DEFAULT '',
      decor_details_en TEXT NOT NULL DEFAULT '',
      campus_facilities_hi TEXT NOT NULL DEFAULT '',
      campus_facilities_en TEXT NOT NULL DEFAULT '',
      purposes_list_json TEXT NOT NULL DEFAULT '[]',
      updated_by TEXT NOT NULL DEFAULT 'System Seed',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS janseva_villages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      village_name TEXT NOT NULL UNIQUE,
      representative_name TEXT NOT NULL DEFAULT '',
      representative_role TEXT NOT NULL DEFAULT 'ग्राम प्रतिनिधि',
      contact_status TEXT NOT NULL DEFAULT 'योजनाबद्ध' CHECK (
        contact_status IN ('सक्रिय संपर्क', 'प्रारंभिक संवाद', 'योजनाबद्ध')
      ),
      service_activities TEXT NOT NULL DEFAULT '',
      volunteer_count INTEGER NOT NULL DEFAULT 0,
      phase_number INTEGER NOT NULL DEFAULT 1 CHECK (phase_number IN (1, 2, 3)),
      is_verified INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS janseva_volunteers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reg_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      village TEXT NOT NULL,
      mobile TEXT NOT NULL,
      service_area TEXT NOT NULL,
      available_time TEXT NOT NULL,
      consent_accepted INTEGER NOT NULL DEFAULT 1 CHECK (consent_accepted = 1),
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      admin_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_janseva_vol_status ON janseva_volunteers(status);
    CREATE INDEX IF NOT EXISTS idx_janseva_vol_village ON janseva_volunteers(village);

    CREATE TABLE IF NOT EXISTS janseva_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title_hi TEXT NOT NULL,
      title_en TEXT NOT NULL DEFAULT '',
      phase_number INTEGER NOT NULL DEFAULT 1 CHECK (phase_number IN (1, 2, 3)),
      service_area TEXT NOT NULL,
      village_name TEXT NOT NULL DEFAULT '',
      activity_date TEXT NOT NULL,
      summary_hi TEXT NOT NULL DEFAULT '',
      summary_en TEXT NOT NULL DEFAULT '',
      beneficiaries_note TEXT NOT NULL DEFAULT '',
      is_verified INTEGER NOT NULL DEFAULT 1,
      created_by TEXT NOT NULL DEFAULT 'Admin',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS janseva_gallery (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title_hi TEXT NOT NULL,
      title_en TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL CHECK (
        category IN (
          'अन्नदान',
          'गौसेवा',
          'जनसेवा',
          'नर्मदा सेवा',
          'आश्रम निर्माण',
          'मंदिर निर्माण',
          'सामाजिक कार्यक्रम'
        )
      ),
      media_type TEXT NOT NULL DEFAULT 'photo' CHECK (media_type IN ('photo', 'video')),
      media_url TEXT NOT NULL,
      project_scope TEXT NOT NULL DEFAULT 'GEN-JANSEVA' CHECK (
        project_scope IN ('PRJ-ASHRAM-01', 'PRJ-TEMPLE-01', 'GEN-JANSEVA')
      ),
      location_note TEXT NOT NULL DEFAULT '',
      captured_date TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 1,
      created_by TEXT NOT NULL DEFAULT 'Admin',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS janseva_donations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_no TEXT NOT NULL UNIQUE,
      project_scope TEXT NOT NULL CHECK (
        project_scope IN ('PRJ-ASHRAM-01', 'PRJ-TEMPLE-01', 'GEN-JANSEVA')
      ),
      donor_name TEXT NOT NULL,
      donor_mobile TEXT NOT NULL DEFAULT '',
      donor_village TEXT NOT NULL DEFAULT '',
      amount REAL NOT NULL CHECK (amount > 0),
      payment_mode TEXT NOT NULL DEFAULT 'स्वैच्छिक सहयोग',
      payment_reference TEXT NOT NULL DEFAULT '',
      contribution_date TEXT NOT NULL,
      purpose_note TEXT NOT NULL DEFAULT '',
      consent_note TEXT NOT NULL DEFAULT '',
      is_verified INTEGER NOT NULL DEFAULT 0,
      verified_by TEXT NOT NULL DEFAULT '',
      verified_at TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_janseva_don_scope ON janseva_donations(project_scope, is_verified);

    CREATE TABLE IF NOT EXISTS janseva_expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      voucher_no TEXT NOT NULL UNIQUE,
      project_scope TEXT NOT NULL CHECK (
        project_scope IN ('PRJ-ASHRAM-01', 'PRJ-TEMPLE-01', 'GEN-JANSEVA')
      ),
      expense_category TEXT NOT NULL CHECK (
        expense_category IN ('material', 'labor', 'service', 'other')
      ),
      description_hi TEXT NOT NULL,
      description_en TEXT NOT NULL DEFAULT '',
      vendor_name TEXT NOT NULL DEFAULT '',
      bill_ref TEXT NOT NULL DEFAULT '',
      bill_url TEXT NOT NULL DEFAULT '',
      amount REAL NOT NULL CHECK (amount > 0),
      expense_date TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 0,
      verified_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_janseva_exp_scope ON janseva_expenses(project_scope, is_verified);

    CREATE TABLE IF NOT EXISTS janseva_monthly_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_scope TEXT NOT NULL CHECK (
        project_scope IN ('PRJ-ASHRAM-01', 'PRJ-TEMPLE-01', 'GEN-JANSEVA')
      ),
      report_month TEXT NOT NULL,
      title_hi TEXT NOT NULL,
      title_en TEXT NOT NULL DEFAULT '',
      summary_hi TEXT NOT NULL,
      summary_en TEXT NOT NULL DEFAULT '',
      report_url TEXT NOT NULL DEFAULT '',
      is_verified INTEGER NOT NULL DEFAULT 1,
      created_by TEXT NOT NULL DEFAULT 'Admin',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS janseva_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_scope TEXT NOT NULL CHECK (
        project_scope IN ('PRJ-ASHRAM-01', 'PRJ-TEMPLE-01', 'GEN-JANSEVA')
      ),
      doc_type TEXT NOT NULL CHECK (
        doc_type IN ('bill', 'land_record', 'legal_approval', 'audit_report', 'other')
      ),
      title_hi TEXT NOT NULL,
      title_en TEXT NOT NULL DEFAULT '',
      reference_no TEXT NOT NULL DEFAULT '',
      doc_url TEXT NOT NULL DEFAULT '',
      issue_date TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 1,
      created_by TEXT NOT NULL DEFAULT 'Admin',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS janseva_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      project_scope TEXT NOT NULL DEFAULT 'SYSTEM',
      actor TEXT NOT NULL,
      actor_role TEXT NOT NULL DEFAULT 'janseva_admin',
      details TEXT NOT NULL DEFAULT '',
      ip_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_janseva_audit_created ON janseva_audit_logs(created_at DESC);
  `);

  const now = new Date().toISOString();

  // Seed strictly separated Ashram & Temple Project shells with ZERO fabricated financial/land claims
  const insertProject = db.prepare(`
    INSERT OR IGNORE INTO janseva_projects (
      project_id, project_type, title_hi, title_en, purpose_hi, purpose_en,
      overview_hi, overview_en, proposed_location_hi, proposed_location_en,
      land_status_hi, land_status_en, ownership_details_hi, ownership_details_en,
      land_verified, blueprint_url, blueprint_verified, construction_stage,
      stage_status_note_hi, stage_status_note_en, estimated_cost,
      legal_verified, bank_verified, accounting_verified, voluntary_support_enabled,
      support_info_hi, support_info_en,
      architecture_details_hi, architecture_details_en,
      decor_details_hi, decor_details_en,
      campus_facilities_hi, campus_facilities_en,
      purposes_list_json, updated_by, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const ashramPurposes = JSON.stringify([
    {
      hi: 'जरूरतमंदों के लिए आश्रय व अस्थायी निवास सुविधा',
      en: 'Safe shelter and rest facility for needy families and elderly',
    },
    {
      hi: 'सामाजिक एवं धार्मिक संस्कार व सत्संग गतिविधियाँ',
      en: 'Community social, cultural, and spiritual gatherings',
    },
    {
      hi: 'संतों व नर्मदा परिक्रमा तीर्थयात्रियों की विश्राम सेवा',
      en: 'Rest, drinking water, and bhojan support for saints and Narmada Parikrama pilgrims',
    },
    {
      hi: 'जनसेवा कार्यों, भंडारा तैयारी व सामग्री संग्रहण हेतु स्थायी स्थान',
      en: 'Dedicated workspace for ongoing anna-daan, bhandara, and relief distribution',
    },
    {
      hi: 'ग्रामीण सामाजिक कल्याण, शिक्षा व चिकित्सा शिविर कार्यक्रम',
      en: 'Rural social welfare, education assistance, and community health camps',
    },
  ]);

  insertProject.run(
    'PRJ-ASHRAM-01',
    'ashram',
    'प्रभु श्रीराम जी आश्रम निर्माण परियोजना',
    'Prabhu Shri Ram Ji Ashram Construction Project',
    'जरूरतमंदों, संतों व नर्मदा परिक्रमा यात्रियों के आश्रय तथा सामाजिक जनसेवा प्रकल्पों के स्थायी संचालन हेतु समर्पित आश्रम निर्माण।',
    'Dedicated ashram construction for sheltering the needy, serving saints and Narmada Parikrama pilgrims, and hosting community welfare programs.',
    'यह परियोजना स्वतंत्र प्रोजेक्ट कोड PRJ-ASHRAM-01 के अंतर्गत संचालित है। इसका आय-व्यय, रसीद, निर्माण बिल एवं भूमि सत्यापन मंदिर निर्माण परियोजना से पूर्णतः पृथक रखा गया है।',
    'Managed strictly under independent Project ID PRJ-ASHRAM-01. Income, expense vouchers, material bills, and land records are isolated from all other projects.',
    'ग्राम गलगाँव परिक्षेत्र, तहसील सनावद, जिला खरगोन (म.प्र.) — सत्यापित स्थल विवरण भूमि प्रक्रिया पूर्ण होने पर अद्यतन होगा',
    'Gram Galgaon Area, Tehsil Sanawad, Dist. Khargone (MP) — verified site specifics updated upon land completion',
    'भूमि एवं स्वामित्व सत्यापन प्रक्रियाधीन (अभी अंतिम अभिलेख अपलोड नहीं)',
    'Land & ownership verification pending (no unverified land claim published)',
    'भूमि स्वामित्व दस्तावेज सत्यापित होने के पश्चात यहाँ सार्वजनिक रूप से उपलब्ध कराए जाएँगे।',
    'Verified land ownership records will be published here after official review.',
    0,
    '',
    0,
    'प्रस्तावित',
    'परियोजना प्रस्तावित चरण में है; भूमि, विधिक, बैंक एवं लेखा सत्यापन पूर्ण होने के उपरांत ही निर्माण सहयोग खोला जाएगा।',
    'Project is in proposed stage; project-specific support opens only after legal, land, banking, and accounting checks are verified.',
    0,
    0,
    0,
    0,
    0,
    'इस परियोजना के लिए भूमि, कानूनी, बैंक व लेखा पूर्वशर्तें सत्यापित होने के बाद ही स्वैच्छिक सहयोग विवरण प्रदर्शित किया जाएगा। कोई न्यूनतम राशि या लॉटरी कूपन लागू नहीं है।',
    'Voluntary support details appear only after legal, land, bank, and accounting prerequisites are verified. No minimum amount and no lucky draw/coupons apply.',
    'प्रस्तावित आश्रम परिसर में स्वच्छ विश्राम कक्ष, पेयजल व प्रसादी कक्ष की योजना (नक्शा सत्यापन लंबित)।',
    'Planned clean rest halls, drinking water point, and community service wing (verified blueprint pending).',
    'सरल, स्वच्छ एवं सात्विक सेवा-उन्मुख वास्तुशिल्प।',
    'Simple, dignified, service-focused civic architecture.',
    'विश्राम कक्ष, अन्नक्षेत्र रसोई, स्वच्छता सुविधाएँ व सेवा भंडार।',
    'Pilgrim rest rooms, anna-kshetra kitchen, sanitation facilities, and service storage.',
    ashramPurposes,
    'System Seed',
    now
  );

  const templePurposes = JSON.stringify([
    {
      hi: 'धार्मिक आस्था, मर्यादा पुरुषोत्तम श्रीराम चरित संस्कार व सांस्कृतिक एकता का केंद्र',
      en: 'Center for devotion, Shri Ram ideals, cultural harmony, and daily prayer',
    },
    {
      hi: 'पारंपरिक भारतीय मंदिर स्थापत्य एवं सात्विक निर्माण योजना',
      en: 'Traditional Indian temple architecture designed for serenity and accessibility',
    },
    {
      hi: 'प्रभु श्रीराम दरबार विषयवस्तु पर आधारित गरिमामय सज्जा व कीर्तन मंडप',
      en: 'Lord Shri Ram themed sanctum decor and community kirtan mandap',
    },
    {
      hi: 'श्रद्धालुओं हेतु सुरक्षित परिसर, पेयजल, जूता-चप्पल कक्ष व दिव्यांग सुगम पथ',
      en: 'Visitor amenities including safe courtyard, drinking water, footwear area, and accessible pathways',
    },
  ]);

  insertProject.run(
    'PRJ-TEMPLE-01',
    'temple',
    'प्रभु श्रीराम जी मंदिर निर्माण परियोजना',
    'Prabhu Shri Ram Ji Temple Construction Project',
    'ग्रामीण अंचल व परिक्रमा पथ पर मर्यादा पुरुषोत्तम प्रभु श्रीराम के पावन मंदिर, दैनिक सत्संग व सांस्कृतिक मूल्यों के संवर्धन हेतु।',
    'Construction of a serene Shri Ram temple and cultural prayer campus fostering moral values and spiritual unity.',
    'यह परियोजना स्वतंत्र प्रोजेक्ट कोड PRJ-TEMPLE-01 के अंतर्गत संचालित है। मंदिर निर्माण का प्रत्येक स्वैच्छिक अंशदान, श्रम व सामग्री खर्च आश्रम परियोजना से पूर्णतः अलग खाते एवं बही में दर्ज होता है।',
    'Operated strictly under independent Project ID PRJ-TEMPLE-01 with completely segregated donations, receipts, bills, and financial reporting.',
    'ग्राम गलगाँव परिक्षेत्र, तहसील सनावद, जिला खरगोन (म.प्र.) — सत्यापित स्थल विवरण भूमि प्रक्रिया पूर्ण होने पर अद्यतन होगा',
    'Gram Galgaon Area, Tehsil Sanawad, Dist. Khargone (MP) — verified site specifics updated upon land completion',
    'भूमि एवं स्वामित्व सत्यापन प्रक्रियाधीन (अभी अंतिम अभिलेख अपलोड नहीं)',
    'Land & ownership verification pending (no unverified land claim published)',
    'भूमि स्वामित्व व वैधानिक स्वीकृति दस्तावेज सत्यापित होने के उपरांत यहाँ प्रकाशित किए जाएँगे।',
    'Verified land title and statutory approval documents will be displayed here upon verification.',
    0,
    '',
    0,
    'प्रस्तावित',
    'मंदिर परियोजना अभी प्रस्तावित अवस्था में है; किसी भी प्रकार के अपुष्ट निर्माण दावे या काल्पनिक चित्र प्रकाशित नहीं किए गए हैं।',
    'Temple project is in proposed stage; zero fabricated images, completion figures, or unverified claims are displayed.',
    0,
    0,
    0,
    0,
    0,
    'स्वैच्छिक सहयोग विवरण तभी सक्रिय होगा जब विधिक, भूमि, बैंक एवं लेखा पूर्वशर्तें पूर्ण रूप से सत्यापित होंगी। 80G कर-छूट का कोई दावा स्वीकृति से पूर्व नहीं किया जाता।',
    'Voluntary support opens strictly once legal, land, bank, and accounting prerequisites are verified. No 80G claim is made prior to approval.',
    'सत्यापित वास्तु-नक्शा स्वीकृत होने पर पारंपरिक गर्भगृह, प्रदक्षिणा पथ एवं खुला प्रार्थना मंडप विवरण यहाँ जोड़ा जाएगा।',
    'Upon blueprint approval, traditional sanctum sanctorum, circumambulation path, and open prayer pavilion specs will be shown here.',
    'प्रभु श्रीराम चरित व सात्विक भारतीय कला से प्रेरित शालीन मंदिर सज्जा (सत्यापित डिज़ाइन अपलोड पश्चात)।',
    'Dignified Lord Shri Ram themed carvings and traditional devotional aesthetics (upon verified design upload).',
    'प्रार्थना प्रांगण, स्वच्छ पेयजल, प्रकाश व्यवस्था, छायादार विश्राम व सुगम प्रवेश।',
    'Prayer courtyard, clean drinking water, shaded seating, lighting, and accessible entryways.',
    templePurposes,
    'System Seed',
    now
  );
}
