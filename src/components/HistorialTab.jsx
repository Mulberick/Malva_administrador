import React, { useMemo, useState } from 'react';
import { formatMoney, groupMovimientosIntoTickets } from '../utils/formatters.js';

export default function HistorialTab({
  movimientos,
  familiares,
  pendingEntityIds,
  hasPendingQueue,
  pendingEditsCount,
  isSavingBatchEdits,
  onSaveBatchEdits,
  onDiscardBatchEdits,
  onEditMovimiento,
  onMarkPaid,
  onDeleteMovimiento,
  onOpenTicket,
}) {
  const [view, setView] = useState('movs');
  const [search, setSearch] = useState('');
  const [tipo, setTipo] = useState('todos');
  const [resp, setResp] = useState('todos');
  const [estado, setEstado] = useState('todos');
  const [ticketsTipo, setTicketsTipo] = useState('todos');

  const porCobrar = useMemo(
    () => (movimientos || []).filter((m) => m.tipo === 'Venta' && m.estado === 'Pendiente'),
    [movimientos]
  );
  const porReembolsar = useMemo(
    () => (movimientos || []).filter((m) => m.estado === 'Por reembolsar'),
    [movimientos]
  );

  const reembByPerson = useMemo(() => {
    const map = {};
    porReembolsar.forEach((m) => {
      const who = m.responsable || 'Sin asignar';
      map[who] = (map[who] || 0) + Number(m.monto_total || 0);
    });
    return map;
  }, [porReembolsar]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (movimientos || []).filter((m) => {
      if (tipo !== 'todos' && m.tipo !== tipo) return false;
      if (resp !== 'todos' && m.responsable !== resp) return false;
      if (estado !== 'todos' && m.estado !== estado) return false;
      if (q) {
        const hay = `${m.concepto} ${m.categoria} ${m.notas || ''} ${m.tienda || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [movimientos, search, tipo, resp, estado]);

  const tickets = useMemo(
    () => groupMovimientosIntoTickets(movimientos, ticketsTipo),
    [movimientos, ticketsTipo]
  );

  const totalCobrar = porCobrar.reduce((s, m) => s + Number(m.monto_total || 0), 0);
  const totalReemb = porReembolsar.reduce((s, m) => s + Number(m.monto_total || 0), 0);

  return (
    <section id="tab-historial" className="tab-panel active">
      <div className="panel-toolbar">
        <h2>Historial</h2>
        <div className="view-switch">
          <button
            type="button"
            className={`btn-sm ${view === 'movs' ? 'btn-secondary active-view' : 'btn-outline'}`}
            onClick={() => setView('movs')}
          >
            Por movimiento
          </button>
          <button
            type="button"
            className={`btn-sm ${view === 'tickets' ? 'btn-secondary active-view' : 'btn-outline'}`}
            onClick={() => setView('tickets')}
          >
            Por ticket
          </button>
        </div>
      </div>

      {pendingEditsCount > 0 && (
        <div className="batch-edit-bar" role="status">
          <strong>
            ✎ {pendingEditsCount} edición(es) pendiente(s) por enviar en lote
          </strong>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-outline btn-sm"
              disabled={isSavingBatchEdits}
              onClick={onDiscardBatchEdits}
            >
              Revertir
            </button>
            <button
              type="button"
              className={`btn-primary btn-sm ${hasPendingQueue ? 'btn-disabled-hint' : ''}`}
              disabled={isSavingBatchEdits || hasPendingQueue}
              title={
                hasPendingQueue
                  ? 'Espera a que termine la cola de guardado antes de enviar ediciones'
                  : 'Enviar todas las ediciones juntas'
              }
              onClick={onSaveBatchEdits}
            >
              {isSavingBatchEdits ? 'Guardando...' : '💾 Guardar cambios'}
            </button>
          </div>
        </div>
      )}

      {(porCobrar.length > 0 || porReembolsar.length > 0) && (
        <div className="card pendientes-summary-card">
          <div className="card-header">
            <h3>💰 Cuentas por cobrar y reembolsos</h3>
          </div>
          <div className="pendientes-grid">
            <div className="pendiente-col">
              <h4>💵 Por cobrar ({formatMoney(totalCobrar)})</h4>
              {porCobrar.length ? (
                porCobrar.map((m) => {
                  const syncing = pendingEntityIds?.has(String(m.id));
                  return (
                    <div key={m.id} className="pendiente-item">
                      <div>
                        <strong>{m.concepto}</strong>
                        <div className="muted small-note">
                          {m.fecha} · {formatMoney(m.monto_total)}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        disabled={syncing || hasPendingQueue}
                        onClick={() => onMarkPaid(m.id)}
                      >
                        ✅ Cobrado
                      </button>
                    </div>
                  );
                })
              ) : (
                <p className="muted small-note">Sin ventas pendientes de cobro.</p>
              )}
            </div>

            <div className="pendiente-col">
              <h4>💸 Por reembolsar ({formatMoney(totalReemb)})</h4>
              {Object.keys(reembByPerson).length > 0 && (
                <p className="small-note" style={{ marginBottom: 8 }}>
                  {Object.entries(reembByPerson)
                    .map(([k, v]) => `${k}: ${formatMoney(v)}`)
                    .join(' · ')}
                </p>
              )}
              {porReembolsar.length ? (
                porReembolsar.map((m) => {
                  const syncing = pendingEntityIds?.has(String(m.id));
                  return (
                    <div key={m.id} className="pendiente-item">
                      <div>
                        <strong>{m.concepto}</strong>
                        <div className="muted small-note">
                          {m.responsable} · {m.fecha} · {formatMoney(m.monto_total)}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        disabled={syncing || hasPendingQueue}
                        onClick={() => onMarkPaid(m.id)}
                      >
                        💸 Reembolsado
                      </button>
                    </div>
                  );
                })
              ) : (
                <p className="muted small-note">Sin reembolsos pendientes.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {view === 'movs' ? (
        <div className="card">
          <div className="filters-bar">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar concepto o nota..."
            />
            <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <option value="todos">Todos los tipos</option>
              <option value="Venta">Solo Ventas</option>
              <option value="Gasto">Solo Gastos</option>
              <option value="Muestra">Solo Muestras</option>
              <option value="Merma">Solo Merma</option>
            </select>
            <select value={resp} onChange={(e) => setResp(e.target.value)}>
              <option value="todos">Todos los familiares</option>
              {(familiares || []).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <select value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="todos">Todos los estados</option>
              <option value="Pagado">Pagado</option>
              <option value="Por reembolsar">Por reembolsar</option>
              <option value="Pendiente">Pendiente</option>
            </select>
          </div>

          <div className="table-wrap desktop-only-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th>Concepto</th>
                  <th>Categoría</th>
                  <th>Responsable</th>
                  <th>Meses</th>
                  <th>Monto</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {!rows.length ? (
                  <tr>
                    <td colSpan={9} className="muted">
                      No hay movimientos que coincidan con el filtro.
                    </td>
                  </tr>
                ) : (
                  rows.map((m) => {
                    const isSyncingItem = pendingEntityIds?.has(String(m.id));
                    const tipoBadge =
                      m.tipo === 'Venta'
                        ? 'badge-venta'
                        : m.tipo === 'Gasto'
                          ? 'badge-gasto'
                          : 'badge-warn';
                    const estadoBadge =
                      m.estado === 'Por reembolsar' ? 'badge-warn' : 'badge-neutral';
                    return (
                      <tr key={m.id} className={isSyncingItem ? 'is-syncing' : ''}>
                        <td>{m.fecha}</td>
                        <td>
                          <span className={`badge ${tipoBadge}`}>{m.tipo}</span>
                        </td>
                        <td>
                          {m.concepto}{' '}
                          {isSyncingItem && <span className="sync-chip">↻ Sincronizando</span>}
                          {m.tipo === 'Muestra' && m.tienda && (
                            <>
                              <br />
                              <small className="muted">📍 {m.tienda}</small>
                            </>
                          )}
                        </td>
                        <td>{m.categoria}</td>
                        <td>{m.responsable}</td>
                        <td>{Number(m.meses) > 1 ? `${m.meses}m` : 'Contado'}</td>
                        <td>
                          <strong>{formatMoney(m.monto_total)}</strong>
                        </td>
                        <td>
                          <span className={`badge ${estadoBadge}`}>{m.estado}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn-outline btn-sm"
                              disabled={isSyncingItem}
                              title={isSyncingItem ? 'Esperando ID real del servidor' : 'Editar'}
                              onClick={() => onEditMovimiento(m)}
                            >
                              ✎
                            </button>
                            {m.estado !== 'Pagado' && (
                              <button
                                type="button"
                                className="btn-outline btn-sm"
                                disabled={isSyncingItem || hasPendingQueue}
                                onClick={() => onMarkPaid(m.id)}
                              >
                                ✓ Pagado
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn-outline btn-sm"
                              disabled={isSyncingItem || hasPendingQueue}
                              title={
                                hasPendingQueue
                                  ? 'Espera a que termine la cola de guardado'
                                  : 'Eliminar'
                              }
                              onClick={() => onDeleteMovimiento(m.id)}
                            >
                              🗑
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="ingredients-cards mobile-only-cards">
            {!rows.length ? (
              <p className="muted">No hay movimientos que coincidan con el filtro.</p>
            ) : (
              rows.map((m) => {
                const isSyncingItem = pendingEntityIds?.has(String(m.id));
                const tipoBadge =
                  m.tipo === 'Venta'
                    ? 'badge-venta'
                    : m.tipo === 'Gasto'
                      ? 'badge-gasto'
                      : 'badge-warn';
                return (
                  <div key={m.id} className={`ing-card ${isSyncingItem ? 'is-syncing' : ''}`}>
                    <div className="ing-card-top">
                      <strong>
                        {m.concepto}{' '}
                        {isSyncingItem && <span className="sync-chip">↻ Sincronizando</span>}
                      </strong>
                      <strong>{formatMoney(m.monto_total)}</strong>
                    </div>
                    <div className="ing-card-meta">
                      <span>
                        <span className={`badge ${tipoBadge}`}>{m.tipo}</span> · {m.fecha} ·{' '}
                        {m.responsable}
                      </span>
                      <span>{m.estado}</span>
                    </div>
                    {m.tipo === 'Muestra' && m.tienda && (
                      <div className="muted small-note">📍 {m.tienda}</div>
                    )}
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        disabled={isSyncingItem}
                        onClick={() => onEditMovimiento(m)}
                      >
                        ✎ Editar
                      </button>
                      {m.estado !== 'Pagado' && (
                        <button
                          type="button"
                          className="btn-outline btn-sm"
                          disabled={isSyncingItem || hasPendingQueue}
                          onClick={() => onMarkPaid(m.id)}
                        >
                          ✓ Pagado
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        disabled={isSyncingItem || hasPendingQueue}
                        onClick={() => onDeleteMovimiento(m.id)}
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <h3>Tickets de Compras y Ventas</h3>
            <select
              className="select-compact"
              value={ticketsTipo}
              onChange={(e) => setTicketsTipo(e.target.value)}
              aria-label="Filtrar tickets por tipo"
            >
              <option value="todos">Todos los tickets</option>
              <option value="Venta">Solo Ventas</option>
              <option value="Gasto">Solo Gastos</option>
              <option value="Muestra">Solo Muestras</option>
            </select>
          </div>

          <div className="table-wrap desktop-only-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Tipo</th>
                  <th>Fecha</th>
                  <th>Lugar / Cliente</th>
                  <th>Artículos</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {!tickets.length ? (
                  <tr>
                    <td colSpan={6} className="muted">
                      Aún no hay tickets registrados.
                    </td>
                  </tr>
                ) : (
                  tickets.map((t) => (
                    <tr
                      key={t.key}
                      className="clickable-row"
                      onClick={() => onOpenTicket(t)}
                    >
                      <td>
                        <strong>#{t.ticket}</strong> {t.photos.length > 0 ? '📸' : ''}
                      </td>
                      <td>{t.tipo}</td>
                      <td>{t.fecha}</td>
                      <td>{t.tienda || '—'}</td>
                      <td>{t.articulos}</td>
                      <td>
                        <strong>{formatMoney(t.total)}</strong>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="ingredients-cards mobile-only-cards">
            {!tickets.length ? (
              <p className="muted">Aún no hay tickets registrados.</p>
            ) : (
              tickets.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  className="ing-card"
                  onClick={() => onOpenTicket(t)}
                >
                  <div className="ing-card-top">
                    <strong>
                      Ticket #{t.ticket} {t.photos.length > 0 ? '📸' : ''}
                    </strong>
                    <strong>{formatMoney(t.total)}</strong>
                  </div>
                  <div className="ing-card-meta">
                    <span>
                      {t.tipo} · {t.tienda || 'Sin lugar'}
                    </span>
                    <span>
                      {t.fecha} · {t.articulos} art.
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
