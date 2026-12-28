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
  const [sortBy, setSortBy] = useState('alpha');

  const list = (productos || [])
    .filter((p) => {
      if (!search.trim()) return true;
      return `${p.nombre} ${p.notas || ''}`.toLowerCase().includes(search.trim().toLowerCase());
    })
    .slice()
    .sort((a, b) => {
      const aSub = isSubrecetaProd(a);
      const bSub = isSubrecetaProd(b);
      const byName = String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es');
      const aPrice = Number(a.precio_cliente_individual || 0);
      const bPrice = Number(b.precio_cliente_individual || 0);

      if (sortBy === 'price-desc') {
        if (aSub !== bSub) return aSub ? 1 : -1;
        return bPrice - aPrice || byName;
      }
      if (sortBy === 'price-asc') {
        if (aSub !== bSub) return aSub ? 1 : -1;
        return aPrice - bPrice || byName;
      }
      if (sortBy === 'sub-first') {
        if (aSub !== bSub) return aSub ? -1 : 1;
        return byName;
      }
      if (sortBy === 'rec-first') {
        if (aSub !== bSub) return aSub ? 1 : -1;
        return byName;
      }
      // Por defecto: alfabético (subrecetas al final para mantener claridad)
      if (aSub !== bSub) return aSub ? 1 : -1;
      return byName;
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
        <div className="products-toolbar inventory-toolbar">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto..."
          />
          <select
            className="select-compact"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Ordenar productos"
          >
            <option value="alpha">Ordenar: Alfabético (A–Z)</option>
            <option value="price-desc">Precio: Mayor a menor</option>
            <option value="price-asc">Precio: Menor a mayor</option>
            <option value="rec-first">Recetas primero (subrecetas abajo)</option>
            <option value="sub-first">Subrecetas primero (recetas abajo)</option>
          </select>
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
                    <div className="product-price-col">
                      <h5>Precios de venta</h5>
                      <div className="price-line">
                        <span>Menudeo</span>
                        <strong>{formatMoney(p.precio_cliente_individual)}</strong>
                      </div>
                      <div className="price-line">
                        <span>Mayoreo</span>
                        <strong>{formatMoney(p.precio_cliente_mayoreo)}</strong>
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
