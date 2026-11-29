import { JansevaLang } from './jansevaTypes';

export const CAMPAIGN_META = {
  routePath: '/janseva-abhiyan',
  titleHi: 'प्रभु श्रीराम जी ट्रस्ट – 90 दिवसीय जनसेवा महाअभियान',
  titleEn: 'Prabhu Shri Ram Ji Trust – 90-Day Janseva Maha-Abhiyan',
  sloganHi: 'सेवा ही सच्ची भक्ति है',
  sloganEn: 'Service is True Devotion',
};

export interface ServiceAreaItem {
  id: string;
  number: string;
  titleHi: string;
  titleEn: string;
  descHi: string;
  descEn: string;
  targetAnchor: string;
}

export const CORE_SERVICE_AREAS: ServiceAreaItem[] = [
  {
    id: 'annadan',
    number: '01',
    titleHi: 'अन्नदान एवं शनिवार भंडारा',
    titleEn: 'Annadan & Saturday Bhandara',
    descHi: 'संतों, परिक्रमावासियों एवं ग्रामीण श्रद्धालुओं के लिए सात्विक भोजन प्रसादी व प्रत्येक शनिवार सायंकाल सामूहिक भंडारा।',
    descEn: 'Pure vegetarian meal seva and weekly Saturday evening community bhandara for saints and rural devotees.',
    targetAnchor: '#jsa-volunteer',
  },
  {
    id: 'gauseva',
    number: '02',
    titleHi: 'गौसेवा एवं गोवंश सहायता',
    titleEn: 'Gaushala & Stray Cow Welfare',
    descHi: 'निराश्रित व अशक्त गोवंश के लिए नित्य हरा चारा, गुड़, स्वच्छ पेयजल, आश्रय एवं प्राथमिक चिकित्सा सहयोग।',
    descEn: 'Daily green fodder, jaggery, clean water, safe shelter, and basic veterinary care for rescued cattle.',
    targetAnchor: '#jsa-volunteer',
  },
  {
    id: 'narmada',
    number: '03',
    titleHi: 'नर्मदा परिक्रमा यात्रियों की सेवा',
    titleEn: 'Narmada Parikrama Pilgrim Seva',
    descHi: 'पावन माँ नर्मदा परिक्रमा मार्ग पर पदयात्रियों के लिए नित्य प्रातः निःशुल्क चाय, शीतल जल व विश्राम मार्गदर्शन।',
    descEn: 'Free morning tea, clean drinking water, and rest guidance along the sacred Maa Narmada Parikrama route.',
    targetAnchor: '#jsa-volunteer',
  },
  {
    id: 'needy',
    number: '04',
    titleHi: 'जरूरतमंदों की सहायता',
    titleEn: 'Support for Needy Families',
    descHi: 'वृद्धजनों, असहाय परिवारों एवं निर्धन विद्यार्थियों को आवश्यक राशन, वस्त्र व शैक्षणिक सामग्री सहयोग।',
    descEn: 'Essential ration, seasonal clothing, and educational kit assistance for underprivileged elders and students.',
    targetAnchor: '#jsa-volunteer',
  },
  {
    id: 'welfare',
    number: '05',
    titleHi: 'सामाजिक कल्याण एवं जनसेवा',
    titleEn: 'Social Welfare & Community Outreach',
    descHi: 'स्वास्थ्य जागरूकता, स्वच्छता, वृक्षारोपण व ग्रामीण संस्कार-सत्संग के माध्यम से जन-सहभागिता का विस्तार।',
    descEn: 'Grassroots health awareness, cleanliness, tree plantation, and rural civic-spiritual harmony drives.',
    targetAnchor: '#jsa-villages',
  },
  {
    id: 'ashram-project',
    number: '06',
    titleHi: 'आश्रम निर्माण परियोजना',
    titleEn: 'Ashram Construction Project',
    descHi: 'संतों, यात्रियों व निराश्रितों के आश्रय तथा सेवा कार्यों के लिए स्वतंत्र प्रोजेक्ट ID (PRJ-ASHRAM-01) के तहत प्रस्तावित।',
    descEn: 'Independent project (PRJ-ASHRAM-01) for pilgrim shelter, seva workspace, and community welfare programs.',
    targetAnchor: '#jsa-ashram-project',
  },
  {
    id: 'temple-project',
    number: '07',
    titleHi: 'मंदिर निर्माण परियोजना',
    titleEn: 'Temple Construction Project',
    descHi: 'प्रभु श्रीराम दरबार व सांस्कृतिक परिसर निर्माण हेतु पृथक प्रोजेक्ट ID (PRJ-TEMPLE-01) और अलग लेखा व्यवस्था।',
    descEn: 'Independent project (PRJ-TEMPLE-01) for Shri Ram temple architecture and cultural campus with separate ledger.',
    targetAnchor: '#jsa-temple-project',
  },
];

export interface CampaignPhaseItem {
  phase: 1 | 2 | 3;
  daysLabelHi: string;
  daysLabelEn: string;
  titleHi: string;
  titleEn: string;
  focusHi: string;
  focusEn: string;
}

export const CAMPAIGN_PHASES: CampaignPhaseItem[] = [
  {
    phase: 1,
    daysLabelHi: 'चरण 1 · दिवस 1 से 30',
    daysLabelEn: 'Phase 1 · Days 1–30',
    titleHi: 'अपने गांव में पहचान बनाना',
    titleEn: 'Establishing Identity in Home Village',
    focusHi: 'ग्राम गलगाँव में नियमित चाय सेवा, शनिवार भंडारा, गौसेवा और पारदर्शी कार्यप्रणाली के द्वारा जनविश्वास व स्थानीय स्वयंसेवक टोली का गठन।',
    focusEn: 'Building community trust and local volunteer teams in Gram Galgaon through consistent tea seva, Saturday bhandara, and cow care.',
  },
  {
    phase: 2,
    daysLabelHi: 'चरण 2 · दिवस 31 से 60',
    daysLabelEn: 'Phase 2 · Days 31–60',
    titleHi: 'आसपास के गांवों में संपर्क बनाना',
    titleEn: 'Connecting Neighboring Villages',
    focusHi: 'सनावद अंचल के निकटवर्ती ग्रामों में ग्राम प्रतिनिधियों से संवाद, सेवा आवश्यकताओं का सर्वेक्षण एवं जनसेवा केंद्रों की कड़ी जोड़ना।',
    focusEn: 'Engaging village representatives around Sanawad, assessing local needs, and linking neighboring village outreach points.',
  },
  {
    phase: 3,
    daysLabelHi: 'चरण 3 · दिवस 61 से 90',
    daysLabelEn: 'Phase 3 · Days 61–90',
    titleHi: '10 से 20 गांवों में जनसंपर्क और सेवा नेटवर्क बनाना',
    titleEn: 'Building a 10–20 Village Seva Network',
    focusHi: '10 से 20 ग्रामों में सक्रिय सेवा नेटवर्क, मासिक पारदर्शी लेखा समीक्षा तथा सत्यापित भूमि/कानूनी पूर्णता उपरांत दीर्घकालिक निर्माण संकल्प।',
    focusEn: 'Activating a coordinated 10–20 village seva network with monthly financial reviews and verified project readiness.',
  },
];

export const STAGE_LABELS_EN: Record<string, string> = {
  'प्रस्तावित': 'Proposed',
  'भूमि संबंधी प्रक्रिया जारी': 'Land Process Ongoing',
  'स्वीकृतियां लंबित': 'Approvals Pending',
  'निर्माण की तैयारी': 'Construction Preparation',
  'निर्माण कार्य जारी': 'Construction Ongoing',
  'निर्माण पूर्ण': 'Construction Completed',
};

export function getText(lang: JansevaLang, hi: string, en: string): string {
  return lang === 'en' && en ? en : hi;
}
