'use client';

import React from 'react';
import { useLanguage } from './LanguageContext';

interface LanguageToggleProps {
  compact?: boolean;
}

export default function LanguageToggle({ compact = false }: LanguageToggleProps) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className={`lang-pill ${compact ? 'compact' : ''}`}
      role="group"
      aria-label="Language switch"
    >
      <button
        type="button"
        className={`lang-btn ${lang === 'en' ? 'on' : ''}`}
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
      >
        EN
      </button>
      <span className="lang-sep" aria-hidden="true" />
      <button
        type="button"
        className={`lang-btn ${lang === 'hi' ? 'on' : ''}`}
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
      >
        हिंदी
      </button>
    </div>
  );
}
