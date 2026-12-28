import React from 'react';
import { APP_VERSION, isDevChannel } from '../utils/version.js';

export default function Topbar({
  familiares,
  responsable,
  onChangeResponsable,
  isConnected,
  onSyncNow,
  onOpenSettings,
  pendingCount,
  isSyncing,
  isPaused,
  onRetryQueue,
  onOpenChat,
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <img src="/assets/logo-malva.png" alt="Logo MALVA" className="brand-logo" />
        <div className="brand-text">
          <h1>
            MALVA{' '}
            {isDevChannel && (
              <span
                className="badge badge-warn"
                style={{ fontSize: '0.62rem', verticalAlign: 'middle', letterSpacing: '0.04em' }}
                title={`Versión de desarrollo v${APP_VERSION}`}
              >
                DEV v{APP_VERSION}
              </span>
            )}
          </h1>
          <p className="brand-tagline">Finanzas</p>
        </div>
      </div>

      <div className="topbar-controls">
        {(pendingCount > 0 || isSyncing) && (
          <div className={`sync-status-pill ${isPaused ? 'error' : ''}`} role="status">
            <span>
              {isPaused
                ? `⚠️ ${pendingCount} pendiente(s)`
                : isSyncing
                  ? `↻ Guardando (${pendingCount || 1})...`
                  : `⏳ ${pendingCount} en cola`}
            </span>
            {isPaused && (
              <button type="button" className="sync-retry-btn" onClick={onRetryQueue}>
                Reintentar
              </button>
            )}
          </div>
        )}

        {onOpenChat && (
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={onOpenChat}
            title="Volver al chat rápido"
          >
            💬 Modo chat
          </button>
        )}

        <div className="device-user-pill" title="Guardado en este dispositivo">
          <span className="pill-label">Usuario:</span>
          <select
            id="globalResponsable"
            aria-label="Responsable"
            value={responsable}
            onChange={(e) => onChangeResponsable(e.target.value)}
          >
            {familiares.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn-outline btn-sm"
          onClick={onSyncNow}
          title="Sincronizar"
          aria-label="Sincronizar"
        >
          ↻
        </button>

        <button
          type="button"
          className="btn-secondary btn-icon-pill"
          onClick={onOpenSettings}
          aria-label="Configuración"
          title={isConnected ? 'Configuración (Conectado)' : 'Configuración (Modo Local)'}
        >
          <span className={`status-dot ${isConnected ? 'connected' : ''}`} />
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>
    </header>
  );
}
