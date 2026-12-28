import React, { useEffect, useState } from 'react';

export default function ClienteModal({
  open,
  cliente,
  pickedLocation,
  onClose,
  onOpenMap,
  onSave,
  onDelete,
  onToast,
}) {
  const isEdit = Boolean(cliente?.id);
  const [nombre, setNombre] = useState('');
  const [alias, setAlias] = useState('');
  const [tipo, setTipo] = useState('Cliente');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [notas, setNotas] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNombre(cliente?.nombre || '');
    setAlias(cliente?.alias || '');
    setTipo(cliente?.tipo || 'Cliente');
    setTelefono(cliente?.telefono || '');
    setDireccion(cliente?.direccion || '');
    setLat(cliente?.lat || '');
    setLng(cliente?.lng || '');
    setNotas(cliente?.notas || '');
  }, [open, cliente]);

  useEffect(() => {
    if (pickedLocation && open) {
      if (pickedLocation.direccion) setDireccion(pickedLocation.direccion);
      if (pickedLocation.lat !== undefined) setLat(String(pickedLocation.lat));
      if (pickedLocation.lng !== undefined) setLng(String(pickedLocation.lng));
    }
  }, [pickedLocation, open]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const clean = nombre.trim();
    if (!clean) {
      onToast?.('Escribe el nombre del contacto.');
      return;
    }
    setBusy(true);
    try {
      await onSave({
        id: cliente?.id || '',
        nombre: clean,
        alias: alias.trim(),
        tipo,
        telefono: telefono.trim(),
        direccion: direccion.trim(),
        lat,
        lng,
        notas: notas.trim(),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clienteModalTitle"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card modal-card-sm">
        <div className="modal-header">
          <h2 id="clienteModalTitle">{isEdit ? 'Editar contacto' : 'Nuevo contacto'}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="cliNombre">Nombre formal (para WhatsApp)</label>
              <input
                type="text"
                id="cliNombre"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Elisa García"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="cliAlias">Alias interno (opcional — lista de pedidos)</label>
              <input
                type="text"
                id="cliAlias"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder="Ej. Elisa Erick"
              />
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="cliTipo">Tipo</label>
              <select id="cliTipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                <option value="Cliente">👤 Cliente</option>
                <option value="Tienda / Muestra">🏪 Tienda / Punto de muestra</option>
                <option value="Ambos">⭐ Ambos</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="cliTelefono">Teléfono / WhatsApp</label>
              <input
                type="tel"
                id="cliTelefono"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Ej. 6671234567"
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="cliDireccion">Dirección / Ubicación (para entregas rápidas)</label>
            <div className="inline-input-btn-row">
              <input
                type="text"
                id="cliDireccion"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Ej. Av. Álvaro Obregón #450"
              />
              <button type="button" className="btn-secondary btn-sm" onClick={onOpenMap}>
                📍 Mapa
              </button>
            </div>
            {lat && lng && (
              <p className="muted small-note">
                Coordenadas guardadas: {Number(lat).toFixed(4)}, {Number(lng).toFixed(4)}
              </p>
            )}
          </div>
          <div className="field">
            <label htmlFor="cliNotas">Notas (preferencias, muestras dejadas...)</label>
            <input
              type="text"
              id="cliNotas"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej. Se dejó muestra de pay el 04/12"
            />
          </div>
          <div className="modal-actions modal-actions-between">
            {isEdit ? (
              <button
                type="button"
                className="btn-danger-outline btn-sm"
                disabled={busy}
                onClick={() => onDelete(cliente.id)}
              >
                Eliminar
              </button>
            ) : (
              <span />
            )}
            <div className="modal-actions-right">
              <button type="button" className="btn-outline" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
