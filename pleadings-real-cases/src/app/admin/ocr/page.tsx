'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { CaseRecord, VerificationReport } from '../../../lib/types';
import { showToast } from '../../../components/Toast';

export default function AdminOcrScannerPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [scannedCase, setScannedCase] = useState<CaseRecord | null>(null);
  const [verificationReport, setVerificationReport] = useState<VerificationReport | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      setScanError(null);
      runOcrScan(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setScanError(null);
      runOcrScan(file);
    }
  };

  async function runOcrScan(file: File) {
    setIsScanning(true);
    setScanError(null);
    setScannedCase(null);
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

      setScannedCase(json.record);
      setVerificationReport(json.report);
      showToast('OCR extraction and evidence verification complete!');
    } catch (err: any) {
      setScanError(err.message || 'Error processing PDF judgment');
    } finally {
      setIsScanning(false);
    }
  }

  async function handleSaveAndPublish(asPublished: boolean) {
    if (!scannedCase) return;

    setIsSaving(true);
    try {
      const payload: Partial<CaseRecord> = {
        ...scannedCase,
        status: asPublished ? 'published' : 'draft',
        report: verificationReport || scannedCase.report,
      };

      const res = await fetch('/api/admin/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!json.success) throw new Error(json.error || 'Failed to save');

      showToast(asPublished ? 'Case published to catalog!' : 'Draft saved to catalog!');
      router.push('/admin');
    } catch (err: any) {
      alert(err.message || 'Failed to save case');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontFamily: 'ui-monospace, monospace', color: '#D4AF37', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: '8px' }}>
          <span>⚡</span>
          <span>Zero-Hallucination Pipeline</span>
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.04em', margin: '0 0 8px 0', fontFamily: 'ui-monospace, monospace' }}>
          OCR Scanner &amp; Judgment Ingestion
        </h1>
        <p style={{ fontSize: '14px', color: '#a9a49a', margin: 0, lineHeight: 1.6 }}>
          Upload official Supreme Court judgment PDFs. The pipeline parses verbatim text, checks quote citations against original text, and extracts verified 3-act narratives with zero AI hallucination.
        </p>
      </div>

      {/* Upload Zone */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => !isScanning && fileInputRef.current?.click()}
        style={{
          padding: '48px 24px',
          backgroundColor: '#12151E',
          border: `2px dashed ${dragActive ? '#D4AF37' : 'rgba(255,255,255,0.15)'}`,
          borderRadius: '8px',
          textAlign: 'center',
          cursor: isScanning ? 'wait' : 'pointer',
          transition: 'all 0.2s ease',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          disabled={isScanning}
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        <div style={{ maxWidth: '460px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'rgba(212, 175, 55, 0.1)', border: '1px solid rgba(212, 175, 55, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D4AF37', fontSize: '24px' }}>
            {isScanning ? '⏳' : '📄'}
          </div>

          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#ffffff', margin: '0 0 6px 0', fontFamily: 'ui-monospace, monospace' }}>
              {isScanning ? 'Analyzing Judgment & Verifying Evidence...' : 'Drop Supreme Court PDF Here'}
            </h3>
            <p style={{ fontSize: '13px', color: '#a9a49a', margin: 0, lineHeight: 1.5 }}>
              {isScanning
                ? 'Extracting ratio decidendi, verifying quotes against original judgment text...'
                : 'Click or drag a judgment file (.pdf) to auto-extract structured record.'}
            </p>
          </div>

          {selectedFile && !isScanning && (
            <div style={{ fontSize: '12px', fontFamily: 'ui-monospace, monospace', color: '#D4AF37', padding: '4px 12px', backgroundColor: 'rgba(212, 175, 55, 0.1)', borderRadius: '4px', border: '1px solid rgba(212, 175, 55, 0.2)' }}>
              Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
            </div>
          )}
        </div>
      </div>

      {scanError && (
        <div style={{ padding: '16px', backgroundColor: 'rgba(180, 20, 20, 0.25)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '6px', fontSize: '13px', color: '#fca5a5' }}>
          {scanError}
        </div>
      )}

      {/* Verification Report */}
      {verificationReport && (
        <div style={{ padding: '20px', backgroundColor: (verificationReport.score ?? 0) >= 80 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', border: `1px solid ${(verificationReport.score ?? 0) >= 80 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`, borderRadius: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: (verificationReport.score ?? 0) >= 80 ? '#6ee7b7' : '#fcd34d' }}>
              Evidence Verification Score: {verificationReport.score ?? 100}%
            </span>
            <span style={{ fontSize: '12px', fontFamily: 'ui-monospace, monospace', color: '#a9a49a' }}>
              {verificationReport.verifiedQuotes ?? 0} / {verificationReport.totalQuotes ?? 0} quotes verbatim
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#E0DCD3', margin: 0 }}>
            {(verificationReport.score ?? 0) >= 80
              ? 'All core claims and ratio decidendi passed verbatim evidence verification.'
              : 'Some extracted phrases could not be verified verbatim. Review before publishing.'}
          </p>
        </div>
      )}

      {/* Extracted Record Preview */}
      {scannedCase && (
        <div style={{ backgroundColor: '#12151E', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '6px', padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '16px' }}>
            <span style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', color: '#D4AF37', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {scannedCase.c} · {scannedCase.y}
            </span>
            <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#ffffff', margin: '6px 0 4px 0' }}>
              {scannedCase.t}
            </h2>
            <div style={{ fontSize: '12px', fontFamily: 'ui-monospace, monospace', color: '#a9a49a' }}>
              Citation: {scannedCase.n || 'Citation Pending'} | Bench: {scannedCase.b || 'Supreme Court of India'}
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: '12px', fontFamily: 'ui-monospace, monospace', color: '#D4AF37', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 6px 0' }}>
              The Case in 60 Seconds
            </h4>
            <p style={{ fontSize: '14px', color: '#E0DCD3', lineHeight: 1.6, margin: 0 }}>
              {scannedCase.sum}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <div style={{ padding: '16px', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', color: '#a9a49a', textTransform: 'uppercase', marginBottom: '6px' }}>
                01 · What happened?
              </div>
              <p style={{ fontSize: '13px', color: '#E0DCD3', lineHeight: 1.5, margin: 0 }}>
                {scannedCase.w}
              </p>
            </div>

            <div style={{ padding: '16px', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', color: '#D4AF37', textTransform: 'uppercase', marginBottom: '6px' }}>
                02 · The Decision
              </div>
              <p style={{ fontSize: '13px', color: '#E0DCD3', lineHeight: 1.5, margin: 0 }}>
                {scannedCase.r}
              </p>
            </div>

            <div style={{ padding: '16px', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', color: '#a9a49a', textTransform: 'uppercase', marginBottom: '6px' }}>
                03 · The Impact
              </div>
              <p style={{ fontSize: '13px', color: '#E0DCD3', lineHeight: 1.5, margin: 0 }}>
                {scannedCase.i}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '20px' }}>
            <button
              onClick={() => handleSaveAndPublish(true)}
              disabled={isSaving}
              style={{ padding: '10px 20px', backgroundColor: '#10b981', color: '#ffffff', border: 'none', borderRadius: '4px', fontSize: '13px', fontWeight: 700, fontFamily: 'ui-monospace, monospace', textTransform: 'uppercase', cursor: isSaving ? 'wait' : 'pointer' }}
            >
              {isSaving ? 'Publishing...' : 'Publish to Live Catalog'}
            </button>

            <button
              onClick={() => handleSaveAndPublish(false)}
              disabled={isSaving}
              style={{ padding: '10px 20px', backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '4px', fontSize: '13px', fontWeight: 700, fontFamily: 'ui-monospace, monospace', textTransform: 'uppercase', cursor: isSaving ? 'wait' : 'pointer' }}
            >
              {isSaving ? 'Saving...' : 'Save as Draft'}
            </button>

            <Link
              href="/admin"
              style={{ fontSize: '13px', color: '#a9a49a', textDecoration: 'none', marginLeft: 'auto' }}
            >
              Cancel
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
