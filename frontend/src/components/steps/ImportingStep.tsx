'use client';
import React, { useEffect, useRef } from 'react';
import { useAppSelector } from '@/store/hooks';

export default function ImportingStep() {
  const { progress, logs } = useAppSelector((s) => s.import);
  const consoleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="slide-up">
      {/* Progress metrics */}
      <div style={{ marginBottom: 24 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-slate-700)' }}>
            {progress < 100 ? '🤖 AI Processing batches...' : '✅ Complete!'}
          </span>
          <span
            style={{
              fontWeight: 800,
              fontSize: 22,
              color: 'var(--brand-orange)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {progress}%
          </span>
        </div>
        <div className="progress-bar-wrap">
          <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Log Console Container */}
      <div
        ref={consoleRef}
        className="console-container"
        id="import-console"
      >
        {logs.length === 0 ? (
          <div className="console-entry">Initializing import batches...</div>
        ) : (
          logs.map((log, i) => (
            <div key={i} className="console-entry">
              <span style={{ color: '#64748b', marginRight: 8 }}>
                [{new Date().toLocaleTimeString()}]
              </span>
              {log}
            </div>
          ))
        )}
        {progress < 100 && (
          <div className="console-entry" style={{ color: 'var(--brand-orange)' }}>
            <span className="spin" style={{ display: 'inline-block' }}>◐</span>
            {' '}waiting for API response...
          </div>
        )}
      </div>
    </div>
  );
}
