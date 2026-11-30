'use client';

import React, { useEffect, useState } from 'react';

export default function Toast() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    function handleToast(e: Event) {
      const customEvent = e as CustomEvent<string>;
      setToastMessage(customEvent.detail);
      setTimeout(() => {
        setToastMessage(null);
      }, 2600);
    }
    window.addEventListener('pleadings_toast' as any, handleToast);
    return () => window.removeEventListener('pleadings_toast' as any, handleToast);
  }, []);

  if (!toastMessage) return null;

  return (
    <div className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-50 bg-[var(--ink)] text-white text-xs md:text-sm font-medium px-4 py-2.5 rounded-full shadow-lg border border-black/10 animate-fade-in pointer-events-none">
      {toastMessage}
    </div>
  );
}

export function showToast(message: string) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('pleadings_toast', { detail: message }));
  }
}
