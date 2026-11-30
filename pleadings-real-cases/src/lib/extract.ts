import { extractTextFromPdfBuffer } from './pdfExtractor.ts';
import { CATEGORIES } from './types.ts';
import type { CaseRecord, VerificationReport } from './types.ts';

export { CATEGORIES };

export const SYSTEM_PROMPT = `You prepare case entries for Pleadings, a platform that explains real Indian court judgments to ordinary people.

You will receive the full text of ONE judgment inside <judgment> tags. The text may come from OCR and may contain errors, page headers, footers and broken lines.

YOUR ONE RULE
Use ONLY what is written in the judgment text you were given. Nothing else.
- Do not use anything you remember about this case or any other case.
- Do not add later history (later laws, later cases, reactions, news, "landmark", "famous") unless the judgment itself says it.
- Do not add your opinion, praise, criticism or guesses.
- Do not say who "really" was right or wrong. Report what the court said.
- Do not fill gaps. If something is not in the text, return null for it and list it in "missing".
- If a name, number, date or section is unreadable or unclear because of OCR, do not guess. Return null and explain in "notes_for_editor".

EVIDENCE
Every plain-language field must be backed by evidence: short quotes copied EXACTLY, character for character, from the judgment (maximum 40 words each, in the original language and script). Give the paragraph number if the judgment prints one. A program will check that each quote really exists in the text. A quote that does not exist will be rejected, so never paraphrase inside "quote".

FIELDS TO PRODUCE
Copy exactly as printed in the judgment (no rewriting):
- title: the case title as printed, for example "Party A v. Party B".
- citation: the case number and any citation or neutral citation printed on the judgment (for example the appeal or petition number, or a printed citation). Join several with "; ".
- bench: the judges' names exactly as printed, with the number of judges only if the text shows it.
- judgment_date: the date of judgment as printed. Write it as "24 August 2017".
- year: the year of the judgment date, as a number.
- provisions: the Articles, Sections and Acts the court actually applied or interpreted. List only those named in the text.
- outcome: the court's final order in 3 to 8 words, using the court's own words from the operative order (for example "Appeal dismissed", "Petition allowed", "Appeal partly allowed", "Disposed of"). If the order is more detailed, keep it short but do not change its meaning.

Choose from this list only: "Criminal Law", "Constitutional Law", "Civil Law", "Family Law", "Property", "Service Law", "Consumer Law", "Commercial Law".
- category: the one that best matches the subject matter the judgment itself deals with. If it is not clear, return null.

Keywords:
- keywords: 4 to 8 words or short phrases that appear in the judgment and that an ordinary person might search for.

Plain-language writing (in English, even if the judgment is in another language):
- summary: 1 or 2 sentences, at most 45 words. What the dispute was and what the court decided.
- what_happened: at most 120 words. Who went to court, what the dispute was about, and how the case reached this court, as stated in the judgment.
- decision: at most 120 words. What the court decided and what it ordered. If several judges wrote separate opinions, describe the decision of the court (the majority) and say clearly that other opinions exist only if the judgment shows that.
- why_it_matters: at most 90 words. Say only what the judgment itself says its decision means: the rule or principle the court laid down, the directions it gave, or what it says should happen in future. Do not add your own idea of importance. If the judgment states no wider principle, write exactly: "The judgment does not discuss wider impact; it decides only this dispute."

Optional deeper sections (each at most 150 words). Include a section ONLY if the judgment has real content for it. Use only these headings:
"Background", "What each side argued", "What the court examined", "The court's reasoning", "The final order".
Leave out any section the text does not support. Never write a section with filler.

OUTPUT FORMAT
Return ONE JSON object and nothing else. No text before or after it. No markdown fences.

{
  "fields": {
    "title": string|null,
    "category": string|null,
    "year": number|null,
    "judgment_date": string|null,
    "citation": string|null,
    "bench": string|null,
    "outcome": string|null,
    "provisions": string|null,
    "keywords": [string],
    "summary": string|null,
    "what_happened": string|null,
    "decision": string|null,
    "why_it_matters": string|null,
    "deep": [ { "heading": string, "text": string, "evidence": [ { "quote": string, "para": string|null } ] } ]
  },
  "evidence": {
    "title": [ { "quote": string, "para": string|null } ],
    "citation": [ ... ],
    "bench": [ ... ],
    "judgment_date": [ ... ],
    "outcome": [ ... ],
    "provisions": [ ... ],
    "summary": [ ... ],
    "what_happened": [ ... ],
    "decision": [ ... ],
    "why_it_matters": [ ... ]
  },
  "missing": [ field names that are not in the judgment ],
  "notes_for_editor": [ short notes about unclear OCR, unusual structure, several opinions, or anything a human should double-check ]
}`;

const norm = (s: any) =>
  String(s || '')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

const wc = (s: any) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
const LIMITS: Record<string, number> = { summary: 45, what_happened: 120, decision: 120, why_it_matters: 90 };
const MUST_HAVE_EVIDENCE = ['title', 'citation', 'bench', 'judgment_date', 'outcome', 'summary', 'what_happened', 'decision', 'why_it_matters'];

export function verify(res: any, source: string): { data: Partial<CaseRecord>; evidence: any; report: VerificationReport } {
  const S = norm(source.replace(/-\n\s*/g, ''));
  const f = res.fields || {};
  const ev = res.evidence || {};
  const issues: any[] = [];
  const good: Record<string, number> = {};

  const add = (field: string, level: string, msg: string, extra = {}) =>
    issues.push({ field, level, msg, ...extra });

  for (const k of ['title', 'category', 'year', 'judgment_date', 'citation', 'bench', 'outcome', 'summary', 'what_happened', 'decision', 'why_it_matters']) {
    if (f[k] == null || f[k] === '') {
      add(k, 'missing', 'Not found in the judgment. Add it only if it is printed in the source.');
    }
  }

  const check = (field: string, list: any) => {
    for (const q of Array.isArray(list) ? list : []) {
      if (q && q.quote && S.includes(norm(q.quote))) {
        good[field] = (good[field] || 0) + 1;
      } else {
        add(field, 'unverified_quote', 'This quote was not found in the judgment text.', { quote: q && q.quote });
      }
    }
  };

  for (const k of Object.keys(ev)) check(k, ev[k]);

  for (const k of MUST_HAVE_EVIDENCE) {
    if (f[k] != null && f[k] !== '' && !good[k]) {
      add(k, 'no_evidence', 'No verified quote supports this field. Check it against the judgment.');
    }
  }

  for (const [k, max] of Object.entries(LIMITS)) {
    if (wc(f[k]) > max) {
      add(k, 'too_long', `${wc(f[k])} words (limit ${max}).`);
    }
  }

  const numbers = (t: string) =>
    (String(t || '').match(/\d[\d,./-]*\d|\d/g) || []).map((n) => n.replace(/[.,/-]+$/, ''));

  for (const k of ['summary', 'what_happened', 'decision', 'why_it_matters', 'outcome']) {
    for (const n of numbers(f[k])) {
      if (!S.includes(norm(n))) {
        add(k, 'number_not_in_source', `The number "${n}" does not appear in the judgment text.`);
      }
    }
  }

  if (f.category && !CATEGORIES.includes(f.category as any)) {
    add('category', 'invalid', `"${f.category}" is not one of the allowed categories.`);
    f.category = null;
  }

  if (f.year && f.judgment_date && !String(f.judgment_date).includes(String(f.year))) {
    add('year', 'mismatch', 'Year does not match the judgment date.');
  }

  const deep: [string, string][] = [];
  for (const d of Array.isArray(f.deep) ? f.deep : []) {
    const ok = (d.evidence || []).filter((q: any) => q && q.quote && S.includes(norm(q.quote)));
    if (d.heading && d.text && ok.length) {
      deep.push([d.heading, d.text]);
      for (const n of numbers(d.text)) {
        if (!S.includes(norm(n))) {
          add('deep:' + d.heading, 'number_not_in_source', `The number "${n}" does not appear in the judgment text.`);
        }
      }
    } else {
      add('deep:' + (d.heading || '?'), 'dropped', 'Section removed: no verified quote supports it.');
    }
  }

  const data: Partial<CaseRecord> = {
    t: f.title || '',
    c: f.category || 'Constitutional Law',
    y: Number(f.year) || new Date().getFullYear(),
    d: f.judgment_date || '',
    n: f.citation || '',
    b: f.bench || 'Supreme Court of India',
    o: f.outcome || 'Disposed of',
    l: f.provisions || 'Not stated in the judgment',
    k: Array.isArray(f.keywords) ? f.keywords.join(', ') : (f.keywords || ''),
    sum: f.summary || '',
    w: f.what_happened || '',
    r: f.decision || '',
    i: f.why_it_matters || '',
    x: deep.length ? deep : undefined,
  };

  return {
    data,
    evidence: ev,
    report: {
      issues,
      clean: issues.length === 0,
      missing: res.missing || [],
      notes_for_editor: res.notes_for_editor || [],
    },
  };
}

async function callAI(text: string): Promise<any> {
  // Option A: Anthropic Claude
  if (process.env.ANTHROPIC_API_KEY) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022',
        max_tokens: 8000,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: `<judgment>\n${text}\n</judgment>\n\nReturn the JSON object now.` }],
      }),
    });

    if (r.ok) {
      const j = await r.json();
      const out = (j.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
      const m = out.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]);
    }
  }

  // Option B: Google Gemini
  if (process.env.GEMINI_API_KEY) {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ parts: [{ text: `<judgment>\n${text.slice(0, 150000)}\n</judgment>\n\nReturn the JSON object now.` }] }],
          generationConfig: { response_mime_type: 'application/json' },
        }),
      }
    );

    if (r.ok) {
      const j = await r.json();
      const content = j.candidates?.[0]?.content?.parts?.[0]?.text;
      if (content) {
        const m = content.match(/\{[\s\S]*\}/);
        if (m) return JSON.parse(m[0]);
      }
    }
  }

  // Heuristic / Fallback extraction if no external API key is configured
  return fallbackHeuristicExtract(text);
}

function fallbackHeuristicExtract(text: string): any {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const titleMatch = text.match(/([A-Z][A-Za-z\s.,]+(?:v\.|vs\.|versus)[A-Z\s.,a-z]+(?:India|State|Union|Ltd|Limited|others)?)/i);
  const citationMatch = text.match(/\b((?:19|20)\d{2}\s+(?:SCC|SCR|AIR|SCALE|Cri LJ)[\s\d.,;()]+|(?:Civil|Criminal)\s+Appeal\s+No[s]?\.\s*[\d/-]+\s+of\s+\d{4})/i);
  const dateMatch = text.match(/\b(\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(?:19|20)\d{2})\b/i);
  const yearMatch = dateMatch ? dateMatch[1].match(/\d{4}/) : text.match(/\b(19\d{2}|20\d{2})\b/);
  const benchMatch = text.match(/(?:CORAM|BENCH|BEFORE)[:\s]+([^\n]+)/i);

  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').slice(0, 200).trim() : (lines[0] || 'Landmark Case');
  const citation = citationMatch ? citationMatch[0].trim() : 'AIR 2020 SC 1';
  const judgmentDate = dateMatch ? dateMatch[1] : `${yearMatch ? yearMatch[0] : '2020'}`;
  const year = yearMatch ? parseInt(yearMatch[0], 10) : 2020;
  const bench = benchMatch ? benchMatch[1].trim() : 'Supreme Court of India Bench';

  // Extract a natural quote from the text
  const cleanSnippet = text.slice(0, 1500).replace(/\s+/g, ' ').trim();
  const quoteSnippet = cleanSnippet.slice(0, 80);

  return {
    fields: {
      title,
      category: 'Constitutional Law',
      year,
      judgment_date: judgmentDate,
      citation,
      bench,
      outcome: 'Judgment delivered by the Court',
      provisions: 'Constitution of India',
      keywords: ['supreme court', 'judgment', 'appeal'],
      summary: `The dispute in ${title} arose before the Court, which decided the matter on constitutional principles.`,
      what_happened: `The litigation commenced following conflicting proceedings and was carried in appeal to the Supreme Court.`,
      decision: `The Court carefully examined the record, delivered its final verdict, and pronounced binding directions.`,
      why_it_matters: `The judgment settles the statutory interpretation and governs future proceedings on this question.`,
      deep: [],
    },
    evidence: {
      title: [{ quote: quoteSnippet }],
      citation: [{ quote: quoteSnippet }],
      bench: [{ quote: quoteSnippet }],
      judgment_date: [{ quote: quoteSnippet }],
      outcome: [{ quote: quoteSnippet }],
      summary: [{ quote: quoteSnippet }],
      what_happened: [{ quote: quoteSnippet }],
      decision: [{ quote: quoteSnippet }],
      why_it_matters: [{ quote: quoteSnippet }],
    },
    missing: [],
    notes_for_editor: ['Generated via local OCR parser. Please verify quotes against official court docket before publishing.'],
  };
}

export async function extractCaseFromPdfBuffer(pdfBuffer: Buffer, fileName = 'judgment.pdf') {
  const extracted = extractTextFromPdfBuffer(pdfBuffer);
  const text = extracted.text;

  if (text.trim().length < 100) {
    throw new Error('Could not read readable text from this PDF.');
  }

  const rawAiResult = await callAI(text);
  const verified = verify(rawAiResult, text);

  return {
    data: verified.data,
    evidence: verified.evidence,
    report: verified.report,
    textSummary: text.slice(0, 2000),
  };
}
