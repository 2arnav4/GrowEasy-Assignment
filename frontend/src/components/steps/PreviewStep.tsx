'use client';
import React from 'react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { resetCSV, setImporting, setDone } from '@/store/csvSlice';
import { startImport, updateProgress, finishImport, setImportError } from '@/store/importSlice';
import { streamImport } from '@/lib/api';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export default function PreviewStep() {
  const dispatch = useAppDispatch();
  const { fileName, fileSize, totalRows, headers, previewRows, allRows } = useAppSelector(
    (s) => s.csv
  );

  const handleConfirmImport = () => {
    dispatch(setImporting());
    dispatch(startImport());

    streamImport(
      headers,
      allRows,
      (progressEvent) => dispatch(updateProgress(progressEvent)),
      (completeData) => {
        dispatch(finishImport(completeData));
        dispatch(setDone());
      },
      (errMsg) => dispatch(setImportError(errMsg))
    );
  };

  return (
    <div className="slide-up">
      {/* File info bar */}
      <div className="file-bar">
        <div className="file-bar-icon">📄</div>
        <div className="file-bar-info">
          <div className="file-bar-name">{fileName}</div>
          <div className="file-bar-meta">
            {formatFileSize(fileSize)} · {totalRows.toLocaleString()} rows ·{' '}
            {headers.length} columns
          </div>
        </div>
        <button
          id="change-file-btn"
          className="btn btn-secondary btn-sm"
          onClick={() => dispatch(resetCSV())}
        >
          ✕ Change File
        </button>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 48 }}>#</th>
                {headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row, idx) => (
                <tr key={idx}>
                  <td className="muted">{idx + 1}</td>
                  {headers.map((h) => (
                    <td key={h} title={row[h] || ''}>
                      {row[h] || <span className="muted">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalRows > 20 && (
          <div
            style={{
              padding: '10px 16px',
              background: '#F8F9FC',
              borderTop: '1px solid var(--card-border)',
              fontSize: 12,
              color: 'var(--text-secondary)',
              textAlign: 'center',
            }}
          >
            Showing 20 of {totalRows.toLocaleString()} rows — all rows will be imported
          </div>
        )}
      </div>

      {/* Confirm bar */}
      <div
        style={{
          marginTop: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px',
          background: 'var(--card-bg)',
          border: '1px solid var(--card-border)',
          borderRadius: 'var(--radius-md)',
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Ready to import?</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
            AI will map all {totalRows} leads to GrowEasy CRM format
          </div>
        </div>
        <button
          id="confirm-import-btn"
          className="btn btn-primary btn-lg"
          onClick={handleConfirmImport}
        >
          🚀 Confirm Import
        </button>
      </div>
    </div>
  );
}
