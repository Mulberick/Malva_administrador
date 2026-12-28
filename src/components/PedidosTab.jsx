import React, { useEffect, useState } from 'react';
import { formatFriendlyDueDate, formatMoney, getDaysUntilISO } from '../utils/formatters.js';

function getPedidoDueBadge(ped) {
  if (ped.estado === 'Entregado') return { cls: 'done', label: '✅ Entregado' };
  const diff = getDaysUntilISO(ped.fecha_entrega);
  const label = formatFriendlyDueDate(ped.fecha_entrega);
  if (diff < 0) return { cls: 'today', label: `⚠️ Atrasado (${label})` };
  if (diff === 0) return { cls: 'today', label: `🔴 ${label}` };
  if (diff === 1) return { cls: 'today', label: `🔴 ${label}` };
  if (diff <= 4) return { cls: 'soon', label: `📅 ${label}` };
  return { cls: 'done', label: `📅 ${label}` };
}

export default function PedidosTab({
  pedidos,
  clientes,
  focusPedidoId,
  onClearFocusPedido,
  pendingEntityIds,
  hasPendingQueue,
  onAddPedido,
  onEditPedido,
  onDeletePedido,
  onDeliverPedido,
  onShareWhatsApp,
}) {
  const [filter, setFilter] = useState('Pendiente');
  const [highlightedId, setHighlightedId] = useState(null);

  useEffect(() => {
    if (!focusPedidoId) return;
    const target = (pedidos || []).find((p) => String(p.id) === String(focusPedidoId));
    if (target && filter !== 'todos' && target.estado !== filter) {
      setFilter('todos');
    }
    const timer = setTimeout(() => {
      const el = document.getElementById(`pedido-card-${focusPedidoId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedId(String(focusPedidoId));
        setTimeout(() => setHighlightedId(null), 3200);
      }
      onClearFocusPedido?.();
    }, 180);
    return () => clearTimeout(timer);
  }, [focusPedidoId, pedidos, filter]);

  const list = (pedidos || [])
    .filter((p) => (filter === 'todos' ? true : p.estado === filter))
    .slice()
    .sort((a, b) => String(a.fecha_entrega || '').localeCompare(String(b.fecha_entrega || '')));

  return (
    <section id="tab-pedidos" className="tab-panel active">
      <div className="panel-toolbar">
        <h2>Pedidos por entregar</h2>
        <button type="button" className="btn-primary btn-sm" onClick={onAddPedido}>
          ＋ Nuevo pedido
        </button>
      </div>

      <div className="card">
        <div className="filter-pills-row">
          {[
            ['Pendiente', '⏳ Pendientes'],
            ['Entregado', '✅ Entregados'],
            ['todos', '📋 Todos'],
          ].map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              className={`pill-filter ${filter === val ? 'active-view' : ''}`}
              onClick={() => setFilter(val)}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="pedidos-cards-grid">
          {!list.length ? (
            <p className="muted">No hay pedidos en esta vista.</p>
          ) : (
            list.map((p) => {
              const badge = getPedidoDueBadge(p);
              const isSyncingItem = pendingEntityIds?.has(String(p.id));
              let items = [];
              try {
                items = JSON.parse(p.items_json || '[]');
              } catch {
                items = [];
              }
              const total = Number(p.total || 0);
              const anticipo = Number(p.anticipo || 0);
              const falta = Math.max(0, total - anticipo);
              const matchedCli = (clientes || []).find(
                (c) =>
                  c.nombre?.toLowerCase() === String(p.cliente || '').toLowerCase() ||
                  (c.alias && c.alias.toLowerCase() === String(p.cliente || '').toLowerCase())
              );
              const displayClient = matchedCli?.alias || p.cliente;
              const itemsText = items.length
                ? items
                    .map((it) => `${it.cantidad}× ${it.nombre}${it.tarifa ? ` (${it.tarifa})` : ''}`)
                    .join(', ')
                : p.notas || 'Pedido personalizado';

              return (
                <div
                  key={p.id}
                  id={`pedido-card-${p.id}`}
                  className={`pedido-card ${isSyncingItem ? 'is-syncing' : ''} ${
                    highlightedId === String(p.id) ? 'pedido-card-highlight' : ''
                  }`}
                >
                  <div className="pedido-card-top">
                    <div>
                      <div className="pedido-card-client">
                        {displayClient}{' '}
                        {isSyncingItem && <span className="sync-chip">↻ Sincronizando</span>}
                      </div>
                      {p.telefono && (
                        <div className="muted small-note">
                          📞 <a href={`tel:${p.telefono}`}>{p.telefono}</a>
                        </div>
                      )}
                    </div>
                    <span className={`pedido-due-badge ${badge.cls}`}>{badge.label}</span>
                  </div>
                  <div className="small-note">
                    <strong>Productos:</strong> {itemsText}
                  </div>
                  {p.direccion && <div className="small-note">📍 {p.direccion}</div>}
                  {p.notas && <div className="muted small-note">📝 {p.notas}</div>}
                  <div className="pedido-money-grid">
                    <div>
                      <span>Total</span>
                      <strong>{formatMoney(total)}</strong>
                    </div>
                    <div>
                      <span>Anticipo</span>
                      <strong>{formatMoney(anticipo)}</strong>
                    </div>
                    <div>
                      <span>Falta cobrar</span>
                      <strong style={{ color: falta > 0 ? 'var(--gasto)' : 'var(--venta)' }}>
                        {formatMoney(falta)}
                      </strong>
                    </div>
                  </div>
                  <div className="pedido-card-actions">
                    {p.estado !== 'Entregado' && (
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        disabled={isSyncingItem}
                        onClick={() => onDeliverPedido(p)}
                      >
                        ✅ Entregado y cobrado
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => onShareWhatsApp(p)}
                    >
                      💬 WhatsApp
                    </button>
                    <button
                      type="button"
                      className="btn-outline btn-sm"
                      disabled={isSyncingItem}
                      onClick={() => onEditPedido(p)}
                    >
                      ✎ Editar
                    </button>
                    <button
                      type="button"
                      className="btn-danger-solid btn-sm"
                      disabled={hasPendingQueue || isSyncingItem}
                      title={hasPendingQueue ? 'Espera a que termine la cola de guardado' : 'Eliminar'}
                      aria-label="Eliminar pedido"
                      onClick={() => onDeletePedido(p.id)}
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
    </section>
  );
}
