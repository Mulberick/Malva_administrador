import React, { useState } from 'react';
import { formatMoney } from '../../utils/formatters.js';

export default function TicketModal({
  open,
  ticket,
  hasPendingQueue,
  onClose,
  onDeleteTicket,
  onShareWhatsApp,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!open || !ticket) return null;

  const handleConfirmDelete = async () => {
    setBusy(true);
    try {
      await onDeleteTicket(ticket);
      setConfirmingDelete(false);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticketModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmingDelete(false);
          onClose();
        }
      }}
    >
      <div className="modal-card ticket-receipt-card">
        <div className="ticket-receipt-header">
          <div>
            <span className="ticket-brand">
              MALVA · TICKET DE {String(ticket.tipo || 'COMPRA').toUpperCase()}
            </span>
            <h2 id="ticketModalTitle">Ticket #{ticket.ticket}</h2>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={() => {
              setConfirmingDelete(false);
              onClose();
            }}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>

        <div className="ticket-receipt-body">
          <div className="ticket-meta-grid">
            <div>
              <span className="muted">Fecha</span>
              <strong>{ticket.fecha}</strong>
            </div>
            <div>
              <span className="muted">Lugar / Cliente</span>
              <strong>{ticket.tienda || 'Sin especificar'}</strong>
            </div>
            <div>
              <span className="muted">Responsable</span>
              <strong>{ticket.responsable || '—'}</strong>
            </div>
          </div>

          <div className="ticket-lines">
            {ticket.items.map((it) => (
              <div key={it.id} className="ticket-line">
                <span>
                  {it.concepto}
                  {Number(it.cantidad) > 0 ? ` (${it.cantidad} ${it.unidad || ''})` : ''}
                </span>
                <strong>{formatMoney(it.monto_total)}</strong>
              </div>
            ))}
          </div>

          <div className="ticket-total-row">
            <span>TOTAL ({ticket.articulos} art.)</span>
            <strong>{formatMoney(ticket.total)}</strong>
          </div>
        </div>

        {ticket.photos?.length > 0 && (
          <div className="ticket-photos-row">
            {ticket.photos.map((url, idx) => (
              <a
                key={`${url}-${idx}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline btn-sm"
              >
                🖼 Ver foto {idx + 1}
              </a>
            ))}
          </div>
        )}

        <div className="modal-actions modal-actions-between">
          <button
            type="button"
            className={`btn-danger-outline btn-sm ${hasPendingQueue ? 'btn-disabled-hint' : ''}`}
            disabled={hasPendingQueue || busy}
            title={
              hasPendingQueue
                ? 'Espera a que termine la cola de guardado'
                : 'Eliminar ticket completo'
            }
            onClick={() => setConfirmingDelete(true)}
          >
            🗑 Eliminar ticket
          </button>
          <div className="modal-actions-right">
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => onShareWhatsApp(ticket)}
            >
              💬 WhatsApp
            </button>
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => {
                setConfirmingDelete(false);
                onClose();
              }}
            >
              Cerrar
            </button>
          </div>
        </div>

        {confirmingDelete && (
          <div className="delete-confirm-box">
            <p>
              <strong>⚠️ Doble verificación:</strong> ¿Eliminar este ticket y todos sus artículos (
              {ticket.articulos} art.)?
            </p>
            <div className="delete-confirm-actions">
              <button
                type="button"
                className="btn-outline btn-sm"
                onClick={() => setConfirmingDelete(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-danger btn-sm"
                disabled={busy}
                onClick={handleConfirmDelete}
              >
                {busy ? 'Eliminando...' : 'Sí, eliminar todo'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
