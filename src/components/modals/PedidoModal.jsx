import React, { useEffect, useState } from 'react';
import { formatMoney, haversineKm, isSubrecetaProd, todayISO } from '../../utils/formatters.js';
import { STORAGE_KEYS } from '../../utils/constants.js';

export default function PedidoModal({
  open,
  pedido,
  productos,
  clientes,
  gasPrecioLitro,
  gasRendimiento,
  idaVuelta,
  pickedLocation,
  onClose,
  onOpenMap,
  onSave,
  onUpdateClienteDestino,
  onToast,
}) {
  const isEdit = Boolean(pedido?.id);
  const [fechaEntrega, setFechaEntrega] = useState(todayISO());
  const [horaEntrega, setHoraEntrega] = useState('15:00');
  const [selectedCliId, setSelectedCliId] = useState('');
  const [cliente, setCliente] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [deliverySummary, setDeliverySummary] = useState('');
  const [items, setItems] = useState([]);
  const [prodId, setProdId] = useState('');
  const [tarifa, setTarifa] = useState('precio_cliente_individual');
  const [prodQty, setProdQty] = useState(1);
  const [envio, setEnvio] = useState('0');
  const [total, setTotal] = useState('0');
  const [anticipo, setAnticipo] = useState('0');
  const [notas, setNotas] = useState('');
  const [busy, setBusy] = useState(false);

  const sellable = (productos || []).filter((p) => !isSubrecetaProd(p));

  useEffect(() => {
    if (!open) return;
    setFechaEntrega(pedido?.fecha_entrega || todayISO());
    setHoraEntrega(pedido?.hora_entrega || '15:00');
    setSelectedCliId('');
    setCliente(pedido?.cliente || '');
    setTelefono(pedido?.telefono || '');
    setDireccion(pedido?.direccion || '');
    setLat(pedido?.lat || '');
    setLng(pedido?.lng || '');
    setDeliverySummary('');
    setEnvio(String(Number(pedido?.envio_monto || 0)));
    setTotal(String(Number(pedido?.total || 0)));
    setAnticipo(String(Number(pedido?.anticipo || 0)));
    setNotas(pedido?.notas || '');
    setProdId(sellable[0]?.id || '');
    setProdQty(1);
    try {
      setItems(pedido ? JSON.parse(pedido.items_json || '[]') : []);
    } catch {
      setItems([]);
    }
  }, [open, pedido]);

  useEffect(() => {
    if (!pickedLocation || !open) return;
    if (pickedLocation.direccion) setDireccion(pickedLocation.direccion);
    if (pickedLocation.lat !== undefined) setLat(String(pickedLocation.lat));
    if (pickedLocation.lng !== undefined) setLng(String(pickedLocation.lng));
    if (pickedLocation.distInfo) {
      const { costo, km, totalKm } = pickedLocation.distInfo;
      setEnvio(costo.toFixed(2));
      setDeliverySummary(
        `Envío: ${km.toFixed(1)} km${idaVuelta ? ` (i/v: ${totalKm.toFixed(1)} km)` : ''} → ${formatMoney(costo)}`
      );
      const itemsSum = items.reduce((s, it) => s + Number(it.subtotal || 0), 0);
      if (items.length > 0) setTotal((itemsSum + costo).toFixed(2));
    }
    if (selectedCliId && pickedLocation.lat !== undefined && pickedLocation.lng !== undefined) {
      onUpdateClienteDestino?.(selectedCliId, pickedLocation);
    }
  }, [pickedLocation]);

  if (!open) return null;

  const recalcWithItems = (nextItems, nextEnvioVal) => {
    const itemsSum = nextItems.reduce((s, it) => s + Number(it.subtotal || 0), 0);
    const envioNum = parseFloat(nextEnvioVal ?? envio) || 0;
    if (nextItems.length > 0) setTotal((itemsSum + envioNum).toFixed(2));
  };

  const handleSelectCliente = async (cliId) => {
    setSelectedCliId(cliId);
    const cli = (clientes || []).find((c) => String(c.id) === String(cliId));
    if (!cli) return;
    setCliente(cli.nombre);
    setTelefono(cli.telefono || '');
    setDireccion(cli.direccion || '');
    setLat(cli.lat || '');
    setLng(cli.lng || '');

    if (cli.lat && cli.lng) {
      setDeliverySummary('Calculando envío desde tu ubicación...');
      const dLat = parseFloat(cli.lat);
      const dLng = parseFloat(cli.lng);
      const getOrigin = () =>
        new Promise((resolve) => {
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
              () => {
                try {
                  resolve(JSON.parse(localStorage.getItem(STORAGE_KEYS.ORIGIN_BASE) || 'null'));
                } catch {
                  resolve(null);
                }
              },
              { timeout: 5000 }
            );
          } else {
            try {
              resolve(JSON.parse(localStorage.getItem(STORAGE_KEYS.ORIGIN_BASE) || 'null'));
            } catch {
              resolve(null);
            }
          }
        });
      const o = await getOrigin();
      if (!o) {
        setDeliverySummary('No se pudo obtener tu ubicación. Usa el botón de mapa.');
        return;
      }
      let km = haversineKm(o, { lat: dLat, lng: dLng }) * 1.3;
      try {
        const res = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${o.lng},${o.lat};${dLng},${dLat}?overview=false`
        );
        const data = await res.json();
        if (data.code === 'Ok' && data.routes?.[0]) km = data.routes[0].distance / 1000;
      } catch {}
      const totalKm = km * (idaVuelta ? 2 : 1);
      const rate = (Number(gasPrecioLitro) || 24) / Math.max(0.1, Number(gasRendimiento) || 12);
      const costo = Number((totalKm * rate).toFixed(2));
      setEnvio(costo.toFixed(2));
      recalcWithItems(items, costo);
      setDeliverySummary(
        `Envío rápido: ${km.toFixed(1)} km${idaVuelta ? ` (i/v: ${totalKm.toFixed(1)} km)` : ''} → ${formatMoney(costo)}`
      );
      onToast?.(`Envío calculado: ${formatMoney(costo)}`);
    }
  };

  const handleAddItem = () => {
    const prod = sellable.find((p) => String(p.id) === String(prodId));
    if (!prod) return;
    const qty = Math.max(1, parseInt(prodQty, 10) || 1);
    const tarifaLabel = tarifa === 'precio_cliente_mayoreo' ? 'Mayoreo' : 'Menudeo';
    const unit =
      tarifa === 'precio_cliente_mayoreo' && Number(prod.precio_cliente_mayoreo || 0) > 0
        ? Number(prod.precio_cliente_mayoreo)
        : Number(prod.precio_cliente_individual || 0);
    const next = [
      ...items,
      {
        id: prod.id,
        nombre: prod.nombre,
        cantidad: qty,
        tarifa: tarifaLabel,
        precio_unit: unit,
        subtotal: Number((unit * qty).toFixed(2)),
      },
    ];
    setItems(next);
    recalcWithItems(next);
    setProdQty(1);
  };

  const handleRemoveItem = (idx) => {
    const next = items.filter((_, i) => i !== idx);
    setItems(next);
    recalcWithItems(next);
  };

  const saldo = Math.max(0, (parseFloat(total) || 0) - (parseFloat(anticipo) || 0));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!cliente.trim()) {
      onToast?.('Escribe el nombre del cliente.');
      return;
    }
    setBusy(true);
    try {
      await onSave({
        id: pedido?.id || '',
        fecha_pedido: pedido?.fecha_pedido || todayISO(),
        fecha_entrega: fechaEntrega || todayISO(),
        hora_entrega: horaEntrega || '',
        cliente: cliente.trim(),
        telefono: telefono.trim(),
        direccion: direccion.trim(),
        lat,
        lng,
        items_json: JSON.stringify(items),
        envio_monto: parseFloat(envio) || 0,
        total: parseFloat(total) || 0,
        anticipo: parseFloat(anticipo) || 0,
        estado: pedido?.estado || 'Pendiente',
        notas: notas.trim(),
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
      aria-labelledby="pedidoModalTitle"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="pedidoModalTitle">{isEdit ? 'Editar Pedido' : 'Nuevo Pedido'}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="ped-section">
            <h4 className="ped-section-title">1. Entrega y cliente</h4>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="pedFechaEntrega">Fecha de entrega</label>
                <input
                  type="date"
                  id="pedFechaEntrega"
                  value={fechaEntrega}
                  onChange={(e) => setFechaEntrega(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="pedHoraEntrega">Hora aproximada</label>
                <input
                  type="time"
                  id="pedHoraEntrega"
                  value={horaEntrega}
                  onChange={(e) => setHoraEntrega(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="pedClienteSelect">Cliente guardado (opcional)</label>
                <select
                  id="pedClienteSelect"
                  value={selectedCliId}
                  onChange={(e) => handleSelectCliente(e.target.value)}
                >
                  <option value="">— Escribir cliente nuevo —</option>
                  {(clientes || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.alias ? `${c.alias} (${c.nombre})` : c.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="pedCliente">Nombre del cliente</label>
                <input
                  type="text"
                  id="pedCliente"
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  placeholder="Ej. Sra. Lupita"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="pedTelefono">Teléfono / WhatsApp (opcional)</label>
                <input
                  type="tel"
                  id="pedTelefono"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="Ej. 6671234567"
                />
              </div>
              <div className="field field-full">
                <label htmlFor="pedDireccion">Dirección de entrega (usa el mapa para calcular envío)</label>
                <div className="inline-input-btn-row">
                  <input
                    type="text"
                    id="pedDireccion"
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    placeholder="Toca el botón de mapa o escribe dirección..."
                  />
                  <button type="button" className="btn-secondary btn-sm" onClick={onOpenMap}>
                    🗺️ Calcular envío
                  </button>
                </div>
                {deliverySummary && <p className="muted small-note">{deliverySummary}</p>}
              </div>
            </div>
          </div>

          <div className="ped-section">
            <h4 className="ped-section-title">2. Agregar productos</h4>
            <div className="pedido-add-row">
              <select value={prodId} onChange={(e) => setProdId(e.target.value)}>
                {sellable.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
              <select value={tarifa} onChange={(e) => setTarifa(e.target.value)}>
                <option value="precio_cliente_individual">Menudeo</option>
                <option value="precio_cliente_mayoreo">Mayoreo</option>
              </select>
              <input
                type="number"
                min="1"
                step="1"
                value={prodQty}
                onChange={(e) => setProdQty(e.target.value)}
                aria-label="Cantidad"
              />
              <button type="button" className="btn-primary btn-sm" onClick={handleAddItem}>
                ＋ Agregar
              </button>
            </div>
          </div>

          {/* Ticket de restaurante con los productos ya agregados */}
          <div className="ped-ticket-box">
            <div className="ped-ticket-head">🧾 RESUMEN DEL PEDIDO</div>
            {!items.length ? (
              <p className="muted small-note" style={{ textAlign: 'center', margin: '8px 0' }}>
                Aún no has agregado productos.
              </p>
            ) : (
              <div>
                {items.map((it, idx) => (
                  <div key={`${it.id}-${idx}`} className="ped-ticket-line">
                    <span>
                      <strong>{it.cantidad}×</strong> {it.nombre}
                      {it.tarifa && (
                        <small
                          className="badge badge-neutral"
                          style={{ marginLeft: 6, fontSize: '0.7rem', padding: '1px 6px' }}
                        >
                          {it.tarifa}
                        </small>
                      )}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong>{formatMoney(it.subtotal)}</strong>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        style={{ minHeight: 30, padding: '2px 8px' }}
                        onClick={() => handleRemoveItem(idx)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
                <div className="ped-ticket-subtotal">
                  <span>Subtotal ({items.reduce((s, i) => s + Number(i.cantidad || 0), 0)} pza)</span>
                  <span>{formatMoney(items.reduce((s, i) => s + Number(i.subtotal || 0), 0))}</span>
                </div>
              </div>
            )}
          </div>

          <div className="ped-section">
            <h4 className="ped-section-title">3. Totales y pago</h4>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="pedEnvio">Costo de envío ($)</label>
                <input
                  type="number"
                  id="pedEnvio"
                  step="0.01"
                  min="0"
                  value={envio}
                  onChange={(e) => {
                    setEnvio(e.target.value);
                    recalcWithItems(items, e.target.value);
                  }}
                />
              </div>
              <div className="field">
                <label htmlFor="pedTotal">Total del pedido ($)</label>
                <input
                  type="number"
                  id="pedTotal"
                  step="0.01"
                  min="0"
                  value={total}
                  onChange={(e) => setTotal(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="pedAnticipo">Anticipo recibido ($)</label>
                <input
                  type="number"
                  id="pedAnticipo"
                  step="0.01"
                  min="0"
                  value={anticipo}
                  onChange={(e) => setAnticipo(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Falta por cobrar</label>
                <div className="cuota-preview">{formatMoney(saldo)}</div>
              </div>
              <div className="field field-full">
                <label htmlFor="pedNotas">Notas (dedicatoria, sabor, detalles...)</label>
                <input
                  type="text"
                  id="pedNotas"
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Ej. Letrero Feliz Cumpleaños..."
                />
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? 'Guardando...' : 'Guardar pedido'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
