'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Header from './Header';
import BottomNav from './BottomNav';
import Footer from './Footer';
import ProgressBar from './ProgressBar';
import Toast from './Toast';
import { LanguageProvider } from './LanguageContext';

export default function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  if (isAdminRoute) {
    return (
      <>
        <style>{`body { padding-bottom: 0 !important; background: #0A0C10; }`}</style>
        <main className="min-h-screen">{children}</main>
        <Toast />
      </>
    );
  }

  return (
    <LanguageProvider>
      <ProgressBar />
      <Header />
      <main className="flex-1 pb-16 md:pb-0">{children}</main>
      <Footer />
      <BottomNav />
      <Toast />
    </LanguageProvider>
  );
}
