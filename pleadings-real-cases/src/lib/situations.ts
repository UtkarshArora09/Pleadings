import type { CaseRecord } from './types';

export interface EverydayTopic {
  id: string;
  label: string;
  labelHi: string;
  tagline: string;
  taglineHi: string;
  keywords: string[];
  categories: string[];
}

export interface SituationQuestion {
  question: string;
  questionHi: string;
  query: string;
  topic?: string;
}

export const EVERYDAY_TOPICS: EverydayTopic[] = [
  {
    id: 'tenants',
    label: 'Tenants & Property',
    labelHi: 'किरायेदार और संपत्ति',
    tagline: 'Rent, eviction, ancestral shares & housing rights',
    taglineHi: 'किराया, बेदखली, पैतृक संपत्ति और आवास अधिकार',
    keywords: ['tenant', 'landlord', 'rent', 'eviction', 'lease', 'property', 'ancestral', 'coparcenary', 'inheritance', 'possession'],
    categories: ['Property', 'Civil Law'],
  },
  {
    id: 'police',
    label: 'Police & Arrest',
    labelHi: 'पुलिस और गिरफ्तारी',
    tagline: 'FIR rules, bail rights, detention & procedure',
    taglineHi: 'एफआईआर नियम, जमानत अधिकार और प्रक्रिया',
    keywords: ['police', 'arrest', 'fir', 'bail', '498a', 'crpc', 'bnss', 'custody', 'detention', 'acquittal', 'criminal'],
    categories: ['Criminal Law'],
  },
  {
    id: 'consumer',
    label: 'Consumer Rights',
    labelHi: 'उपभोक्ता अधिकार',
    tagline: 'Defective services, hospitals, refunds & compensation',
    taglineHi: 'खराब सेवाएं, अस्पताल, रिफंड और मुआवजा',
    keywords: ['consumer', 'doctor', 'hospital', 'medical negligence', 'deficiency', 'compensation', 'refund', 'service'],
    categories: ['Consumer Law'],
  },
  {
    id: 'women',
    label: "Women's Rights",
    labelHi: 'महिला अधिकार',
    tagline: 'Maintenance, equal inheritance & workplace safety',
    taglineHi: 'भरण-पोषण, समान विरासत और कार्यस्थल सुरक्षा',
    keywords: ['women', 'woman', 'wife', 'daughter', 'maintenance', 'alimony', 'divorce', 'harassment', 'posh', '498a', 'matrimonial'],
    categories: ['Family Law'],
  },
  {
    id: 'workplace',
    label: 'Workplace & Jobs',
    labelHi: 'कार्यस्थल और नौकरी',
    tagline: 'Safety at work, termination, POSH & service rules',
    taglineHi: 'कार्यस्थल सुरक्षा, नौकरी समाप्ति और सेवा नियम',
    keywords: ['workplace', 'employer', 'employee', 'harassment', 'posh', 'dismissal', 'service law', 'disciplinary', 'job'],
    categories: ['Service Law'],
  },
  {
    id: 'cyber',
    label: 'Cyber Fraud & Privacy',
    labelHi: 'साइबर धोखाधड़ी और गोपनीयता',
    tagline: 'Digital privacy, online data, fraud & enforcement',
    taglineHi: 'डिजिटल गोपनीयता, ऑनलाइन डेटा और धोखाधड़ी',
    keywords: ['cyber', 'online', 'fraud', 'privacy', 'data', 'aadhaar', 'digital', 'scam', 'upi', 'pmla', 'money laundering', 'identity'],
    categories: ['Constitutional Law', 'Commercial Law'],
  },
];

export interface CategoryCardMeta {
  id: string;
  tagline: string;
  taglineHi: string;
}

export const CATEGORY_CARDS: CategoryCardMeta[] = [
  {
    id: 'Landmark Cases',
    tagline: 'Historic Constitution Bench & precedent-setting rulings',
    taglineHi: 'ऐतिहासिक संविधान पीठ और मिसाल कायम करने वाले प्रमुख फैसले',
  },
  {
    id: 'Criminal Law',
    tagline: 'Bail, arrest, FIR safeguards & criminal liability',
    taglineHi: 'जमानत, गिरफ्तारी, एफआईआर नियम और आपराधिक दायित्व',
  },
  {
    id: 'Constitutional Law',
    tagline: 'Fundamental rights, privacy, liberty & state limits',
    taglineHi: 'मौलिक अधिकार, गोपनीयता, स्वतंत्रता और संवैधानिक सीमाएँ',
  },
  {
    id: 'Civil Law',
    tagline: 'Disputes, contracts, remedies & civil rights',
    taglineHi: 'दीवानी विवाद, अनुबंध, मुआवजा और नागरिक अधिकार',
  },
  {
    id: 'Family Law',
    tagline: 'Marriage, divorce, maintenance & guardianship',
    taglineHi: 'विवाह, तलाक, भरण-पोषण और पारिवारिक अधिकार',
  },
  {
    id: 'Property',
    tagline: 'Inheritance, ancestral shares, rent & land rights',
    taglineHi: 'विरासत, पैतृक संपत्ति, किराया और भूमि अधिकार',
  },
  {
    id: 'Service Law',
    tagline: 'Workplace protections, employment & service rules',
    taglineHi: 'कार्यस्थल सुरक्षा, रोजगार और सेवा नियम',
  },
  {
    id: 'Consumer Law',
    tagline: 'Defective services, healthcare, refunds & complaints',
    taglineHi: 'खराब सेवाएं, अस्पताल, रिफंड और उपभोक्ता शिकायतें',
  },
  {
    id: 'Commercial Law',
    tagline: 'Business contracts, insolvency & corporate disputes',
    taglineHi: 'व्यापार अनुबंध, दिवाला और वाणिज्यिक विवाद',
  },
];

export const SITUATION_QUESTIONS: SituationQuestion[] = [
  {
    question: 'What happens if an FIR is filed against me?',
    questionHi: 'अगर मेरे खिलाफ एफआईआर (FIR) दर्ज हो जाए तो क्या होता है?',
    query: 'fir arrest',
    topic: 'police',
  },
  {
    question: 'Can the police or government curb my freedom without a fair hearing?',
    questionHi: 'क्या सरकार बिना सुनवाई के मेरी स्वतंत्रता या यात्रा का अधिकार छीन सकती है?',
    query: 'passport hearing fair procedure',
    topic: 'police',
  },
  {
    question: 'Can a landlord or family deny me my rightful share in property?',
    questionHi: 'क्या कोई परिवार या मकान मालिक मुझे संपत्ति के वैध अधिकार से वंचित कर सकता है?',
    query: 'property share',
    topic: 'tenants',
  },
  {
    question: 'Can a divorced wife claim maintenance regardless of religion?',
    questionHi: 'क्या तलाकशुदा महिला धर्म से परे भरण-पोषण (गुजारा भत्ता) मांग सकती है?',
    query: 'maintenance',
    topic: 'women',
  },
  {
    question: 'What protection exists against sexual harassment at my workplace?',
    questionHi: 'कार्यस्थल पर उत्पीड़न के खिलाफ कानून क्या सुरक्षा देता है?',
    query: 'workplace harassment',
    topic: 'workplace',
  },
  {
    question: 'Can I take a doctor, hospital, or service brand to a consumer forum?',
    questionHi: 'क्या मैं डॉक्टर, अस्पताल या किसी कंपनी के खिलाफ उपभोक्ता फोरम जा सकता हूं?',
    query: 'consumer doctor service',
    topic: 'consumer',
  },
  {
    question: 'Is my digital identity, online data, and privacy protected by law?',
    questionHi: 'क्या मेरी डिजिटल पहचान, डेटा और गोपनीयता कानून द्वारा सुरक्षित है?',
    query: 'privacy data',
    topic: 'cyber',
  },
];

export function getTopicById(topicId?: string | null): EverydayTopic | undefined {
  if (!topicId) return undefined;
  return EVERYDAY_TOPICS.find((t) => t.id === topicId.toLowerCase());
}

export function matchesSituationTopic(c: CaseRecord, topicId: string): boolean {
  const topic = getTopicById(topicId);
  if (!topic) return true;

  const haystack = `${c.t} ${c.c} ${c.n || ''} ${c.k || ''} ${c.l || ''} ${c.sum || ''} ${c.o || ''} ${c.w || ''} ${c.r || ''} ${c.i || ''}`.toLowerCase();

  if (topic.keywords.some((kw) => haystack.includes(kw))) {
    return true;
  }

  return topic.categories.includes(c.c);
}

export function matchesSmartQuery(c: CaseRecord, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const haystack = `${c.t} ${c.c} ${c.n || ''} ${c.k || ''} ${c.l || ''} ${c.sum || ''} ${c.o || ''} ${c.w || ''} ${c.r || ''} ${c.i || ''}`.toLowerCase();
  if (haystack.includes(q)) return true;

  const words = q.split(/\s+/).filter((w) => w.length >= 2);
  if (words.length <= 1) return false;

  // Match if all meaningful query tokens exist anywhere across the case record
  return words.every((w) => haystack.includes(w));
}
