// store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import csvReducer from './csvSlice';
import importReducer from './importSlice';

export const store = configureStore({
  reducer: {
    csv: csvReducer,
    import: importReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
