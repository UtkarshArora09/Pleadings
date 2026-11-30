import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

export default function Footer() {
  return (
    <footer className="footer-wrap">
      <div className="wrap">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          <div className="md:col-span-2">
            <Link href="/" className="inline-block mb-3" aria-label="Pleadings home">
              <Image
                src="/logo.png"
                alt="Pleadings"
                width={110}
                height={30}
                style={{ width: 'auto', height: '28px' }}
              />
            </Link>
            <p className="text-sm text-[var(--mute)] max-w-md leading-relaxed">
              Real court cases. Told like stories. Simple English explanations verified against original judgments with zero AI interference.
            </p>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-wider font-semibold text-[var(--ink)] mb-3">
              Explore Topics
            </h4>
            <ul className="space-y-2 text-sm text-[var(--mute)]">
              <li>
                <Link href="/explore?category=Constitutional+Law" className="hover:text-[var(--accent)] transition-colors">
                  Constitutional Law
                </Link>
              </li>
              <li>
                <Link href="/explore?category=Criminal+Law" className="hover:text-[var(--accent)] transition-colors">
                  Criminal Law
                </Link>
              </li>
              <li>
                <Link href="/explore?category=Family+Law" className="hover:text-[var(--accent)] transition-colors">
                  Family Law
                </Link>
              </li>
              <li>
                <Link href="/explore?category=Property" className="hover:text-[var(--accent)] transition-colors">
                  Property Law
                </Link>
              </li>
              <li>
                <Link href="/explore?category=Consumer+Law" className="hover:text-[var(--accent)] transition-colors">
                  Consumer Law
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-wider font-semibold text-[var(--ink)] mb-3">
              About Pleadings
            </h4>
            <ul className="space-y-2 text-sm text-[var(--mute)]">
              <li>
                <Link href="/about" className="hover:text-[var(--accent)] transition-colors">
                  Editorial Mandate
                </Link>
              </li>
              <li>
                <Link href="/about#verification" className="hover:text-[var(--accent)] transition-colors">
                  Zero Hallucination Standard
                </Link>
              </li>
              <li>
                <Link href="/saved" className="hover:text-[var(--accent)] transition-colors">
                  Saved Library
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[var(--accent)] transition-colors">
                  Editor Studio & OCR
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-[var(--border)] flex flex-col md:flex-row items-center justify-between text-xs text-[var(--mute)] gap-3">
          <p>© {new Date().getFullYear()} Pleadings. Curated for public legal literacy.</p>
          <p className="text-center md:text-right">
            Summaries are for educational purposes and do not constitute formal legal counsel.
          </p>
        </div>
      </div>
    </footer>
  );
}
