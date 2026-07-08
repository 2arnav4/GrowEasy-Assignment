'use client';
import React, { useEffect, useState } from 'react';
import Sidebar, { type ViewId } from '@/components/ui/Sidebar';
import LeadSourcesView from '@/components/views/LeadSourcesView';
import CSVImportModal from '@/components/steps/CSVImportModal';
import ImportingStep from '@/components/steps/ImportingStep';
import ResultStep from '@/components/steps/ResultStep';
import { useAppSelector } from '@/store/hooks';

// ── Page header meta ──────────────────────────────────────────
const TOPBAR: Record<string, { title: string; subtitle: string }> = {
  'lead-sources':    { title: 'Lead Sources',          subtitle: 'Connect, manage and control all your lead channels from one dashboard.' },
  'manage-leads':    { title: 'Manage Your Leads',     subtitle: 'Monitor lead status, assign tasks, and close deals faster.' },
  dashboard:         { title: 'Dashboard',              subtitle: 'Overview of your CRM activity' },
  'generate-leads':  { title: 'Generate Leads',        subtitle: 'Create new lead generation campaigns' },
  'engage-leads':    { title: 'Engage Leads',          subtitle: 'Send messages and follow-ups to your leads' },
  'team-members':    { title: 'Team Members',          subtitle: 'Manage your team and permissions' },
  'ad-accounts':     { title: 'Ad Accounts',           subtitle: 'Connect your advertising accounts' },
  'whatsapp-account':{ title: 'WhatsApp Account',      subtitle: 'Manage WhatsApp business integration' },
  'tele-calling':    { title: 'Tele Calling',          subtitle: 'Manage calls and call logs' },
  'crm-fields':      { title: 'CRM Fields',            subtitle: 'Customise your CRM data structure' },
  'api-center':      { title: 'API Center',            subtitle: 'Access GrowEasy APIs and webhooks' },
};

const PAGE_LABELS: Record<string, string> = {
  dashboard:          'Dashboard',
  'generate-leads':   'Generate Leads',
  'engage-leads':     'Engage Leads',
  'team-members':     'Team Members',
  'ad-accounts':      'Ad Accounts',
  'whatsapp-account': 'WhatsApp Account',
  'tele-calling':     'Tele Calling',
  'crm-fields':       'CRM Fields',
  'api-center':       'API Center',
};

// ── Coming Soon stub ──────────────────────────────────────────
function ComingSoon({ view }: { view: ViewId }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', height: '60vh', gap: 16,
    }}>
      <div style={{ fontSize: 52 }}>🚧</div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-slate-800)' }}>
        {PAGE_LABELS[view] ?? String(view)}
      </h2>
      <p style={{ fontSize: 14, color: 'var(--text-slate-500)', textAlign: 'center', maxWidth: 360 }}>
        This section is part of the full GrowEasy CRM and is not included in this assignment demo.
      </p>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────
export default function ImporterPage() {
  const csvStep = useAppSelector((s) => s.csv.step);

  const [currentView, setCurrentView]       = useState<ViewId>('lead-sources');
  const [showCsvModal, setShowCsvModal]     = useState(false);

  // When import finishes, close modal and navigate to Manage Leads
  useEffect(() => {
    if (csvStep === 'done') {
      const timer = setTimeout(() => {
        setShowCsvModal(false);
        setCurrentView('manage-leads');
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [csvStep]);

  const handleNavigate = (view: ViewId) => {
    // Navigating away from lead-sources while modal is open — close modal
    if (view !== 'lead-sources') setShowCsvModal(false);
    setCurrentView(view);
  };

  const handleNavigateToUpload = () => {
    setCurrentView('lead-sources');
  };

  const topbar = TOPBAR[currentView] ?? { title: String(currentView), subtitle: '' };

  // ── Render main content area ──────────────────────────────────
  const renderMain = () => {
    // Lead Sources — shows the channel grid background + CSV modal overlay
    if (currentView === 'lead-sources') {
      return (
        <>
          {/* While AI is processing, show an inline progress screen */}
          {csvStep === 'importing' ? (
            <div className="card slide-up">
              <div style={{ marginBottom: 20 }}>
                <h3 className="card-title">AI Extracting CRM Fields</h3>
                <p className="card-subtitle">Processing your leads in batches — please wait…</p>
              </div>
              <ImportingStep />
            </div>
          ) : (
            <LeadSourcesView onOpenCSVImport={() => setShowCsvModal(true)} />
          )}

          {/* CSV Import Modal — overlays on top of the Lead Sources page */}
          {showCsvModal && csvStep !== 'importing' && (
            <CSVImportModal onClose={() => setShowCsvModal(false)} />
          )}
        </>
      );
    }

    // Manage Leads — shows the results table
    if (currentView === 'manage-leads') {
      return (
        <div className="slide-up">
          <div className="leads-header-block">
            <h1 className="leads-header-title">{topbar.title}</h1>
            <p className="leads-header-subtitle">{topbar.subtitle}</p>
          </div>
          <ResultStep onNavigateToUpload={handleNavigateToUpload} />
        </div>
      );
    }

    // All other pages — Coming Soon
    return <ComingSoon view={currentView} />;
  };

  return (
    <div className="app-shell">
      <Sidebar currentView={currentView} onNavigate={handleNavigate} />
      <main className="main-content">
        {/* Topbar */}
        <header className="topbar">
          <div>
            <h2 className="topbar-title">{topbar.title}</h2>
            <p className="topbar-subtitle">{topbar.subtitle}</p>
          </div>
        </header>
        <div className="page-container">
          {renderMain()}
        </div>
      </main>
    </div>
  );
}
