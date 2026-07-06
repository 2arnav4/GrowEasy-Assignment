'use client';
import React, { useState } from 'react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { resetCSV } from '@/store/csvSlice';
import { resetImport, type CRMRecord } from '@/store/importSlice';
import { downloadCSV } from '@/lib/api';

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  GOOD_LEAD_FOLLOW_UP: { label: 'Good Lead', cls: 'good' },
  DID_NOT_CONNECT: { label: 'No Connect', cls: 'pending' },
  BAD_LEAD: { label: 'Bad Lead', cls: 'bad' },
  SALE_DONE: { label: 'Sale Done', cls: 'sale' },
};

const CRM_COLUMNS: { key: keyof CRMRecord; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'mobile_without_country_code', label: 'Mobile' },
  { key: 'country_code', label: 'Code' },
  { key: 'company', label: 'Company' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'crm_status', label: 'Status' },
  { key: 'crm_note', label: 'Note' },
  { key: 'data_source', label: 'Source' },
  { key: 'created_at', label: 'Created At' },
];

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_MAP[status];
  if (!s) return <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{status || '—'}</span>;
  return <span className={`status-badge ${s.cls}`}>{s.label}</span>;
}

export default function ResultStep() {
  const dispatch = useAppDispatch();
  const { parsed, skipped, totalImported, totalSkipped, mode } = useAppSelector((s) => s.import);
  const { fileName } = useAppSelector((s) => s.csv);
  const [activeTab, setActiveTab] = useState<'imported' | 'skipped'>('imported');

  const handleReset = () => {
    dispatch(resetCSV());
    dispatch(resetImport());
  };

  const handleDownload = () => {
    downloadCSV(
      parsed as unknown as Record<string, string>[],
      `groweasy_crm_${fileName.replace('.csv', '')}_${Date.now()}.csv`
    );
  };

  return (
    <div className="slide-up">
      {/* Stats row */}
      <div className="stats-row">
        <div className="stat-card">
          <div
            className="stat-icon"
            style={{ background: 'rgba(16,185,129,0.1)', color: 'var(--status-good)' }}
          >
            ✅
          </div>
          <div className="stat-value">{totalImported.toLocaleString()}</div>
          <div className="stat-label">Leads Imported</div>
        </div>
        <div className="stat-card">
          <div
            className="stat-icon"
            style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--status-bad)' }}
          >
            ⚠️
          </div>
          <div className="stat-value">{totalSkipped.toLocaleString()}</div>
          <div className="stat-label">Records Skipped</div>
        </div>
        <div className="stat-card">
          <div
            className="stat-icon"
            style={{ background: 'rgba(255,107,53,0.1)', color: 'var(--brand-coral)' }}
          >
            📊
          </div>
          <div className="stat-value">
            {totalImported + totalSkipped > 0
              ? Math.round((totalImported / (totalImported + totalSkipped)) * 100)
              : 0}
            %
          </div>
          <div className="stat-label">Success Rate</div>
        </div>
        <div className="stat-card">
          <div
            className="stat-icon"
            style={{
              background: mode === 'gemini-ai' ? 'rgba(99,102,241,0.1)' : 'rgba(245,158,11,0.1)',
              color: mode === 'gemini-ai' ? '#6366F1' : '#D97706',
            }}
          >
            {mode === 'gemini-ai' ? '🤖' : '🔧'}
          </div>
          <div className="stat-value" style={{ fontSize: 16 }}>
            {mode === 'gemini-ai' ? 'Gemini' : 'Demo'}
          </div>
          <div className="stat-label">Extraction Mode</div>
        </div>
      </div>

      {/* Tabs + Table */}
      <div className="card">
        {/* Tabs */}
        <div style={{ padding: '0 24px' }}>
          <div className="tabs">
            <button
              id="tab-imported"
              className={`tab${activeTab === 'imported' ? ' active' : ''}`}
              onClick={() => setActiveTab('imported')}
            >
              ✅ Imported
              <span className="tab-count">{totalImported}</span>
            </button>
            <button
              id="tab-skipped"
              className={`tab${activeTab === 'skipped' ? ' active' : ''}`}
              onClick={() => setActiveTab('skipped')}
            >
              ⚠️ Skipped
              <span className="tab-count">{totalSkipped}</span>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="table-scroll" style={{ maxHeight: 440 }}>
          {activeTab === 'imported' && (
            <>
              {parsed.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">🔍</div>
                  <div className="empty-state-title">No records imported</div>
                  <div className="empty-state-sub">
                    All records were skipped — check the Skipped tab for details
                  </div>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 48 }}>#</th>
                      {CRM_COLUMNS.map((c) => (
                        <th key={c.key}>{c.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.map((row, i) => (
                      <tr key={i}>
                        <td className="muted">{i + 1}</td>
                        {CRM_COLUMNS.map((c) => (
                          <td key={c.key} title={String(row[c.key] || '')}>
                            {c.key === 'crm_status' ? (
                              <StatusBadge status={row.crm_status} />
                            ) : (
                              row[c.key] || <span className="muted">—</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}

          {activeTab === 'skipped' && (
            <>
              {skipped.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">🎉</div>
                  <div className="empty-state-title">No records skipped!</div>
                  <div className="empty-state-sub">All records were successfully imported.</div>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 48 }}>#</th>
                      <th>Reason</th>
                      <th>Original Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {skipped.map((row, i) => (
                      <tr key={i}>
                        <td className="muted">{i + 1}</td>
                        <td>
                          <span className="status-badge bad">{row.reason}</span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                          {Object.entries(row.original)
                            .filter(([, v]) => v)
                            .slice(0, 4)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(' · ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>

        {/* Actions */}
        <div className="actions-bar">
          <div className="actions-left">
            <button id="import-again-btn" className="btn btn-secondary" onClick={handleReset}>
              ← Import Another File
            </button>
          </div>
          <div className="actions-right">
            {parsed.length > 0 && (
              <button
                id="download-csv-btn"
                className="btn btn-primary"
                onClick={handleDownload}
              >
                ⬇️ Download GrowEasy CSV
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
