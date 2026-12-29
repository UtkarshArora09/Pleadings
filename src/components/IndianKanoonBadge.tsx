import React from 'react';

interface IndianKanoonBadgeProps {
  label?: string;
  compact?: boolean;
  cornerSmall?: boolean;
}

/**
 * Displays the official, unaltered "powered by IKanoon" attribution logos
 * required by the Indian Kanoon API Agreement for desktop and mobile views.
 */
export default function IndianKanoonBadge({
  label = 'Judgment data retrieved via',
  compact = false,
  cornerSmall = false,
}: IndianKanoonBadgeProps) {
  if (cornerSmall) {
    return (
      <a
        href="https://indiankanoon.org"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Powered by Indian Kanoon (opens in new tab)"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '4px 8px',
          borderRadius: '6px',
          background: '#fffdf8',
          border: '1px solid #dfd5c1',
          flexShrink: 0,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/ik/ikanoon_powered_desktop.png"
          alt="powered by IKanoon"
          className="ik-logo-desktop"
          style={{ height: '22px', width: 'auto', maxWidth: 'none' }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/ik/ikanoon_powered_mobile.png"
          alt="powered by IKanoon"
          className="ik-logo-mobile"
          style={{ height: '22px', width: 'auto', maxWidth: 'none' }}
        />
      </a>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px 14px',
        padding: compact ? '10px 12px' : '12px 16px',
        borderRadius: '8px',
        border: '1px solid var(--line)',
        background: 'var(--soft)',
      }}
    >
      <span style={{ fontSize: '12.5px', color: 'var(--mute)', lineHeight: 1.4 }}>
        {label}
      </span>
      <a
        href="https://indiankanoon.org"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Powered by Indian Kanoon (opens in new tab)"
        style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}
      >
        {/* Official Desktop Logo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/ik/ikanoon_powered_desktop.png"
          alt="powered by IKanoon"
          className="ik-logo-desktop"
          style={{ width: 'auto', height: 'auto', maxWidth: 'none' }}
        />
        {/* Official Mobile Logo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/ik/ikanoon_powered_mobile.png"
          alt="powered by IKanoon"
          className="ik-logo-mobile"
          style={{ width: 'auto', height: 'auto', maxWidth: 'none' }}
        />
      </a>
    </div>
  );
}
