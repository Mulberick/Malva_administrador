import React, { useState } from 'react';
import { formatMoney, getProductRecipeCost, isSubrecetaProd } from '../utils/formatters.js';

export default function ProductosTab({
  productos,
  ingredientes,
  recetas,
  movimientos,
  onAddProducto,
  onEditProducto,
}) {
  const [search, setSearch] = useState('');

  const list = (productos || []).filter((p) => {
    if (!search.trim()) return true;
    return `${p.nombre} ${p.notas || ''}`.toLowerCase().includes(search.trim().toLowerCase());
  });

  return (
    <section id="tab-productos" className="tab-panel active">
      <div className="panel-toolbar">
        <h2>Productos</h2>
        <button type="button" className="btn-primary btn-sm" onClick={onAddProducto}>
          ＋ Agregar
        </button>
      </div>

      <div className="card">
        <div className="products-toolbar">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto..."
          />
        </div>

        <div className="products-grid">
          {!list.length ? (
            <p className="muted">No hay productos registrados.</p>
          ) : (
            list.map((p) => {
              const cost = getProductRecipeCost(p.id, productos, ingredientes, recetas, movimientos);
              const sub = isSubrecetaProd(p);
              const yieldQty = Math.max(0.0001, Number(p.rendimiento_cantidad) || 1);
              return (
                <button
                  key={p.id}
                  type="button"
                  className="product-card"
                  onClick={() => onEditProducto(p)}
                >
                  <div className="product-card-header">
                    <h3>
                      {sub ? '🥣 ' : ''}
                      {p.nombre}
                    </h3>
                    <span className="product-edit-hint">✎ Editar</span>
                  </div>

                  {sub ? (
                    <div className="product-price-col">
                      <h5>Subreceta / Preparación</h5>
                      <div className="price-line">
                        <span>Rinde</span>
                        <strong>
                          {p.rendimiento_cantidad || 1} {p.rendimiento_unidad || 'g'}
                        </strong>
                      </div>
                      <div className="price-line">
                        <span>Costo lote</span>
                        <strong>{formatMoney(cost)}</strong>
                      </div>
                      <div className="price-line">
                        <span>Costo / {p.rendimiento_unidad || 'g'}</span>
                        <strong>${(cost / yieldQty).toFixed(4)}</strong>
                      </div>
                    </div>
                  ) : (
                    <div className="product-prices">
                      <div className="product-price-col">
                        <h5>Cliente</h5>
                        <div className="price-line">
                          <span>Indiv.</span>
                          <strong>{formatMoney(p.precio_cliente_individual)}</strong>
                        </div>
                        <div className="price-line">
                          <span>May.</span>
                          <strong>{formatMoney(p.precio_cliente_mayoreo)}</strong>
                        </div>
                      </div>
                      <div className="product-price-col">
                        <h5>Empresa</h5>
                        <div className="price-line">
                          <span>Indiv.</span>
                          <strong>{formatMoney(p.precio_empresa_individual)}</strong>
                        </div>
                        <div className="price-line">
                          <span>May.</span>
                          <strong>{formatMoney(p.precio_empresa_mayoreo)}</strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {!sub && (
                    <div className="price-line" style={{ fontSize: '0.84rem' }}>
                      <span>Costo receta</span>
                      <strong>{formatMoney(cost)}</strong>
                    </div>
                  )}

                  {p.notas && <p className="product-notes">{p.notas}</p>}
                </button>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
