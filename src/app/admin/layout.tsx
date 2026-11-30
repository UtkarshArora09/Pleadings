'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const isLoginPage = pathname === '/admin/login';
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/admin/auth');
        const data = await res.json();

        if (data.authenticated) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          if (!isLoginPage) {
            router.push(`/admin/login?returnUrl=${encodeURIComponent(pathname)}`);
          }
        }
      } catch {
        setIsAuthenticated(false);
        if (!isLoginPage) {
          router.push(`/admin/login?returnUrl=${encodeURIComponent(pathname)}`);
        }
      }
    }

    checkAuth();
  }, [pathname, isLoginPage, router]);

  async function handleLogout() {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
    router.push('/admin/login');
  }

  // If on login page, render children directly
  if (isLoginPage) {
    return <div className="adm-shell">{children}</div>;
  }

  // If still checking authentication
  if (isAuthenticated === null) {
    return (
      <div className="adm-shell" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '16px' }}>
        <div style={{ width: '36px', height: '36px', border: '3px solid #D4AF37', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ fontFamily: 'ui-monospace, monospace', fontSize: '12px', color: '#D4AF37', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
          Verifying Security Credentials...
        </p>
      </div>
    );
  }

  // If not authenticated (while redirect is in progress)
  if (!isAuthenticated) {
    return (
      <div className="adm-shell" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '16px' }}>
        <p style={{ fontFamily: 'ui-monospace, monospace', fontSize: '12px', color: '#f87171', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
          Access Restricted. Redirecting to Security Gate...
        </p>
      </div>
    );
  }

  // Authenticated Admin Shell
  return (
    <div className="adm-shell">
      <header className="adm-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <Link href="/admin" className="adm-brand">
            <span className="adm-tag">PLEADINGS</span>
            <span className="adm-title">CMS STUDIO</span>
          </Link>

          <nav className="adm-nav">
            <Link
              href="/admin"
              className={pathname === '/admin' ? 'active' : ''}
            >
              Case Catalog
            </Link>
            <Link
              href="/admin/ocr"
              className={pathname === '/admin/ocr' ? 'active' : ''}
              style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <span>⚡</span>
              <span>OCR Scanner</span>
            </Link>
          </nav>
        </div>

        <div className="adm-actions">
          <Link
            href="/"
            target="_blank"
            className="adm-btn-site"
          >
            <span>Live Site</span>
            <span>↗</span>
          </Link>

          <button
            onClick={handleLogout}
            className="adm-btn-logout"
            title="Log Out of Admin Studio"
          >
            <span>🔒</span>
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="adm-content">
        {children}
      </main>
    </div>
  );
}
