'use client';

import React, { useState } from 'react';
import type { CaseRecord, VerificationReport } from '../../lib/types';
import { CATEGORIES } from '../../lib/types';
import { showToast } from '../../components/Toast';

interface AdminStudioClientProps {
  initialCases: CaseRecord[];
}

export default function AdminStudioClient({ initialCases }: AdminStudioClientProps) {
  const [cases, setCases] = useState<CaseRecord[]>(initialCases);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  // Form states
  const [formData, setFormData] = useState<Partial<CaseRecord>>({
    s: '',
    t: '',
    c: 'Constitutional Law',
    y: new Date().getFullYear(),
    d: '',
    n: '',
    b: 'Supreme Court of India',
    o: '',
    l: '',
    k: '',
    src: '',
    catalog_blurb: '',
    sum: '',
    w: '',
    r: '',
    i: '',
    x: [],
    reviewing_advocate: '',
    bar_enrolment_number: '',
    status: 'draft',
  });

  const [deepDives, setDeepDives] = useState<Array<[string, string]>>([
    ['', ''],
    ['', ''],
    ['', ''],
  ]);

  const [timeline, setTimeline] = useState<{ year: number; event: string }[]>([]);

  // OCR state
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [verificationReport, setVerificationReport] = useState<VerificationReport | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isUploadingImg, setIsUploadingImg] = useState(false);
  const [isUploadingImg2, setIsUploadingImg2] = useState(false);

  async function handleImageUpload(file: File, target: 'img' | 'img2') {
    if (target === 'img') setIsUploadingImg(true);
    else setIsUploadingImg2(true);

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('slug', formData.s || 'case');
      fd.append('type', target);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error || 'Failed to upload image');
      }

      setFormData((prev) => ({
        ...prev,
        [target]: json.url,
      }));
      showToast(`${target === 'img' ? 'Cover' : 'Exhibit'} image uploaded successfully!`);
    } catch (err: any) {
      alert(err.message || 'Image upload error');
    } finally {
      if (target === 'img') setIsUploadingImg(false);
      else setIsUploadingImg2(false);
    }
  }

  // Deep dive heading/text changes
  function handleDeepDiveChange(index: number, part: 0 | 1, val: string) {
    const updated = [...deepDives] as Array<[string, string]>;
    updated[index][part] = val;
    setDeepDives(updated);
    setFormData((prev) => ({
      ...prev,
      x: updated.filter(([h, t]) => h.trim() || t.trim()),
    }));
  }

  function handleSelectCase(c: CaseRecord) {
    setSelectedSlug(c.s);
    setFormData({ ...c });
    const xList = c.x || [];
    setDeepDives([
      [xList[0]?.[0] || '', xList[0]?.[1] || ''],
      [xList[1]?.[0] || '', xList[1]?.[1] || ''],
      [xList[2]?.[0] || '', xList[2]?.[1] || ''],
    ]);
    setTimeline(c.timeline || []);
    setVerificationReport(c.report || null);
    window.scrollTo({ top: 300, behavior: 'smooth' });
  }

  function handleReset() {
    setSelectedSlug(null);
    setTimeline([]);
    setFormData({
      s: '',
      t: '',
      c: 'Constitutional Law',
      y: new Date().getFullYear(),
      d: '',
      n: '',
      b: 'Supreme Court of India',
      o: '',
      l: '',
      k: '',
      src: '',
      catalog_blurb: '',
      sum: '',
      w: '',
      r: '',
      i: '',
      x: [],
      reviewing_advocate: '',
      bar_enrolment_number: '',
      status: 'draft',
    });
    setDeepDives([
      ['', ''],
      ['', ''],
      ['', ''],
    ]);
    setVerificationReport(null);
  }

  // Handle PDF Drag & Drop / File select
  async function handlePdfUpload(file: File) {
    setIsExtracting(true);
    setExtractError(null);
    setVerificationReport(null);

    try {
      const body = new FormData();
      body.append('file', file);

      const res = await fetch('/api/admin/extract', {
        method: 'POST',
        body,
      });

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error || 'Failed to extract judgment');
      }

      const extracted: CaseRecord = json.data;
      setFormData((prev) => ({
        ...prev,
        ...extracted,
        s: extracted.s || prev.s,
      }));

      const xList = extracted.x || [];
      setDeepDives([
        [xList[0]?.[0] || '', xList[0]?.[1] || ''],
        [xList[1]?.[0] || '', xList[1]?.[1] || ''],
        [xList[2]?.[0] || '', xList[2]?.[1] || ''],
      ]);

      if (json.report) {
        setVerificationReport(json.report);
      }

      showToast('PDF extracted and verified successfully!');
    } catch (err: any) {
      console.error(err);
      setExtractError(err.message || 'Error extracting PDF');
      showToast('Extraction failed');
    } finally {
      setIsExtracting(false);
    }
  }

  // Save case (Draft or update)
  async function handleSave() {
    if (!formData.t || !formData.c) {
      alert('Case title and category are required.');
      return;
    }

    setIsSaving(true);
    try {
      const activeX = deepDives.filter(([h, t]) => h.trim() || t.trim());
      const validTimeline = timeline.filter((item) => item.year && item.event.trim());
      const payload: Partial<CaseRecord> = {
        ...formData,
        x: activeX,
        timeline: validTimeline.length > 0 ? validTimeline : undefined,
        report: verificationReport || formData.report,
      };

      const url = selectedSlug ? `/api/admin/cases/${selectedSlug}` : '/api/admin/cases';
      const method = selectedSlug ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error || 'Failed to save case');
      }

      const saved: CaseRecord = json.data;
      setCases((prev) => {
        const idx = prev.findIndex((c) => c.s === saved.s);
        if (idx !== -1) {
          const next = [...prev];
          next[idx] = saved;
          return next;
        }
        return [saved, ...prev];
      });

      setSelectedSlug(saved.s);
      showToast('Case saved successfully!');
    } catch (err: any) {
      alert(err.message || 'Error saving case');
    } finally {
      setIsSaving(false);
    }
  }

  // Publish case
  async function handlePublish() {
    if (!selectedSlug) {
      alert('Please save the case as a draft first before publishing.');
      return;
    }

    const advocate = formData.reviewing_advocate || prompt('Enter Reviewing Advocate name:');
    if (!advocate) return;

    setIsPublishing(true);
    try {
      const res = await fetch(`/api/admin/cases/${selectedSlug}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewed_by: advocate }),
      });

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error || 'Failed to publish');
      }

      const published: CaseRecord = json.data;
      setFormData((prev) => ({ ...prev, status: 'published', reviewing_advocate: advocate }));
      setCases((prev) => prev.map((c) => (c.s === published.s ? published : c)));
      showToast('Case published to live catalog!');
    } catch (err: any) {
      alert(err.message || 'Failed to publish');
    } finally {
      setIsPublishing(false);
    }
  }

  // Delete case
  async function handleDelete(slug: string) {
    if (!confirm('Are you sure you want to delete this case?')) return;

    try {
      const res = await fetch(`/api/admin/cases/${slug}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || 'Failed to delete');

      setCases((prev) => prev.filter((c) => c.s !== slug));
      if (selectedSlug === slug) handleReset();
      showToast('Case deleted');
    } catch (err: any) {
      alert(err.message || 'Error deleting case');
    }
  }

  // Copy JSON backup
  function handleCopyJson() {
    navigator.clipboard.writeText(JSON.stringify(cases, null, 2)).then(() => {
      showToast('All case records copied to clipboard as JSON');
    });
  }

  return (
    <div className="space-y-10 my-8">
      {/* 1. PDF OCR Ingestion Dropzone */}
      <div className="p-8 bg-[var(--soft)] border-2 border-dashed border-[var(--line)] rounded-3xl text-center relative hover:border-[var(--acc)] transition-colors">
        <input
          type="file"
          accept=".pdf"
          disabled={isExtracting}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handlePdfUpload(f);
          }}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />
        <div className="max-w-md mx-auto pointer-events-none">
          <div className="w-12 h-12 mx-auto mb-3 text-[var(--mute)]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="12" y1="18" x2="12" y2="12" />
              <line x1="9" y1="15" x2="15" y2="15" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-[var(--ink)] mb-1">
            {isExtracting ? 'Analyzing PDF & Verifying Evidence…' : 'Drop Supreme Court PDF Judgment'}
          </h3>
          <p className="text-xs text-[var(--mute)]">
            {isExtracting
              ? 'Extracting ratio decidendi, verifying quotes against original judgment text…'
              : 'Auto-extracts verified 60s summary, 3 acts, deep dives, catalog blurb & citations'}
          </p>
        </div>
      </div>

      {extractError && (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm border border-red-200">
          {extractError}
        </div>
      )}

      {/* Verification Report Badge / Card */}
      {verificationReport && (
        <div
          className={`p-6 rounded-2xl border ${
            (verificationReport.score ?? 0) >= 80
              ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
              : 'bg-amber-50/60 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm uppercase tracking-wider">
                Evidence Verification
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                  (verificationReport.score ?? 0) >= 80 ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-900'
                }`}
              >
                Score: {verificationReport.score ?? 100}%
              </span>
            </div>
            <span className="text-xs font-mono">
              {verificationReport.verifiedQuotes ?? 0} / {verificationReport.totalQuotes ?? 0} quotes verified verbatim
            </span>
          </div>
          {verificationReport.unverifiedQuotes && verificationReport.unverifiedQuotes.length > 0 && (
            <div className="mt-2 text-xs space-y-1">
              <p className="font-semibold text-amber-800">Unverified quotes flagged for review:</p>
              <ul className="list-disc pl-5 space-y-0.5">
                {verificationReport.unverifiedQuotes.map((uq: string, idx: number) => (
                  <li key={idx} className="font-mono text-[11px]">
                    &ldquo;{uq}&rdquo;
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* 2. Case Record Editor Form */}
      <div className="bg-white p-6 md:p-8 rounded-3xl border border-[var(--line)] shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
          <div>
            <span className="text-xs font-mono uppercase text-[var(--acc)] font-semibold">
              {selectedSlug ? 'Editing Case Record' : 'Create New Case Record'}
            </span>
            <h2 className="text-xl font-medium text-[var(--ink)]">
              {formData.t || 'Untitled Judgment'}
            </h2>
          </div>
          {formData.status && (
            <span
              className={`text-xs uppercase font-bold px-3 py-1 rounded-full ${
                formData.status === 'published'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {formData.status}
            </span>
          )}
        </div>

        {/* Basic Fields */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
              Case Title *
            </label>
            <input
              type="text"
              value={formData.t || ''}
              onChange={(e) => setFormData({ ...formData, t: e.target.value })}
              className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-base focus:outline-none"
              placeholder="e.g. Justice K.S. Puttaswamy (Retd.) v. Union of India"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
                Legal Category *
              </label>
              <select
                value={formData.c || 'Constitutional Law'}
                onChange={(e) => setFormData({ ...formData, c: e.target.value as any })}
                className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-3 py-2.5 text-sm focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
                Year
              </label>
              <input
                type="number"
                value={formData.y || 2024}
                onChange={(e) => setFormData({ ...formData, y: Number(e.target.value) })}
                className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
                Judgment Date
              </label>
              <input
                type="text"
                value={formData.d || ''}
                onChange={(e) => setFormData({ ...formData, d: e.target.value })}
                className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                placeholder="e.g. 24 August 2017"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
                Law Report Citation
              </label>
              <input
                type="text"
                value={formData.n || ''}
                onChange={(e) => setFormData({ ...formData, n: e.target.value })}
                className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none font-mono"
                placeholder="e.g. (2017) 10 SCC 1"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
                Bench Composition
              </label>
              <input
                type="text"
                value={formData.b || ''}
                onChange={(e) => setFormData({ ...formData, b: e.target.value })}
                className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                placeholder="e.g. Nine-judge Constitution Bench"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
              Verdict / Outcome At a Glance
            </label>
            <input
              type="text"
              value={formData.o || ''}
              onChange={(e) => setFormData({ ...formData, o: e.target.value })}
              className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none font-medium"
              placeholder="e.g. Right to privacy held fundamental under Article 21"
            />
          </div>

          {/* Catalog Blurb / Story Hook - explicitly requested! */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
              Catalog Blurb / Story Hook (Displayed on reel cards & search)
            </label>
            <textarea
              rows={2}
              value={formData.catalog_blurb || ''}
              onChange={(e) => setFormData({ ...formData, catalog_blurb: e.target.value })}
              className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2 text-sm focus:outline-none"
              placeholder="A punchy 1-3 sentence overview in simple, natural English explaining the core conflict and holding."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
              The Case in 60 Seconds (Summary)
            </label>
            <textarea
              rows={3}
              value={formData.sum || ''}
              onChange={(e) => setFormData({ ...formData, sum: e.target.value })}
              className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none"
              placeholder="Comprehensive high-retention summary of the ruling."
            />
          </div>

          {/* 3 Narratives */}
          <div className="space-y-4 pt-4 border-t border-[var(--line)]">
            <h3 className="text-base font-medium text-[var(--ink)]">3-Act Story Narrative</h3>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
                01 · What happened? (The Dispute)
              </label>
              <textarea
                rows={4}
                value={formData.w || ''}
                onChange={(e) => setFormData({ ...formData, w: e.target.value })}
                className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none leading-relaxed"
                placeholder="The human facts, what triggered the dispute, and what claims were made."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
                02 · What did the court decide? (The Decision)
              </label>
              <textarea
                rows={4}
                value={formData.r || ''}
                onChange={(e) => setFormData({ ...formData, r: e.target.value })}
                className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none leading-relaxed"
                placeholder="The legal reasoning, interpretation of statutes, and ratio decidendi."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
                03 · Why does it matter? (The Impact)
              </label>
              <textarea
                rows={3}
                value={formData.i || ''}
                onChange={(e) => setFormData({ ...formData, i: e.target.value })}
                className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none leading-relaxed"
                placeholder="Precedential impact, binding effect under Article 141, and practical takeaways."
              />
            </div>
          </div>

          {/* Deep Dives */}
          <div className="space-y-4 pt-4 border-t border-[var(--line)]">
            <h3 className="text-base font-medium text-[var(--ink)]">Deeper Explanations (Optional)</h3>
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="p-4 bg-[var(--soft)] rounded-xl border border-[var(--line)] space-y-2">
                <input
                  type="text"
                  placeholder={`Heading ${idx + 1} (e.g. Factual Background or Court's Reasoning)`}
                  value={deepDives[idx]?.[0] || ''}
                  onChange={(e) => handleDeepDiveChange(idx, 0, e.target.value)}
                  className="w-full bg-white border border-[var(--line)] rounded-lg px-3 py-1.5 text-sm focus:outline-none font-medium"
                />
                <textarea
                  rows={2}
                  placeholder={`Detailed text for Heading ${idx + 1}`}
                  value={deepDives[idx]?.[1] || ''}
                  onChange={(e) => handleDeepDiveChange(idx, 1, e.target.value)}
                  className="w-full bg-white border border-[var(--line)] rounded-lg px-3 py-1.5 text-sm focus:outline-none"
                />
              </div>
            ))}
          </div>

          {/* Chronological Timeline / What Changed Since */}
          <div className="space-y-4 pt-4 border-t border-[var(--line)]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-medium text-[var(--ink)]">Chronological Evolution (What Changed Since)</h3>
                <p className="text-xs text-[var(--mute)]">Key legal milestones and doctrinal developments following this judgment.</p>
              </div>
              <button
                type="button"
                onClick={() => setTimeline((prev) => [...prev, { year: formData.y || new Date().getFullYear(), event: '' }])}
                className="text-xs px-3 py-1.5 bg-amber-50 text-amber-900 border border-amber-300 rounded-lg hover:bg-amber-100 font-medium"
              >
                + Add Milestone
              </button>
            </div>
            {timeline.length === 0 ? (
              <p className="text-xs text-[var(--mute)] italic">No milestones added yet. Click &ldquo;+ Add Milestone&rdquo; to add timeline events.</p>
            ) : (
              <div className="space-y-2">
                {timeline.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="number"
                      value={item.year}
                      onChange={(e) => {
                        const updated = [...timeline];
                        updated[idx].year = Number(e.target.value);
                        setTimeline(updated);
                      }}
                      placeholder="Year"
                      className="w-24 bg-white border border-[var(--line)] rounded-lg px-3 py-1.5 text-sm font-mono"
                    />
                    <input
                      type="text"
                      value={item.event}
                      onChange={(e) => {
                        const updated = [...timeline];
                        updated[idx].event = e.target.value;
                        setTimeline(updated);
                      }}
                      placeholder="e.g. Judgment delivered by the Constitution Bench"
                      className="flex-1 bg-white border border-[var(--line)] rounded-lg px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setTimeline((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs text-red-500 hover:text-red-700 px-2 py-1"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Case Imagery & Visuals (Images Upload Option) */}
          <div className="space-y-4 pt-4 border-t border-[var(--line)]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-medium text-[var(--ink)]">Case Artwork &amp; Imagery</h3>
                <p className="text-xs text-[var(--mute)]">
                  Upload photos or posters to display in the case header and on catalog cards.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Primary Cover Image */}
              <div className="p-4 bg-[var(--soft)] rounded-2xl border border-[var(--line)] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--mute)]">
                    Primary Cover Photo (Header &amp; Card Thumbnail)
                  </label>
                  {formData.img && (
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, img: '' }))}
                      className="text-[11px] text-red-400 hover:underline"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                {formData.img ? (
                  <div className="relative aspect-video rounded-xl overflow-hidden border border-[var(--line)] bg-black/40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={formData.img} alt="Cover preview" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="aspect-video rounded-xl border-2 border-dashed border-[var(--line)] flex flex-col items-center justify-center p-4 text-center bg-black/20">
                    <span className="text-2xl mb-1">🖼️</span>
                    <span className="text-xs text-[var(--mute)]">No custom photo uploaded</span>
                    <span className="text-[11px] text-[var(--acc)] mt-1 font-mono">Will display architectural vector art</span>
                  </div>
                )}

                <div>
                  <label className="block w-full cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingImg}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageUpload(f, 'img');
                      }}
                      className="hidden"
                    />
                    <div className="w-full py-2 px-3 bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl text-xs font-mono text-center text-white cursor-pointer transition-colors">
                      {isUploadingImg ? 'Uploading Photo...' : '📁 Choose Photo from Device'}
                    </div>
                  </label>
                </div>

                <input
                  type="text"
                  value={formData.img || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, img: e.target.value }))}
                  placeholder="Or paste image URL (https://...)"
                  className="w-full bg-white/5 border border-[var(--line)] rounded-xl px-3 py-1.5 text-xs font-mono"
                />
              </div>

              {/* Secondary Exhibit Image */}
              <div className="p-4 bg-[var(--soft)] rounded-2xl border border-[var(--line)] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[var(--mute)]">
                    Secondary Photo / Exhibit (Optional)
                  </label>
                  {formData.img2 && (
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, img2: '' }))}
                      className="text-[11px] text-red-400 hover:underline"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                {formData.img2 ? (
                  <div className="relative aspect-video rounded-xl overflow-hidden border border-[var(--line)] bg-black/40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={formData.img2} alt="Exhibit preview" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="aspect-video rounded-xl border-2 border-dashed border-[var(--line)] flex flex-col items-center justify-center p-4 text-center bg-black/20">
                    <span className="text-2xl mb-1">📷</span>
                    <span className="text-xs text-[var(--mute)]">No secondary photo uploaded</span>
                  </div>
                )}

                <div>
                  <label className="block w-full cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingImg2}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageUpload(f, 'img2');
                      }}
                      className="hidden"
                    />
                    <div className="w-full py-2 px-3 bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl text-xs font-mono text-center text-white cursor-pointer transition-colors">
                      {isUploadingImg2 ? 'Uploading Photo...' : '📁 Choose Photo from Device'}
                    </div>
                  </label>
                </div>

                <input
                  type="text"
                  value={formData.cap || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, cap: e.target.value }))}
                  placeholder="Caption for secondary exhibit (e.g. Chief Justice reading verdict)"
                  className="w-full bg-white/5 border border-[var(--line)] rounded-xl px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Verification & Review Advocate */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[var(--line)]">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
                Reviewing Advocate
              </label>
              <input
                type="text"
                value={formData.reviewing_advocate || ''}
                onChange={(e) => setFormData({ ...formData, reviewing_advocate: e.target.value })}
                className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                placeholder="e.g. Adv. Girish Kr. Srivastava"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mute)] mb-1">
                Bar Enrolment Number
              </label>
              <input
                type="text"
                value={formData.bar_enrolment_number || ''}
                onChange={(e) => setFormData({ ...formData, bar_enrolment_number: e.target.value })}
                className="w-full bg-[var(--soft)] border border-[var(--line)] rounded-xl px-4 py-2.5 text-sm focus:outline-none font-mono"
                placeholder="e.g. D/842/1991"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 pt-6 border-t border-[var(--line)]">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="btn"
          >
            {isSaving ? 'Saving…' : selectedSlug ? 'Save Changes' : 'Save Draft'}
          </button>

          <button
            type="button"
            onClick={handlePublish}
            disabled={isPublishing}
            className="btn ghost !bg-emerald-600 !text-white hover:!bg-emerald-700"
          >
            {isPublishing ? 'Publishing…' : 'Publish to Live Catalog'}
          </button>

          {selectedSlug && (
            <button
              type="button"
              onClick={() => handleDelete(selectedSlug)}
              className="text-xs text-red-600 hover:underline px-3 py-2 ml-auto"
            >
              Delete case
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="text-xs text-[var(--mute)] hover:text-[var(--ink)] px-3 py-2"
          >
            Cancel / New Case
          </button>
        </div>
      </div>

      {/* 3. Existing Cases Catalog Manager */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-medium text-[var(--ink)]">
            Existing Ingested Cases ({cases.length})
          </h2>
          <button
            type="button"
            onClick={handleCopyJson}
            className="text-xs text-[var(--acc)] font-medium hover:underline flex items-center gap-1"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            Export All Cases JSON
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {cases.map((c) => (
            <div
              key={c.s}
              className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                selectedSlug === c.s
                  ? 'border-[var(--acc)] bg-red-50/20'
                  : 'border-[var(--line)] bg-white hover:border-[var(--ink)]'
              }`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[11px] font-semibold text-[var(--acc)]">{c.c}</span>
                  <span className="text-[11px] text-[var(--mute)]">· {c.y}</span>
                  <span
                    className={`text-[10px] px-2 py-0.2 rounded-full font-bold uppercase ${
                      c.status === 'published'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {c.status || 'published'}
                  </span>
                </div>
                <h4 className="text-sm font-medium text-[var(--ink)] truncate">{c.t}</h4>
                <p className="text-xs text-[var(--mute)] line-clamp-1 mt-0.5">{c.sum}</p>
              </div>

              <button
                type="button"
                onClick={() => handleSelectCase(c)}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--soft)] shrink-0"
              >
                Edit
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
