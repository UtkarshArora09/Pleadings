import React from 'react';

export interface TimelineEvent {
  year: number;
  event: string;
}

export interface WhatChangedSinceProps {
  timeline?: TimelineEvent[];
}

export function WhatChangedSince({ timeline }: WhatChangedSinceProps) {
  if (!timeline || !Array.isArray(timeline) || timeline.length === 0) return null;

  return (
    <section className="tl-card" aria-label="Chronological Evolution">
      <div className="tl-header">
        <span className="tl-kicker">⏳ WHAT CHANGED SINCE</span>
        <span className="tl-subtitle">Chronological Evolution</span>
      </div>

      <div className="tl-timeline">
        {timeline.map((item, idx) => (
          <div key={idx} className="tl-item">
            <div className="tl-dot" />
            <div className="tl-year">{item.year}</div>
            <p className="tl-event">{item.event}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
