export type LegalCategory =
  | 'Constitutional Law'
  | 'Criminal Law'
  | 'Civil Law'
  | 'Family Law'
  | 'Property'
  | 'Service Law'
  | 'Consumer Law'
  | 'Commercial Law';

export const CATEGORIES: LegalCategory[] = [
  'Criminal Law',
  'Constitutional Law',
  'Civil Law',
  'Family Law',
  'Property',
  'Service Law',
  'Consumer Law',
  'Commercial Law',
];

export type LatestMode = '24h' | 'pinned' | 'excluded';

export interface DeepSection {
  heading: string;
  text: string;
  evidence?: { quote: string; para?: string | null }[];
}

export interface CaseRecord {
  s: string;                  // Slug (e.g. puttaswamy-privacy)
  t: string;                  // Title (e.g. Justice K.S. Puttaswamy v. Union of India)
  c: LegalCategory | string;  // Category
  y: number;                  // Year (e.g. 2017)
  d: string;                  // Judgment date (e.g. 24 August 2017)
  n: string;                  // Citation & case number (e.g. (2017) 10 SCC 1)
  b: string;                  // Bench
  court?: string;             // Separate court name when available (e.g. Delhi High Court)
  o: string;                  // Outcome / Verdict at a glance (e.g. Right to privacy held fundamental)
  l: string;                  // Provisions applied (e.g. Article 21 and Part III)
  p?: number;                 // Rank / Priority
  k?: string;                 // Keywords
  sum: string;                // Case in 60 seconds (1-2 sentences)
  catalog_blurb?: string;      // Reel / Catalog blurb
  w: string;                  // What happened? (Dispute facts)
  r: string;                  // What did the court decide? (Holding)
  i: string;                  // Why does it matter? (Impact)
  what_this_means?: {         // Fixed 4-part "What this means for you" editorial box
    facts?: string;
    question?: string;
    decision?: string;
    dailyLife?: string;
  };
  src?: string;               // Official judgment URL
  cap?: string;               // Caption for second image
  x?: [string, string][];     // Deep dive sections [[heading, text], ...]
  img?: string;               // Cover image URL or base64 data
  img2?: string;              // Second image URL or base64 data
  timeline?: { year: number; event: string }[]; // Chronological evolution milestones
  views?: number;             // Reader views count
  read_time?: number;         // Precomputed read time in minutes for slim summaries
  source_provider?: 'pleadings' | 'indiankanoon'; // Origin for attribution & fallback resolution

  // Admin / Audit fields
  status?: 'draft' | 'published' | 'archived';
  latest_mode?: LatestMode;
  latest_added_at?: string;
  latest_expires_at?: string;
  reviewed_by?: string | null;
  evidence?: Record<string, { quote: string; para?: string | null }[]> | null;
  report?: VerificationReport | null;
  created_at?: string;
  updated_at?: string;
  published_at?: string;
}

export interface VerificationIssue {
  field: string;
  level: 'missing' | 'unverified_quote' | 'no_evidence' | 'too_long' | 'number_not_in_source' | 'invalid' | 'mismatch' | 'dropped';
  msg: string;
  quote?: string;
}

export interface VerificationReport {
  score?: number;
  totalQuotes?: number;
  verifiedQuotes?: number;
  unverifiedQuotes?: string[];
  numbersInSource?: boolean;
  notes?: string[];
  issues: VerificationIssue[];
  clean: boolean;
  missing?: string[];
  notes_for_editor?: string[];
  [key: string]: any;
}
