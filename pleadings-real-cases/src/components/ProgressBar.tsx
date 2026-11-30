'use client';

import React, { useEffect, useState } from 'react';

export default function ProgressBar() {
  const [percent, setPercent] = useState<number>(0);

  useEffect(() => {
    function handleScroll() {
      const doc = document.documentElement;
      const body = document.body;
      const scrollTop = doc.scrollTop || body.scrollTop;
      const scrollHeight = (doc.scrollHeight || body.scrollHeight) - doc.clientHeight;
      if (scrollHeight > 0) {
        const p = Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100));
        setPercent(p);
      } else {
        setPercent(0);
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return <div id="prog" style={{ width: `${percent}%` }} />;
}
