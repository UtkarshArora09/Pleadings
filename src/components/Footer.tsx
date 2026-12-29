'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from './LanguageContext';
import { UI_COPY } from '../lib/hindiDictionary';

export default function Footer() {
  const { lang } = useLanguage();
  const ui = UI_COPY[lang];

  return (
    <footer>
      <div className="wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png?v=2" alt="Take by Pleadings" width={57} height={40} style={{ height: '40px', width: 'auto', display: 'block', mixBlendMode: 'multiply' }} />
        <div className="fl">
          <Link href="/explore">{ui.exploreCases}</Link>
          <Link href="/latest">{ui.navLatest}</Link>
          <Link href="/contribute">{ui.navContribute}</Link>
          <Link href="/about">{ui.aboutTitle}</Link>
          <Link href="/saved">{ui.navSaved}</Link>
        </div>
        <p style={{ margin: '8px 0 0', color: 'var(--mute)' }}>
          <strong>Take by Pleadings</strong> — By <strong>Pleadings</strong> · {ui.footerTagline}
        </p>
        <p style={{ marginTop: '6px', fontSize: '12.5px', color: 'var(--mute)' }}>
          {ui.footerDisclaimer}
        </p>
      </div>
    </footer>
  );
}
