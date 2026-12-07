'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

function sanitizeAdminReturnUrl(raw: string | null): string {
  if (!raw || typeof raw !== 'string') return '/admin';
  const trimmed = raw.trim();
  if (
    trimmed.startsWith('/admin') &&
    !trimmed.startsWith('//') &&
    !trimmed.includes('\\') &&
    !trimmed.includes('://')
  ) {
    return trimmed;
  }
  return '/admin';
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = sanitizeAdminReturnUrl(searchParams.get('returnUrl'));

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!password.trim()) {
      setError('Please enter the Admin Master Key');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: password.trim() }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        router.push(returnUrl);
        router.refresh();
      } else {
        setError(data.error || 'Access Denied: Invalid Administrative Key.');
      }
    } catch {
      setError('Network connection error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: '420px', width: '100%', backgroundColor: '#12151E', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '6px', padding: '36px', position: 'relative', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)' }}>
      {/* Accent Strip */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, #E50914, #D4AF37, #E50914)' }} />

      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#E50914', color: '#fff', fontSize: '10px', fontWeight: 900, letterSpacing: '0.2em', textTransform: 'uppercase', padding: '3px 10px', borderRadius: '2px', marginBottom: '14px', fontFamily: 'ui-monospace, monospace' }}>
          <span>PLEADINGS</span>
          <span style={{ opacity: 0.8 }}>SECURITY GATE</span>
        </div>

        <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 8px 0', fontFamily: 'ui-monospace, monospace' }}>
          Editorial Studio Access
        </h1>
        <p style={{ fontSize: '13px', color: '#a9a49a', margin: 0, lineHeight: 1.5 }}>
          Restricted to authorized legal editors. Enter your Master Passkey to manage court cases.
        </p>
      </div>

      {error && (
        <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: 'rgba(180, 20, 20, 0.25)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '4px', fontSize: '13px', color: '#fca5a5' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div>
          <label
            htmlFor="admin-master-key"
            style={{ display: 'block', fontSize: '11px', fontFamily: 'ui-monospace, monospace', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#D4AF37', marginBottom: '8px' }}
          >
            Master Passkey / PIN
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="admin-master-key"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Admin Key..."
              autoComplete="current-password"
              autoFocus
              style={{ width: '100%', boxSizing: 'border-box', backgroundColor: '#0A0C10', border: '1px solid rgba(255,255,255,0.15)', color: '#F3EFE6', fontSize: '14px', padding: '12px 14px', paddingRight: '50px', borderRadius: '4px', outline: 'none', fontFamily: 'ui-monospace, monospace' }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#a9a49a', fontSize: '12px', cursor: 'pointer' }}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          style={{ width: '100%', padding: '12px', backgroundColor: '#D4AF37', border: 'none', borderRadius: '4px', color: '#0E1016', fontSize: '13px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.7 : 1, fontFamily: 'ui-monospace, monospace' }}
        >
          {isLoading ? 'Verifying...' : 'Unlock CMS Studio →'}
        </button>

        <div style={{ textAlign: 'center', marginTop: '8px' }}>
          <Link href="/" style={{ fontSize: '12px', color: '#a9a49a', textDecoration: 'none' }}>
            ← Return to Pleadings Live Site
          </Link>
        </div>
      </form>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <Suspense fallback={<div style={{ color: '#D4AF37' }}>Loading Security Gate...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
