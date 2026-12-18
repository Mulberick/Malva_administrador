import React, { useEffect, useState } from 'react';
import { formatMoney, normalizeCantidad, normalizeExactName } from '../../utils/formatters.js';

export default function IngredienteModal({
  open,
  ingrediente,
  ingredientes,
  onClose,
  onSave,
  onDelete,
  onToast,
}) {
  const isEdit = Boolean(ingrediente?.id);
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('Ingredientes');
  const [unidadBase, setUnidadBase] = useState('g');
  const [precioCompra, setPrecioCompra] = useState('');
  const [cantCompra, setCantCompra] = useState('1');
  const [unidadCompra, setUnidadCompra] = useState('kg');
  const [costoManual, setCostoManual] = useState('');
  const [stockActual, setStockActual] = useState('');
  const [stockMinimo, setStockMinimo] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const base = ingrediente?.unidad_base || 'g';
    setNombre(ingrediente?.nombre || '');
    setCategoria(ingrediente?.categoria || 'Ingredientes');
    setUnidadBase(base);
    setCostoManual(
      ingrediente && Number(ingrediente.costo_unitario_manual) > 0
        ? String(ingrediente.costo_unitario_manual)
        : ''
    );
    setStockActual(ingrediente ? String(Number(ingrediente.stock_actual || 0)) : '');
    setStockMinimo(ingrediente ? String(Number(ingrediente.stock_minimo || 0)) : '');
    setPrecioCompra('');
    setCantCompra('1');
    setUnidadCompra(base === 'ml' ? 'L' : base === 'pza' ? 'pza' : 'kg');
  }, [open, ingrediente]);

  const precioNum = parseFloat(precioCompra) || 0;
  const cantNum = parseFloat(cantCompra) || 0;
  let calcPreview = `Ingresa precio y peso para calcular por ${unidadBase}.`;
  let computedPerUnit = null;
  if (precioNum > 0 && cantNum > 0) {
    const norm = normalizeCantidad(cantNum, unidadCompra, unidadBase);
    if (norm.cantidad > 0) {
      computedPerUnit = precioNum / norm.cantidad;
      calcPreview = `${formatMoney(precioNum)} ÷ ${Number(norm.cantidad.toFixed(2))} ${norm.unidad} = $${computedPerUnit.toFixed(4)} / ${unidadBase}`;
    }
  }

  useEffect(() => {
    if (computedPerUnit !== null) {
      setCostoManual(computedPerUnit.toFixed(4));
    }
  }, [computedPerUnit]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const clean = nombre.trim();
    if (!clean) {
      onToast?.('Escribe el nombre del ingrediente.');
      return;
    }
    const normNew = normalizeExactName(clean);
    const dup = (ingredientes || []).find(
      (i) => String(i.id) !== String(ingrediente?.id || '') && normalizeExactName(i.nombre) === normNew
    );
    if (dup) {
      onToast?.(`Ya existe el ingrediente "${dup.nombre}".`);
      return;
    }
    setBusy(true);
    try {
      await onSave({
        id: ingrediente?.id || '',
        nombre: clean,
        categoria,
        unidad_base: unidadBase,
        costo_unitario_manual: parseFloat(costoManual) || 0,
        stock_actual: parseFloat(stockActual) || 0,
        stock_minimo: parseFloat(stockMinimo) || 0,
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
      aria-labelledby="ingModalTitle"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card modal-card-sm">
        <div className="modal-header">
          <h2 id="ingModalTitle">{isEdit ? 'Editar ingrediente' : 'Agregar ingrediente'}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="ingNombre">Nombre</label>
            <input
              type="text"
              id="ingNombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Flor de Jamaica"
              required
            />
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="ingCategoria">Categoría</label>
              <select id="ingCategoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                <option value="Ingredientes">Ingredientes</option>
                <option value="Empaques">Empaques</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="ingUnidad">Unidad base</label>
              <select id="ingUnidad" value={unidadBase} onChange={(e) => setUnidadBase(e.target.value)}>
                <option value="g">g</option>
                <option value="ml">ml</option>
                <option value="pza">pza</option>
              </select>
            </div>
          </div>

          <div className="ing-calc-box">
            <label className="ing-calc-title">Calculadora rápida de precio</label>
            <div className="ing-calc-grid">
              <div className="field">
                <label htmlFor="ingPrecioCompra">Precio ($)</label>
                <input
                  type="number"
                  id="ingPrecioCompra"
                  step="0.01"
                  min="0"
                  value={precioCompra}
                  onChange={(e) => setPrecioCompra(e.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div className="field">
                <label htmlFor="ingCantCompra">Por cantidad</label>
                <input
                  type="number"
                  id="ingCantCompra"
                  step="0.01"
                  min="0"
                  value={cantCompra}
                  onChange={(e) => setCantCompra(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="ingUnidadCompra">Peso / Medida</label>
                <select
                  id="ingUnidadCompra"
                  value={unidadCompra}
                  onChange={(e) => setUnidadCompra(e.target.value)}
                >
                  <option value="kg">kg</option>
                  <option value="g">g</option>
                  <option value="oz">oz</option>
                  <option value="lb">lb</option>
                  <option value="L">L</option>
                  <option value="ml">ml</option>
                  <option value="pza">pza</option>
                </select>
              </div>
            </div>
            <p className="muted small-note">{calcPreview}</p>
          </div>

          <div className="field">
            <label htmlFor="ingCostoManual">Costo por unidad base ({unidadBase})</label>
            <div className="input-currency">
              <span>$</span>
              <input
                type="number"
                id="ingCostoManual"
                step="0.0001"
                min="0"
                value={costoManual}
                onChange={(e) => setCostoManual(e.target.value)}
                placeholder="0.0000"
              />
            </div>
          </div>

          <div className="form-grid" style={{ marginTop: 10 }}>
            <div className="field">
              <label htmlFor="ingStockActual">Existencia actual ({unidadBase})</label>
              <input
                type="number"
                id="ingStockActual"
                step="0.01"
                min="0"
                value={stockActual}
                onChange={(e) => setStockActual(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="field">
              <label htmlFor="ingStockMinimo">Aviso cuando quede menos de</label>
              <input
                type="number"
                id="ingStockMinimo"
                step="0.01"
                min="0"
                value={stockMinimo}
                onChange={(e) => setStockMinimo(e.target.value)}
                placeholder="0 (sin aviso)"
              />
            </div>
          </div>

          <div className="modal-actions modal-actions-between">
            {isEdit ? (
              <button
                type="button"
                className="btn-danger-outline btn-sm"
                disabled={busy}
                onClick={() => onDelete(ingrediente.id)}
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
