'use client';
import React, { useCallback, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setUploadSuccess, setUploadError } from '@/store/csvSlice';
import { resetImport } from '@/store/importSlice';
import { uploadCSV } from '@/lib/api';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export default function UploadStep() {
  const dispatch = useAppDispatch();
  const { error } = useAppSelector((s) => s.csv);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.endsWith('.csv')) {
        dispatch(setUploadError('Please upload a valid .csv file'));
        return;
      }
      setIsUploading(true);
      dispatch(resetImport());
      try {
        const data = await uploadCSV(file);
        dispatch(setUploadSuccess(data));
      } catch (err: unknown) {
        dispatch(
          setUploadError(err instanceof Error ? err.message : 'Upload failed. Please try again.')
        );
      } finally {
        setIsUploading(false);
      }
    },
    [dispatch]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <div className="slide-up">
      <div
        id="csv-drop-zone"
        className={`drop-zone${isDragOver ? ' drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={onDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          style={{ display: 'none' }}
          id="csv-file-input"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = '';
          }}
        />

        <div className="drop-zone-icon">
          {isUploading ? (
            <span className="spin" style={{ fontSize: 26 }}>⏳</span>
          ) : (
            '⬆️'
          )}
        </div>

        <div className="drop-zone-title">
          {isUploading ? 'Uploading your file...' : 'Drop your CSV file here'}
        </div>
        <div className="drop-zone-sub">
          {isUploading ? (
            'Please wait while we parse your CSV'
          ) : (
            <>or <span className="drop-zone-accent">click to browse</span></>
          )}
        </div>

        {!isUploading && (
          <>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 14px',
                background: '#F0F1F5',
                borderRadius: 99,
                fontSize: 12,
                color: 'var(--text-secondary)',
                fontWeight: 600,
              }}
            >
              <span>📋</span> Supported: CSV files only
            </div>
            <div className="drop-zone-note">
              Required: name, email, mobile number — any column names work (AI will map them)
            </div>
          </>
        )}
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginTop: 12 }}>
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      <div
        style={{
          marginTop: 20,
          padding: '14px 18px',
          background: 'rgba(99,102,241,0.05)',
          border: '1px solid rgba(99,102,241,0.15)',
          borderRadius: 'var(--radius-md)',
          fontSize: 13,
          color: '#4338CA',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
        }}
      >
        <span style={{ fontSize: 16 }}>💡</span>
        <div>
          <strong>No fixed column names needed.</strong> Upload any CSV — Facebook leads, Google
          Ads exports, real estate sheets, marketing reports — our AI will intelligently map fields
          to GrowEasy CRM format.
        </div>
      </div>
    </div>
  );
}
