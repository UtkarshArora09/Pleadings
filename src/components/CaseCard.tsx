import React from 'react';
import Link from 'next/link';
import type { CaseRecord } from '../lib/types.ts';
import { estimateReadTime } from '../lib/readTime.ts';
import CategoryArt from './CategoryArt';

interface CaseCardProps {
  caseRecord: CaseRecord;
}

export default function CaseCard({ caseRecord }: CaseCardProps) {
  const readTime = estimateReadTime(caseRecord);
  const snippet = caseRecord.catalog_blurb || caseRecord.sum;

  return (
    <Link className="card" href={`/case/${caseRecord.s}`}>
      <div>
        <div className="cat">{caseRecord.c}</div>
        <h3>{caseRecord.t}</h3>
        <p>{snippet}</p>
        <div className="meta">
          Supreme Court of India · {caseRecord.y} · {readTime} min read
        </div>
      </div>
      <div className="th">
        {caseRecord.img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={caseRecord.img} alt="" loading="lazy" />
        ) : (
          <CategoryArt category={caseRecord.c} year={caseRecord.y} />
        )}
      </div>
    </Link>
  );
}
