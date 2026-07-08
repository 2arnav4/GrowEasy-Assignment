'use client';
import React from 'react';

interface SourceCard {
  id: string;
  name: string;
  logo: React.ReactNode;
  status: 'connected' | 'not-connected' | 'inactive';
  badge?: string;
  action?: string;
}

const SOURCES: SourceCard[] = [
  {
    id: 'csv',
    name: 'CSV Lead Importer',
    logo: (
      <div style={{
        width: 36, height: 36, borderRadius: 8, background: '#f97316',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg style={{ width: 20, height: 20, color: 'white' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </div>
    ),
    status: 'connected',
    badge: 'Active',
  },
  {
    id: 'google',
    name: 'Google Ads',
    logo: (
      <div style={{
        width: 36, height: 36, borderRadius: 8, background: '#fff',
        border: '1px solid #e2e8f0',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 20,
      }}>G</div>
    ),
    status: 'not-connected',
    action: 'Connect',
  },
  {
    id: 'meta',
    name: 'Facebook Leads',
    logo: (
      <div style={{
        width: 36, height: 36, borderRadius: 8, background: '#1877f2',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg style={{ width: 20, height: 20, color: 'white' }} fill="currentColor" viewBox="0 0 24 24">
          <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3l-.5 3H13v6.95c4.83-.5 8.57-4.62 8.57-9.95z" />
        </svg>
      </div>
    ),
    status: 'not-connected',
    action: 'Connect',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    logo: (
      <div style={{
        width: 36, height: 36, borderRadius: 8, background: '#25d366',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg style={{ width: 20, height: 20, color: 'white' }} fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
      </div>
    ),
    status: 'inactive',
    badge: 'Inactive',
    action: 'Configure',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    logo: (
      <div style={{
        width: 36, height: 36, borderRadius: 8,
        background: 'linear-gradient(135deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg style={{ width: 18, height: 18, color: 'white' }} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
        </svg>
      </div>
    ),
    status: 'not-connected',
    action: 'Connect',
  },
  {
    id: 'justdial',
    name: 'JustDial',
    logo: (
      <div style={{
        width: 36, height: 36, borderRadius: 8, background: '#ff6600',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'white', fontSize: 13, fontWeight: 800,
      }}>JD</div>
    ),
    status: 'not-connected',
    action: 'Connect',
  },
  {
    id: 'sulekha',
    name: 'Sulekha',
    logo: (
      <div style={{
        width: 36, height: 36, borderRadius: 8, background: '#9333ea',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'white', fontSize: 13, fontWeight: 800,
      }}>Su</div>
    ),
    status: 'not-connected',
    action: 'Connect',
  },
  {
    id: 'api',
    name: 'API / Webhook',
    logo: (
      <div style={{
        width: 36, height: 36, borderRadius: 8, background: '#0f172a',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg style={{ width: 18, height: 18, color: 'white' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
        </svg>
      </div>
    ),
    status: 'not-connected',
    action: 'Connect',
  },
];

interface LeadSourcesViewProps {
  onOpenCSVImport: () => void;
}

export default function LeadSourcesView({ onOpenCSVImport }: LeadSourcesViewProps) {
  return (
    <div className="slide-up">
      {/* ── Active Lead Sources ── */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-slate-800)' }}>Active Lead Sources</h2>
          <span style={{
            fontSize: 11, fontWeight: 600, padding: '4px 12px',
            background: '#d1fae5', color: '#065f46', borderRadius: 9999,
          }}>1 Connected</span>
        </div>

        {/* CSV card — always active/connected */}
        <div
          className="source-card source-card-active"
          onClick={onOpenCSVImport}
          id="open-csv-importer"
          title="Click to import leads via CSV"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 8, background: '#fff7ed',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <svg style={{ width: 22, height: 22, color: '#f97316' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-slate-900)' }}>CSV Lead Importer</p>
              <p style={{ fontSize: 12, color: 'var(--text-slate-500)', marginTop: 2 }}>Click to import leads from any CSV file</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{
              fontSize: 11, fontWeight: 700, padding: '3px 10px',
              background: '#d1fae5', color: '#065f46', borderRadius: 9999,
            }}>Active</span>
            <svg style={{ width: 16, height: 16, color: 'var(--text-slate-400)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </div>

      {/* ── All Sources Grid ── */}
      <div>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-slate-800)', marginBottom: 16 }}>
          All Lead Sources
        </h2>
        <div className="sources-grid">
          {SOURCES.filter(s => s.id !== 'csv').map((src) => (
            <div key={src.id} className="source-grid-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                {src.logo}
                <div>
                  <p style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-slate-800)' }}>{src.name}</p>
                  <p style={{ fontSize: 11, color: 'var(--text-slate-400)', marginTop: 2 }}>
                    {src.status === 'connected' ? 'Connected' : src.status === 'inactive' ? 'Not Connected' : 'Not Connected'}
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{
                    width: 7, height: 7, borderRadius: '50%',
                    background: src.status === 'connected' ? '#10b981' : src.status === 'inactive' ? '#f59e0b' : '#e2e8f0',
                  }} />
                  <span style={{ fontSize: 11, color: 'var(--text-slate-500)' }}>
                    {src.status === 'connected' ? 'Connected' : src.status === 'inactive' ? 'Inactive' : 'Not Connected'}
                  </span>
                </div>
                {src.action && (
                  <button className="source-action-btn">
                    {src.action}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
