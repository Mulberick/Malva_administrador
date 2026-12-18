import React, { useEffect, useState } from 'react';
import {
  formatMoney,
  getRecipeComponentStats,
  isSubrecetaProd,
  nextSequentialId,
  normalizeExactName,
} from '../../utils/formatters.js';

export default function ProductoModal({
  open,
  producto,
  productos,
  ingredientes,
  recetas,
  movimientos,
  onClose,
  onSave,
  onDelete,
  onToast,
}) {
  const isEdit = Boolean(producto?.id);
  const [nombre, setNombre] = useState('');
  const [pCliInd, setPCliInd] = useState('');
  const [pCliMay, setPCliMay] = useState('');
  const [pEmpInd, setPEmpInd] = useState('');
  const [pEmpMay, setPEmpMay] = useState('');
  const [notas, setNotas] = useState('');
  const [esSubreceta, setEsSubreceta] = useState(false);
  const [rendCant, setRendCant] = useState('1');
  const [rendUnidad, setRendUnidad] = useState('pza');
  const [recipeItems, setRecipeItems] = useState([]);
  const [compSelect, setCompSelect] = useState('');
  const [compQty, setCompQty] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNombre(producto?.nombre || '');
    setPCliInd(producto ? String(producto.precio_cliente_individual || 0) : '');
    setPCliMay(producto ? String(producto.precio_cliente_mayoreo || 0) : '');
    setPEmpInd(producto ? String(producto.precio_empresa_individual || 0) : '');
    setPEmpMay(producto ? String(producto.precio_empresa_mayoreo || 0) : '');
    setNotas(producto?.notas || '');
    setEsSubreceta(isSubrecetaProd(producto));
    setRendCant(String(producto?.rendimiento_cantidad || 1));
    setRendUnidad(producto?.rendimiento_unidad || 'pza');
    if (producto?.id) {
      setRecipeItems(
        (recetas || [])
          .filter((r) => String(r.id_producto) === String(producto.id))
          .map((r) => ({
            id_receta: r.id_receta,
            id_ingrediente: r.id_ingrediente,
            cantidad_receta: Number(r.cantidad_receta || 0),
          }))
      );
    } else {
      setRecipeItems([]);
    }
    setCompSelect(ingredientes?.[0]?.id || '');
    setCompQty('');
  }, [open, producto]);

  if (!open) return null;

  const subrecetasList = (productos || []).filter(
    (p) => isSubrecetaProd(p) && String(p.id) !== String(producto?.id || '')
  );

  const totalCost = recipeItems.reduce((sum, item) => {
    const comp = getRecipeComponentStats(
      item.id_ingrediente,
      productos,
      ingredientes,
      recetas,
      movimientos
    );
    return sum + Number(item.cantidad_receta || 0) * comp.costoPromedio;
  }, 0);

  const yieldQty = Math.max(0.0001, Number(rendCant) || 1);
  const costPerYield = totalCost / yieldQty;

  const handleAddRecipeItem = () => {
    if (!compSelect) return;
    const qty = parseFloat(compQty) || 0;
    if (qty <= 0) {
      onToast?.('Ingresa una cantidad mayor a 0.');
      return;
    }
    setRecipeItems((prev) => [
      ...prev,
      {
        id_receta: nextSequentialId('REC', [...(recetas || []), ...prev], 'id_receta'),
        id_ingrediente: compSelect,
        cantidad_receta: qty,
      },
    ]);
    setCompQty('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const clean = nombre.trim();
    if (!clean) {
      onToast?.('Escribe el nombre del producto.');
      return;
    }
    const normNew = normalizeExactName(clean);
    const dup = (productos || []).find(
      (p) => String(p.id) !== String(producto?.id || '') && normalizeExactName(p.nombre) === normNew
    );
    if (dup) {
      onToast?.(`Ya existe el producto "${dup.nombre}".`);
      return;
    }
    setBusy(true);
    try {
      await onSave(
        {
          id: producto?.id || '',
          nombre: clean,
          precio_cliente_individual: parseFloat(pCliInd) || 0,
          precio_cliente_mayoreo: parseFloat(pCliMay) || 0,
          precio_empresa_individual: parseFloat(pEmpInd) || 0,
          precio_empresa_mayoreo: parseFloat(pEmpMay) || 0,
          notas: notas.trim(),
          es_subreceta: esSubreceta,
          rendimiento_cantidad: Math.max(0.0001, parseFloat(rendCant) || 1),
          rendimiento_unidad: rendUnidad,
          stock_actual: Number(producto?.stock_actual || 0),
          stock_minimo: Number(producto?.stock_minimo || 0),
        },
        recipeItems
      );
    } finally {
      setBusy(false);
    }
  };

  const calcMargen = (precio) => {
    const p = parseFloat(precio) || 0;
    if (p <= 0) return '—';
    const gain = p - totalCost;
    const pct = (gain / p) * 100;
    return `${formatMoney(gain)} (${pct.toFixed(1)}%)`;
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="productModalTitle"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="productModalTitle">{isEdit ? 'Editar producto' : 'Agregar producto'}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="prodNombre">Nombre del producto</label>
            <input
              type="text"
              id="prodNombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Pay de jamaica individual"
              required
            />
          </div>

          <div className="subreceta-toggle-row">
            <label className="switch-label switch-compact">
              <input
                type="checkbox"
                checked={esSubreceta}
                onChange={(e) => setEsSubreceta(e.target.checked)}
              />
              <span>🥣 Es preparación / subreceta (ej. betún, mermelada)</span>
            </label>
          </div>

          {esSubreceta ? (
            <div className="subreceta-box">
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="prodRendCant">Rinde cantidad</label>
                  <input
                    type="number"
                    id="prodRendCant"
                    step="0.01"
                    min="0.01"
                    value={rendCant}
                    onChange={(e) => setRendCant(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="prodRendUnidad">Unidad</label>
                  <select
                    id="prodRendUnidad"
                    value={rendUnidad}
                    onChange={(e) => setRendUnidad(e.target.value)}
                  >
                    <option value="g">g</option>
                    <option value="ml">ml</option>
                    <option value="pza">pza</option>
                  </select>
                </div>
              </div>
              <p className="muted small-note">
                Costo por {rendUnidad}: <strong>${costPerYield.toFixed(4)}</strong>
              </p>
            </div>
          ) : (
            <div className="price-groups-grid">
              <div className="price-group-box">
                <h4>Cliente</h4>
                <div className="field">
                  <label>Individual ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={pCliInd}
                    onChange={(e) => setPCliInd(e.target.value)}
                  />
                  <small className="muted">Utilidad: {calcMargen(pCliInd)}</small>
                </div>
                <div className="field">
                  <label>Mayoreo ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={pCliMay}
                    onChange={(e) => setPCliMay(e.target.value)}
                  />
                  <small className="muted">Utilidad: {calcMargen(pCliMay)}</small>
                </div>
              </div>

              <div className="price-group-box">
                <h4>Empresa</h4>
                <div className="field">
                  <label>Individual ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={pEmpInd}
                    onChange={(e) => setPEmpInd(e.target.value)}
                  />
                  <small className="muted">Utilidad: {calcMargen(pEmpInd)}</small>
                </div>
                <div className="field">
                  <label>Mayoreo ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={pEmpMay}
                    onChange={(e) => setPEmpMay(e.target.value)}
                  />
                  <small className="muted">Utilidad: {calcMargen(pEmpMay)}</small>
                </div>
              </div>
            </div>
          )}

          <div className="recipe-editor-box" style={{ marginTop: 12 }}>
            <h4>Receta e ingredientes</h4>
            <div className="recipe-add-row">
              <select value={compSelect} onChange={(e) => setCompSelect(e.target.value)}>
                {subrecetasList.length > 0 && (
                  <optgroup label="🥣 Subrecetas">
                    {subrecetasList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre} ({p.rendimiento_unidad || 'g'})
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="🧂 Ingredientes / Empaques">
                  {(ingredientes || []).map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.nombre} ({i.unidad_base})
                    </option>
                  ))}
                </optgroup>
              </select>
              <input
                type="number"
                step="0.01"
                min="0"
                value={compQty}
                onChange={(e) => setCompQty(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddRecipeItem();
                  }
                }}
                placeholder="Cant."
              />
              <button type="button" className="btn-secondary btn-sm" onClick={handleAddRecipeItem}>
                ＋ Agregar
              </button>
            </div>

            <div className="recipe-items-list">
              {recipeItems.map((item, idx) => {
                const comp = getRecipeComponentStats(
                  item.id_ingrediente,
                  productos,
                  ingredientes,
                  recetas,
                  movimientos
                );
                const sub = Number(item.cantidad_receta || 0) * comp.costoPromedio;
                return (
                  <div key={`${item.id_receta}-${idx}`} className="recipe-item-row">
                    <span>
                      {comp.esSubreceta ? '🥣 ' : ''}
                      <strong>{comp.nombre}</strong> — {item.cantidad_receta} {comp.unidad} (
                      {formatMoney(sub)})
                    </span>
                    <button
                      type="button"
                      className="btn-outline btn-sm"
                      onClick={() => setRecipeItems((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pedido-total-bar" style={{ marginTop: 8 }}>
              <span>Costo total de producción ({recipeItems.length} ing.):</span>
              <strong>{formatMoney(totalCost)}</strong>
            </div>
          </div>

          <div className="field" style={{ marginTop: 10 }}>
            <label htmlFor="prodNotas">Notas (opcional)</label>
            <input
              type="text"
              id="prodNotas"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej. Molde #8, rinde 8 rebanadas..."
            />
          </div>

          <div className="modal-actions modal-actions-between">
            {isEdit ? (
              <button
                type="button"
                className="btn-danger-outline btn-sm"
                disabled={busy}
                onClick={() => onDelete(producto.id)}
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
                {busy ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Guardar producto'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
