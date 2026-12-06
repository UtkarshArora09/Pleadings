import React from 'react';

export default function LatestLoading() {
  return (
    <div className="wrap pg" aria-busy="true" aria-label="Loading latest cases">
      <div className="kick">Last 24 hours</div>
      <h1>Latest uploads</h1>
      <div className="list" style={{ marginTop: '20px' }}>
        {[1, 2, 3].map((n) => (
          <div key={n} className="card" style={{ opacity: 0.55, pointerEvents: 'none' }}>
            <div>
              <div style={{ width: '90px', height: '12px', background: 'var(--soft)', borderRadius: '4px', marginBottom: '10px' }} />
              <div style={{ width: '75%', height: '20px', background: 'var(--soft)', borderRadius: '6px', marginBottom: '10px' }} />
              <div style={{ width: '60%', height: '12px', background: 'var(--soft)', borderRadius: '4px' }} />
            </div>
            <div className="th" style={{ background: 'var(--soft)' }} />
          </div>
        ))}
      </div>
    </div>
  );
}
