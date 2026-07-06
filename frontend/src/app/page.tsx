'use client';
import React, { useEffect, useState } from 'react';
import Sidebar from '@/components/ui/Sidebar';
import UploadStep from '@/components/steps/UploadStep';
import PreviewStep from '@/components/steps/PreviewStep';
import ImportingStep from '@/components/steps/ImportingStep';
import ResultStep from '@/components/steps/ResultStep';
import { useAppSelector } from '@/store/hooks';

type StepKey = 'upload' | 'preview' | 'importing' | 'done';

const STEPS: { key: StepKey; label: string }[] = [
  { key: 'upload', label: 'Upload CSV' },
  { key: 'preview', label: 'Preview Data' },
  { key: 'importing', label: 'AI Processing' },
  { key: 'done', label: 'Results' },
];

function getStepIndex(step: string): number {
  switch (step) {
    case 'idle': return 0;
    case 'uploaded': return 1;
    case 'importing': return 2;
    case 'done': return 3;
    default: return 0;
  }
}

function Stepper({ activeIndex }: { activeIndex: number }) {
  return (
    <div className="stepper">
      {STEPS.map((step, idx) => {
        const isDone = idx < activeIndex;
        const isActive = idx === activeIndex;
        return (
          <React.Fragment key={step.key}>
            <div className="step-item">
              <div className={`step-circle${isActive ? ' active' : isDone ? ' done' : ''}`}>
                {isDone ? '✓' : idx + 1}
              </div>
              <span className={`step-label${isActive ? ' active' : isDone ? ' done' : ''}`}>
                {step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div className={`step-connector${isDone ? ' done' : ''}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function ImporterPage() {
  const csvStep = useAppSelector((s) => s.csv.step);
  const isImporting = useAppSelector((s) => s.import.isProcessing);
  const importProgress = useAppSelector((s) => s.import.progress);
  const [apiMode, setApiMode] = useState<'gemini-ai' | 'demo' | null>(null);

  const activeIndex = getStepIndex(csvStep);

  useEffect(() => {
    fetch('http://localhost:8000/api/health')
      .then((r) => r.json())
      .then((d) => setApiMode(d.mode))
      .catch(() => setApiMode('demo'));
  }, []);

  const renderStep = () => {
    switch (csvStep) {
      case 'idle': return <UploadStep />;
      case 'uploaded': return <PreviewStep />;
      case 'importing': return <ImportingStep />;
      case 'done': return <ResultStep />;
      default: return <UploadStep />;
    }
  };

  const STEP_DESCRIPTIONS: Record<string, { title: string; subtitle: string }> = {
    idle: {
      title: 'Import Leads via CSV',
      subtitle: 'Upload a CSV file to bulk import leads into GrowEasy CRM',
    },
    uploaded: {
      title: 'Preview Your Data',
      subtitle: 'Review the uploaded data before starting AI extraction',
    },
    importing: {
      title: 'AI Extracting CRM Fields',
      subtitle: `Processing leads — ${importProgress}% complete`,
    },
    done: {
      title: 'Import Complete!',
      subtitle: 'Your leads have been extracted and mapped to GrowEasy CRM format',
    },
  };

  const desc = STEP_DESCRIPTIONS[csvStep] || STEP_DESCRIPTIONS.idle;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-content">
        {/* Top bar */}
        <header className="topbar">
          <div>
            <div className="topbar-title">Lead Sources</div>
            <div className="topbar-subtitle">Connect, manage and source all your leads from one dashboard</div>
          </div>
          <div className="topbar-right">
            {apiMode && (
              <div className={`mode-badge ${apiMode === 'gemini-ai' ? 'ai' : 'demo'}`}>
                <div className="mode-badge-dot" />
                {apiMode === 'gemini-ai' ? '🤖 Gemini AI Active' : '🔧 Demo Mode'}
              </div>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="page-content">
          {/* Stepper */}
          <Stepper activeIndex={activeIndex} />

          {/* Card */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">{desc.title}</div>
                <div className="card-subtitle">{desc.subtitle}</div>
              </div>
              {csvStep === 'done' && (
                <span
                  style={{
                    padding: '4px 12px',
                    background: 'var(--status-good-bg)',
                    color: 'var(--status-good)',
                    borderRadius: 99,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  ✓ Success
                </span>
              )}
            </div>
            <div className="card-body">{renderStep()}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
