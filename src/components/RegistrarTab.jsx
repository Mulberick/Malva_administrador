import React, { useEffect, useMemo, useState } from 'react';
import {
  formatMoney,
  getProductRecipeCost,
  haversineKm,
  isSubrecetaProd,
  normalizeCantidad,
  normalizeExactName,
  todayISO,
} from '../utils/formatters.js';
import { compressImageToJpeg } from '../utils/imageCompress.js';
import { readRegistrarDraft, writeRegistrarDraft } from '../utils/saveQueue.js';
import { STORAGE_KEYS } from '../utils/constants.js';

function loadTesseractScript() {
  if (window.Tesseract) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.onload = resolve;
    s.onerror = () => reject(new Error('No se pudo cargar el lector OCR'));
    document.head.appendChild(s);
  });
}

export default function RegistrarTab({
  catalogos,
  productos,
  ingredientes,
  recetas,
  movimientos,
  clientes,
  responsable,
  gasSettings,
  onChangeGasSettings,
  pickedDelivery,
  onOpenDeliveryMap,
  onSubmitOptimistic,
  onToast,
}) {
  const draft = useMemo(() => readRegistrarDraft(), []);
  const [tipo, setTipo] = useState(draft?.tipo || 'Venta');
  const [fecha, setFecha] = useState(draft?.fecha || todayISO());
  const [concepto, setConcepto] = useState(draft?.concepto || '');
  const [categoria, setCategoria] = useState(draft?.categoria || '');
  const [monto, setMonto] = useState(draft?.monto || '');
  const [metodoPago, setMetodoPago] = useState(draft?.metodoPago || catalogos.metodosPago[0] || 'Efectivo');
  const [estado, setEstado] = useState(draft?.estado || 'Pagado');
  const [notas, setNotas] = useState(draft?.notas || '');

  // Meses
  const [toggleMeses, setToggleMeses] = useState(false);
  const [mesesSelect, setMesesSelect] = useState('3');
  const [mesesCustom, setMesesCustom] = useState('4');

  // Venta simple / pedido entrega
  const [pedidoMode, setPedidoMode] = useState(false);
  const [ventaProdId, setVentaProdId] = useState('');
  const [ventaTarifa, setVentaTarifa] = useState('precio_cliente_individual');
  const [ventaQty, setVentaQty] = useState(1);
  const [ventaGenTicket, setVentaGenTicket] = useState(false);
  const [pedidoItems, setPedidoItems] = useState([]);
  const [pedProdId, setPedProdId] = useState('');
  const [pedTarifa, setPedTarifa] = useState('precio_cliente_individual');
  const [pedQty, setPedQty] = useState(1);
  const [pedClienteId, setPedClienteId] = useState('');
  const [envioMonto, setEnvioMonto] = useState('0');
  const [deliverySummary, setDeliverySummary] = useState('Presiona "Determinar ruta" para elegir origen y destino en el mapa.');

  // Gasto simple / multi / fotos
  const [gastoMulti, setGastoMulti] = useState(false);
  const [tienda, setTienda] = useState(draft?.tienda || '');
  const [gastoIngId, setGastoIngId] = useState('');
  const [gastoQty, setGastoQty] = useState('');
  const [gastoUnit, setGastoUnit] = useState('g');
  const [gastoPhotos, setGastoPhotos] = useState([]);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [gtItems, setGtItems] = useState([]);
  const [gtIngId, setGtIngId] = useState('');
  const [gtConcepto, setGtConcepto] = useState('');
  const [gtCat, setGtCat] = useState(catalogos.categoriasGasto[0] || '');
  const [gtQty, setGtQty] = useState('');
  const [gtUnit, setGtUnit] = useState('g');
  const [gtMonto, setGtMonto] = useState('');

  // Muestra / Merma
  const [mermaMotivo, setMermaMotivo] = useState('Muestra');
  const [mermaProdId, setMermaProdId] = useState('');
  const [mermaQty, setMermaQty] = useState(1);
  const [mermaTienda, setMermaTienda] = useState('');

  const [submitLock, setSubmitLock] = useState(false);

  const sellableProds = useMemo(
    () => (productos || []).filter((p) => !isSubrecetaProd(p)),
    [productos]
  );

  const knownStores = useMemo(() => {
    const s = new Set();
    (movimientos || []).forEach((m) => {
      if (m.tienda) s.add(String(m.tienda).trim());
    });
    return Array.from(s).sort();
  }, [movimientos]);

  const muestraSpots = useMemo(() => {
    return (clientes || [])
      .filter((c) => c.tipo === 'Tienda / Muestra' || c.tipo === 'Ambos')
      .map((c) => c.nombre);
  }, [clientes]);

  const activeCats =
    tipo === 'Venta'
      ? catalogos.categoriasVenta
      : tipo === 'Gasto'
        ? catalogos.categoriasGasto
        : catalogos.categoriasMerma;

  useEffect(() => {
    if (!activeCats.includes(categoria)) {
      setCategoria(activeCats[0] || '');
    }
  }, [tipo, activeCats]);

  useEffect(() => {
    if (!pedProdId && sellableProds.length) setPedProdId(sellableProds[0].id);
  }, [sellableProds, pedProdId]);

  useEffect(() => {
    if (pickedDelivery?.distInfo) {
      setEnvioMonto(pickedDelivery.distInfo.costo.toFixed(2));
      setDeliverySummary(
        `Distancia: ${pickedDelivery.distInfo.km.toFixed(1)} km${
          gasSettings.idaVuelta ? ` (i/v: ${pickedDelivery.distInfo.totalKm.toFixed(1)} km)` : ''
        } → ${formatMoney(pickedDelivery.distInfo.costo)}`
      );
    } else if (pickedDelivery?.dest?.label) {
      setDeliverySummary(`Destino: ${pickedDelivery.dest.label}`);
    }
  }, [pickedDelivery]);

  // Respaldar borrador en localStorage mientras el usuario captura
  useEffect(() => {
    const hasDraft = Boolean(concepto.trim() || monto || notas.trim() || tienda.trim());
    if (hasDraft) {
      writeRegistrarDraft({ tipo, fecha, concepto, categoria, monto, metodoPago, estado, notas, tienda });
    } else {
      writeRegistrarDraft(null);
    }
  }, [tipo, fecha, concepto, categoria, monto, metodoPago, estado, notas, tienda]);

  // Advertir al cerrar pestaña si hay borrador sin guardar
  useEffect(() => {
    const hasDraft = Boolean(concepto.trim() || monto || pedidoItems.length || gtItems.length);
    if (!hasDraft) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [concepto, monto, pedidoItems.length, gtItems.length]);

  const applyVentaAutofill = (pId, tar, qVal) => {
    const p = sellableProds.find((x) => String(x.id) === String(pId));
    if (!p) return;
    const qty = Math.max(1, parseInt(qVal, 10) || 1);
    const unitPrice = Number(p[tar] || 0);
    setConcepto(qty > 1 ? `${p.nombre} (x${qty})` : p.nombre);
    setMonto((unitPrice * qty).toFixed(2));
  };

  const applyMermaAutofill = (mot, pId, qVal) => {
    const p = sellableProds.find((x) => String(x.id) === String(pId));
    if (!p) return;
    const qty = Math.max(1, parseInt(qVal, 10) || 1);
    const unitCost = getProductRecipeCost(p.id, productos, ingredientes, recetas, movimientos);
    setConcepto(`${mot}: ${p.nombre} (x${qty})`);
    setMonto((unitCost * qty).toFixed(2));
  };

  const handlePhotoFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const next = [...gastoPhotos];
    for (const f of files) {
      try {
        const compressed = await compressImageToJpeg(f);
        next.push(compressed);
      } catch {
        onToast?.(`No se pudo procesar ${f.name}`);
      }
    }
    setGastoPhotos(next);
  };

  const runOcr = async () => {
    if (!gastoPhotos.length || ocrBusy) return;
    setOcrBusy(true);
    try {
      await loadTesseractScript();
      let fullText = '';
      for (const p of gastoPhotos) {
        const res = await window.Tesseract.recognize(p.dataUrl, 'spa');
        fullText += `\n${res?.data?.text || ''}`;
      }
      const lines = fullText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (!tienda.trim()) {
        const normFull = normalizeExactName(fullText);
        const match = knownStores.find((st) => normFull.includes(normalizeExactName(st)));
        if (match) setTienda(match);
      }

      const detected = [];
      lines.forEach((line) => {
        const normLine = normalizeExactName(line);
        const ing = (ingredientes || []).find((i) => {
          const normIng = normalizeExactName(i.nombre);
          return normIng.length >= 4 && normLine.includes(normIng);
        });
        if (!ing) return;
        const priceMatches = line.match(/(\d+[.,]\d{2})/g);
        const price = priceMatches
          ? parseFloat(priceMatches[priceMatches.length - 1].replace(',', '.'))
          : 0;
        if (price > 0) detected.push({ ing, price });
      });

      if (!detected.length) {
        onToast?.('No se detectaron ingredientes conocidos en la foto.');
        return;
      }
      if (detected.length === 1 && !gastoMulti) {
        const { ing, price } = detected[0];
        setGastoIngId(ing.id);
        setGastoUnit(ing.unidad_base || 'g');
        setConcepto(ing.nombre);
        setMonto(price.toFixed(2));
        onToast?.(`Detectado: ${ing.nombre} (${formatMoney(price)}). Verifica la cantidad.`);
        return;
      }
      setGastoMulti(true);
      setGtItems((prev) => [
        ...prev,
        ...detected.map(({ ing, price }) => ({
          concepto: ing.nombre,
          categoria: ing.categoria || 'Ingredientes',
          ingrediente_id: ing.id,
          cantidad: 0,
          unidad: ing.unidad_base || 'g',
          monto_total: Number(price.toFixed(2)),
        })),
      ]);
      onToast?.(`Se detectaron ${detected.length} ingrediente(s). Revisa cantidades.`);
    } catch (err) {
      onToast?.(err.message || 'No se pudo leer la imagen.');
    } finally {
      setOcrBusy(false);
    }
  };

  const handleSelectClienteDelivery = async (cliId) => {
    setPedClienteId(cliId);
    const cli = (clientes || []).find((c) => String(c.id) === String(cliId));
    if (!cli) return;
    if (!notas.trim()) setNotas(cli.nombre);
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
            resolve(null);
          }
        });
      const o = await getOrigin();
      if (!o) {
        setDeliverySummary(`Destino: ${cli.direccion || cli.nombre} (usa Determinar ruta)`);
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
      const totalKm = km * (gasSettings.idaVuelta ? 2 : 1);
      const rate = (Number(gasSettings.precioLitro) || 24) / Math.max(0.1, Number(gasSettings.rendimiento) || 12);
      const costo = Number((totalKm * rate).toFixed(2));
      setEnvioMonto(costo.toFixed(2));
      setDeliverySummary(
        `Envío a ${cli.nombre}: ${km.toFixed(1)} km${gasSettings.idaVuelta ? ` (i/v: ${totalKm.toFixed(1)} km)` : ''} → ${formatMoney(costo)}`
      );
      onToast?.(`Envío calculado: ${formatMoney(costo)}`);
    } else {
      setDeliverySummary(cli.direccion ? `Destino guardado: ${cli.direccion}` : `Cliente: ${cli.nombre}`);
    }
  };

  const resetFormInstant = () => {
    setConcepto('');
    setMonto('');
    setNotas('');
    setToggleMeses(false);
    setVentaProdId('');
    setVentaQty(1);
    setPedidoItems([]);
    setEnvioMonto('0');
    setGastoIngId('');
    setGastoQty('');
    setGtItems([]);
    setGtConcepto('');
    setGtQty('');
    setGtMonto('');
    setGastoPhotos([]);
    setMermaProdId('');
    setMermaQty(1);
    setMermaTienda('');
    writeRegistrarDraft(null);
  };

  const mesesCount = toggleMeses
    ? mesesSelect === 'custom'
      ? Math.max(2, parseInt(mesesCustom, 10) || 2)
      : parseInt(mesesSelect, 10) || 1
    : 1;

  const pedidoItemsTotal = pedidoItems.reduce((s, it) => s + it.precioUnit * it.cantidad, 0);
  const pedidoGrandTotal = pedidoItemsTotal + (parseFloat(envioMonto) || 0);
  const gtTotal = gtItems.reduce((s, it) => s + Number(it.monto_total || 0), 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitLock) return;

    // Venta en modo Pedido grande / con entrega
    if (tipo === 'Venta' && pedidoMode) {
      if (!pedidoItems.length) {
        onToast?.('Agrega al menos un producto al pedido.');
        return;
      }
      setSubmitLock(true);
      try {
        onSubmitOptimistic({
          kind: 'pedidoVentaBatch',
          fecha,
          items: pedidoItems,
          envioMonto: parseFloat(envioMonto) || 0,
          categoria: categoria || catalogos.categoriasVenta[0],
          responsable,
          metodoPago,
          estado,
          notas: notas.trim(),
          clienteId: pedClienteId,
        });
        resetFormInstant();
      } finally {
        setSubmitLock(false);
      }
      return;
    }

    // Gasto en modo Ticket con varios artículos
    if (tipo === 'Gasto' && gastoMulti) {
      if (!gtItems.length) {
        onToast?.('Agrega al menos un artículo al ticket.');
        return;
      }
      setSubmitLock(true);
      try {
        onSubmitOptimistic({
          kind: 'gastoTicketBatch',
          fecha,
          tienda: tienda.trim(),
          items: gtItems,
          photos: gastoPhotos,
          responsable,
          metodoPago,
          meses: mesesCount,
          estado,
          notas: notas.trim(),
        });
        resetFormInstant();
      } finally {
        setSubmitLock(false);
      }
      return;
    }

    // Registro simple (Venta, Gasto, Muestra o Merma)
    const montoNum = parseFloat(monto) || 0;
    if (!concepto.trim() || montoNum <= 0) {
      onToast?.('Completa concepto y monto mayor a 0.');
      return;
    }

    setSubmitLock(true);
    try {
      const targetIng = (ingredientes || []).find((i) => String(i.id) === String(gastoIngId));
      const targetProd = !targetIng
        ? (productos || []).find((p) => String(p.id) === String(gastoIngId))
        : null;
      const baseUnit = targetIng?.unidad_base || targetProd?.rendimiento_unidad || gastoUnit;
      const norm = normalizeCantidad(gastoQty, gastoUnit, baseUnit);

      onSubmitOptimistic({
        kind: 'singleMovimiento',
        fecha,
        tipo: tipo === 'Muestra' ? mermaMotivo : tipo,
        concepto: concepto.trim(),
        categoria: categoria || activeCats[0] || '',
        responsable,
        metodoPago,
        meses: tipo === 'Muestra' ? 1 : mesesCount,
        montoTotal: montoNum,
        estado,
        notas: notas.trim(),
        tienda: tipo === 'Gasto' ? tienda.trim() : tipo === 'Muestra' ? mermaTienda.trim() : '',
        ingredienteId: tipo === 'Gasto' ? gastoIngId : '',
        cantidad: tipo === 'Gasto' ? norm.cantidad : Number(ventaQty || 1),
        unidad: tipo === 'Gasto' ? norm.unidad : '',
        genTicket: tipo === 'Venta' && ventaGenTicket,
        photos: tipo === 'Gasto' ? gastoPhotos : [],
      });
      resetFormInstant();
    } finally {
      setSubmitLock(false);
    }
  };

  return (
    <section id="tab-registrar" className="tab-panel active">
      <div className="card form-card">
        <div className="card-header">
          <h2>Nuevo movimiento</h2>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="type-toggle" role="radiogroup" aria-label="Tipo de movimiento">
            <button
              type="button"
              className={`type-btn ${tipo === 'Venta' ? 'active-venta' : ''}`}
              onClick={() => setTipo('Venta')}
            >
              ＋ Venta
            </button>
            <button
              type="button"
              className={`type-btn ${tipo === 'Gasto' ? 'active-gasto' : ''}`}
              onClick={() => setTipo('Gasto')}
            >
              － Gasto
            </button>
            <button
              type="button"
              className={`type-btn ${tipo === 'Muestra' ? 'active-merma' : ''}`}
              onClick={() => setTipo('Muestra')}
            >
              🎁 Muestra / Merma
            </button>
          </div>

          {tipo === 'Muestra' && (
            <div className="merma-autofill-box">
              <div className="form-grid venta-autofill-grid">
                <div className="field">
                  <label>Motivo</label>
                  <select
                    value={mermaMotivo}
                    onChange={(e) => {
                      setMermaMotivo(e.target.value);
                      applyMermaAutofill(e.target.value, mermaProdId, mermaQty);
                    }}
                  >
                    <option value="Muestra">🎁 Muestra / Consignación</option>
                    <option value="Merma">🔥 Merma / Producto dañado</option>
                  </select>
                </div>
                <div className="field">
                  <label>Producto</label>
                  <select
                    value={mermaProdId}
                    onChange={(e) => {
                      setMermaProdId(e.target.value);
                      applyMermaAutofill(mermaMotivo, e.target.value, mermaQty);
                    }}
                  >
                    <option value="">— Captura manual —</option>
                    {sellableProds.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Cantidad</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={mermaQty}
                    onChange={(e) => {
                      setMermaQty(e.target.value);
                      applyMermaAutofill(mermaMotivo, mermaProdId, e.target.value);
                    }}
                  />
                </div>
                <div className="field field-full">
                  <label>Tienda / Empresa / Restaurante (opcional)</label>
                  <input
                    type="text"
                    list="clientesMuestraOptions"
                    value={mermaTienda}
                    onChange={(e) => setMermaTienda(e.target.value)}
                    placeholder="Ej. Café Central, Restaurante..."
                  />
                  <datalist id="clientesMuestraOptions">
                    {muestraSpots.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
              </div>
            </div>
          )}

          {tipo === 'Venta' && (
            <div className="venta-autofill-box">
              <div className="venta-mode-bar">
                <span className="venta-mode-title">Venta rápida</span>
                <label className="switch-label switch-compact">
                  <input
                    type="checkbox"
                    checked={pedidoMode}
                    onChange={(e) => setPedidoMode(e.target.checked)}
                  />
                  <span>🚚 Pedido grande / con entrega</span>
                </label>
              </div>

              {!pedidoMode ? (
                <div className="form-grid venta-autofill-grid">
                  <div className="field">
                    <label>Producto (autorrellena)</label>
                    <select
                      value={ventaProdId}
                      onChange={(e) => {
                        setVentaProdId(e.target.value);
                        applyVentaAutofill(e.target.value, ventaTarifa, ventaQty);
                      }}
                    >
                      <option value="">— Captura manual —</option>
                      {sellableProds.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Tipo de precio</label>
                    <select
                      value={ventaTarifa}
                      onChange={(e) => {
                        setVentaTarifa(e.target.value);
                        applyVentaAutofill(ventaProdId, e.target.value, ventaQty);
                      }}
                    >
                      <option value="precio_cliente_individual">Cliente · Individual</option>
                      <option value="precio_cliente_mayoreo">Cliente · Mayoreo</option>
                      <option value="precio_empresa_individual">Empresa · Individual</option>
                      <option value="precio_empresa_mayoreo">Empresa · Mayoreo</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Cantidad</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={ventaQty}
                      onChange={(e) => {
                        setVentaQty(e.target.value);
                        applyVentaAutofill(ventaProdId, ventaTarifa, e.target.value);
                      }}
                    />
                  </div>
                  <div className="field field-full">
                    <label className="switch-label switch-compact">
                      <input
                        type="checkbox"
                        checked={ventaGenTicket}
                        onChange={(e) => setVentaGenTicket(e.target.checked)}
                      />
                      <span>🧾 Generar ticket de venta (opcional)</span>
                    </label>
                  </div>
                </div>
              ) : (
                <div className="pedido-entrega-panel">
                  <div className="pedido-subblock">
                    <h4>1. Productos del pedido</h4>
                    <div className="pedido-add-row">
                      <select value={pedProdId} onChange={(e) => setPedProdId(e.target.value)}>
                        {sellableProds.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre}
                          </option>
                        ))}
                      </select>
                      <select value={pedTarifa} onChange={(e) => setPedTarifa(e.target.value)}>
                        <option value="precio_cliente_individual">Cliente · Indiv.</option>
                        <option value="precio_cliente_mayoreo">Cliente · May.</option>
                        <option value="precio_empresa_individual">Empresa · Indiv.</option>
                        <option value="precio_empresa_mayoreo">Empresa · May.</option>
                      </select>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={pedQty}
                        onChange={(e) => setPedQty(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => {
                          const p = sellableProds.find((x) => String(x.id) === String(pedProdId));
                          if (!p) return;
                          const q = Math.max(1, parseInt(pedQty, 10) || 1);
                          setPedidoItems((prev) => [
                            ...prev,
                            {
                              prodId: p.id,
                              nombre: p.nombre,
                              cantidad: q,
                              precioUnit: Number(p[pedTarifa] || 0),
                            },
                          ]);
                          setPedQty(1);
                        }}
                      >
                        ＋
                      </button>
                    </div>
                    <div className="recipe-items-list">
                      {pedidoItems.map((it, idx) => (
                        <div key={`${it.prodId}-${idx}`} className="recipe-item-row">
                          <span>
                            <strong>{it.cantidad}×</strong> {it.nombre} (
                            {formatMoney(it.precioUnit * it.cantidad)})
                          </span>
                          <button
                            type="button"
                            className="btn-outline btn-sm"
                            onClick={() => setPedidoItems((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pedido-subblock">
                    <div className="field field-full" style={{ marginBottom: 10 }}>
                      <label>Cliente guardado (opcional — llena dirección)</label>
                      <select
                        value={pedClienteId}
                        onChange={(e) => handleSelectClienteDelivery(e.target.value)}
                      >
                        <option value="">— Elegir cliente o usar mapa —</option>
                        {(clientes || []).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre} ({c.tipo})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="delivery-header-row">
                      <h4>2. Entrega y gasolina</h4>
                      <button type="button" className="btn-primary btn-sm" onClick={onOpenDeliveryMap}>
                        🗺️ Determinar ruta
                      </button>
                    </div>
                    <div className="gas-grid">
                      <div className="field">
                        <label>Gasolina ($/L)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={gasSettings.precioLitro}
                          onChange={(e) =>
                            onChangeGasSettings({ ...gasSettings, precioLitro: e.target.value })
                          }
                        />
                      </div>
                      <div className="field">
                        <label>Rendimiento (km/L)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={gasSettings.rendimiento}
                          onChange={(e) =>
                            onChangeGasSettings({ ...gasSettings, rendimiento: e.target.value })
                          }
                        />
                      </div>
                      <div className="field">
                        <label>Envío a cobrar ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={envioMonto}
                          onChange={(e) => setEnvioMonto(e.target.value)}
                        />
                      </div>
                    </div>
                    <label className="switch-label switch-compact">
                      <input
                        type="checkbox"
                        checked={gasSettings.idaVuelta}
                        onChange={(e) =>
                          onChangeGasSettings({ ...gasSettings, idaVuelta: e.target.checked })
                        }
                      />
                      <span>Ida y vuelta (×2)</span>
                    </label>
                    <p className="muted small-note">{deliverySummary}</p>
                  </div>

                  <div className="pedido-total-bar">
                    <span>Total del pedido:</span>
                    <strong>{formatMoney(pedidoGrandTotal)}</strong>
                  </div>
                </div>
              )}
            </div>
          )}

          {tipo === 'Gasto' && (
            <div className="gasto-ticket-box">
              <div className="venta-mode-bar">
                <span className="gasto-mode-title">Gasto rápido</span>
                <label className="switch-label switch-compact">
                  <input
                    type="checkbox"
                    checked={gastoMulti}
                    onChange={(e) => setGastoMulti(e.target.checked)}
                  />
                  <span>🧾 Ticket con varios artículos</span>
                </label>
              </div>

              <div className="form-grid">
                <div className="field field-full">
                  <label>Tienda / Proveedor (opcional)</label>
                  <input
                    type="text"
                    list="tiendaOptions"
                    value={tienda}
                    onChange={(e) => setTienda(e.target.value)}
                    placeholder="Ej. Sam's Club, Teresita..."
                  />
                  <datalist id="tiendaOptions">
                    {knownStores.map((st) => (
                      <option key={st} value={st} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="gasto-photos-box">
                <div className="gasto-photos-actions">
                  <label className="btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    📷 Tomar foto
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        handlePhotoFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <label className="btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    🖼️ Galería / archivos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        handlePhotoFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {gastoPhotos.length > 0 && (
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      disabled={ocrBusy}
                      onClick={runOcr}
                    >
                      {ocrBusy ? 'Leyendo ticket...' : '🔍 Leer ingredientes (OCR)'}
                    </button>
                  )}
                </div>
                {gastoPhotos.length > 0 && (
                  <div className="photos-preview-strip">
                    {gastoPhotos.map((p, idx) => (
                      <div key={idx} className="photo-thumb-wrap">
                        <img src={p.dataUrl} alt={`Foto ticket ${idx + 1}`} />
                        <button
                          type="button"
                          aria-label="Quitar foto"
                          onClick={() =>
                            setGastoPhotos((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {!gastoMulti ? (
                <div className="form-grid">
                  <div className="field field-full">
                    <label>Producto / Ingrediente / Insumo (opcional — suma a inventario)</label>
                    <select
                      value={gastoIngId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setGastoIngId(val);
                        const ing = (ingredientes || []).find((i) => String(i.id) === String(val));
                        const prod = !ing
                          ? sellableProds.find((p) => String(p.id) === String(val))
                          : null;
                        if (ing) {
                          setGastoUnit(ing.unidad_base || 'g');
                          if (!concepto.trim()) setConcepto(ing.nombre);
                        } else if (prod) {
                          setGastoUnit(prod.rendimiento_unidad || 'pza');
                          if (!concepto.trim()) setConcepto(prod.nombre);
                        }
                      }}
                    >
                      <option value="">— Compra general / No aplica —</option>
                      {sellableProds.length > 0 && (
                        <optgroup label="🍰 Productos disponibles (suma a inventario)">
                          {sellableProds.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nombre} ({p.rendimiento_unidad || 'pza'})
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="🧂 Ingredientes y empaques">
                        {(ingredientes || []).map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.nombre} ({i.unidad_base})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                  <div className="field">
                    <label>Cantidad comprada</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={gastoQty}
                      onChange={(e) => setGastoQty(e.target.value)}
                      placeholder="Ej. 1000"
                    />
                  </div>
                  <div className="field">
                    <label>Unidad</label>
                    <select value={gastoUnit} onChange={(e) => setGastoUnit(e.target.value)}>
                      <option value="g">g</option>
                      <option value="kg">kg</option>
                      <option value="oz">oz</option>
                      <option value="lb">lb</option>
                      <option value="ml">ml</option>
                      <option value="L">L</option>
                      <option value="pza">pza</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="pedido-entrega-panel">
                  <div className="pedido-subblock">
                    <h4>Artículos del ticket</h4>
                    <div className="form-grid">
                      <div className="field field-full">
                        <label>Producto / Ingrediente (opcional)</label>
                        <select
                          value={gtIngId}
                          onChange={(e) => {
                            const val = e.target.value;
                            setGtIngId(val);
                            const ing = (ingredientes || []).find((i) => String(i.id) === String(val));
                            const prod = !ing
                              ? sellableProds.find((p) => String(p.id) === String(val))
                              : null;
                            if (ing) {
                              setGtUnit(ing.unidad_base || 'g');
                              if (!gtConcepto.trim()) setGtConcepto(ing.nombre);
                            } else if (prod) {
                              setGtUnit(prod.rendimiento_unidad || 'pza');
                              if (!gtConcepto.trim()) setGtConcepto(prod.nombre);
                            }
                          }}
                        >
                          <option value="">— Compra general / No aplica —</option>
                          {sellableProds.length > 0 && (
                            <optgroup label="🍰 Productos disponibles">
                              {sellableProds.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.nombre}
                                </option>
                              ))}
                            </optgroup>
                          )}
                          <optgroup label="🧂 Ingredientes y empaques">
                            {(ingredientes || []).map((i) => (
                              <option key={i.id} value={i.id}>
                                {i.nombre}
                              </option>
                            ))}
                          </optgroup>
                        </select>
                      </div>
                      <div className="field">
                        <label>Concepto</label>
                        <input
                          type="text"
                          value={gtConcepto}
                          onChange={(e) => setGtConcepto(e.target.value)}
                          placeholder="Ej. Queso crema..."
                        />
                      </div>
                      <div className="field">
                        <label>Categoría</label>
                        <select value={gtCat} onChange={(e) => setGtCat(e.target.value)}>
                          {catalogos.categoriasGasto.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label>Cantidad</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={gtQty}
                          onChange={(e) => setGtQty(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label>Unidad</label>
                        <select value={gtUnit} onChange={(e) => setGtUnit(e.target.value)}>
                          <option value="g">g</option>
                          <option value="kg">kg</option>
                          <option value="oz">oz</option>
                          <option value="lb">lb</option>
                          <option value="ml">ml</option>
                          <option value="L">L</option>
                          <option value="pza">pza</option>
                        </select>
                      </div>
                      <div className="field">
                        <label>Costo ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={gtMonto}
                          onChange={(e) => setGtMonto(e.target.value)}
                        />
                      </div>
                      <div className="field gt-add-btn-wrap">
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          onClick={() => {
                            const amt = parseFloat(gtMonto) || 0;
                            if (!gtConcepto.trim() || amt <= 0) {
                              onToast?.('Escribe concepto y costo mayor a 0.');
                              return;
                            }
                            setGtItems((prev) => [
                              ...prev,
                              {
                                concepto: gtConcepto.trim(),
                                categoria: gtCat || catalogos.categoriasGasto[0],
                                ingrediente_id: gtIngId,
                                cantidad: parseFloat(gtQty) || 0,
                                unidad: gtUnit,
                                monto_total: amt,
                              },
                            ]);
                            setGtIngId('');
                            setGtConcepto('');
                            setGtQty('');
                            setGtMonto('');
                          }}
                        >
                          ＋ Agregar al ticket
                        </button>
                      </div>
                    </div>
                    <div className="recipe-items-list" style={{ marginTop: 10 }}>
                      {gtItems.map((it, idx) => (
                        <div key={idx} className="recipe-item-row">
                          <span>
                            <strong>{it.concepto}</strong> ({formatMoney(it.monto_total)})
                          </span>
                          <button
                            type="button"
                            className="btn-outline btn-sm"
                            onClick={() => setGtItems((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="pedido-total-bar">
                    <span>Total del ticket ({gtItems.length} art.):</span>
                    <strong>{formatMoney(gtTotal)}</strong>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="form-grid" style={{ marginTop: 12 }}>
            <div className="field">
              <label>Fecha</label>
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
            </div>

            {!((tipo === 'Venta' && pedidoMode) || (tipo === 'Gasto' && gastoMulti)) && (
              <>
                <div className="field">
                  <label>Monto total ($)</label>
                  <div className="input-currency">
                    <span>$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={monto}
                      onChange={(e) => setMonto(e.target.value)}
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>
                <div className="field field-full">
                  <label>Concepto</label>
                  <input
                    type="text"
                    value={concepto}
                    onChange={(e) => setConcepto(e.target.value)}
                    placeholder="Ej. Pay de jamaica, Harina..."
                    required
                  />
                </div>
                <div className="field">
                  <label>Categoría</label>
                  <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                    {activeCats.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="field">
              <label>Método de pago</label>
              <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)}>
                {catalogos.metodosPago.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Estado</label>
              <select value={estado} onChange={(e) => setEstado(e.target.value)}>
                <option value="Pagado">Pagado / Cobrado</option>
                <option value="Por reembolsar">Por reembolsar (pagó de su bolsa)</option>
                <option value="Pendiente">Pendiente</option>
              </select>
            </div>
          </div>

          {tipo !== 'Muestra' && (
            <div className="installments-box">
              <div className="installments-header">
                <label className="switch-label">
                  <input
                    type="checkbox"
                    checked={toggleMeses}
                    onChange={(e) => setToggleMeses(e.target.checked)}
                  />
                  <span>¿Se paga o cobra a meses?</span>
                </label>
              </div>
              {toggleMeses && (
                <div className="installments-body">
                  <div className="form-grid">
                    <div className="field">
                      <label>Número de meses</label>
                      <select value={mesesSelect} onChange={(e) => setMesesSelect(e.target.value)}>
                        <option value="3">3 meses</option>
                        <option value="6">6 meses</option>
                        <option value="9">9 meses</option>
                        <option value="12">12 meses</option>
                        <option value="18">18 meses</option>
                        <option value="custom">Otro...</option>
                      </select>
                    </div>
                    {mesesSelect === 'custom' && (
                      <div className="field">
                        <label>Meses exactos</label>
                        <input
                          type="number"
                          min="2"
                          max="48"
                          value={mesesCustom}
                          onChange={(e) => setMesesCustom(e.target.value)}
                        />
                      </div>
                    )}
                    <div className="field">
                      <label>Cuota mensual estimada</label>
                      <div className="cuota-preview">
                        {formatMoney(((parseFloat(monto) || gtTotal) || 0) / Math.max(1, mesesCount))}{' '}
                        / mes ({mesesCount}m)
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="field field-full">
            <label>Notas (opcional)</label>
            <input
              type="text"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Proveedor, cliente, número de pedido..."
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary btn-lg" disabled={submitLock}>
              Guardar movimiento
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
