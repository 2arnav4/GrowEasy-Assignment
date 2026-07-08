// store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import csvReducer from './csvSlice';
import importReducer from './importSlice';
import toastReducer from './toastSlice';

export const store = configureStore({
  reducer: {
    csv: csvReducer,
    import: importReducer,
    toast: toastReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
