import React, { useState } from 'react';

export default function ClientesTab({
  clientes,
  pendingEntityIds,
  onAddCliente,
  onEditCliente,
  onUseForDelivery,
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('todos');

  const list = (clientes || []).filter((c) => {
    if (filter !== 'todos' && c.tipo !== filter && c.tipo !== 'Ambos') return false;
    if (!search.trim()) return true;
    return `${c.nombre} ${c.alias || ''} ${c.telefono} ${c.direccion} ${c.notas}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });

  return (
    <section id="tab-clientes" className="tab-panel active">
      <div className="panel-toolbar">
        <h2>Clientes y Puntos de Muestra</h2>
        <button type="button" className="btn-primary btn-sm" onClick={onAddCliente}>
          ＋ Agregar contacto
        </button>
      </div>

      <div className="card">
        <div className="products-toolbar inventory-toolbar">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, teléfono o dirección..."
          />
          <div className="filter-pills-row" style={{ marginBottom: 0 }}>
            {[
              ['todos', 'Todos'],
              ['Cliente', '👤 Clientes'],
              ['Tienda / Muestra', '🏪 Puntos de muestra'],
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
        </div>

        <div className="pedidos-cards-grid">
          {!list.length ? (
            <p className="muted">Aún no hay contactos guardados. Toca "＋ Agregar contacto".</p>
          ) : (
            list.map((c) => {
              const isSyncing = pendingEntityIds?.has(String(c.id));
              return (
                <div key={c.id} className={`pedido-card ${isSyncing ? 'is-syncing' : ''}`}>
                  <div className="pedido-card-top">
                    <div>
                      <div className="pedido-card-client">
                        {c.nombre} {isSyncing && <span className="sync-chip">↻ Sincronizando</span>}
                      </div>
                      {c.alias && (
                        <div className="muted small-note">🏷 Alias: {c.alias}</div>
                      )}
                      {c.telefono && (
                        <div className="muted small-note">
                          📞 <a href={`tel:${c.telefono}`}>{c.telefono}</a>
                        </div>
                      )}
                    </div>
                    <span className="badge badge-neutral">{c.tipo}</span>
                  </div>
                  {c.direccion && <div className="small-note">📍 {c.direccion}</div>}
                  {c.notas && <div className="muted small-note">📝 {c.notas}</div>}
                  <div className="pedido-card-actions">
                    {c.direccion && (
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => onUseForDelivery(c)}
                      >
                        🚚 Usar en entrega
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-outline btn-sm"
                      disabled={isSyncing}
                      onClick={() => onEditCliente(c)}
                    >
                      ✎ Editar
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
