"use client";
import React, { useCallback, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setUploading,
  setUploadSuccess,
  setUploadError,
  resetCSV,
  setImporting,
  setDone,
} from "@/store/csvSlice";
import {
  resetImport,
  startImport,
  updateProgress,
  finishImport,
  setImportError,
} from "@/store/importSlice";
import { addToast } from "@/store/toastSlice";
import { uploadCSV, streamImport } from "@/lib/api";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

/** Downloads a pre-built sample CSV so users know what format to use */
function downloadSampleCSV() {
  const sample = [
    "created_at,name,email,country_code,mobile_without_country_code,company,city,state,country,lead_owner,crm_status,crm_note,data_source",
    "2026-05-13 14:20:48,John Doe,john.doe@example.com,+91,9876543210,LeadFlow,Mumbai,Maharashtra,India,test@leadflow.ai,GOOD_LEAD_FOLLOW_UP,Client asked to reschedule demo,,",
    "2026-05-13 14:25:30,Sarah Johnson,sarah.johnson@example.com,+91,9876543211,Tech Solutions,Bangalore,Karnataka,India,test@leadflow.ai,DID_NOT_CONNECT,Person was busy,,",
    "2026-05-13 14:30:15,Rajesh Patel,rajesh.patel@example.com,+91,9876543212,Startup Inc,Delhi,Delhi,India,test@leadflow.ai,BAD_LEAD,Not interested,,",
    "2026-05-13 14:35:22,Priya Singh,priya.singh@example.com,+91,9876543213,Enterprise Corp,Pune,Maharashtra,India,test@leadflow.ai,SALE_DONE,Deal closed onboarding in progress,,",
  ].join("\n");
  const blob = new Blob([sample], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "leadflow_sample_leads.csv";
  a.click();
  URL.revokeObjectURL(url);
}

interface CSVImportModalProps {
  onClose: () => void;
}

export default function CSVImportModal({ onClose }: CSVImportModalProps) {
  const dispatch = useAppDispatch();
  const { step, fileName, fileSize, headers, previewRows, allRows, error } =
    useAppSelector((s) => s.csv);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isUploading = step === "uploading";
  const isImporting = step === "importing";
  const hasFile = step === "uploaded";

  const handleClose = () => {
    dispatch(resetCSV());
    dispatch(resetImport());
    onClose();
  };

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.endsWith(".csv")) {
        const errorMsg = "Please upload a valid .csv file";
        dispatch(setUploadError(errorMsg));
        dispatch(
          addToast({
            message: errorMsg,
            type: "error",
          }),
        );
        return;
      }
      dispatch(setUploading());
      dispatch(resetImport());
      try {
        const data = await uploadCSV(file);
        dispatch(setUploadSuccess(data));
        dispatch(
          addToast({
            message: `Successfully parsed "${file.name}"! Ready for import.`,
            type: "success",
          }),
        );
      } catch (err: unknown) {
        const errorMsg =
          err instanceof Error
            ? err.message
            : "Upload failed. Please try again.";
        dispatch(setUploadError(errorMsg));
        dispatch(
          addToast({
            message: errorMsg,
            type: "error",
          }),
        );
      }
    },
    [dispatch],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleConfirmImport = () => {
    dispatch(setImporting());
    dispatch(startImport());
    dispatch(
      addToast({
        message: "AI Import started. Processing batches...",
        type: "info",
      }),
    );
    streamImport(
      headers,
      allRows,
      (progressEvent) => dispatch(updateProgress(progressEvent)),
      (completeData) => {
        dispatch(finishImport(completeData));
        dispatch(setDone());
        dispatch(
          addToast({
            message: `Successfully imported ${completeData.totalImported} leads! (${completeData.totalSkipped} skipped)`,
            type: "success",
            duration: 6000,
          }),
        );
        onClose(); // close modal — page.tsx auto-navigates to Manage Leads via useEffect
      },
      (errMsg) => {
        dispatch(setImportError(errMsg));
        dispatch(
          addToast({
            message: `Import failed: ${errMsg}`,
            type: "error",
            duration: 8000,
          }),
        );
      },
    );
  };

  // While importing, show a processing screen inside the modal
  const renderImporting = () => {
    return (
      <div
        style={{
          padding: "24px 32px 32px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 20,
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            style={{ width: 36, height: 36, color: "var(--brand-orange)" }}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
              d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
            />
          </svg>
        </div>
        <div style={{ textAlign: "center" }}>
          <p
            style={{
              fontWeight: 700,
              fontSize: 16,
              color: "var(--text-slate-800)",
              marginBottom: 4,
            }}
          >
            AI is processing your leads…
          </p>
          <p style={{ fontSize: 13, color: "var(--text-slate-500)" }}>
            This may take a moment. Do not close this window.
          </p>
        </div>
        <div style={{ width: "100%" }}>
          <div className="progress-bar-wrap">
            <div className="progress-bar-fill progress-bar-animate" />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-container" data-purpose="csv-import-modal">
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: "var(--text-slate-800)",
              }}
            >
              Import Leads via CSV
            </h2>
            <p
              style={{
                fontSize: 13,
                color: "var(--text-slate-500)",
                marginTop: 4,
              }}
            >
              Upload a CSV file to bulk import leads into your system.
            </p>
          </div>
          <button
            className="modal-close-btn"
            onClick={handleClose}
            id="modal-close"
          >
            <svg
              style={{ width: 24, height: 24 }}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Body */}
        {isImporting ? (
          renderImporting()
        ) : (
          <div className="modal-content">
            {/* ── STATE 1: No file selected ── */}
            {!hasFile && (
              <>
                {/* Drop Zone */}
                <div
                  id="csv-drop-zone"
                  className={`modal-dropzone${isDragOver ? " drag-over" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={onDrop}
                  onClick={() => !isUploading && fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    id="csv-file-input"
                    type="file"
                    accept=".csv"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFile(f);
                      e.target.value = "";
                    }}
                  />

                  {/* Upload icon */}
                  <div className="modal-dropzone-icon">
                    {isUploading ? (
                      <span
                        className="spin"
                        style={{
                          display: "inline-block",
                          width: 24,
                          height: 24,
                          border: "3px solid #e2e8f0",
                          borderTopColor: "var(--brand-orange)",
                          borderRadius: "50%",
                        }}
                      ></span>
                    ) : (
                      <svg
                        style={{
                          width: 28,
                          height: 28,
                          color: "var(--text-slate-400)",
                        }}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                        />
                      </svg>
                    )}
                  </div>

                  <h4 className="modal-dropzone-title">
                    {isUploading ? "Uploading…" : "Drop your CSV file here"}
                  </h4>
                  <p className="modal-dropzone-sub">
                    {isUploading ? (
                      "Parsing your CSV…"
                    ) : (
                      <>
                        <span style={{ color: "var(--text-slate-600)" }}>
                          or{" "}
                        </span>
                        <span style={{ color: "var(--text-slate-600)" }}>
                          click to browse files
                        </span>
                      </>
                    )}
                  </p>

                  {!isUploading && (
                    <>
                      <div className="modal-dropzone-badge">
                        <svg
                          style={{
                            width: 13,
                            height: 13,
                            color: "#64748b",
                            marginRight: 4,
                            flexShrink: 0,
                          }}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        Supported file: .csv (max 10MB)
                      </div>
                      <p className="modal-dropzone-hint">
                        No fixed headers required. Upload any CSV with lead
                        data; AI maps the columns into LeadFlow CRM fields.
                      </p>
                    </>
                  )}
                </div>

                {/* Error */}
                {error && (
                  <div
                    className="alert alert-error"
                    style={{ marginBottom: 16 }}
                  >
                    <svg
                      style={{
                        width: 16,
                        height: 16,
                        flexShrink: 0,
                        color: "#dc2626",
                      }}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"
                      />
                    </svg>
                    <span>{error}</span>
                  </div>
                )}

                {/* Download sample */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    paddingBottom: 8,
                  }}
                >
                  <button
                    className="sample-csv-btn"
                    onClick={downloadSampleCSV}
                    id="download-sample-csv"
                  >
                    <svg
                      style={{ width: 14, height: 14 }}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    Download Sample CSV Template
                  </button>
                </div>
              </>
            )}

            {/* ── STATE 2: File selected — show preview table ── */}
            {hasFile && (
              <>
                {/* File card */}
                <div className="file-preview-card" data-purpose="file-card">
                  <div className="file-preview-left">
                    <div className="file-icon-box">
                      <svg
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M14 2v6h6M8 13h8M8 17h8"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="file-preview-name">{fileName}</p>
                      <p className="file-preview-size">
                        {formatFileSize(fileSize)}
                      </p>
                    </div>
                  </div>
                  <button
                    className="modal-close-btn"
                    style={{ padding: 4 }}
                    onClick={handleClose}
                  >
                    <svg
                      style={{ width: 20, height: 20 }}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                {/* Preview table */}
                <div className="modal-table-scroll">
                  <table className="modal-table">
                    <thead>
                      <tr>
                        {headers.map((h) => (
                          <th key={h}>{h.toUpperCase()}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, idx) => (
                        <tr key={idx}>
                          {headers.map((h) => (
                            <td key={h}>
                              {row[h] || (
                                <span
                                  style={{ color: "var(--text-slate-300)" }}
                                >
                                  -
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* Footer actions */}
        {!isImporting && (
          <div className="modal-actions">
            <button
              className="modal-btn-cancel"
              id="modal-cancel-btn"
              onClick={handleClose}
            >
              Cancel
            </button>
            <button
              className="modal-btn-confirm"
              id="modal-upload-btn"
              onClick={hasFile ? handleConfirmImport : undefined}
              style={{
                opacity: hasFile ? 1 : 0.55,
                cursor: hasFile ? "pointer" : "not-allowed",
              }}
              disabled={!hasFile}
            >
              {hasFile ? "Confirm Import" : "Select CSV First"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
