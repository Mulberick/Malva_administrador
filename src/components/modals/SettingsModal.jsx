import React, { useEffect, useState } from 'react';
import { APP_VERSION, VERSION_HISTORY } from '../../utils/version.js';
import {
  getCurrentPushSubscription,
  isPushSupported,
  subscribeDeviceForPush,
  unsubscribeDeviceFromPush,
} from '../../utils/push.js';

export default function SettingsModal({
  open,
  scriptUrl,
  pin,
  responsable,
  familiares,
  canInstallPwa,
  onInstallPwa,
  onClose,
  onSaveConnection,
  onUseLocalMode,
  onAddUser,
  onRemoveUser,
  onToast,
}) {
  const [urlInput, setUrlInput] = useState(scriptUrl || '');
  const [pinInput, setPinInput] = useState(pin || '');
  const [newUser, setNewUser] = useState('');
  const [busy, setBusy] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setUrlInput(scriptUrl || '');
      setPinInput(pin || '');
      setNewUser('');
      if (isPushSupported()) {
        getCurrentPushSubscription()
          .then((sub) => setPushSubscribed(Boolean(sub)))
          .catch(() => setPushSubscribed(false));
      }
    }
  }, [open, scriptUrl, pin]);

  if (!open) return null;

  const handleSave = async () => {
    setBusy(true);
    try {
      await onSaveConnection(urlInput.trim(), pinInput.trim());
    } finally {
      setBusy(false);
    }
  };

  const handleAddUser = () => {
    const clean = newUser.trim();
    if (!clean) return;
    onAddUser(clean);
    setNewUser('');
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settingsTitle"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="settingsTitle">⚙️ Configuración</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="settings-section">
            <h3>Conexión con Google Sheets</h3>
            <p className="muted">
              Conecta tu hoja compartida de Google o trabaja en <strong>Modo Local</strong> en este navegador.
            </p>

            <div className="field">
              <label htmlFor="inputScriptUrl">URL de la Web App de Google Apps Script</label>
              <input
                type="url"
                id="inputScriptUrl"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
              />
            </div>

            <div className="field">
              <label htmlFor="inputPin">PIN familiar (configurado en Code.gs)</label>
              <input
                type="password"
                id="inputPin"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Ingresa el PIN de acceso"
                autoComplete="current-password"
              />
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={handleSave}
              >
                {busy ? 'Probando...' : 'Guardar y probar conexión'}
              </button>
              <button type="button" className="btn-outline" onClick={onUseLocalMode}>
                Usar Modo Local
              </button>
            </div>
          </div>

          <hr className="settings-divider" />

          <div className="settings-section">
            <h3>Administración de usuarios</h3>
            <p className="muted">
              Agrega o quita integrantes de la familia para los registros y el dashboard.
            </p>

            <div className="user-add-row">
              <input
                type="text"
                value={newUser}
                onChange={(e) => setNewUser(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddUser();
                  }
                }}
                placeholder="Nombre del nuevo integrante..."
              />
              <button type="button" className="btn-primary btn-sm" onClick={handleAddUser}>
                ＋ Agregar
              </button>
            </div>

            <div className="users-admin-list">
              {familiares.map((u) => (
                <div key={u} className="user-chip">
                  <span>{u}</span>
                  {familiares.length > 1 && (
                    <button
                      type="button"
                      className="btn-icon"
                      aria-label={`Quitar ${u}`}
                      onClick={() => onRemoveUser(u)}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <hr className="settings-divider" />

          <div className="settings-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ marginBottom: 4 }}>Aplicación y versión</h3>
                <p className="muted" style={{ margin: 0 }}>
                  Versión actual: <strong>v{APP_VERSION}</strong>
                </p>
              </div>
              {canInstallPwa && (
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={onInstallPwa}
                >
                  📲 Instalar app
                </button>
              )}
            </div>
            {!canInstallPwa && (
              <p className="muted small-note" style={{ marginTop: 8 }}>
                Para instalarla: en Android/Chrome usa el menú ⋮ → <em>Instalar app</em>; en iPhone/iPad usa <em>Compartir → Agregar a pantalla de inicio</em>.
              </p>
            )}
            <details className="setup-guide" style={{ marginTop: 10 }}>
              <summary>Ver novedades de la versión v{APP_VERSION}</summary>
              <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                {VERSION_HISTORY.map((entry) => (
                  <li key={entry.version} style={{ marginBottom: 4 }}>
                    <strong>v{entry.version}</strong> ({entry.date}): {entry.notes}
                  </li>
                ))}
              </ul>
            </details>
          </div>

          <hr className="settings-divider" />

          <div className="settings-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ marginBottom: 4 }}>Notificaciones de pedidos</h3>
                <p className="muted" style={{ margin: 0 }}>
                  {pushSubscribed
                    ? '✅ Activadas en este dispositivo.'
                    : 'Recibe aviso en tu celular cuando se registre un pedido nuevo.'}
                </p>
              </div>
              {isPushSupported() && (
                <button
                  type="button"
                  className={pushSubscribed ? 'btn-outline btn-sm' : 'btn-primary btn-sm'}
                  disabled={pushBusy}
                  onClick={async () => {
                    setPushBusy(true);
                    try {
                      if (pushSubscribed) {
                        await unsubscribeDeviceFromPush({ scriptUrl, pin });
                        setPushSubscribed(false);
                        onToast?.('Notificaciones desactivadas.');
                      } else {
                        await subscribeDeviceForPush({ scriptUrl, pin, usuario: responsable });
                        setPushSubscribed(true);
                        onToast?.('Notificaciones activadas en este dispositivo.');
                      }
                    } catch (err) {
                      onToast?.(err.message || 'No se pudieron activar las notificaciones.');
                    } finally {
                      setPushBusy(false);
                    }
                  }}
                >
                  {pushBusy
                    ? 'Procesando...'
                    : pushSubscribed
                      ? '🔕 Desactivar'
                      : '🔔 Activar notificaciones'}
                </button>
              )}
            </div>
            {!isPushSupported() && (
              <p className="muted small-note" style={{ marginTop: 8 }}>
                En iPhone/iPad agrega primero la app a tu pantalla de inicio (<em>Compartir → Agregar a pantalla de inicio</em>) para habilitar avisos push.
              </p>
            )}
          </div>

          <details className="setup-guide">
            <summary>¿Cómo crear tu Google Sheet nueva en 4 pasos?</summary>
            <ol>
              <li>Crea una hoja nueva en sheets.new (por ejemplo: <em>Malva - Finanzas</em>).</li>
              <li>En el menú superior ve a <strong>Extensiones → Apps Script</strong>.</li>
              <li>Borra el código que aparece y pega el contenido del archivo <code>google-apps-script/Code.gs</code>. Guarda y ejecuta la función <code>setup</code> una vez.</li>
              <li>Haz clic en <strong>Implementar → Nueva implementación → Aplicación web</strong>, copia la URL generada y pégala arriba.</li>
            </ol>
          </details>
        </div>
      </div>
    </div>
  );
}
