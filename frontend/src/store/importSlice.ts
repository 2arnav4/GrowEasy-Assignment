// store/importSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface CRMRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: string;
  crm_note: string;
  data_source: string;
  possession_time: string;
  description: string;
}

export interface SkippedRecord {
  original: Record<string, string>;
  reason: string;
}

export interface ProgressEvent {
  message: string;
  batch: number;
  totalBatches: number;
  percent: number;
}

export interface ImportState {
  isProcessing: boolean;
  progress: number;
  logs: string[];
  parsed: CRMRecord[];
  skipped: SkippedRecord[];
  totalImported: number;
  totalSkipped: number;
  mode: 'gemini-ai' | 'demo' | null;
  error: string | null;
}

const initialState: ImportState = {
  isProcessing: false,
  progress: 0,
  logs: [],
  parsed: [],
  skipped: [],
  totalImported: 0,
  totalSkipped: 0,
  mode: null,
  error: null,
};

const importSlice = createSlice({
  name: 'import',
  initialState,
  reducers: {
    startImport(state) {
      state.isProcessing = true;
      state.progress = 0;
      state.logs = [];
      state.parsed = [];
      state.skipped = [];
      state.totalImported = 0;
      state.totalSkipped = 0;
      state.error = null;
      state.mode = null;
    },
    updateProgress(state, action: PayloadAction<ProgressEvent>) {
      const { message, percent } = action.payload;
      state.progress = percent;
      state.logs.push(message);
    },
    finishImport(
      state,
      action: PayloadAction<{
        parsed: CRMRecord[];
        skipped: SkippedRecord[];
        totalImported: number;
        totalSkipped: number;
        mode: 'gemini-ai' | 'demo';
      }>
    ) {
      state.isProcessing = false;
      state.progress = 100;
      state.parsed = action.payload.parsed;
      state.skipped = action.payload.skipped;
      state.totalImported = action.payload.totalImported;
      state.totalSkipped = action.payload.totalSkipped;
      state.mode = action.payload.mode;
    },
    setImportError(state, action: PayloadAction<string>) {
      state.isProcessing = false;
      state.error = action.payload;
    },
    resetImport() {
      return initialState;
    },
  },
});

export const { startImport, updateProgress, finishImport, setImportError, resetImport } =
  importSlice.actions;
export default importSlice.reducer;
