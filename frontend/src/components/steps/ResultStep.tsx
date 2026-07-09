'use client';
import React, { useState, useMemo } from 'react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { resetCSV } from '@/store/csvSlice';
import { resetImport } from '@/store/importSlice';
import { addToast } from '@/store/toastSlice';
import { downloadCSV } from '@/lib/api';

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  GOOD_LEAD_FOLLOW_UP: { label: 'Good Lead', cls: 'good' },
  DID_NOT_CONNECT: { label: 'Not Dialed', cls: 'not-dialed' },
  BAD_LEAD: { label: 'Bad Lead', cls: 'bad' },
  SALE_DONE: { label: 'Sale Done', cls: 'sale' },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_MAP[status];
  const label = s ? s.label : status || 'Not Dialed';
  const cls = s ? s.cls : 'not-dialed';
  return <span className={`pill-status ${cls}`}>{label}</span>;
}

function formatDate(isoString: string): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return isoString;
  }
}

interface ResultStepProps {
  onNavigateToUpload?: () => void;
}

export default function ResultStep({ onNavigateToUpload }: ResultStepProps) {
  const dispatch = useAppDispatch();
  const { parsed, skipped, totalImported, totalSkipped } = useAppSelector((s) => s.import);
  const { fileName } = useAppSelector((s) => s.csv);

  const [activeTab, setActiveTab] = useState<'imported' | 'skipped'>('imported');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(8);

  const handleReset = () => {
    dispatch(resetCSV());
    dispatch(resetImport());
    if (onNavigateToUpload) onNavigateToUpload();
  };

  const handleDownload = () => {
    downloadCSV(
      parsed as unknown as Record<string, string>[],
      `groweasy_crm_${fileName.replace('.csv', '')}_${Date.now()}.csv`
    );
    dispatch(
      addToast({
        message: 'Leads CSV downloaded successfully!',
        type: 'success',
      })
    );
  };

  const filteredLeads = useMemo(() => {
    if (!searchQuery.trim()) return parsed;
    const q = searchQuery.toLowerCase();
    return parsed.filter(
      (lead) =>
        (lead.name || '').toLowerCase().includes(q) ||
        (lead.email || '').toLowerCase().includes(q) ||
        (lead.mobile_without_country_code || '').includes(q)
    );
  }, [parsed, searchQuery]);

  const displayedLeads = useMemo(() => filteredLeads.slice(0, visibleCount), [filteredLeads, visibleCount]);

  const successRate = useMemo(() => {
    const total = totalImported + totalSkipped;
    if (total === 0) return 0;
    return Math.round((totalImported / total) * 100);
  }, [totalImported, totalSkipped]);

  return (
    <div className="slide-up">
      {/* ── Stats Grid ── */}
      <div className="teal-stats-grid">
        <div className="teal-stat-card">
          <div className="teal-stat-label">Leads Imported</div>
          <div className="teal-stat-num">{totalImported}</div>
          <div className="teal-stat-progress-bg">
            <div className="teal-stat-progress-fill" style={{ width: '100%' }} />
          </div>
        </div>
        <div className="teal-stat-card">
          <div className="teal-stat-label">Records Skipped</div>
          <div className="teal-stat-num">{totalSkipped}</div>
          <div className="teal-stat-progress-bg">
            <div
              className="teal-stat-progress-fill"
              style={{
                width: `${totalImported + totalSkipped > 0 ? (totalSkipped / (totalImported + totalSkipped)) * 100 : 0}%`,
                backgroundColor: totalSkipped > 0 ? '#b91c1c' : '#0d9488',
              }}
            />
          </div>
        </div>
        <div className="teal-stat-card">
          <div className="teal-stat-label">Success Rate</div>
          <div className="teal-stat-num">{successRate}%</div>
          <div className="teal-stat-progress-bg">
            <div className="teal-stat-progress-fill" style={{ width: `${successRate}%` }} />
          </div>
        </div>
        <div className="teal-stat-card">
          <div className="teal-stat-label">Total Rows</div>
          <div className="teal-stat-num">{totalImported + totalSkipped}</div>
          <div className="teal-stat-progress-bg">
            <div className="teal-stat-progress-fill" style={{ width: '100%' }} />
          </div>
        </div>
      </div>

      {/* ── Leads Card ── */}
      <div className="leads-card">
        {/* Header row */}
        <div className="leads-card-header">
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 0, borderBottom: 'none' }}>
            <button
              onClick={() => setActiveTab('imported')}
              style={{
                padding: '6px 16px',
                fontSize: 14,
                fontWeight: 700,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                borderBottom: activeTab === 'imported' ? '2px solid var(--brand-teal)' : '2px solid transparent',
                color: activeTab === 'imported' ? 'var(--brand-teal)' : 'var(--text-slate-400)',
                transition: 'all 0.15s',
              }}
            >
              Your Leads
              <span style={{
                marginLeft: 8, fontSize: 11, padding: '2px 8px',
                borderRadius: 9999, fontWeight: 700,
                background: activeTab === 'imported' ? 'var(--brand-teal-light)' : '#f1f5f9',
                color: activeTab === 'imported' ? 'var(--brand-teal)' : 'var(--text-slate-400)',
              }}>{totalImported}</span>
            </button>
            {totalSkipped > 0 && (
              <button
                onClick={() => setActiveTab('skipped')}
                style={{
                  padding: '6px 16px',
                  fontSize: 14,
                  fontWeight: 700,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  borderBottom: activeTab === 'skipped' ? '2px solid #dc2626' : '2px solid transparent',
                  color: activeTab === 'skipped' ? '#dc2626' : 'var(--text-slate-400)',
                  transition: 'all 0.15s',
                }}
              >
                Skipped
                <span style={{
                  marginLeft: 8, fontSize: 11, padding: '2px 8px',
                  borderRadius: 9999, fontWeight: 700,
                  background: activeTab === 'skipped' ? '#fee2e2' : '#f1f5f9',
                  color: activeTab === 'skipped' ? '#dc2626' : 'var(--text-slate-400)',
                }}>{totalSkipped}</span>
              </button>
            )}
          </div>

          {/* Search + Controls */}
          <div className="leads-controls">
            {activeTab === 'imported' && (
              <div className="search-container">
                <input
                  className="search-input"
                  placeholder="Enter email or phone number..."
                  type="text"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setVisibleCount(8); }}
                />
                <button className="search-submit-btn" title="Search leads">
                  <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
              </div>
            )}
            <button className="control-refresh-btn" onClick={handleReset} title="Upload New File">
              <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H12" />
              </svg>
            </button>
          </div>
        </div>

        {/* ── Imported Leads Table ── */}
        {activeTab === 'imported' && (
          <div className="leads-table-container">
            {displayedLeads.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><svg style={{ width: 32, height: 32, color: 'var(--text-slate-400)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></div>
                <div className="empty-state-title">No leads found</div>
                <div className="empty-state-sub">Try a different email or phone number.</div>
              </div>
            ) : (
              <table className="leads-table">
                <thead>
                  <tr>
                    <th style={{ paddingLeft: 24 }}>Lead Name</th>
                    <th>Email</th>
                    <th>Contact</th>
                    <th>Date Created</th>
                    <th style={{ textAlign: 'center' }}>Company</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'center' }}>Source</th>
                    <th style={{ textAlign: 'center' }}>Owner</th>
                    <th style={{ textAlign: 'right', paddingRight: 40 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedLeads.map((row, i) => (
                    <tr key={i}>
                      <td className="lead-name" style={{ paddingLeft: 24 }}>
                        {row.name || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                      </td>
                      <td style={{ color: 'var(--text-slate-500)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {row.email || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                      </td>
                      <td style={{ color: 'var(--text-slate-600)' }}>
                        {row.country_code ? `${row.country_code} ` : ''}{row.mobile_without_country_code || '—'}
                      </td>
                      <td className="lead-date">{formatDate(row.created_at)}</td>
                      <td style={{ textAlign: 'center', color: 'var(--text-slate-500)' }}>
                        {row.company || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                      </td>
                      <td>
                        <StatusBadge status={row.crm_status} />
                      </td>
                      <td style={{ textAlign: 'center', color: 'var(--text-slate-500)', fontSize: 12 }}>
                        {row.data_source || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                      </td>
                      <td style={{ textAlign: 'center', color: 'var(--text-slate-500)', fontSize: 12, maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {row.lead_owner || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                      </td>
                      <td style={{ textAlign: 'right', paddingRight: 24 }}>
                        <button
                          className="more-btn"
                          onClick={() => {
                            const details = [
                              row.crm_note ? `Notes: ${row.crm_note}` : '',
                              row.city ? `City: ${row.city}` : '',
                              row.state ? `State: ${row.state}` : '',
                              row.data_source ? `Source: ${row.data_source}` : '',
                              row.description ? `Desc: ${row.description}` : '',
                            ]
                              .filter(Boolean)
                              .join('\n');
                            
                            dispatch(
                              addToast({
                                message: details || 'No additional details available.',
                                type: 'info',
                                duration: 8000,
                              })
                            );
                          }}
                        >
                          More
                          <svg style={{ width: 12, height: 12 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ── Skipped Records Table ── */}
        {activeTab === 'skipped' && (
          <div className="leads-table-container">
            {skipped.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><svg style={{ width: 32, height: 32, color: '#10b981' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
                <div className="empty-state-title">No skipped records</div>
                <div className="empty-state-sub">All records were successfully imported.</div>
              </div>
            ) : (
              <table className="leads-table">
                <thead>
                  <tr>
                    <th style={{ paddingLeft: 24 }}>Name / Info</th>
                    <th>Email</th>
                    <th>Mobile</th>
                    <th>Skip Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {skipped.map((row, i) => (
                    <tr key={i}>
                      <td className="lead-name" style={{ paddingLeft: 24 }}>
                        {row.original?.name || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                      </td>
                      <td style={{ color: 'var(--text-slate-500)' }}>
                        {row.original?.email || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                      </td>
                      <td style={{ color: 'var(--text-slate-500)' }}>
                        {row.original?.mobile_without_country_code || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                      </td>
                      <td>
                        <span className="pill-status bad">{row.reason || 'Unknown reason'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Footer: Load more */}
        {activeTab === 'imported' && filteredLeads.length > visibleCount && (
          <div className="leads-card-footer">
            <button className="load-more-btn" onClick={() => setVisibleCount((p) => p + 10)}>
              Load more
            </button>
          </div>
        )}
      </div>

      {/* Floating Download Bar */}
      {parsed.length > 0 && (
        <div className="floating-action-bar" onClick={handleDownload} title="Download extracted CRM leads as CSV">
          <span className="floating-status-bold">Done.</span>
          <span className="floating-status-muted">Download GrowEasy Leads CSV</span>
        </div>
      )}
    </div>
  );
}
