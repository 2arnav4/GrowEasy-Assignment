'use client';
import React, { useCallback, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setUploadSuccess, setUploadError, setUploading } from '@/store/csvSlice';
import { resetImport } from '@/store/importSlice';
import { uploadCSV } from '@/lib/api';

export default function UploadStep() {
  const dispatch = useAppDispatch();
  const { error, step } = useAppSelector((s) => s.csv);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isUploading = step === 'uploading';

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.endsWith('.csv')) {
        dispatch(setUploadError('Please upload a valid .csv file'));
        return;
      }
      dispatch(setUploading());
      dispatch(resetImport());
      try {
        const data = await uploadCSV(file);
        dispatch(setUploadSuccess(data));
      } catch (err: unknown) {
        dispatch(
          setUploadError(err instanceof Error ? err.message : 'Upload failed. Please try again.')
        );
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
      {/* Dropzone */}
      <div
        id="csv-drop-zone"
        className={`dotted-dropzone${isDragOver ? ' drag-over' : ''}`}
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

        <div className="dropzone-icon-box">
          {isUploading ? (
            <span className="spin" style={{ display: 'inline-block', width: 20, height: 20, border: '3px solid #e2e8f0', borderTopColor: 'var(--brand-orange)', borderRadius: '50%' }}></span>
          ) : (
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          )}
        </div>

        <h4 className="dropzone-title">
          {isUploading ? 'Uploading your file...' : 'Drop your CSV file here'}
        </h4>
        <p className="dropzone-subtext">
          {isUploading ? (
            'Please wait while we parse your CSV content'
          ) : (
            <>or <span className="dropzone-link">click to browse</span></>
          )}
        </p>

        {!isUploading && (
          <>
            <div className="dropzone-badge">
              Supported: CSV files only
            </div>
            <p className="dropzone-hint">
              Required: name, email, mobile number — any column names work (AI will map them)
            </p>
          </>
        )}
      </div>

      {/* Error alert */}
      {error && (
        <div className="alert alert-error" style={{ marginBottom: 20 }}>
          <svg style={{ width: 16, height: 16, flexShrink: 0, color: '#dc2626' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
          <span>{error}</span>
        </div>
      )}

      {/* Notice info card */}
      <div className="callout-box">
        <svg className="callout-icon" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" clipRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" />
        </svg>
        <p className="callout-text">
          <span className="callout-bold">No fixed column names needed.</span> Upload any CSV — Facebook leads, Google Ads exports, real estate sheets, marketing reports — our AI will intelligently map fields to GrowEasy CRM format.
        </p>
      </div>
    </div>
  );
}
