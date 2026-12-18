import React, { useEffect, useState } from 'react';

export default function EditMovimientoModal({
  open,
  movimiento,
  catalogos,
  ingredientes,
  onClose,
  onStageEdit,
  onToast,
}) {
  const [fecha, setFecha] = useState('');
  const [tipo, setTipo] = useState('Venta');
  const [concepto, setConcepto] = useState('');
  const [categoria, setCategoria] = useState('');
  const [responsable, setResponsable] = useState('');
  const [metodoPago, setMetodoPago] = useState('');
  const [montoTotal, setMontoTotal] = useState('');
  const [estado, setEstado] = useState('Pagado');
  const [tienda, setTienda] = useState('');
  const [ingId, setIngId] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [unidad, setUnidad] = useState('g');
  const [notas, setNotas] = useState('');

  useEffect(() => {
    if (!open || !movimiento) return;
    setFecha(movimiento.fecha || '');
    setTipo(movimiento.tipo || 'Venta');
    setConcepto(movimiento.concepto || '');
    setCategoria(movimiento.categoria || '');
    setResponsable(movimiento.responsable || '');
    setMetodoPago(movimiento.metodo_pago || 'Efectivo');
    setMontoTotal(String(Number(movimiento.monto_total || 0)));
    setEstado(movimiento.estado || 'Pagado');
    setTienda(movimiento.tienda || '');
    setIngId(movimiento.ingrediente_id || '');
    setCantidad(movimiento.cantidad ? String(movimiento.cantidad) : '');
    setUnidad(movimiento.unidad || 'g');
    setNotas(movimiento.notas || '');
  }, [open, movimiento]);

  if (!open || !movimiento) return null;

  const cats =
    tipo === 'Venta'
      ? catalogos.categoriasVenta
      : tipo === 'Gasto'
        ? catalogos.categoriasGasto
        : catalogos.categoriasMerma;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!movimiento.id) {
      onToast?.('No se puede editar un registro sin ID válido.');
      return;
    }
    if (!concepto.trim()) {
      onToast?.('Escribe el concepto.');
      return;
    }
    onStageEdit({
      ...movimiento,
      fecha,
      tipo,
      concepto: concepto.trim(),
      categoria: categoria || cats[0] || '',
      responsable,
      metodo_pago: metodoPago,
      monto_total: parseFloat(montoTotal) || 0,
      estado,
      tienda: tienda.trim(),
      ingrediente_id: ingId,
      cantidad: parseFloat(cantidad) || 0,
      unidad,
      notas: notas.trim(),
    });
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editMovTitle"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card modal-card-sm">
        <div className="modal-header">
          <h2 id="editMovTitle">Editar movimiento ({movimiento.id})</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <p className="muted small-note" style={{ marginBottom: 10 }}>
            Los cambios se aplican al instante en pantalla. Presiona <strong>Guardar cambios</strong> en Historial para enviarlos en lote.
          </p>
          <div className="form-grid">
            <div className="field">
              <label>Fecha</label>
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </div>
            <div className="field">
              <label>Tipo</label>
              <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
                <option value="Venta">Venta</option>
                <option value="Gasto">Gasto</option>
                <option value="Muestra">Muestra</option>
                <option value="Merma">Merma</option>
              </select>
            </div>
            <div className="field field-full">
              <label>Concepto</label>
              <input type="text" value={concepto} onChange={(e) => setConcepto(e.target.value)} />
            </div>
            <div className="field">
              <label>Categoría</label>
              <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                {cats.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Monto ($)</label>
              <input
                type="number"
                step="0.01"
                value={montoTotal}
                onChange={(e) => setMontoTotal(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Responsable</label>
              <select value={responsable} onChange={(e) => setResponsable(e.target.value)}>
                {catalogos.familiares.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Estado</label>
              <select value={estado} onChange={(e) => setEstado(e.target.value)}>
                <option value="Pagado">Pagado</option>
                <option value="Por reembolsar">Por reembolsar</option>
                <option value="Pendiente">Pendiente</option>
              </select>
            </div>
            <div className="field field-full">
              <label>Tienda / Cliente / Lugar</label>
              <input type="text" value={tienda} onChange={(e) => setTienda(e.target.value)} />
            </div>
            {tipo === 'Gasto' && (
              <>
                <div className="field field-full">
                  <label>Ingrediente / Insumo (opcional)</label>
                  <select value={ingId} onChange={(e) => setIngId(e.target.value)}>
                    <option value="">— Ninguno —</option>
                    {ingredientes.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Cantidad</label>
                  <input
                    type="number"
                    step="0.01"
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Unidad</label>
                  <select value={unidad} onChange={(e) => setUnidad(e.target.value)}>
                    <option value="g">g</option>
                    <option value="ml">ml</option>
                    <option value="pza">pza</option>
                    <option value="kg">kg</option>
                    <option value="L">L</option>
                  </select>
                </div>
              </>
            )}
            <div className="field field-full">
              <label>Notas</label>
              <input type="text" value={notas} onChange={(e) => setNotas(e.target.value)} />
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Aplicar cambio
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
