'use client';
import React from 'react';
import { useAppSelector } from '@/store/hooks';

export default function Sidebar() {
  const csvStep = useAppSelector((s) => s.csv.step);
  
  // Decide which sidebar tab is active based on the current step.
  // When in 'done' step, we show the results table. The mockup active tab is 'Manage Leads' (teal).
  // In other steps, we are on the CSV importer wizard, so 'Lead Sources' (orange) is active.
  const isManageLeadsActive = csvStep === 'done';
  const isLeadSourcesActive = csvStep !== 'done';

  return (
    <aside className="sidebar" data-purpose="navigation-sidebar">
      {/* Logo Section */}
      <div className="p-6">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            backgroundColor: '#0d9488', // teal-600
            padding: 6,
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <svg style={{ width: 20, height: 20, color: 'white' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
          <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.5px' }}>GrowEasy</span>
        </div>
      </div>

      {/* Profile Section */}
      <div style={{ padding: '0 16px', marginBottom: 24 }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 12,
          border: '1px solid var(--border-slate)',
          borderRadius: 12,
          backgroundColor: '#f8fafc',
          cursor: 'pointer'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #22d3ee, #2563eb)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white'
            }}>
              <svg style={{ width: 20, height: 20 }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: 13.5, fontWeight: 600 }}>Test Corp</p>
              <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-slate-400)', letterSpacing: 0.5 }}>OWNER</p>
            </div>
          </div>
          <svg style={{ width: 16, height: 16, color: 'var(--text-slate-400)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav style={{ flex: 1, padding: '0 8px', overflowY: 'auto' }}>
        {/* Main Section */}
        <div className="sidebar-section">
          <p className="sidebar-section-label">Main</p>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li>
              <a className="sidebar-item" href="#">
                <span className="sidebar-item-icon">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ width: 18, height: 18 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                </span>
                Dashboard
              </a>
            </li>
            <li>
              <a className="sidebar-item" href="#">
                <span className="sidebar-item-icon" style={{ color: '#f97316' }}>✨</span>
                Generate Leads
              </a>
            </li>
            <li>
              <a className={`sidebar-item${isManageLeadsActive ? ' active-teal' : ''}`} href="#">
                <span className="sidebar-item-icon">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ width: 18, height: 18 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </span>
                Manage Leads
              </a>
            </li>
            <li>
              <a className="sidebar-item" href="#">
                <span className="sidebar-item-icon">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ width: 18, height: 18 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                </span>
                Engage Leads
              </a>
            </li>
          </ul>
        </div>

        {/* Control Center */}
        <div className="sidebar-section">
          <p className="sidebar-section-label">Control Center</p>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li>
              <a className="sidebar-item" href="#">
                <span className="sidebar-item-icon">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ width: 18, height: 18 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </span>
                Team Members
              </a>
            </li>
            <li>
              <a className={`sidebar-item${isLeadSourcesActive ? ' active-orange' : ''}`} href="#">
                <span className="sidebar-item-icon">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ width: 18, height: 18 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </span>
                Lead Sources
              </a>
            </li>
            <li>
              <a className="sidebar-item" href="#">
                <span className="sidebar-item-icon">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ width: 18, height: 18 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                </span>
                Ad Accounts
              </a>
            </li>
            <li>
              <a className="sidebar-item" href="#">
                <span className="sidebar-item-icon">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ width: 18, height: 18 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </span>
                WhatsApp Account
              </a>
            </li>
            <li>
              <a className="sidebar-item" href="#">
                <span className="sidebar-item-icon">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ width: 18, height: 18 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </span>
                Tele Calling
              </a>
            </li>
            <li>
              <a className="sidebar-item" href="#">
                <span className="sidebar-item-icon">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ width: 18, height: 18 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </span>
                CRM Fields
              </a>
            </li>
            <li>
              <a className="sidebar-item" href="#">
                <span className="sidebar-item-icon">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ width: 18, height: 18 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                  </svg>
                </span>
                API Center
              </a>
            </li>
          </ul>
        </div>
      </nav>

      {/* Footer Profile Section */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">AS</div>
          <div>
            <p className="sidebar-user-name">Arnav Singla</p>
            <p className="sidebar-user-role">Admin</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
