'use client';
import React, { useEffect } from 'react';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { removeToast } from '@/store/toastSlice';

function ToastItem({ id, message, type, duration }: { id: string; message: string; type: string; duration?: number }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch(removeToast(id));
    }, duration || 4000);
    return () => clearTimeout(timer);
  }, [id, duration, dispatch]);

  const getIcon = () => {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      default: return 'ℹ️';
    }
  };

  return (
    <div className={`toast-item ${type}`} onClick={() => dispatch(removeToast(id))}>
      <span className="toast-icon">{getIcon()}</span>
      <div className="toast-content">{message}</div>
      <button className="toast-close">&times;</button>
    </div>
  );
}

export default function ToastContainer() {
  const toasts = useAppSelector((s) => s.toast.toasts);

  return (
    <div className="toast-container" id="toast-root">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          id={toast.id}
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
        />
      ))}
    </div>
  );
}
