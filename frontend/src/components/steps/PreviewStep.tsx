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
  const { fileName, fileSize, headers, previewRows, allRows } = useAppSelector(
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

  const handleCancel = () => {
    dispatch(resetCSV());
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-container animate-in fade-in zoom-in duration-300" data-purpose="csv-import-modal">
        {/* Modal Header */}
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-slate-800)' }}>
              Import Leads via CSV
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-slate-500)', marginTop: 4 }}>
              Upload a CSV file to bulk import leads into your system.
            </p>
          </div>
          <button className="modal-close-btn" onClick={handleCancel}>
            <svg style={{ width: 24, height: 24 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Content */}
        <div className="modal-content">
          {/* File Card */}
          <div className="file-preview-card" data-purpose="file-card">
            <div className="file-preview-left">
              <div className="file-icon-box">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 2V8H20" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 13H16M8 17H16" />
                </svg>
              </div>
              <div>
                <p className="file-preview-name">{fileName}</p>
                <p className="file-preview-size">{formatFileSize(fileSize)}</p>
              </div>
            </div>
            <button className="modal-close-btn" style={{ padding: 4 }} onClick={handleCancel}>
              <svg style={{ width: 20, height: 20 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Table Data Preview */}
          <div className="modal-table-scroll">
            <table className="modal-table">
              <thead>
                <tr style={{ color: 'var(--text-slate-700)', borderBottom: '1px solid #f1f5f9' }}>
                  {headers.slice(0, 5).map((h) => (
                    <th key={h} style={{ textTransform: 'capitalize', fontSize: 11, fontWeight: 700, padding: 12 }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                    {headers.slice(0, 5).map((h) => (
                      <td key={h} style={{ fontSize: 11, color: 'var(--text-slate-600)', padding: 12 }}>
                        {row[h] || <span style={{ color: 'var(--text-slate-300)' }}>-</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="modal-actions">
          <button className="modal-btn-cancel" onClick={handleCancel}>
            Cancel
          </button>
          <button className="modal-btn-confirm" onClick={handleConfirmImport}>
            Upload File
          </button>
        </div>
      </div>
    </div>
  );
}
