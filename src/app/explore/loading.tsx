import React from 'react';

export default function ExploreLoading() {
  return (
    <div className="wrap pg" aria-busy="true" aria-label="Loading library">
      <div className="kick">The library</div>
      <h1>Explore cases</h1>
      <p className="lead">
        Search and filter Indian landmark judgments by rights topic, category, year and court.
      </p>
      <div className="list" style={{ marginTop: '20px' }}>
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="card"
            style={{ opacity: 0.55, pointerEvents: 'none' }}
          >
            <div>
              <div style={{ width: '96px', height: '12px', background: 'var(--soft)', borderRadius: '4px', marginBottom: '10px' }} />
              <div style={{ width: '78%', height: '20px', background: 'var(--soft)', borderRadius: '6px', marginBottom: '10px' }} />
              <div style={{ width: '92%', height: '14px', background: 'var(--soft)', borderRadius: '4px', marginBottom: '6px' }} />
              <div style={{ width: '64%', height: '12px', background: 'var(--soft)', borderRadius: '4px' }} />
            </div>
            <div className="th" style={{ background: 'var(--soft)' }} />
          </div>
        ))}
      </div>
    </div>
  );
}
