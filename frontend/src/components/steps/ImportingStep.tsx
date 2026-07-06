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
      {/* Progress */}
      <div style={{ marginBottom: 24 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <span style={{ fontWeight: 700, fontSize: 14 }}>
            {progress < 100 ? '🤖 AI Processing...' : '✅ Complete!'}
          </span>
          <span
            style={{
              fontWeight: 800,
              fontSize: 22,
              color: 'var(--brand-coral)',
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

      {/* Console log */}
      <div
        ref={consoleRef}
        className="console-wrap"
        style={{ marginBottom: 0 }}
        id="import-console"
      >
        {logs.length === 0 ? (
          <div className="console-line">Initialising import...</div>
        ) : (
          logs.map((log, i) => (
            <div key={i} className="console-line">
              <span style={{ color: 'var(--sidebar-text)', marginRight: 8 }}>
                [{new Date().toLocaleTimeString()}]
              </span>
              {log}
            </div>
          ))
        )}
        {progress < 100 && (
          <div className="console-line" style={{ color: 'var(--brand-coral)' }}>
            <span className="spin" style={{ display: 'inline-block' }}>◐</span>
            {' '}waiting...
          </div>
        )}
      </div>
    </div>
  );
}
