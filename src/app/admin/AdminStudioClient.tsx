'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import type { CaseRecord, LatestMode, VerificationReport } from '../../lib/types';
import { CATEGORIES } from '../../lib/types';
import { buildWhatThisMeans } from '../../lib/whatThisMeans';
import { isWithinLast24Hours, formatTimeRemaining24h, buildLatestWindowMeta, getCurrentTimestampMs } from '../../lib/latest24h';
import { showToast } from '../../components/Toast';
import CategoryArt from '../../components/CategoryArt';

interface AdminStudioClientProps {
  initialCases: CaseRecord[];
}

export default function AdminStudioClient({ initialCases }: AdminStudioClientProps) {
  const [cases, setCases] = useState<CaseRecord[]>(initialCases);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  // Filter & Search states
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Latest Section Manager states
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showLatestWindow, setShowLatestWindow] = useState<boolean>(true);
  const [latestTab, setLatestTab] = useState<'ACTIVE' | 'ALL_PUBLISHED'>('ACTIVE');
  const [latestSearch, setLatestSearch] = useState('');
  const [updatingLatestSlug, setUpdatingLatestSlug] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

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
    what_this_means: { facts: '', question: '', decision: '', dailyLife: '' },
    x: [],
    status: 'draft',
    latest_mode: '24h',
    img: '',
    img2: '',
    cap: '',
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
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Statistics
  const safeCases = cases.filter((c): c is CaseRecord => Boolean(c && c.s));
  const totalCases = safeCases.length;
  const publishedCases = safeCases.filter((c) => c.status === 'published').length;
  const draftCases = totalCases - publishedCases;
  const totalViews = safeCases.reduce((acc, c) => acc + (typeof c.views === 'number' ? c.views : 0), 0);
  const activeLatestCases = safeCases.filter(
    (c) => c.status === 'published' && isWithinLast24Hours(c, nowMs)
  );
  const activeLatest24hCount = activeLatestCases.filter((c) => c.latest_mode !== 'pinned').length;
  const activeLatestPinnedCount = activeLatestCases.filter((c) => c.latest_mode === 'pinned').length;

  async function handleUpdateLatestMode(c: CaseRecord, mode: LatestMode) {
    setUpdatingLatestSlug(c.s);
    const meta = buildLatestWindowMeta(mode, c.latest_added_at);
    const nextAddedAt = meta.latest_added_at;
    const nextExpiresAt = meta.latest_expires_at;

    const optimistic: CaseRecord = {
      ...c,
      latest_mode: mode,
      latest_added_at: nextAddedAt,
      latest_expires_at: nextExpiresAt,
    };

    setCases((prev) => prev.filter(Boolean).map((item) => (item.s === c.s ? optimistic : item)));
    if (selectedSlug === c.s) {
      setFormData((prev) => ({
        ...prev,
        latest_mode: mode,
        latest_added_at: nextAddedAt,
        latest_expires_at: nextExpiresAt,
      }));
    }

    try {
      const res = await fetch(`/api/admin/cases/${encodeURIComponent(c.s)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...c,
          latest_mode: mode,
          latest_added_at: nextAddedAt,
          latest_expires_at: nextExpiresAt,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || 'Failed to update Latest section rule');
      const updated: CaseRecord | undefined = json.data || json.case;
      if (updated && updated.s) {
        setCases((prev) => prev.filter(Boolean).map((item) => (item.s === updated.s ? updated : item)));
      }
      setNowMs(getCurrentTimestampMs());
      showToast(
        mode === '24h'
          ? `"${c.t}" set in Latest (auto-disappears in 24h)`
          : mode === 'pinned'
          ? `"${c.t}" pinned in Latest section`
          : `"${c.t}" removed from Latest section`
      );
    } catch (err: any) {
      setCases((prev) => prev.filter(Boolean).map((item) => (item.s === c.s ? c : item)));
      alert(err.message || 'Could not update Latest status');
    } finally {
      setUpdatingLatestSlug(null);
    }
  }

  async function refreshCases() {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/admin/cases', { cache: 'no-store' });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setCases(json.data.filter((c: any): c is CaseRecord => Boolean(c && c.s)));
        showToast('Cases refreshed with latest views');
      }
    } catch {
      showToast('Refresh failed');
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleTogglePublish(c: CaseRecord) {
    const isPub = c.status === 'published';
    const nextStatus = isPub ? 'draft' : 'published';
    try {
      setCases((prev) =>
        prev.filter(Boolean).map((item) => (item.s === c.s ? { ...item, status: nextStatus } : item))
      );
      if (selectedSlug === c.s) {
        setFormData((prev) => ({ ...prev, status: nextStatus }));
      }

      const res = await fetch(`/api/admin/cases/${encodeURIComponent(c.s)}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          publish: !isPub,
          reviewed_by: 'Pleadings Legal Team',
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || 'Failed to toggle status');
      const updated: CaseRecord | undefined = json.data || json.case;
      if (updated && updated.s) {
        setCases((prev) => prev.filter(Boolean).map((item) => (item.s === updated.s ? updated : item)));
      }
      showToast(isPub ? `"${c.t}" moved to drafts` : `"${c.t}" published live!`);
    } catch (err: any) {
      setCases((prev) =>
        prev.filter(Boolean).map((item) => (item.s === c.s ? { ...item, status: c.status } : item))
      );
      alert(err.message || 'Status update failed');
    }
  }

  // Filtered cases
  const filteredCases = safeCases.filter((c) => {
    const matchesStatus =
      filterStatus === 'ALL' ||
      (filterStatus === 'PUBLISHED' && c.status === 'published') ||
      (filterStatus === 'DRAFT' && c.status !== 'published');

    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (c.t && c.t.toLowerCase().includes(q)) ||
      (c.n && c.n.toLowerCase().includes(q)) ||
      (c.c && c.c.toLowerCase().includes(q)) ||
      String(c.y).includes(q);

    return matchesStatus && matchesSearch;
  });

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
    const derived = buildWhatThisMeans(c);
    setFormData({
      ...c,
      what_this_means: {
        facts: c.what_this_means?.facts ?? derived.facts,
        question: c.what_this_means?.question ?? derived.question,
        decision: c.what_this_means?.decision ?? derived.decision,
        dailyLife: c.what_this_means?.dailyLife ?? derived.dailyLife,
      },
    });
    const xList = c.x || [];
    setDeepDives([
      [xList[0]?.[0] || '', xList[0]?.[1] || ''],
      [xList[1]?.[0] || '', xList[1]?.[1] || ''],
      [xList[2]?.[0] || '', xList[2]?.[1] || ''],
    ]);
    setTimeline(c.timeline || []);
    setVerificationReport(c.report || null);

    const el = document.getElementById('case-editor-form');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    showToast(`Loaded "${c.t || c.s}" into editor`);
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
      what_this_means: { facts: '', question: '', decision: '', dailyLife: '' },
      x: [],
      status: 'draft',
      latest_mode: '24h',
      img: '',
      img2: '',
      cap: '',
    });
    setDeepDives([
      ['', ''],
      ['', ''],
      ['', ''],
    ]);
    setVerificationReport(null);
  }

  async function handlePdfUpload(file: File) {
    setIsExtracting(true);
    setExtractError(null);
    setVerificationReport(null);

    try {
      const fd = new FormData();
      fd.append('file', file);

      const res = await fetch('/api/admin/extract', {
        method: 'POST',
        body: fd,
      });

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error || 'Failed to extract judgment text');
      }

      const rawRec = json.record || json.data || {};
      const titleSlug = rawRec.t
        ? String(rawRec.t)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 60)
        : '';
      const rec: CaseRecord = {
        s: rawRec.s || titleSlug || `case-${Date.now()}`,
        t: rawRec.t || 'Extracted Case',
        c: rawRec.c || 'Constitutional Law',
        y: Number(rawRec.y) || new Date().getFullYear(),
        d: rawRec.d || '',
        n: rawRec.n || '',
        b: rawRec.b || 'Supreme Court of India',
        o: rawRec.o || '',
        l: rawRec.l || '',
        k: rawRec.k || '',
        sum: rawRec.sum || '',
        w: rawRec.w || '',
        r: rawRec.r || '',
        i: rawRec.i || '',
        catalog_blurb: rawRec.catalog_blurb || rawRec.sum || '',
        x: Array.isArray(rawRec.x) ? rawRec.x : [],
        timeline: Array.isArray(rawRec.timeline) ? rawRec.timeline : [],
        status: 'draft',
        img: rawRec.img || '',
        img2: rawRec.img2 || '',
        cap: rawRec.cap || '',
        src: rawRec.src || '',
        reviewed_by: 'Pleadings Legal Team',
      };
      const autoWtm = buildWhatThisMeans(rec);
      rec.what_this_means = {
        facts: rawRec.what_this_means?.facts || autoWtm.facts,
        question: rawRec.what_this_means?.question || autoWtm.question,
        decision: rawRec.what_this_means?.decision || autoWtm.decision,
        dailyLife: rawRec.what_this_means?.dailyLife || autoWtm.dailyLife,
      };
      setFormData(rec);
      setVerificationReport(json.report || null);
      setSelectedSlug(null);

      const xList = rec.x || [];
      setDeepDives([
        [xList[0]?.[0] || '', xList[0]?.[1] || ''],
        [xList[1]?.[0] || '', xList[1]?.[1] || ''],
        [xList[2]?.[0] || '', xList[2]?.[1] || ''],
      ]);
      setTimeline(rec.timeline || []);

      showToast('PDF extracted and verified successfully! Review details below.');
      const el = document.getElementById('case-editor-form');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } catch (err: any) {
      setExtractError(err.message || 'Error processing PDF');
    } finally {
      setIsExtracting(false);
    }
  }

  async function saveCurrentCase(overrideStatus?: 'draft' | 'published'): Promise<CaseRecord | null> {
    if (!formData.t || !formData.c) {
      alert('Case title and category are required.');
      return null;
    }

    const activeX = deepDives.filter(([h, t]) => h.trim() || t.trim());
    const validTimeline = timeline.filter((item) => item.year && item.event.trim());
    const rawWtm = formData.what_this_means || {};
    const cleanedWtm = {
      facts: (rawWtm.facts || '').trim(),
      question: (rawWtm.question || '').trim(),
      decision: (rawWtm.decision || '').trim(),
      dailyLife: (rawWtm.dailyLife || '').trim(),
    };
    const hasWtm = Boolean(
      cleanedWtm.facts || cleanedWtm.question || cleanedWtm.decision || cleanedWtm.dailyLife
    );
    const nextMode = formData.latest_mode || (selectedSlug ? undefined : '24h');
    const shouldRefresh24h =
      nextMode === '24h' && (!formData.latest_expires_at || !selectedSlug);
    const meta = shouldRefresh24h
      ? buildLatestWindowMeta('24h', formData.latest_added_at)
      : {
          latest_mode: nextMode,
          latest_added_at: formData.latest_added_at,
          latest_expires_at: formData.latest_expires_at,
        };

    const payload: Partial<CaseRecord> = {
      ...formData,
      latest_mode: meta.latest_mode,
      latest_added_at: meta.latest_added_at,
      latest_expires_at: meta.latest_expires_at,
      what_this_means: hasWtm ? cleanedWtm : undefined,
      status: overrideStatus || formData.status || 'draft',
      reviewed_by: 'Pleadings Legal Team',
      x: activeX,
      timeline: validTimeline.length > 0 ? validTimeline : undefined,
      report: verificationReport || formData.report,
    };

    const url = selectedSlug ? `/api/admin/cases/${encodeURIComponent(selectedSlug)}` : '/api/admin/cases';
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

    const saved: CaseRecord | undefined = json.data || json.case;
    if (!saved || !saved.s) {
      throw new Error('Server returned invalid case record');
    }

    setCases((prev) => {
      const clean = prev.filter((c): c is CaseRecord => Boolean(c && c.s));
      const idx = clean.findIndex((c) => c.s === saved.s);
      if (idx !== -1) {
        const next = [...clean];
        next[idx] = saved;
        return next;
      }
      return [saved, ...clean];
    });

    setSelectedSlug(saved.s);
    setFormData((prev) => ({ ...prev, s: saved.s, status: saved.status, reviewed_by: 'Pleadings Legal Team' }));
    return saved;
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      const saved = await saveCurrentCase();
      if (saved) {
        showToast('Case saved successfully!');
      }
    } catch (err: any) {
      alert(err.message || 'Error saving case');
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePublish() {
    setIsPublishing(true);
    try {
      let slugToPublish = selectedSlug;
      if (!slugToPublish) {
        const saved = await saveCurrentCase('published');
        if (!saved) {
          setIsPublishing(false);
          return;
        }
        slugToPublish = saved.s;
      } else {
        await saveCurrentCase('published');
      }

      const res = await fetch(`/api/admin/cases/${encodeURIComponent(slugToPublish)}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publish: true, reviewed_by: 'Pleadings Legal Team' }),
      });

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error || 'Failed to publish');
      }

      const published: CaseRecord | undefined = json.data || json.case;
      setFormData((prev) => ({ ...prev, status: 'published', reviewed_by: 'Pleadings Legal Team' }));
      if (published && published.s) {
        setCases((prev) =>
          prev.filter((c): c is CaseRecord => Boolean(c && c.s)).map((c) => (c.s === published.s ? published : c))
        );
      }
      showToast('Case published to live catalog!');
    } catch (err: any) {
      alert(err.message || 'Failed to publish');
    } finally {
      setIsPublishing(false);
    }
  }

  async function handleDelete(slug: string) {
    if (!confirm('Are you sure you want to delete this case?')) return;

    try {
      const res = await fetch(`/api/admin/cases/${encodeURIComponent(slug)}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error || 'Failed to delete');

      setCases((prev) => prev.filter((c) => c && c.s.toLowerCase() !== slug.toLowerCase()));
      if (selectedSlug && selectedSlug.toLowerCase() === slug.toLowerCase()) handleReset();
      showToast('Case deleted permanently');
    } catch (err: any) {
      alert(err.message || 'Error deleting case');
    }
  }

  function handleCopyJson() {
    navigator.clipboard.writeText(JSON.stringify(cases, null, 2)).then(() => {
      showToast('All case records copied to clipboard as JSON');
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* 1. Metrics Ribbon */}
      <div className="adm-stats">
        <div className="adm-stat-card">
          <span className="adm-stat-label">Total Ingested Cases</span>
          <span className="adm-stat-val gold">{totalCases}</span>
        </div>
        <div className="adm-stat-card" style={{ borderColor: 'rgba(212, 175, 55, 0.35)' }}>
          <span className="adm-stat-label" style={{ color: '#D4AF37' }}>Total Case Views</span>
          <span className="adm-stat-val gold">
            {totalViews >= 1000 ? `${(totalViews / 1000).toFixed(1)}k` : totalViews}
          </span>
          <span style={{ fontSize: '11px', color: '#a9a49a', marginTop: '2px', display: 'block' }}>
            {totalViews.toLocaleString()} reads recorded
          </span>
        </div>
        <div className="adm-stat-card">
          <span className="adm-stat-label">Published to Public</span>
          <span className="adm-stat-val emerald">{publishedCases}</span>
        </div>
        <div className="adm-stat-card">
          <span className="adm-stat-label">Drafts in Editorial Review</span>
          <span className="adm-stat-val" style={{ color: '#fbbf24' }}>{draftCases}</span>
        </div>
        <div
          className="adm-stat-card"
          style={{ borderColor: 'rgba(229, 9, 20, 0.35)', cursor: 'pointer' }}
          onClick={() => {
            setShowLatestWindow(true);
            const el = document.getElementById('latest-manager-window');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          title="Jump to Latest Section Manager"
        >
          <span className="adm-stat-label" style={{ color: '#f87171' }}>Active in Latest</span>
          <span className="adm-stat-val" style={{ color: '#ffffff' }}>{activeLatestCases.length}</span>
          <span style={{ fontSize: '11px', color: '#a9a49a', marginTop: '2px', display: 'block' }}>
            {activeLatest24hCount} (24h timer) · {activeLatestPinnedCount} pinned
          </span>
        </div>
      </div>

      {/* 1B. Latest Section Manager Window (Admin 24h Auto-Disappear & Pin Curation) */}
      <div id="latest-manager-window" className="adm-panel" style={{ borderColor: 'rgba(229, 9, 20, 0.3)' }}>
        <div className="adm-panel-header" style={{ marginBottom: showLatestWindow ? '18px' : 0 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#ffffff', margin: 0 }}>
                ⏱️ Latest Section Window ({activeLatestCases.length} live)
              </h2>
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: 'ui-monospace, monospace',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(229, 9, 20, 0.15)',
                  color: '#fca5a5',
                  border: '1px solid rgba(229, 9, 20, 0.35)',
                }}
              >
                24H AUTO-DISAPPEAR &amp; PIN CONTROL
              </span>
            </div>
            <p className="adm-help" style={{ margin: '4px 0 0 0' }}>
              Choose which published cases appear in the public <strong>Latest</strong> section. Cases set to <strong>24h Timer</strong> automatically disappear after 24 hours; <strong>Pinned</strong> cases stay until you remove them.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowLatestWindow((prev) => !prev)}
            className="adm-btn-secondary"
            style={{ fontSize: '11px', flexShrink: 0 }}
          >
            {showLatestWindow ? 'Hide Window ▲' : 'Open Window ▼'}
          </button>
        </div>

        {showLatestWindow && (
          <div>
            <div className="adm-filter-bar" style={{ marginBottom: '14px' }}>
              <div className="adm-filter-tabs">
                <button
                  type="button"
                  onClick={() => setLatestTab('ACTIVE')}
                  className={`adm-filter-tab ${latestTab === 'ACTIVE' ? 'active' : ''}`}
                >
                  Currently in Latest ({activeLatestCases.length})
                </button>
                <button
                  type="button"
                  onClick={() => setLatestTab('ALL_PUBLISHED')}
                  className={`adm-filter-tab ${latestTab === 'ALL_PUBLISHED' ? 'active' : ''}`}
                >
                  Pick Any Published Case ({publishedCases})
                </button>
              </div>

              <div className="adm-search-input">
                <input
                  type="text"
                  value={latestSearch}
                  onChange={(e) => setLatestSearch(e.target.value)}
                  placeholder="Filter cases for Latest window..."
                  style={{ fontSize: '12px' }}
                />
              </div>
            </div>

            {(() => {
              const lq = latestSearch.toLowerCase().trim();
              const pool = (latestTab === 'ACTIVE'
                ? activeLatestCases
                : safeCases.filter((c) => c.status === 'published')
              ).filter((c) => {
                if (!lq) return true;
                return (
                  (c.t && c.t.toLowerCase().includes(lq)) ||
                  (c.c && c.c.toLowerCase().includes(lq)) ||
                  String(c.y).includes(lq)
                );
              });

              if (pool.length === 0) {
                return (
                  <div
                    style={{
                      padding: '24px 16px',
                      textAlign: 'center',
                      border: '1px dashed rgba(255,255,255,0.12)',
                      borderRadius: '6px',
                      color: '#a9a49a',
                      fontSize: '13px',
                    }}
                  >
                    {latestTab === 'ACTIVE' ? (
                      <>
                        No cases are currently in the <strong>Latest</strong> section. Switch to{' '}
                        <button
                          type="button"
                          onClick={() => setLatestTab('ALL_PUBLISHED')}
                          style={{ color: '#D4AF37', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                        >
                          Pick Any Published Case
                        </button>{' '}
                        to add a case for 24h or pin it.
                      </>
                    ) : (
                      'No published cases match your search.'
                    )}
                  </div>
                );
              }

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '360px', overflowY: 'auto', paddingRight: '4px' }}>
                  {pool.map((item) => {
                    const isActiveLatest = isWithinLast24Hours(item, nowMs);
                    const isPinned = item.latest_mode === 'pinned';
                    const timeLeft = formatTimeRemaining24h(item, nowMs, 'en');
                    const isBusy = updatingLatestSlug === item.s;

                    return (
                      <div
                        key={item.s}
                        className="adm-case-card"
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '12px 14px',
                        }}
                      >
                        <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <span style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', color: '#D4AF37', fontWeight: 700 }}>
                              {item.c} · {item.y}
                            </span>
                            {isActiveLatest ? (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontFamily: 'ui-monospace, monospace',
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  backgroundColor: isPinned ? 'rgba(212, 175, 55, 0.16)' : 'rgba(16, 185, 129, 0.16)',
                                  color: isPinned ? '#D4AF37' : '#34d399',
                                  border: `1px solid ${isPinned ? 'rgba(212, 175, 55, 0.4)' : 'rgba(16, 185, 129, 0.35)'}`,
                                }}
                              >
                                {isPinned ? '📌 PINNED IN LATEST' : `⏱️ 24H · ${timeLeft || 'Active'}`}
                              </span>
                            ) : (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontFamily: 'ui-monospace, monospace',
                                  color: '#8c887e',
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  border: '1px solid rgba(255,255,255,0.1)',
                                }}
                              >
                                Not in Latest
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {item.t}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUpdateLatestMode(item, '24h')}
                            className="adm-btn-secondary"
                            style={{
                              padding: '6px 10px',
                              fontSize: '11px',
                              borderColor: isActiveLatest && !isPinned ? '#34d399' : undefined,
                              color: isActiveLatest && !isPinned ? '#34d399' : undefined,
                            }}
                            title="Show in Latest now and auto-disappear after 24 hours"
                          >
                            {isBusy ? 'Saving…' : isActiveLatest && !isPinned ? '↻ Reset 24h' : '⏱️ + Latest (24h)'}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || isPinned}
                            onClick={() => handleUpdateLatestMode(item, 'pinned')}
                            className="adm-btn-secondary"
                            style={{
                              padding: '6px 10px',
                              fontSize: '11px',
                              borderColor: isPinned ? '#D4AF37' : undefined,
                              color: isPinned ? '#D4AF37' : undefined,
                              opacity: isPinned ? 0.85 : 1,
                            }}
                            title="Keep in Latest permanently until you remove it"
                          >
                            {isPinned ? '✓ Pinned' : '📌 Pin'}
                          </button>

                          {isActiveLatest && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUpdateLatestMode(item, 'excluded')}
                              className="adm-btn-secondary"
                              style={{
                                padding: '6px 10px',
                                fontSize: '11px',
                                borderColor: 'rgba(239, 68, 68, 0.35)',
                                color: '#f87171',
                              }}
                              title="Remove from Latest immediately"
                            >
                              ✕ Remove
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* 2. PDF Judgment Dropzone */}
      <div className="adm-panel" style={{ padding: '24px' }}>
        <div
          className="adm-dropzone"
          onClick={() => {
            const input = document.getElementById('admin-pdf-input');
            if (input) input.click();
          }}
        >
          <input
            id="admin-pdf-input"
            type="file"
            accept=".pdf"
            disabled={isExtracting}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handlePdfUpload(f);
            }}
            style={{ display: 'none' }}
          />

          <div style={{ maxWidth: '500px', margin: '0 auto', pointerEvents: 'none' }}>
            <div style={{ width: '48px', height: '48px', margin: '0 auto 12px', color: '#D4AF37' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{ width: '100%', height: '100%' }}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="12" y1="18" x2="12" y2="12" />
                <line x1="9" y1="15" x2="15" y2="15" />
              </svg>
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#ffffff', margin: '0 0 6px 0', fontFamily: 'ui-monospace, monospace' }}>
              {isExtracting ? 'Analyzing PDF & Verifying Quotes…' : 'Drop Supreme Court PDF Judgment Here'}
            </h3>
            <p style={{ fontSize: '13px', color: '#a9a49a', margin: 0, lineHeight: 1.5 }}>
              {isExtracting
                ? 'Parsing verbatim legal record, checking citations against source text…'
                : 'Auto-extracts verified 60s summary, 3 acts, deep dives, catalog blurb & citations.'}
            </p>
          </div>
        </div>

        {extractError && (
          <div style={{ marginTop: '16px', padding: '14px', backgroundColor: 'rgba(180, 20, 20, 0.25)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '6px', fontSize: '13px', color: '#fca5a5' }}>
            {extractError}
          </div>
        )}

        {verificationReport && (
          <div style={{ marginTop: '16px', padding: '16px 20px', backgroundColor: (verificationReport.score ?? 0) >= 80 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', border: `1px solid ${(verificationReport.score ?? 0) >= 80 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`, borderRadius: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ fontSize: '12px', fontFamily: 'ui-monospace, monospace', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: (verificationReport.score ?? 0) >= 80 ? '#34d399' : '#fbbf24' }}>
                Evidence Verification Score: {verificationReport.score ?? 100}%
              </span>
              <span style={{ fontSize: '12px', fontFamily: 'ui-monospace, monospace', color: '#a9a49a' }}>
                {verificationReport.verifiedQuotes ?? 0} / {verificationReport.totalQuotes ?? 0} verbatim quotes verified
              </span>
            </div>
            {verificationReport.unverifiedQuotes && verificationReport.unverifiedQuotes.length > 0 && (
              <div style={{ marginTop: '8px', fontSize: '12px', color: '#fcd34d' }}>
                <p style={{ margin: '0 0 4px 0', fontWeight: 600 }}>Unverified phrases flagged for editorial review:</p>
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  {verificationReport.unverifiedQuotes.map((uq: string, idx: number) => (
                    <li key={idx} style={{ fontFamily: 'ui-monospace, monospace', fontSize: '11px' }}>
                      &ldquo;{uq}&rdquo;
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Case Record Editor Form */}
      <div id="case-editor-form" className="adm-panel">
        <div className="adm-panel-header">
          <div>
            <div style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#D4AF37', marginBottom: '4px' }}>
              {selectedSlug ? 'Editing Case Record' : 'Compose New Case Record'}
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#ffffff', margin: 0 }}>
              {formData.t || 'Untitled Supreme Court Judgment'}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className={`adm-pill ${formData.status === 'published' ? 'adm-pill-pub' : 'adm-pill-draft'}`}>
              ● {formData.status || 'draft'}
            </span>
            {selectedSlug && (
              <Link
                href={`/case/${selectedSlug}`}
                target="_blank"
                className="adm-btn-secondary"
                style={{ fontSize: '11px', padding: '6px 12px', textDecoration: 'none' }}
              >
                View Live ↗
              </Link>
            )}
          </div>
        </div>

        {/* Section A: Core Metadata */}
        <div>
          <div className="adm-form-group">
            <label className="adm-label">Case Title *</label>
            <input
              type="text"
              value={formData.t || ''}
              onChange={(e) => setFormData({ ...formData, t: e.target.value })}
              placeholder="e.g. Justice K.S. Puttaswamy (Retd.) v. Union of India"
            />
          </div>

          <div className="adm-grid-3">
            <div className="adm-form-group">
              <label className="adm-label">Legal Category *</label>
              <select
                value={formData.c || 'Constitutional Law'}
                onChange={(e) => setFormData({ ...formData, c: e.target.value as any })}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="adm-form-group">
              <label className="adm-label">Year *</label>
              <input
                type="number"
                value={formData.y || new Date().getFullYear()}
                onChange={(e) => setFormData({ ...formData, y: Number(e.target.value) })}
              />
            </div>

            <div className="adm-form-group">
              <label className="adm-label">Judgment Date</label>
              <input
                type="text"
                value={formData.d || ''}
                onChange={(e) => setFormData({ ...formData, d: e.target.value })}
                placeholder="e.g. 24 August 2017"
              />
            </div>
          </div>

          <div className="adm-grid-2">
            <div className="adm-form-group">
              <label className="adm-label">Citation &amp; Law Report</label>
              <input
                type="text"
                value={formData.n || ''}
                onChange={(e) => setFormData({ ...formData, n: e.target.value })}
                placeholder="e.g. (2017) 10 SCC 1"
                style={{ fontFamily: 'ui-monospace, monospace' }}
              />
            </div>

            <div className="adm-form-group">
              <label className="adm-label">Bench Composition</label>
              <input
                type="text"
                value={formData.b || ''}
                onChange={(e) => setFormData({ ...formData, b: e.target.value })}
                placeholder="e.g. Nine-judge Constitution Bench"
              />
            </div>
          </div>

          <div className="adm-form-group">
            <label className="adm-label">Verdict / Outcome At a Glance</label>
            <input
              type="text"
              value={formData.o || ''}
              onChange={(e) => setFormData({ ...formData, o: e.target.value })}
              placeholder="e.g. Right to privacy held fundamental under Article 21"
            />
          </div>

          <div className="adm-form-group">
            <label className="adm-label">Latest Section Rule (Admin Control)</label>
            <select
              value={formData.latest_mode || ''}
              onChange={(e) => {
                const nextMode = (e.target.value || undefined) as LatestMode | undefined;
                setFormData((prev) => ({
                  ...prev,
                  ...buildLatestWindowMeta(nextMode, prev.latest_added_at),
                }));
              }}
            >
              <option value="24h">⏱️ Show in Latest (Auto-disappears in 24 hours)</option>
              <option value="pinned">📌 Pin in Latest (Stays until Admin removes)</option>
              <option value="excluded">✕ Do not show in Latest</option>
              <option value="">Auto / Legacy default</option>
            </select>
            <span className="adm-help">
              Controls whether this case appears in the <strong>Latest</strong> tab and how long before it auto-disappears.
            </span>
          </div>

          <div className="adm-grid-2">
            <div className="adm-form-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label className="adm-label" style={{ margin: 0 }}>Official Judgment Link (URL)</label>
                {formData.src && (
                  <a
                    href={formData.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', color: '#D4AF37', textDecoration: 'underline' }}
                  >
                    Test Link ↗
                  </a>
                )}
              </div>
              <input
                type="url"
                value={formData.src || ''}
                onChange={(e) => setFormData({ ...formData, src: e.target.value })}
                placeholder="https://indiankanoon.org/doc/... or https://main.sci.gov.in/..."
                style={{ fontFamily: 'ui-monospace, monospace', fontSize: '13px' }}
              />
              <span className="adm-help">
                Used by the &quot;Open official judgment ↗&quot; button on the public case page.
              </span>
            </div>

            <div className="adm-form-group">
              <label className="adm-label">Key Statutes &amp; Legal Provisions</label>
              <input
                type="text"
                value={formData.l || ''}
                onChange={(e) => setFormData({ ...formData, l: e.target.value })}
                placeholder="e.g. Sections 302, 79 IPC; Article 21 of the Constitution"
              />
              <span className="adm-help">
                Shown in the &quot;At a glance&quot; table on the case page.
              </span>
            </div>
          </div>

          <div className="adm-form-group">
            <label className="adm-label">Search Keywords (Comma-Separated)</label>
            <input
              type="text"
              value={formData.k || ''}
              onChange={(e) => setFormData({ ...formData, k: e.target.value })}
              placeholder="e.g. mistake of fact, good faith, section 79 ipc, acquittal"
            />
          </div>
        </div>

        <hr className="adm-divider" />

        {/* Section B: Story Blurb & Summary */}
        <div>
          <div className="adm-form-group">
            <label className="adm-label">Catalog Story Blurb (Reel &amp; Card Hook)</label>
            <textarea
              rows={2}
              value={formData.catalog_blurb || ''}
              onChange={(e) => setFormData({ ...formData, catalog_blurb: e.target.value })}
              placeholder="A punchy 1-2 sentence overview in plain English explaining the central conflict and historic rule."
            />
            <span className="adm-help">Displayed prominently on card decks and search results.</span>
          </div>

          <div className="adm-form-group">
            <label className="adm-label">The Case in 60 Seconds (Executive Summary)</label>
            <textarea
              rows={3}
              value={formData.sum || ''}
              onChange={(e) => setFormData({ ...formData, sum: e.target.value })}
              placeholder="Crisp high-retention breakdown of what happened and what the court ruled."
            />
          </div>
        </div>

        <hr className="adm-divider" />

        {/* Section C: 3-Act Narrative */}
        <div>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff', margin: '0 0 4px 0' }}>
              3-Act Narrative Arc
            </h3>
            <p className="adm-help" style={{ margin: 0 }}>
              The signature 3-act storytelling format from the Pleadings editorial standard.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="adm-form-group">
              <label className="adm-label">01 · What happened? (The Dispute)</label>
              <textarea
                rows={4}
                value={formData.w || ''}
                onChange={(e) => setFormData({ ...formData, w: e.target.value })}
                placeholder="Human background facts, origin of the dispute, and what claims were brought before court."
                style={{ lineHeight: 1.6 }}
              />
            </div>

            <div className="adm-form-group">
              <label className="adm-label">02 · What did the court decide? (The Decision)</label>
              <textarea
                rows={4}
                value={formData.r || ''}
                onChange={(e) => setFormData({ ...formData, r: e.target.value })}
                placeholder="The legal reasoning, interpretation of statutory provisions, and authoritative ratio decidendi."
                style={{ lineHeight: 1.6 }}
              />
            </div>

            <div className="adm-form-group">
              <label className="adm-label">03 · Why does it matter? (The Impact)</label>
              <textarea
                rows={3}
                value={formData.i || ''}
                onChange={(e) => setFormData({ ...formData, i: e.target.value })}
                placeholder="Precedential value under Article 141, societal effect, and direct takeaways for citizens."
                style={{ lineHeight: 1.6 }}
              />
            </div>
          </div>
        </div>

        <hr className="adm-divider" />

        {/* Section C2: What This Means For You (Fixed 4-Part Reader Box) */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff', margin: '0 0 4px 0' }}>
                What This Means For You Box (4-Part Reader Edge)
              </h3>
              <p className="adm-help" style={{ margin: 0 }}>
                Shown on every case page and used automatically on the social Share Card.
              </p>
            </div>
            <button
              type="button"
              className="adm-btn-secondary"
              style={{ fontSize: '11px', padding: '6px 14px' }}
              onClick={() => {
                const candidate = { ...formData, what_this_means: undefined } as CaseRecord;
                const generated = buildWhatThisMeans(candidate);
                setFormData((prev) => ({
                  ...prev,
                  what_this_means: generated,
                }));
                showToast('Auto-filled "What this means for you" from narrative');
              }}
            >
              Auto-fill from Narrative
            </button>
          </div>

          <div className="adm-grid-2" style={{ gap: '16px' }}>
            <div className="adm-form-group">
              <label className="adm-label">1. Facts (Short Case Background)</label>
              <textarea
                rows={3}
                value={formData.what_this_means?.facts || ''}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    what_this_means: { ...(prev.what_this_means || {}), facts: e.target.value },
                  }))
                }
                placeholder="1–2 crisp sentences stating the core facts of the case."
                style={{ lineHeight: 1.55 }}
              />
            </div>

            <div className="adm-form-group">
              <label className="adm-label">2. Question (Core Issue Answered)</label>
              <textarea
                rows={3}
                value={formData.what_this_means?.question || ''}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    what_this_means: { ...(prev.what_this_means || {}), question: e.target.value },
                  }))
                }
                placeholder="e.g. Can the Government stop you from travelling abroad without hearing your side?"
                style={{ lineHeight: 1.55 }}
              />
            </div>

            <div className="adm-form-group">
              <label className="adm-label">3. Decision (Clear Court Holding)</label>
              <textarea
                rows={3}
                value={formData.what_this_means?.decision || ''}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    what_this_means: { ...(prev.what_this_means || {}), decision: e.target.value },
                  }))
                }
                placeholder="e.g. No. Your right to travel is part of personal liberty, and any restriction must be fair, just and reasonable."
                style={{ lineHeight: 1.55 }}
              />
            </div>

            <div className="adm-form-group">
              <label className="adm-label">4. What It Means In Daily Life (Everyday Takeaway)</label>
              <textarea
                rows={3}
                value={formData.what_this_means?.dailyLife || ''}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    what_this_means: { ...(prev.what_this_means || {}), dailyLife: e.target.value },
                  }))
                }
                placeholder="e.g. Unfair rules can't take away your rights. You always deserve a fair chance to explain."
                style={{ lineHeight: 1.55 }}
              />
            </div>
          </div>
        </div>

        <hr className="adm-divider" />

        {/* Section D: Chronological Evolution Timeline */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifySelf: 'stretch', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff', margin: '0 0 4px 0' }}>
                Chronological Evolution (What Changed Since)
              </h3>
              <p className="adm-help" style={{ margin: 0 }}>
                Milestones and doctrinal developments following this landmark ruling.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTimeline((prev) => [...prev, { year: formData.y || new Date().getFullYear(), event: '' }])}
              className="adm-btn-secondary"
              style={{ fontSize: '11px', padding: '6px 14px' }}
            >
              + Add Milestone
            </button>
          </div>

          {timeline.length === 0 ? (
            <p style={{ fontSize: '13px', color: '#a9a49a', fontStyle: 'italic', margin: 0 }}>
              No milestones added yet. Click &quot;+ Add Milestone&quot; to build a chronological timeline.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {timeline.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: 'rgba(255,255,255,0.02)', padding: '8px 12px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <input
                    type="number"
                    value={item.year}
                    onChange={(e) => {
                      const updated = [...timeline];
                      updated[idx].year = Number(e.target.value);
                      setTimeline(updated);
                    }}
                    placeholder="Year"
                    style={{ width: '100px', flexShrink: 0, fontFamily: 'ui-monospace, monospace' }}
                  />
                  <input
                    type="text"
                    value={item.event}
                    onChange={(e) => {
                      const updated = [...timeline];
                      updated[idx].event = e.target.value;
                      setTimeline(updated);
                    }}
                    placeholder="Milestone description (e.g. Judgment delivered by the Constitution Bench)"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={() => setTimeline((prev) => prev.filter((_, i) => i !== idx))}
                    style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '16px', cursor: 'pointer', padding: '4px 8px' }}
                    title="Remove milestone"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <hr className="adm-divider" />

        {/* Section E: Case Artwork & Photography */}
        <div>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff', margin: '0 0 4px 0' }}>
              Case Artwork &amp; Photography
            </h3>
            <p className="adm-help" style={{ margin: 0 }}>
              Upload photos or cover artwork to display in the case header and on catalog story cards.
            </p>
          </div>

          <div className="adm-grid-2">
            {/* Primary Cover Image */}
            <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="adm-label" style={{ margin: 0 }}>Cover Photo (Header &amp; Thumbnail)</span>
                {formData.img && (
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, img: '' }))}
                    style={{ background: 'none', border: 'none', color: '#f87171', fontSize: '11px', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Remove Photo
                  </button>
                )}
              </div>

              {formData.img ? (
                <div style={{ width: '100%', height: '180px', borderRadius: '6px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)', backgroundColor: '#000' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={formData.img} alt="Cover preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ) : (
                <div style={{ width: '100%', height: '160px', borderRadius: '6px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)', position: 'relative' }}>
                  <CategoryArt category={formData.c || 'Constitutional Law'} year={formData.y || new Date().getFullYear()} />
                  <div style={{ position: 'absolute', bottom: '8px', left: '8px', padding: '3px 8px', background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', borderRadius: '3px', fontSize: '10px', color: '#D4AF37', fontFamily: 'ui-monospace, monospace' }}>
                    Default Judicial Pillar Art
                  </div>
                </div>
              )}

              <label style={{ display: 'block', cursor: 'pointer' }}>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingImg}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(f, 'img');
                  }}
                  style={{ display: 'none' }}
                />
                <div className="adm-btn-secondary" style={{ width: '100%', boxSizing: 'border-box', textAlign: 'center', display: 'block' }}>
                  {isUploadingImg ? 'Uploading Photo...' : '📁 Choose Photo from Device'}
                </div>
              </label>

              <input
                type="text"
                value={formData.img || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, img: e.target.value }))}
                placeholder="Or paste image URL (https://...)"
                style={{ fontSize: '12px', fontFamily: 'ui-monospace, monospace' }}
              />
            </div>

            {/* Secondary Exhibit */}
            <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="adm-label" style={{ margin: 0 }}>Secondary Exhibit Photo (Optional)</span>
                {formData.img2 && (
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, img2: '' }))}
                    style={{ background: 'none', border: 'none', color: '#f87171', fontSize: '11px', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Remove Photo
                  </button>
                )}
              </div>

              {formData.img2 ? (
                <div style={{ width: '100%', height: '180px', borderRadius: '6px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.12)', backgroundColor: '#000' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={formData.img2} alt="Exhibit preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ) : (
                <div style={{ width: '100%', height: '140px', borderRadius: '6px', border: '2px dashed rgba(255,255,255,0.12)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px', backgroundColor: 'rgba(0,0,0,0.2)' }}>
                  <span style={{ fontSize: '24px' }}>📷</span>
                  <span style={{ fontSize: '12px', color: '#a9a49a' }}>No secondary exhibit uploaded</span>
                </div>
              )}

              <label style={{ display: 'block', cursor: 'pointer' }}>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingImg2}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(f, 'img2');
                  }}
                  style={{ display: 'none' }}
                />
                <div className="adm-btn-secondary" style={{ width: '100%', boxSizing: 'border-box', textAlign: 'center', display: 'block' }}>
                  {isUploadingImg2 ? 'Uploading Photo...' : '📁 Choose Photo from Device'}
                </div>
              </label>

              <input
                type="text"
                value={formData.cap || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, cap: e.target.value }))}
                placeholder="Caption for secondary exhibit"
                style={{ fontSize: '12px' }}
              />
            </div>
          </div>
        </div>

        <hr className="adm-divider" />

        {/* Section F: Editorial Attribution */}
        <div style={{ padding: '14px 18px', backgroundColor: 'rgba(212, 175, 55, 0.05)', border: '1px solid rgba(212, 175, 55, 0.2)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <span style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', color: '#a9a49a', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block' }}>
              Editorial Attribution
            </span>
            <strong style={{ fontSize: '14px', color: '#D4AF37' }}>
              Reviewed by Pleadings Legal Team
            </strong>
          </div>
          <span style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', color: '#34d399', padding: '4px 10px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
            ✓ Verified Against Primary Judgment
          </span>
        </div>

        {/* Action Buttons Footer */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '24px' }}>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="adm-btn-primary"
          >
            {isSaving ? 'Saving…' : selectedSlug ? 'Save Changes' : 'Save Draft'}
          </button>

          <button
            type="button"
            onClick={handlePublish}
            disabled={isPublishing}
            className="adm-btn-publish"
          >
            {isPublishing ? 'Publishing…' : 'Publish to Live Catalog'}
          </button>

          {selectedSlug && (
            <button
              type="button"
              onClick={() => handleDelete(selectedSlug)}
              style={{ background: 'none', border: 'none', color: '#f87171', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline', marginLeft: 'auto' }}
            >
              Delete Case
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="adm-btn-secondary"
            style={{ marginLeft: selectedSlug ? 0 : 'auto' }}
          >
            Cancel / Clear Form
          </button>
        </div>
      </div>

      {/* 4. Existing Cases Catalog Manager & Reader Views Audit */}
      <div className="adm-panel">
        <div className="adm-panel-header">
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#ffffff', margin: 0 }}>
              Case Catalog &amp; Reader Views Audit ({totalCases})
            </h2>
            <p className="adm-help" style={{ margin: '4px 0 0 0' }}>
              Real-time reader view counts, instant publishing status toggles, and 1-click case editing.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={refreshCases}
              disabled={isRefreshing}
              className="adm-btn-secondary"
              style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px' }}
              title="Refresh latest reader view counts from Supabase"
            >
              <span className={isRefreshing ? 'animate-spin' : ''}>↻</span>
              <span>{isRefreshing ? 'Syncing…' : 'Refresh Reads'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyJson}
              className="adm-btn-secondary"
              style={{ fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <span>📋</span>
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div className="adm-filter-bar">
          <div className="adm-filter-tabs">
            <button
              type="button"
              onClick={() => setFilterStatus('ALL')}
              className={`adm-filter-tab ${filterStatus === 'ALL' ? 'active' : ''}`}
            >
              All ({totalCases})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('PUBLISHED')}
              className={`adm-filter-tab ${filterStatus === 'PUBLISHED' ? 'active' : ''}`}
            >
              Published ({publishedCases})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('DRAFT')}
              className={`adm-filter-tab ${filterStatus === 'DRAFT' ? 'active' : ''}`}
            >
              Drafts ({draftCases})
            </button>
          </div>

          <div className="adm-search-input">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, citation, year..."
              style={{ fontSize: '12px' }}
            />
          </div>
        </div>

        {/* Case Table / Card Audit Dashboard */}
        {filteredCases.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 20px', color: '#a9a49a' }}>
            <p style={{ margin: 0, fontSize: '14px' }}>No cases match the selected filter criteria.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filteredCases.map((c, index) => {
              const isPub = c.status === 'published';
              const viewsCount = typeof c.views === 'number' ? c.views : 0;
              const isSelected = selectedSlug === c.s;

              return (
                <div
                  key={c.s || index}
                  className={`adm-case-card ${isSelected ? 'selected' : ''}`}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                    padding: '16px 20px',
                  }}
                >
                  {/* Left: Metadata & Title */}
                  <div style={{ flex: '1 1 340px', minWidth: 0 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, color: '#D4AF37' }}>
                        {c.c || 'Constitutional Law'}
                      </span>
                      <span style={{ fontSize: '11px', color: '#a9a49a' }}>· {c.y || new Date().getFullYear()}</span>
                      <span className={`adm-pill ${isPub ? 'adm-pill-pub' : 'adm-pill-draft'}`}>
                        {isPub ? 'PUBLISHED' : 'DRAFT'}
                      </span>
                      {isPub && isWithinLast24Hours(c, nowMs) && (
                        <span
                          style={{
                            fontSize: '10px',
                            fontFamily: 'ui-monospace, monospace',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: c.latest_mode === 'pinned' ? 'rgba(212, 175, 55, 0.14)' : 'rgba(229, 9, 20, 0.14)',
                            color: c.latest_mode === 'pinned' ? '#D4AF37' : '#fca5a5',
                            border: `1px solid ${c.latest_mode === 'pinned' ? 'rgba(212, 175, 55, 0.35)' : 'rgba(229, 9, 20, 0.3)'}`,
                          }}
                        >
                          {c.latest_mode === 'pinned' ? '📌 IN LATEST' : `⏱️ LATEST (${formatTimeRemaining24h(c, nowMs, 'en') || '24h'})`}
                        </span>
                      )}
                      {c.b && (
                        <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', fontFamily: 'ui-monospace, monospace' }}>
                          · {c.b}
                        </span>
                      )}
                    </div>

                    <h4
                      onClick={() => handleSelectCase(c)}
                      style={{
                        fontSize: '15px',
                        fontWeight: 700,
                        color: '#ffffff',
                        margin: '0 0 4px 0',
                        cursor: 'pointer',
                        lineHeight: 1.35,
                      }}
                      title="Click to edit case in studio"
                    >
                      {c.t || 'Untitled Case'}
                    </h4>

                    <p style={{ fontSize: '12px', color: '#8c887e', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {c.n || c.sum || 'Citation pending'}
                    </p>
                  </div>

                  {/* Middle: Live Views Badge */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      minWidth: '100px',
                      padding: '8px 14px',
                      background: 'rgba(212, 175, 55, 0.06)',
                      border: '1px solid rgba(212, 175, 55, 0.2)',
                      borderRadius: '4px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ color: '#D4AF37', fontSize: '14px' }}>👁</span>
                      <span style={{ color: '#ffffff', fontWeight: 700, fontSize: '14px', fontFamily: 'ui-monospace, monospace' }}>
                        {viewsCount >= 1000 ? `${(viewsCount / 1000).toFixed(1)}k` : viewsCount}
                      </span>
                    </div>
                    <span style={{ fontSize: '10px', color: '#a9a49a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {viewsCount === 1 ? '1 reader view' : `${viewsCount.toLocaleString()} reads`}
                    </span>
                  </div>

                  {/* Right: Action Buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => handleSelectCase(c)}
                      className="adm-btn-secondary"
                      style={{
                        padding: '7px 14px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: isSelected ? '#D4AF37' : undefined,
                        color: isSelected ? '#0A0C10' : undefined,
                      }}
                      title="Load into case editor"
                    >
                      {isSelected ? 'Editing Now' : 'Edit'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTogglePublish(c)}
                      className="adm-btn-secondary"
                      style={{
                        padding: '7px 12px',
                        fontSize: '11px',
                        borderColor: isPub ? 'rgba(245, 158, 11, 0.3)' : 'rgba(16, 185, 129, 0.3)',
                        color: isPub ? '#fbbf24' : '#34d399',
                      }}
                      title={isPub ? 'Unpublish and move to drafts' : 'Publish to live website'}
                    >
                      {isPub ? 'Unpublish' : 'Publish'}
                    </button>

                    <Link
                      href={`/case/${encodeURIComponent(c.s)}`}
                      target="_blank"
                      className="adm-btn-secondary"
                      style={{ padding: '7px 11px', fontSize: '11px', textDecoration: 'none' }}
                      title="View live case on public website"
                    >
                      ↗ Live
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDelete(c.s)}
                      style={{
                        background: 'none',
                        border: '1px solid rgba(239, 68, 68, 0.25)',
                        color: '#f87171',
                        padding: '6px 10px',
                        fontSize: '12px',
                        borderRadius: '3px',
                        cursor: 'pointer',
                      }}
                      title="Delete case permanently"
                    >
                      🗑
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
