import React, { useMemo, useState } from 'react';
import {
  formatMoney,
  getIngredientStats,
  getStockStatus,
  getStockStep,
  isSubrecetaProd,
} from '../utils/formatters.js';

export default function InventarioTab({
  productos,
  ingredientes,
  movimientos,
  onAddIngrediente,
  onEditIngrediente,
  onEditProducto,
  onAdjustStock,
}) {
  const [filter, setFilter] = useState('todos');
  const [lowOnly, setLowOnly] = useState(false);
  const [search, setSearch] = useState('');

  const combined = useMemo(() => {
    const sellable = (productos || []).filter((p) => !isSubrecetaProd(p));
    return [
      ...sellable.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        categoria: 'Producto disponible',
        unidad: p.rendimiento_unidad || 'pza',
        costoPromedio: Number(p.precio_cliente_individual || 0),
        stock_actual: Number(p.stock_actual || 0),
        stock_minimo: Number(p.stock_minimo || 0),
        isProduct: true,
        raw: p,
      })),
      ...(ingredientes || []).map((ing) => {
        const s = getIngredientStats(ing.id, ingredientes, movimientos);
        return {
          id: ing.id,
          nombre: ing.nombre,
          categoria: ing.categoria || 'Ingredientes',
          unidad: s.unidad,
          costoPromedio: s.costoPromedio,
          stock_actual: Number(ing.stock_actual || 0),
          stock_minimo: Number(ing.stock_minimo || 0),
          isProduct: false,
          raw: ing,
        };
      }),
    ];
  }, [productos, ingredientes, movimientos]);

  const lowList = combined.filter((i) => {
    const st = getStockStatus({
      stock_actual: i.stock_actual,
      stock_minimo: i.stock_minimo,
      unidad_base: i.unidad,
    });
    return st.cls === 'out' || st.cls === 'low';
  });

  const list = combined.filter((i) => {
    if (filter === 'productos' && !i.isProduct) return false;
    if (filter === 'ingredientes' && i.isProduct) return false;
    if (lowOnly) {
      const st = getStockStatus({
        stock_actual: i.stock_actual,
        stock_minimo: i.stock_minimo,
        unidad_base: i.unidad,
      });
      if (st.cls === 'ok') return false;
    }
    if (!search.trim()) return true;
    return `${i.nombre} ${i.categoria}`.toLowerCase().includes(search.trim().toLowerCase());
  });

  return (
    <section id="tab-ingredientes" className="tab-panel active">
      <div className="panel-toolbar">
        <h2>Inventario e Ingredientes</h2>
        <button type="button" className="btn-primary btn-sm" onClick={onAddIngrediente}>
          ＋ Nuevo ingrediente
        </button>
      </div>

      {lowList.length > 0 && (
        <div className="stock-alert-banner">
          <div>
            <strong>⚠️ Materiales por acabarse:</strong>{' '}
            <span>
              {lowList.length} elemento(s):{' '}
              {lowList
                .slice(0, 3)
                .map((i) => i.nombre)
                .join(', ')}
              {lowList.length > 3 ? '...' : ''}
            </span>
          </div>
          <button
            type="button"
            className="btn-outline btn-sm"
            onClick={() => setLowOnly(true)}
          >
            Ver solo faltantes
          </button>
        </div>
      )}

      <div className="card">
        <div className="filter-pills-row">
          {[
            ['todos', '📋 Todos'],
            ['productos', '🍰 Productos disponibles'],
            ['ingredientes', '🧂 Ingredientes y empaques'],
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

        <div className="products-toolbar inventory-toolbar">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto, ingrediente o empaque..."
          />
          <button
            type="button"
            className={`btn-outline btn-sm ${lowOnly ? 'active-view' : ''}`}
            onClick={() => setLowOnly((v) => !v)}
          >
            ⚠️ Solo por acabarse
          </button>
        </div>

        <p className="muted small-note" style={{ marginBottom: 12 }}>
          Usa los botones <strong>－</strong> y <strong>＋</strong> para ajustar existencias rápido, o toca el número para escribir la cantidad exacta.
        </p>

        <div className="table-wrap desktop-only-table">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ingrediente / Producto</th>
                <th>Categoría</th>
                <th>Existencia (Stock)</th>
                <th>Estado</th>
                <th>Costo / u</th>
                <th>Editar</th>
              </tr>
            </thead>
            <tbody>
              {!list.length ? (
                <tr>
                  <td colSpan={6} className="muted">
                    No hay elementos en esta vista.
                  </td>
                </tr>
              ) : (
                list.map((item) => {
                  const step = getStockStep(item.unidad);
                  const st = getStockStatus({
                    stock_actual: item.stock_actual,
                    stock_minimo: item.stock_minimo,
                    unidad_base: item.unidad,
                  });
                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>
                          {item.isProduct ? '🍰 ' : ''}
                          {item.nombre}
                        </strong>
                      </td>
                      <td>{item.categoria}</td>
                      <td>
                        <div className="stock-stepper">
                          <button
                            type="button"
                            className="stock-step-btn"
                            aria-label="Restar"
                            onClick={() => onAdjustStock(item.id, -step, true)}
                          >
                            －
                          </button>
                          <input
                            type="number"
                            className="stock-inline-input"
                            value={item.stock_actual}
                            step="any"
                            min="0"
                            onChange={(e) => onAdjustStock(item.id, e.target.value, false)}
                            aria-label={`Existencia ${item.nombre}`}
                          />
                          <span className="muted">{item.unidad}</span>
                          <button
                            type="button"
                            className="stock-step-btn"
                            aria-label="Sumar"
                            onClick={() => onAdjustStock(item.id, step, true)}
                          >
                            ＋
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className={`stock-pill ${st.cls}`}>{st.label}</span>
                      </td>
                      <td>
                        <strong>
                          {item.isProduct
                            ? formatMoney(item.costoPromedio)
                            : `$${item.costoPromedio.toFixed(4)}`}
                        </strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-outline btn-sm"
                          onClick={() =>
                            item.isProduct
                              ? onEditProducto(item.raw)
                              : onEditIngrediente(item.raw)
                          }
                        >
                          ✎ Editar
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="ingredients-cards mobile-only-cards">
          {!list.length ? (
            <p className="muted">No hay elementos en esta vista.</p>
          ) : (
            list.map((item) => {
              const step = getStockStep(item.unidad);
              const st = getStockStatus({
                stock_actual: item.stock_actual,
                stock_minimo: item.stock_minimo,
                unidad_base: item.unidad,
              });
              return (
                <div key={item.id} className="ing-card">
                  <div className="ing-card-top">
                    <strong>
                      {item.isProduct ? '🍰 ' : ''}
                      {item.nombre}
                    </strong>
                    <span className={`stock-pill ${st.cls}`}>{st.label}</span>
                  </div>
                  <div className="ing-card-meta">
                    <span>
                      {item.categoria} ·{' '}
                      {item.isProduct
                        ? formatMoney(item.costoPromedio)
                        : `$${item.costoPromedio.toFixed(4)} / ${item.unidad}`}
                    </span>
                    <button
                      type="button"
                      className="btn-outline btn-sm"
                      onClick={() =>
                        item.isProduct
                          ? onEditProducto(item.raw)
                          : onEditIngrediente(item.raw)
                      }
                    >
                      ✎ Editar
                    </button>
                  </div>
                  <div
                    className="stock-stepper"
                    style={{ marginTop: 8, justifyContent: 'space-between', width: '100%' }}
                  >
                    <button
                      type="button"
                      className="stock-step-btn"
                      aria-label="Restar"
                      onClick={() => onAdjustStock(item.id, -step, true)}
                    >
                      －
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="number"
                        className="stock-inline-input"
                        value={item.stock_actual}
                        step="any"
                        min="0"
                        onChange={(e) => onAdjustStock(item.id, e.target.value, false)}
                        aria-label={`Existencia ${item.nombre}`}
                      />
                      <strong>{item.unidad}</strong>
                    </div>
                    <button
                      type="button"
                      className="stock-step-btn"
                      aria-label="Sumar"
                      onClick={() => onAdjustStock(item.id, step, true)}
                    >
                      ＋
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
