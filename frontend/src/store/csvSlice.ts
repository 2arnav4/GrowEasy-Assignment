// store/csvSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface CSVState {
  fileName: string;
  fileSize: number;
  totalRows: number;
  headers: string[];
  previewRows: Record<string, string>[];
  allRows: Record<string, string>[];
  step: 'idle' | 'uploaded' | 'confirming' | 'importing' | 'done';
  error: string | null;
}

const initialState: CSVState = {
  fileName: '',
  fileSize: 0,
  totalRows: 0,
  headers: [],
  previewRows: [],
  allRows: [],
  step: 'idle',
  error: null,
};

const csvSlice = createSlice({
  name: 'csv',
  initialState,
  reducers: {
    setUploading(state) {
      state.step = 'uploading' as CSVState['step'];
      state.error = null;
    },
    setUploadSuccess(
      state,
      action: PayloadAction<{
        fileName: string;
        fileSize: number;
        totalRows: number;
        headers: string[];
        previewRows: Record<string, string>[];
        allRows: Record<string, string>[];
      }>
    ) {
      const { fileName, fileSize, totalRows, headers, previewRows, allRows } = action.payload;
      state.fileName = fileName;
      state.fileSize = fileSize;
      state.totalRows = totalRows;
      state.headers = headers;
      state.previewRows = previewRows;
      state.allRows = allRows;
      state.step = 'uploaded';
      state.error = null;
    },
    setUploadError(state, action: PayloadAction<string>) {
      state.error = action.payload;
      state.step = 'idle';
    },
    setImporting(state) {
      state.step = 'importing';
    },
    setDone(state) {
      state.step = 'done';
    },
    resetCSV() {
      return initialState;
    },
  },
});

export const { setUploading, setUploadSuccess, setUploadError, setImporting, setDone, resetCSV } =
  csvSlice.actions;
export default csvSlice.reducer;
