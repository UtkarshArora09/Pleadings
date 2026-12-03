import type { CaseRecord } from './types';
import { trimAtBoundary } from './shareCard';

export interface WhatThisMeansBreakdown {
  facts: string;
  question: string;
  decision: string;
  dailyLife: string;
}

const CURATED_BREAKDOWNS: Record<string, WhatThisMeansBreakdown> = {
  'maneka-gandhi-article-21': {
    facts:
      'Maneka Gandhi’s passport was impounded by the government under the Passports Act, 1967, without giving her any reasons or a chance to respond.',
    question:
      'Can the Government stop you from travelling abroad without hearing your side?',
    decision:
      'No. Your right to travel is part of personal liberty, and any restriction must be fair, just and reasonable.',
    dailyLife:
      "Unfair rules can't take away your rights. You always deserve a fair chance to explain.",
  },
  'puttaswamy-privacy': {
    facts:
      'Citizens challenged the Aadhaar scheme and asked whether the Indian Constitution actually protects a fundamental right to privacy.',
    question:
      'Is your personal data, body, and private life protected as a fundamental right?',
    decision:
      'Yes. A nine-judge bench held privacy is an intrinsic part of Article 21 (life and liberty) and Part III freedoms.',
    dailyLife:
      'The government or companies cannot freely intrude on your personal data or choices without lawful justification.',
  },
  'kesavananda-bharati': {
    facts:
      'Following Kerala land reform disputes, the largest 13-judge Supreme Court bench examined how far Parliament can change the Constitution.',
    question:
      'Can Parliament amend any part of the Constitution and erase fundamental guarantees?',
    decision:
      'Parliament can amend the Constitution, but it cannot destroy or alter its core Basic Structure.',
    dailyLife:
      'Core democratic protections like judicial review, equality, and fundamental rights cannot be wiped out by any political majority.',
  },
  'navtej-singh-johar': {
    facts:
      'Petitioners challenged Section 377 IPC, a colonial-era law that criminalised consensual same-sex relationships between adults.',
    question:
      'Can the law punish consenting adults for their private relationships?',
    decision:
      'No. Section 377 was struck down insofar as it criminalised consensual sexual conduct between adults in private.',
    dailyLife:
      'Every adult citizen has equal constitutional protection to live with dignity, autonomy, and privacy.',
  },
  'shah-bano-maintenance': {
    facts:
      'After being divorced, Shah Bano sought financial maintenance from her former husband under Section 125 CrPC.',
    question:
      'Can a divorced Muslim woman claim maintenance under general criminal law?',
    decision:
      'Yes. Section 125 CrPC is a secular protection against destitution and applies to women of all religions.',
    dailyLife:
      'Any financially dependent spouse or divorced wife can seek maintenance in court regardless of personal religious laws.',
  },
  'vineeta-sharma-daughters': {
    facts:
      'Families disputed whether a daughter could claim equal ancestral property rights if her father died before the 2005 amendment.',
    question:
      'Does a daughter lose her equal share in ancestral property if her father passed away before 2005?',
    decision:
      'No. A daughter becomes a coparcener by birth, with equal rights just like a son, regardless of when her father died.',
    dailyLife:
      'Daughters have an equal birthright in Hindu joint family property and cannot be denied their share.',
  },
  'vishaka-workplace-harassment': {
    facts:
      'After a brutal attack on a social worker in Rajasthan, activists petitioned the Court because India had no law on workplace harassment.',
    question:
      'What protection do working women have if no specific workplace harassment statute exists?',
    decision:
      'The Court laid down binding Vishaka Guidelines requiring every employer to prevent and redress sexual harassment.',
    dailyLife:
      'Every workplace must provide a safe environment and an Internal Complaints Committee (now backed by the POSH Act, 2013).',
  },
  'arnesh-kumar-arrest': {
    facts:
      'Routine and automatic arrests in Section 498A matrimonial disputes led the Court to review police arrest powers under Section 41 CrPC.',
    question:
      'Can police automatically arrest someone immediately after an FIR is filed in offences punishable up to 7 years?',
    decision:
      'No. Police must follow the Section 41 checklist, record written reasons, and issue a notice first unless arrest is strictly necessary.',
    dailyLife:
      'Police cannot lock you up mechanically for offences carrying up to 7 years jail—valid written reasons and magistrate scrutiny are mandatory.',
  },
  'ima-v-vp-shantha': {
    facts:
      'Doctors and hospitals argued they should be outside the Consumer Protection Act, 1986 when patients complained of medical negligence.',
    question:
      'Can a patient take a private doctor or paid hospital to consumer court for bad care?',
    decision:
      'Yes. Medical services rendered for a fee fall squarely under "service" in consumer law.',
    dailyLife:
      'If you suffer medical negligence at a paid clinic or hospital, you can seek compensation through a consumer commission.',
  },
};

function clean(s?: string): string {
  return (s || '').replace(/\s+/g, ' ').trim();
}

function firstSentences(input: string, maxLen: number): string {
  const text = clean(input);
  if (!text) return '';
  if (text.length <= maxLen) return text;
  return trimAtBoundary(text, maxLen);
}

function extractQuestion(c: CaseRecord): string {
  const sum = clean(c.sum);
  const w = clean(c.w);

  // 1. Check if summary or dispute already states a clear question
  const sumQ = sum.match(/[^.?!]*\?/);
  if (sumQ && sumQ[0].trim().length >= 16 && sumQ[0].trim().length <= 150) {
    return sumQ[0].trim();
  }
  const wQ = w.match(/[^.?!]*\?/);
  if (wQ && wQ[0].trim().length >= 16 && wQ[0].trim().length <= 150) {
    return wQ[0].trim();
  }

  // 2. Synthesize a crisp question strictly from the judgment fields without inventing facts
  const provisions = clean(c.l);
  const categoryLower = clean(c.c).toLowerCase();
  if (provisions && provisions !== 'Not stated in the judgment' && provisions.length <= 70) {
    return `How did the Court apply ${provisions} in this ${categoryLower || 'legal'} dispute?`;
  }
  if (clean(c.o)) {
    return `What did the Court decide on the dispute in ${clean(c.t)}?`;
  }
  return `What legal issue did the Court resolve in ${clean(c.t)}?`;
}

export function buildWhatThisMeans(c: CaseRecord): WhatThisMeansBreakdown {
  const curated = CURATED_BREAKDOWNS[c.s];
  const fallback: WhatThisMeansBreakdown = curated || {
    facts: firstSentences(clean(c.w) || clean(c.sum), 160),
    question: trimAtBoundary(extractQuestion(c), 130),
    decision: firstSentences(clean(c.r) || clean(c.o) || clean(c.sum), 145),
    dailyLife: firstSentences(clean(c.i) || clean(c.o) || clean(c.r), 145),
  };

  const custom = c.what_this_means;
  if (!custom) return fallback;

  return {
    facts: clean(custom.facts) || fallback.facts,
    question: clean(custom.question) || fallback.question,
    decision: clean(custom.decision) || fallback.decision,
    dailyLife: clean(custom.dailyLife) || fallback.dailyLife,
  };
}
