import React from 'react';

export default function ToastContainer({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div id="toastContainer" className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          {t.msg}
        </div>
      ))}
    </div>
  );
}
