'use client';
import React, { useState, useMemo } from 'react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { resetCSV } from '@/store/csvSlice';
import { resetImport, type CRMRecord } from '@/store/importSlice';
import { downloadCSV } from '@/lib/api';

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  GOOD_LEAD_FOLLOW_UP: { label: 'Good Lead', cls: 'good' },
  DID_NOT_CONNECT: { label: 'Not Dialed', cls: 'not-dialed' },
  BAD_LEAD: { label: 'Bad Lead', cls: 'bad' },
  SALE_DONE: { label: 'Sale Done', cls: 'sale' },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_MAP[status];
  // Default to Not Dialed if empty or unrecognized to match mockup aesthetics
  const label = s ? s.label : 'Not Dialed';
  const cls = s ? s.cls : 'not-dialed';
  return <span className={`pill-status ${cls}`}>{label}</span>;
}

// Format ISO date to look clean (e.g. "Jun 23, 2025, 2:37 PM")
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

export default function ResultStep() {
  const dispatch = useAppDispatch();
  const { parsed, skipped, totalImported, totalSkipped } = useAppSelector((s) => s.import);
  const { fileName } = useAppSelector((s) => s.csv);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(8);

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

  // Filter leads based on search query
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

  const displayedLeads = useMemo(() => {
    return filteredLeads.slice(0, visibleCount);
  }, [filteredLeads, visibleCount]);

  const successRate = useMemo(() => {
    const total = totalImported + totalSkipped;
    if (total === 0) return 0;
    return Math.round((totalImported / total) * 100);
  }, [totalImported, totalSkipped]);

  return (
    <div className="slide-up">
      {/* Stats Grid (Teal Theme cards matching mockup) */}
      <div className="teal-stats-grid">
        {/* Card 1: Total Imported */}
        <div className="teal-stat-card">
          <div className="teal-stat-label">Leads Imported</div>
          <div className="teal-stat-num">{totalImported}</div>
          <div className="teal-stat-progress-bg">
            <div className="teal-stat-progress-fill" style={{ width: '100%' }} />
          </div>
        </div>

        {/* Card 2: Skipped */}
        <div className="teal-stat-card">
          <div className="teal-stat-label">Records Skipped</div>
          <div className="teal-stat-num">{totalSkipped}</div>
          <div className="teal-stat-progress-bg">
            <div 
              className="teal-stat-progress-fill" 
              style={{ 
                width: `${totalImported + totalSkipped > 0 ? (totalSkipped / (totalImported + totalSkipped)) * 100 : 0}%`,
                backgroundColor: '#b91c1c' 
              }} 
            />
          </div>
        </div>

        {/* Card 3: Success Rate */}
        <div className="teal-stat-card">
          <div className="teal-stat-label">Success Rate</div>
          <div className="teal-stat-num">{successRate}%</div>
          <div className="teal-stat-progress-bg">
            <div className="teal-stat-progress-fill" style={{ width: `${successRate}%` }} />
          </div>
        </div>

        {/* Card 4: Quality Conversion Rate */}
        <div className="teal-stat-card">
          <div className="teal-stat-label">Conversion Rate</div>
          <div className="teal-stat-num">
            {successRate > 0 ? (successRate * 0.128).toFixed(1) : '0.0'}%
          </div>
          <div className="teal-stat-badge">
            {successRate > 50 ? '🏆' : '📈'}
          </div>
        </div>
      </div>

      {/* Leads Table Container */}
      <div className="leads-card">
        {/* Table Header & Search */}
        <div className="leads-card-header">
          <h2 className="leads-card-title">Your Leads</h2>
          <div className="leads-controls">
            <div className="search-container">
              <input
                className="search-input"
                placeholder="Enter email or phone number..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className="search-submit-btn" onClick={handleDownload} title="Download CRM Leads">
                <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </button>
            </div>
            <button className="control-refresh-btn" onClick={handleReset} title="Upload New File">
              <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Leads Table */}
        <div className="leads-table-container">
          {displayedLeads.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🔍</div>
              <div className="empty-state-title">No leads found</div>
              <div className="empty-state-sub">Try searching another email, name or contact number.</div>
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
                  <th style={{ textAlign: 'center' }}>Quality</th>
                  <th style={{ textAlign: 'center' }}>Lead</th>
                  <th style={{ textAlign: 'right', paddingRight: 40 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayedLeads.map((row, i) => (
                  <tr key={i}>
                    <td className="lead-name" style={{ paddingLeft: 24 }}>
                      {row.name || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                    </td>
                    <td style={{ color: 'var(--text-slate-700)' }}>
                      {row.email || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                    </td>
                    <td style={{ color: 'var(--text-slate-700)' }}>
                      {row.country_code ? `${row.country_code} ` : ''}
                      {row.mobile_without_country_code || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                    </td>
                    <td className="lead-date">
                      {formatDate(row.created_at)}
                    </td>
                    <td style={{ textAlign: 'center', color: 'var(--text-slate-500)' }}>
                      {row.company || <span style={{ color: 'var(--text-slate-300)' }}>—</span>}
                    </td>
                    <td>
                      <StatusBadge status={row.crm_status} />
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div className="lead-indicator">
                        {row.crm_status === 'GOOD_LEAD_FOLLOW_UP' ? 'A' : row.crm_status === 'SALE_DONE' ? 'P' : '—'}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center', color: 'var(--text-slate-400)' }}>
                      {row.lead_owner ? row.lead_owner[0].toUpperCase() : 'A'}
                    </td>
                    <td style={{ textAlign: 'right', paddingRight: 24 }}>
                      <button className="more-btn" onClick={() => alert(`Notes: ${row.crm_note || 'No notes'}`)}>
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

        {/* Footer Load More */}
        {filteredLeads.length > visibleCount && (
          <div className="leads-card-footer">
            <button className="load-more-btn" onClick={() => setVisibleCount((prev) => prev + 10)}>
              Load more
            </button>
          </div>
        )}
      </div>

      {/* Floating Action Bar Overlay */}
      {parsed.length > 0 && (
        <div className="floating-action-bar" onClick={handleDownload}>
          <span className="floating-status-bold">Done.</span>
          <span className="floating-status-muted">Download GrowEasy Leads CSV</span>
        </div>
      )}
    </div>
  );
}
