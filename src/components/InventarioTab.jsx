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
  cortes,
  onSaveCorte,
  onAddIngrediente,
  onEditIngrediente,
  onEditProducto,
  onAdjustStock,
}) {
  const [filter, setFilter] = useState('todos');
  const [sortBy, setSortBy] = useState('secciones');
  const [lowOnly, setLowOnly] = useState(false);
  const [search, setSearch] = useState('');

  const combined = useMemo(() => {
    const prodsList = (productos || []).map((p) => {
      const sub = isSubrecetaProd(p);
      return {
        id: p.id,
        nombre: p.nombre,
        group: sub ? 'subreceta' : 'producto',
        categoria: sub ? 'Subreceta' : 'Producto disponible',
        unidad: p.rendimiento_unidad || 'pza',
        costoPromedio: Number(p.precio_cliente_individual || 0),
        stock_actual: Number(p.stock_actual || 0),
        stock_minimo: Number(p.stock_minimo || 0),
        isProduct: true,
        isSubreceta: sub,
        raw: p,
      };
    });
    const ingsList = (ingredientes || []).map((ing) => {
      const s = getIngredientStats(ing.id, ingredientes, movimientos);
      return {
        id: ing.id,
        nombre: ing.nombre,
        group: 'ingrediente',
        categoria: ing.categoria || 'Ingredientes',
        unidad: s.unidad,
        costoPromedio: s.costoPromedio,
        stock_actual: Number(ing.stock_actual || 0),
        stock_minimo: Number(ing.stock_minimo || 0),
        isProduct: false,
        isSubreceta: false,
        raw: ing,
      };
    });
    return [...prodsList, ...ingsList];
  }, [productos, ingredientes, movimientos]);

  const lowList = combined.filter((i) => {
    const st = getStockStatus({
      stock_actual: i.stock_actual,
      stock_minimo: i.stock_minimo,
      unidad_base: i.unidad,
    });
    return st.cls === 'out' || st.cls === 'low';
  });

  const filtered = combined.filter((i) => {
    if (filter === 'productos' && i.group !== 'producto') return false;
    if (filter === 'subrecetas' && i.group !== 'subreceta') return false;
    if (filter === 'ingredientes' && i.group !== 'ingrediente') return false;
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

  const groupOrder = { producto: 0, subreceta: 1, ingrediente: 2 };
  const sortItems = (arr) =>
    arr.slice().sort((a, b) => {
      const byName = String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es');
      if (sortBy === 'stock-asc') return a.stock_actual - b.stock_actual || byName;
      if (sortBy === 'stock-desc') return b.stock_actual - a.stock_actual || byName;
      if (sortBy === 'alpha') return byName;
      // Por defecto: por secciones (Productos, Subrecetas, Ingredientes) y cada una A–Z
      if (groupOrder[a.group] !== groupOrder[b.group]) {
        return groupOrder[a.group] - groupOrder[b.group];
      }
      return byName;
    });

  const list = sortItems(filtered);

  const sections =
    sortBy === 'secciones'
      ? [
          { key: 'producto', title: '🍰 Productos disponibles', items: list.filter((i) => i.group === 'producto') },
          { key: 'subreceta', title: '🥣 Subrecetas', items: list.filter((i) => i.group === 'subreceta') },
          { key: 'ingrediente', title: '🧂 Ingredientes y empaques', items: list.filter((i) => i.group === 'ingrediente') },
        ].filter((s) => s.items.length > 0)
      : [{ key: 'all', title: '', items: list }];

  const lastCorte = (cortes || [])
    .slice()
    .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')))[0];

  return (
    <section id="tab-ingredientes" className="tab-panel active">
      <div className="panel-toolbar">
        <div>
          <h2>Inventario e Ingredientes</h2>
          {lastCorte && (
            <p className="muted small-note" style={{ margin: '2px 0 0' }}>
              Último corte: <strong>{lastCorte.fecha}</strong> ({lastCorte.responsable || '—'})
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={onSaveCorte}
            title="Guardar foto del inventario actual para calcular consumo y merma"
          >
            📸 Guardar corte
          </button>
          <button type="button" className="btn-primary btn-sm" onClick={onAddIngrediente}>
            ＋ Nuevo ingrediente
          </button>
        </div>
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
            ['productos', '🍰 Productos'],
            ['subrecetas', '🥣 Subrecetas'],
            ['ingredientes', '🧂 Ingredientes'],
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
            placeholder="Buscar producto, subreceta o ingrediente..."
          />
          <select
            className="select-compact"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Ordenar inventario"
          >
            <option value="secciones">Por sección (A–Z)</option>
            <option value="stock-asc">Stock: Menor a mayor (sin stock primero)</option>
            <option value="stock-desc">Stock: Mayor a menor</option>
            <option value="alpha">Alfabético general (A–Z)</option>
          </select>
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

        {!list.length ? (
          <p className="muted">No hay elementos en esta vista.</p>
        ) : (
          sections.map((sec) => (
            <div key={sec.key} style={{ marginBottom: 18 }}>
              {sec.title && (
                <h3
                  style={{
                    margin: '0 0 10px',
                    paddingBottom: 6,
                    borderBottom: '2px solid var(--border)',
                    color: 'var(--malva)',
                    fontSize: '1.05rem',
                  }}
                >
                  {sec.title} ({sec.items.length})
                </h3>
              )}

              <div className="table-wrap desktop-only-table">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Categoría</th>
                      <th>Existencia (Stock)</th>
                      <th>Estado</th>
                      <th>Costo / Precio</th>
                      <th>Editar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sec.items.map((item) => {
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
                              {item.isSubreceta ? '🥣 ' : item.isProduct ? '🍰 ' : ''}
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
                              {item.isProduct && !item.isSubreceta
                                ? formatMoney(item.costoPromedio)
                                : item.isSubreceta
                                  ? '—'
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
                    })}
                  </tbody>
                </table>
              </div>

              <div className="ingredients-cards mobile-only-cards">
                {sec.items.map((item) => {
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
                          {item.isSubreceta ? '🥣 ' : item.isProduct ? '🍰 ' : ''}
                          {item.nombre}
                        </strong>
                        <span className={`stock-pill ${st.cls}`}>{st.label}</span>
                      </div>
                      <div className="ing-card-meta">
                        <span>
                          {item.categoria}
                          {!item.isSubreceta
                            ? ` · ${
                                item.isProduct
                                  ? formatMoney(item.costoPromedio)
                                  : `$${item.costoPromedio.toFixed(4)} / ${item.unidad}`
                              }`
                            : ''}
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
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
