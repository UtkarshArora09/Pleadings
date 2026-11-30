import React from 'react';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer>
      <div className="wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Pleadings" style={{ height: '22px', width: 'auto', display: 'block' }} />
        <div className="fl">
          <Link href="/explore">Explore cases</Link>
          <Link href="/contribute">Contribute a case</Link>
          <Link href="/about">About Pleadings</Link>
          <Link href="/saved">Saved cases</Link>
        </div>
        <p style={{ margin: '8px 0 0', color: 'var(--mute)' }}>
          Real court cases. Told like stories. Clear, simple explanations of Indian law.
        </p>
        <p style={{ marginTop: '6px', fontSize: '12.5px', color: 'var(--mute)' }}>
          Educational only. Not legal advice. Check the official judgment before acting.
        </p>
      </div>
    </footer>
  );
}
