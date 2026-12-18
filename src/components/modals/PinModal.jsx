import React, { useState } from 'react';

export default function PinModal({ open, message, onSubmit }) {
  const [pin, setPin] = useState('');
  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!pin.trim()) return;
    onSubmit(pin.trim());
    setPin('');
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pinModalTitle">
      <div className="modal-card modal-card-sm">
        <div className="modal-header">
          <h2 id="pinModalTitle">🔒 Acceso familiar MALVA</h2>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <p className="muted">
            {message ||
              'Ingresa el PIN familiar para conectar con tu hoja de Google Sheets. Se guardará en este dispositivo.'}
          </p>
          <div className="field">
            <label htmlFor="pinPromptInput">PIN de acceso</label>
            <input
              type="password"
              id="pinPromptInput"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Escribe el PIN"
              autoFocus
            />
          </div>
          <div className="modal-actions">
            <button type="submit" className="btn-primary btn-lg">
              Entrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
