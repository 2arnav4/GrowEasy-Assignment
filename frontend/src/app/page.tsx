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
    case 'uploading': return 0;
    case 'uploaded': return 1;
    case 'importing': return 2;
    case 'done': return 3;
    default: return 0;
  }
}

function Stepper({ activeIndex }: { activeIndex: number }) {
  return (
    <div className="stepper" data-purpose="multi-step-tracker">
      {/* Background horizontal connector line */}
      <div className="stepper-bg-line" />
      
      {STEPS.map((step, idx) => {
        const isDone = idx < activeIndex;
        const isActive = idx === activeIndex;
        
        let stepClass = '';
        if (isActive) stepClass = ' active';
        else if (isDone) stepClass = ' done';

        return (
          <div key={step.key} className={`step-item${stepClass}`}>
            <div className="step-circle">
              <span className="step-circle-text">
                {isDone ? '✓' : idx + 1}
              </span>
            </div>
            <span className="step-label">
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function ImporterPage() {
  const csvStep = useAppSelector((s) => s.csv.step);
  const [apiMode, setApiMode] = useState<'gemini-ai' | 'demo' | null>(null);

  const activeIndex = getStepIndex(csvStep);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setApiMode(d.mode))
      .catch(() => setApiMode('demo'));
  }, []);

  const renderStep = () => {
    switch (csvStep) {
      case 'idle':
      case 'uploading':
        return <UploadStep />;
      case 'uploaded':
        return <PreviewStep />;
      case 'importing':
        return <ImportingStep />;
      case 'done':
        return <ResultStep />;
      default:
        return <UploadStep />;
    }
  };

  const STEP_DESCRIPTIONS: Record<string, { title: string; subtitle: string }> = {
    idle: {
      title: 'Import Leads via CSV',
      subtitle: 'Upload a CSV file to bulk import leads into GrowEasy CRM',
    },
    uploading: {
      title: 'Import Leads via CSV',
      subtitle: 'Upload a CSV file to bulk import leads into GrowEasy CRM',
    },
    uploaded: {
      title: 'Import Leads via CSV',
      subtitle: 'Upload a CSV file to bulk import leads into GrowEasy CRM',
    },
    importing: {
      title: 'AI Extracting CRM Fields',
      subtitle: 'Processing leads chunk-by-chunk using LLM rules',
    },
    done: {
      title: 'Manage Your Leads',
      subtitle: 'Monitor lead status, assign tasks, and close deals faster.',
    },
  };

  const desc = STEP_DESCRIPTIONS[csvStep] || STEP_DESCRIPTIONS.idle;

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">
        {/* Top Header */}
        <header className="topbar">
          <div>
            <h2 className="topbar-title">Lead Sources</h2>
            <p className="topbar-subtitle">Connect, manage and source all your leads from one dashboard</p>
          </div>
          <div className="flex items-center">
            {apiMode && (
              <div className={`mode-badge ${apiMode === 'gemini-ai' ? 'ai' : 'demo'}`}>
                <span className="mode-badge-dot" />
                <span className="mode-badge-text">
                  {apiMode === 'gemini-ai' ? '🤖 Gemini AI Active' : '🔧 Demo Mode'}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Dashboard Content Wrapper */}
        <div className="page-container">
          {/* Stepper */}
          <Stepper activeIndex={activeIndex} />

          {/* Stepper Wizard Card */}
          {csvStep !== 'done' ? (
            <div className="card" data-purpose="import-container">
              <div style={{ marginBottom: 32 }}>
                <h3 className="card-title">{desc.title}</h3>
                <p className="card-subtitle">{desc.subtitle}</p>
              </div>
              <div>{renderStep()}</div>
            </div>
          ) : (
            // Results Page Layout (Directly renders Lead Header and Table card)
            <div className="slide-up">
              <div className="leads-header-block">
                <h1 className="leads-header-title">{desc.title}</h1>
                <p className="leads-header-subtitle">{desc.subtitle}</p>
              </div>
              {renderStep()}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
