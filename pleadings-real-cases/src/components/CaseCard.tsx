'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { CaseRecord } from '../lib/types';
import { estimateReadTime } from '../lib/readTime';
import CategoryArt from './CategoryArt';

interface CaseCardProps {
  caseRecord: CaseRecord;
}

export default function CaseCard({ caseRecord }: CaseCardProps) {
  const readTime = estimateReadTime(caseRecord);
  const snippet = caseRecord.catalog_blurb || caseRecord.sum;

  return (
    <Link href={`/case/${caseRecord.s}`} className="card group">
      <div>
        <div className="cat">{caseRecord.c}</div>
        <h3>{caseRecord.t}</h3>
        <p className="line-clamp-3">{snippet}</p>
        <div className="meta">
          Supreme Court of India · {caseRecord.y} · {readTime} min read
        </div>
      </div>
      <div className="th overflow-hidden">
        {caseRecord.img ? (
          <Image
            src={caseRecord.img}
            alt={caseRecord.t}
            width={160}
            height={90}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            unoptimized
          />
        ) : (
          <CategoryArt category={caseRecord.c} year={caseRecord.y} />
        )}
      </div>
    </Link>
  );
}
