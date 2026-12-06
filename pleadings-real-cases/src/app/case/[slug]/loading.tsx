import React from 'react';

export default function CaseLoading() {
  return (
    <article className="ar" aria-busy="true" aria-label="Loading case">
      <div style={{ width: '120px', height: '12px', background: 'var(--soft)', borderRadius: '4px', marginBottom: '14px' }} />
      <div style={{ width: '85%', height: '32px', background: 'var(--soft)', borderRadius: '6px', marginBottom: '12px' }} />
      <div style={{ width: '55%', height: '14px', background: 'var(--soft)', borderRadius: '4px', marginBottom: '26px' }} />
      <div style={{ width: '100%', height: '140px', background: 'var(--soft)', borderRadius: '12px', marginBottom: '20px' }} />
      <div style={{ width: '100%', height: '220px', background: 'var(--soft)', borderRadius: '12px' }} />
    </article>
  );
}
