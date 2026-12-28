import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_CATALOGOS,
  DEFAULT_INGREDIENTES,
  DEFAULT_PRODUCTS,
  STORAGE_KEYS,
} from './utils/constants.js';
import {
  addMonthsISO,
  generateClientTxId,
  getDaysUntilISO,
  getStockStatus,
  isSubrecetaProd,
  nextSequentialId,
  normalizeCantidad,
  todayISO,
} from './utils/formatters.js';
import { fetchAllFromSheet, postToSheet, uploadTicketPhotosToSheet } from './utils/api.js';
import { readBatchEdits, writeBatchEdits } from './utils/saveQueue.js';
import { sendPedidoPushNotification } from './utils/push.js';
import { useSaveQueue } from './hooks/useSaveQueue.js';

import Topbar from './components/Topbar.jsx';
import NavTabs from './components/NavTabs.jsx';
import ToastContainer from './components/ToastContainer.jsx';
import ChatRapidoView from './components/ChatRapidoView.jsx';
import RegistrarTab from './components/RegistrarTab.jsx';
import PedidosTab from './components/PedidosTab.jsx';
import InventarioTab from './components/InventarioTab.jsx';
import ProductosTab from './components/ProductosTab.jsx';
import HistorialTab from './components/HistorialTab.jsx';
import MesesTab from './components/MesesTab.jsx';
import ClientesTab from './components/ClientesTab.jsx';
import DashboardTab from './components/DashboardTab.jsx';

import PinModal from './components/modals/PinModal.jsx';
import SettingsModal from './components/modals/SettingsModal.jsx';
import IngredienteModal from './components/modals/IngredienteModal.jsx';
import ProductoModal from './components/modals/ProductoModal.jsx';
import PedidoModal from './components/modals/PedidoModal.jsx';
import ClienteModal from './components/modals/ClienteModal.jsx';
import TicketModal from './components/modals/TicketModal.jsx';
import EditMovimientoModal from './components/modals/EditMovimientoModal.jsx';
import MapRouteModal from './components/modals/MapRouteModal.jsx';

function readInitialLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOCAL_DATA);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        movimientos: parsed.movimientos || [],
        pagosMeses: parsed.pagosMeses || [],
        productos: parsed.productos?.length ? parsed.productos : structuredClone(DEFAULT_PRODUCTS),
        ingredientes: parsed.ingredientes?.length ? parsed.ingredientes : structuredClone(DEFAULT_INGREDIENTES),
        recetas: parsed.recetas || [],
        entregas: parsed.entregas || [],
        pedidos: parsed.pedidos || [],
        clientes: parsed.clientes || [],
        cortes: parsed.cortes || [],
        catalogos: parsed.catalogos || structuredClone(DEFAULT_CATALOGOS),
      };
    }
  } catch {}
  return {
    movimientos: [],
    pagosMeses: [],
    productos: structuredClone(DEFAULT_PRODUCTS),
    ingredientes: structuredClone(DEFAULT_INGREDIENTES),
    recetas: [],
    entregas: [],
    pedidos: [],
    clientes: [],
    cortes: [],
    catalogos: structuredClone(DEFAULT_CATALOGOS),
  };
}

function readGasSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GAS_SETTINGS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { precioLitro: 24, rendimiento: 12, idaVuelta: true };
}

export default function App() {
  const initial = useMemo(() => readInitialLocal(), []);

  const [scriptUrl, setScriptUrl] = useState(() => localStorage.getItem(STORAGE_KEYS.SCRIPT_URL) || '');
  const [pin, setPin] = useState(() => localStorage.getItem(STORAGE_KEYS.PIN) || '');
  const [responsable, setResponsable] = useState(
    () => localStorage.getItem(STORAGE_KEYS.RESPONSABLE) || initial.catalogos.familiares[0] || 'Alexia'
  );

  const [appMode, setAppMode] = useState('chat'); // 'chat' | 'menu'
  const [activeTab, setActiveTab] = useState('registrar');
  const [focusPedidoId, setFocusPedidoId] = useState(null);
  const [movimientos, setMovimientos] = useState(initial.movimientos);
  const [pagosMeses, setPagosMeses] = useState(initial.pagosMeses);
  const [productos, setProductos] = useState(initial.productos);
  const [ingredientes, setIngredientes] = useState(initial.ingredientes);
  const [recetas, setRecetas] = useState(initial.recetas);
  const [entregas, setEntregas] = useState(initial.entregas);
  const [pedidos, setPedidos] = useState(initial.pedidos);
  const [clientes, setClientes] = useState(initial.clientes);
  const [cortes, setCortes] = useState(initial.cortes);
  const [catalogos, setCatalogos] = useState(initial.catalogos);

  const [gasSettings, setGasSettings] = useState(readGasSettings);
  const [toasts, setToasts] = useState([]);
  const [pwaPrompt, setPwaPrompt] = useState(null);

  // Modals state
  const [pinOpen, setPinOpen] = useState(false);
  const [pinMessage, setPinMessage] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ingModal, setIngModal] = useState({ open: false, item: null });
  const [prodModal, setProdModal] = useState({ open: false, item: null });
  const [pedModal, setPedModal] = useState({ open: false, item: null });
  const [cliModal, setCliModal] = useState({ open: false, item: null });
  const [ticketModal, setTicketModal] = useState({ open: false, item: null });
  const [editMovModal, setEditMovModal] = useState({ open: false, item: null });
  const [mapModal, setMapModal] = useState({ open: false, mode: 'registrar', pedidoId: null });
  const [pickedLocations, setPickedLocations] = useState({ registrar: null, pedido: null, cliente: null, chat: null });

  // Batch edits state (respaldado en localStorage)
  const [pendingBatchEdits, setPendingBatchEdits] = useState(() => readBatchEdits());
  const [isSavingBatchEdits, setIsSavingBatchEdits] = useState(false);
  const preEditSnapshotRef = useRef(null);

  const showToast = useCallback((msg) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, msg }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Persistir datos locales cuando no hay Google Sheets (y también como caché offline)
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.LOCAL_DATA,
        JSON.stringify({
          movimientos,
          pagosMeses,
          productos,
          ingredientes,
          recetas,
          entregas,
          pedidos,
          clientes,
          cortes,
          catalogos,
        })
      );
    } catch {}
  }, [movimientos, pagosMeses, productos, ingredientes, recetas, entregas, pedidos, clientes, cortes, catalogos]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GAS_SETTINGS, JSON.stringify(gasSettings));
  }, [gasSettings]);

  useEffect(() => {
    writeBatchEdits(pendingBatchEdits);
  }, [pendingBatchEdits]);

  // PWA beforeinstallprompt
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setPwaPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!pwaPrompt) return;
    pwaPrompt.prompt();
    await pwaPrompt.userChoice;
    setPwaPrompt(null);
  };

  // Cola de guardado en segundo plano (0 ms)
  const handleQueueItemSynced = useCallback((item, res) => {
    if (res?.id && item.tempIds?.[0] && item.entity === 'pedido') {
      setPedidos((prev) =>
        prev.map((p) => (String(p.id) === String(item.tempIds[0]) ? { ...p, id: res.id } : p))
      );
    }
    if (res?.id && item.tempIds?.[0] && item.entity === 'cliente') {
      setClientes((prev) =>
        prev.map((c) => (String(c.id) === String(item.tempIds[0]) ? { ...c, id: res.id } : c))
      );
    }
    if (res?.id && item.tempIds?.[0] && item.entity === 'movimiento') {
      setMovimientos((prev) =>
        prev.map((m) => (String(m.id) === String(item.tempIds[0]) ? { ...m, id: res.id } : m))
      );
    }
  }, []);

  const saveQueue = useSaveQueue({
    scriptUrl,
    pin,
    onItemSynced: handleQueueItemSynced,
    onAuthError: (msg) => {
      setPin('');
      localStorage.removeItem(STORAGE_KEYS.PIN);
      setPinMessage(msg || 'PIN incorrecto.');
      setPinOpen(true);
    },
    onToast: showToast,
  });

  // Advertir si hay ediciones en lote pendientes
  const pendingEditsCount = Object.keys(pendingBatchEdits).length;
  useEffect(() => {
    if (pendingEditsCount === 0) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [pendingEditsCount]);

  // Cargar datos desde Google Sheets
  const loadFromSheet = useCallback(
    async (overrideUrl = scriptUrl, overridePin = pin) => {
      if (!overrideUrl) {
        setPinOpen(false);
        return;
      }
      if (!overridePin) {
        setPinMessage('');
        setPinOpen(true);
        return;
      }
      try {
        const data = await fetchAllFromSheet(overrideUrl, overridePin);
        if (data.authError) {
          setPin('');
          localStorage.removeItem(STORAGE_KEYS.PIN);
          setPinMessage('PIN incorrecto. Verifica el PIN configurado en Code.gs.');
          setPinOpen(true);
          return;
        }
        if (!data.ok) throw new Error(data.error || 'Error al leer Google Sheet');
        setPinOpen(false);
        const hasId = (row, key = 'id') => String(row?.[key] || '').trim() !== '';
        setMovimientos((data.movimientos || []).filter((r) => hasId(r, 'id')));
        setPagosMeses((data.pagosMeses || []).filter((r) => hasId(r, 'id_cuota')));
        setProductos((data.productos || []).filter((r) => hasId(r, 'id')));
        const rawIngs = (data.ingredientes || []).filter((r) => hasId(r, 'id'));
        setIngredientes(rawIngs.length ? rawIngs : structuredClone(DEFAULT_INGREDIENTES));
        setRecetas((data.recetas || []).filter((r) => hasId(r, 'id_receta')));
        setEntregas((data.entregas || []).filter((r) => hasId(r, 'id_entrega')));
        setPedidos((data.pedidos || []).filter((r) => hasId(r, 'id')));
        setClientes((data.clientes || []).filter((r) => hasId(r, 'id')));
        setCortes((data.cortes || []).filter((r) => hasId(r, 'id')));
        if (data.catalogos) {
          setCatalogos({
            categoriasVenta: data.catalogos.categoriasVenta?.length
              ? data.catalogos.categoriasVenta
              : DEFAULT_CATALOGOS.categoriasVenta,
            categoriasGasto: data.catalogos.categoriasGasto?.length
              ? data.catalogos.categoriasGasto
              : DEFAULT_CATALOGOS.categoriasGasto,
            categoriasMerma: DEFAULT_CATALOGOS.categoriasMerma,
            familiares: data.catalogos.familiares?.length
              ? data.catalogos.familiares
              : DEFAULT_CATALOGOS.familiares,
            metodosPago: data.catalogos.metodosPago?.length
              ? data.catalogos.metodosPago
              : DEFAULT_CATALOGOS.metodosPago,
          });
        }
        showToast('Sincronizado con Google Sheets.');
      } catch (err) {
        showToast(err.message || 'Sin conexión. Mostrando caché local.');
      }
    },
    [scriptUrl, pin, showToast]
  );

  // Deep-link desde notificaciones push (?tab=pedidos&pedido=PED-1 o ?tab=ingredientes)
  const applyDeepLink = useCallback((rawUrl) => {
    try {
      const parsed = new URL(rawUrl, window.location.origin);
      const tab = parsed.searchParams.get('tab');
      const pedId = parsed.searchParams.get('pedido');
      if (tab === 'pedidos') {
        setAppMode('menu');
        setActiveTab('pedidos');
        if (pedId) setFocusPedidoId(pedId);
        window.history.replaceState({}, '', '/');
      } else if (tab === 'ingredientes') {
        setAppMode('menu');
        setActiveTab('ingredientes');
        window.history.replaceState({}, '', '/');
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (window.location.search) {
      applyDeepLink(window.location.href);
    }
    const onSwMessage = (event) => {
      if (event.data?.type === 'MALVA_NAVIGATE' && event.data.url) {
        applyDeepLink(event.data.url);
      }
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
      return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
    }
    return undefined;
  }, [applyDeepLink]);

  useEffect(() => {
    if (scriptUrl) loadFromSheet(scriptUrl, pin);
  }, []);

  // Sumar stock local y remoto al comprar ingrediente/producto
  const applyStockDelta = useCallback(
    (updates) => {
      if (!updates?.length) return;
      updates.forEach((u) => {
        if (String(u.id).startsWith('PROD')) {
          setProductos((prev) =>
            prev.map((p) =>
              String(p.id) === String(u.id)
                ? {
                    ...p,
                    stock_actual: Number(
                      Math.max(0, Number(p.stock_actual || 0) + Number(u.delta || 0)).toFixed(2)
                    ),
                  }
                : p
            )
          );
        } else {
          setIngredientes((prev) =>
            prev.map((i) =>
              String(i.id) === String(u.id)
                ? {
                    ...i,
                    stock_actual: Number(
                      Math.max(0, Number(i.stock_actual || 0) + Number(u.delta || 0)).toFixed(2)
                    ),
                  }
                : i
            )
          );
        }
      });
      if (scriptUrl) {
        saveQueue.enqueue({
          clientTxId: generateClientTxId('STK'),
          entity: 'stock',
          tempIds: [],
          payload: { action: 'updateIngredienteStock', updates },
        });
      }
    },
    [scriptUrl, saveQueue]
  );

  // ---------- Envío optimista 0 ms desde RegistrarTab ----------
  const handleSubmitOptimistic = useCallback(
    async (data) => {
      const txId = generateClientTxId('MOV');

      if (data.kind === 'pedidoVentaBatch') {
        const ticketNo = nextSequentialId('TK', movimientos, 'no_ticket');
        const movs = data.items.map((it, idx) => ({
          id: nextSequentialId('MOV', movimientos, 'id', idx),
          fecha: data.fecha,
          tipo: 'Venta',
          concepto: `${it.nombre} (x${it.cantidad})`,
          categoria: data.categoria,
          responsable: data.responsable,
          metodo_pago: data.metodoPago,
          meses: 1,
          monto_total: Number((it.precioUnit * it.cantidad).toFixed(2)),
          estado: data.estado,
          notas: data.notas,
          no_ticket: ticketNo,
          tienda: '',
        }));
        if (data.envioMonto > 0) {
          movs.push({
            id: nextSequentialId('MOV', movimientos, 'id', movs.length),
            fecha: data.fecha,
            tipo: 'Venta',
            concepto: 'Envío / Gasolina',
            categoria: 'Envíos / Entregas',
            responsable: data.responsable,
            metodo_pago: data.metodoPago,
            meses: 1,
            monto_total: Number(data.envioMonto.toFixed(2)),
            estado: data.estado,
            notas: data.notas,
            no_ticket: ticketNo,
            tienda: '',
          });
        }
        setMovimientos((prev) => [...movs.slice().reverse(), ...prev]);
        showToast('Pedido registrado al instante.');
        saveQueue.enqueue({
          clientTxId: txId,
          entity: 'movimiento',
          tempIds: movs.map((m) => m.id),
          payload: { action: 'addMovimientosBatch', movimientos: movs, cuotas: [] },
        });
        return;
      }

      if (data.kind === 'gastoTicketBatch') {
        const ticketNo = nextSequentialId('TK', movimientos, 'no_ticket');
        let fotoUrl = '';
        if (data.photos?.length) {
          try {
            fotoUrl = await uploadTicketPhotosToSheet(
              scriptUrl,
              pin,
              data.photos,
              ticketNo,
              data.fecha
            );
          } catch {
            showToast('Ticket guardado, pero no se pudo subir la foto.');
          }
        }
        const movs = [];
        const cuotas = [];
        const stockAdds = [];
        data.items.forEach((it, idx) => {
          const targetIng = ingredientes.find((i) => String(i.id) === String(it.ingrediente_id));
          const targetProd = !targetIng
            ? productos.find((p) => String(p.id) === String(it.ingrediente_id))
            : null;
          const baseUnit = targetIng?.unidad_base || targetProd?.rendimiento_unidad || it.unidad;
          const norm = normalizeCantidad(it.cantidad, it.unidad, baseUnit);
          const movId = nextSequentialId('MOV', movimientos, 'id', idx);
          movs.push({
            id: movId,
            fecha: data.fecha,
            tipo: 'Gasto',
            concepto: it.concepto,
            categoria: it.categoria,
            responsable: data.responsable,
            metodo_pago: data.metodoPago,
            meses: data.meses,
            monto_total: Number(it.monto_total),
            estado: data.estado,
            notas: data.notas,
            no_ticket: ticketNo,
            tienda: data.tienda,
            ingrediente_id: it.ingrediente_id || '',
            cantidad: norm.cantidad,
            unidad: norm.unidad,
            foto_ticket: fotoUrl,
          });
          if (it.ingrediente_id && norm.cantidad > 0) {
            stockAdds.push({ id: it.ingrediente_id, delta: norm.cantidad });
          }
          if (data.meses > 1) {
            const base = Math.floor((it.monto_total / data.meses) * 100) / 100;
            const resto = Number((it.monto_total - base * data.meses).toFixed(2));
            for (let i = 0; i < data.meses; i++) {
              cuotas.push({
                id_cuota: nextSequentialId('CUO', [...pagosMeses, ...cuotas], 'id_cuota'),
                id_movimiento: movId,
                tipo: 'Gasto',
                concepto: it.concepto,
                responsable: data.responsable,
                numero_cuota: `${i + 1} de ${data.meses}`,
                fecha_cobro: addMonthsISO(data.fecha, i),
                monto_cuota: i === 0 ? Number((base + resto).toFixed(2)) : base,
                pagada: i === 0 && data.estado === 'Pagado',
              });
            }
          }
        });
        setMovimientos((prev) => [...movs.slice().reverse(), ...prev]);
        if (cuotas.length) setPagosMeses((prev) => [...prev, ...cuotas]);
        if (stockAdds.length) applyStockDelta(stockAdds);
        showToast('Ticket registrado al instante.');
        saveQueue.enqueue({
          clientTxId: txId,
          entity: 'movimiento',
          tempIds: movs.map((m) => m.id),
          payload: { action: 'addMovimientosBatch', movimientos: movs, cuotas },
        });
        return;
      }

      // Single movement
      const movId = nextSequentialId('MOV', movimientos, 'id');
      const noTicket =
        data.tipo === 'Gasto' || data.genTicket
          ? nextSequentialId('TK', movimientos, 'no_ticket')
          : '';
      let fotoTicket = '';
      if (data.tipo === 'Gasto' && data.photos?.length) {
        try {
          fotoTicket = await uploadTicketPhotosToSheet(
            scriptUrl,
            pin,
            data.photos,
            noTicket,
            data.fecha
          );
        } catch {
          showToast('Movimiento guardado, pero no se pudo subir la foto.');
        }
      }
      const nuevoMov = {
        id: movId,
        fecha: data.fecha,
        tipo: data.tipo,
        concepto: data.concepto,
        categoria: data.categoria,
        responsable: data.responsable,
        metodo_pago: data.metodoPago,
        meses: data.meses,
        monto_total: data.montoTotal,
        estado: data.estado,
        notas: data.notas,
        no_ticket: noTicket,
        tienda: data.tienda,
        ingrediente_id: data.ingredienteId,
        cantidad: data.cantidad,
        unidad: data.unidad,
        foto_ticket: fotoTicket,
      };
      const nuevasCuotas = [];
      if (data.meses > 1) {
        const base = Math.floor((data.montoTotal / data.meses) * 100) / 100;
        const resto = Number((data.montoTotal - base * data.meses).toFixed(2));
        for (let i = 0; i < data.meses; i++) {
          nuevasCuotas.push({
            id_cuota: nextSequentialId('CUO', pagosMeses, 'id_cuota', i),
            id_movimiento: movId,
            tipo: data.tipo,
            concepto: data.concepto,
            responsable: data.responsable,
            numero_cuota: `${i + 1} de ${data.meses}`,
            fecha_cobro: addMonthsISO(data.fecha, i),
            monto_cuota: i === 0 ? Number((base + resto).toFixed(2)) : base,
            pagada: i === 0 && data.estado === 'Pagado',
          });
        }
      }

      // 0 ms optimista
      setMovimientos((prev) => [nuevoMov, ...prev]);
      if (nuevasCuotas.length) setPagosMeses((prev) => [...prev, ...nuevasCuotas]);
      if (data.tipo === 'Gasto' && data.ingredienteId && data.cantidad > 0) {
        applyStockDelta([{ id: data.ingredienteId, delta: data.cantidad }]);
      }
      showToast('Guardado al instante (sincronizando en segundo plano).');
      saveQueue.enqueue({
        clientTxId: txId,
        entity: 'movimiento',
        tempIds: [movId],
        payload: { action: 'addMovimiento', movimiento: nuevoMov, cuotas: nuevasCuotas },
      });
    },
    [movimientos, pagosMeses, ingredientes, productos, scriptUrl, pin, saveQueue, applyStockDelta, showToast]
  );

  // ---------- Edición en lote de movimientos (con validación estricta de ID) ----------
  const handleStageMovimientoEdit = (updatedMov) => {
    const exists = movimientos.some((m) => String(m.id) === String(updatedMov.id));
    if (!exists || !updatedMov.id) {
      showToast('Error: El ID del registro no existe.');
      return;
    }
    if (!preEditSnapshotRef.current) {
      preEditSnapshotRef.current = movimientos;
    }
    setMovimientos((prev) =>
      prev.map((m) => (String(m.id) === String(updatedMov.id) ? updatedMov : m))
    );
    setPendingBatchEdits((prev) => ({
      ...prev,
      [String(updatedMov.id)]: { entity: 'movimiento', id: updatedMov.id, data: updatedMov },
    }));
    showToast('Cambio aplicado en pantalla. Pulsa "Guardar cambios" para enviarlo.');
  };

  const handleSaveBatchEdits = async () => {
    if (saveQueue.hasPending) {
      showToast('Espera a que termine la cola de guardado antes de enviar ediciones.');
      return;
    }
    const edits = Object.values(pendingBatchEdits);
    if (!edits.length) return;

    // Validación estricta de existencia de ID
    for (const e of edits) {
      if (!movimientos.some((m) => String(m.id) === String(e.id))) {
        showToast(`ID inválido detectado (${e.id}). Se canceló el envío.`);
        return;
      }
    }

    setIsSavingBatchEdits(true);
    try {
      if (scriptUrl) {
        await postToSheet(scriptUrl, pin, {
          action: 'batchEdit',
          clientTxId: generateClientTxId('EDIT'),
          edits,
        });
      }
      setPendingBatchEdits({});
      preEditSnapshotRef.current = null;
      showToast(`${edits.length} edición(es) guardada(s) en Google Sheets.`);
    } catch (err) {
      if (preEditSnapshotRef.current) {
        setMovimientos(preEditSnapshotRef.current);
      }
      showToast(err.message || 'Falló el envío en lote. Cambios revertidos.');
    } finally {
      setIsSavingBatchEdits(false);
    }
  };

  const handleDiscardBatchEdits = () => {
    if (preEditSnapshotRef.current) {
      setMovimientos(preEditSnapshotRef.current);
      preEditSnapshotRef.current = null;
    }
    setPendingBatchEdits({});
    showToast('Ediciones pendientes revertidas.');
  };

  // ---------- Acciones de Historial / Tickets / Meses ----------
  const handleMarkPaid = async (id) => {
    if (saveQueue.hasPending) {
      showToast('Espera a que termine la cola de guardado.');
      return;
    }
    try {
      await postToSheet(scriptUrl, pin, {
        action: 'updateEstadoMovimiento',
        clientTxId: generateClientTxId('EST'),
        id,
        estado: 'Pagado',
      });
      setMovimientos((prev) =>
        prev.map((m) => (String(m.id) === String(id) ? { ...m, estado: 'Pagado' } : m))
      );
      showToast('Marcado como pagado.');
    } catch (err) {
      showToast(err.message || 'No se pudo actualizar.');
    }
  };

  const handleDeleteMovimiento = async (id) => {
    if (saveQueue.hasPending) {
      showToast('Espera a que termine la cola de guardado antes de eliminar.');
      return;
    }
    if (!window.confirm('¿Eliminar este movimiento?')) return;
    try {
      await postToSheet(scriptUrl, pin, {
        action: 'deleteMovimiento',
        clientTxId: generateClientTxId('DEL'),
        id,
      });
      setMovimientos((prev) => prev.filter((m) => String(m.id) !== String(id)));
      setPagosMeses((prev) => prev.filter((c) => String(c.id_movimiento) !== String(id)));
      showToast('Movimiento eliminado.');
    } catch (err) {
      showToast(err.message || 'Error al eliminar.');
    }
  };

  const handleDeleteTicket = async (t) => {
    const ids = t.items.map((m) => String(m.id));
    await postToSheet(scriptUrl, pin, {
      action: 'deleteTicket',
      clientTxId: generateClientTxId('DTK'),
      ids,
      no_ticket: t.ticket,
    });
    const set = new Set(ids);
    setMovimientos((prev) => prev.filter((m) => !set.has(String(m.id))));
    setPagosMeses((prev) => prev.filter((c) => !set.has(String(c.id_movimiento))));
    showToast('Ticket eliminado.');
  };

  const handleToggleCuota = async (cuota) => {
    const nextPaid = !cuota.pagada;
    try {
      await postToSheet(scriptUrl, pin, {
        action: 'toggleCuotaPagada',
        clientTxId: generateClientTxId('CUO'),
        id_cuota: cuota.id_cuota,
        pagada: nextPaid,
      });
      setPagosMeses((prev) =>
        prev.map((c) => (c.id_cuota === cuota.id_cuota ? { ...c, pagada: nextPaid } : c))
      );
      showToast(nextPaid ? 'Cuota marcada como pagada.' : 'Cuota marcada como pendiente.');
    } catch (err) {
      showToast(err.message || 'Error al actualizar cuota.');
    }
  };

  // ---------- Inventario / Ingredientes / Productos ----------
  const handleAdjustStock = async (itemId, nextValOrDelta, isDelta) => {
    const isProd = String(itemId).startsWith('PROD');
    const list = isProd ? productos : ingredientes;
    const item = list.find((x) => String(x.id) === String(itemId));
    if (!item) return;
    const cur = Number(item.stock_actual || 0);
    const next = isDelta
      ? Math.max(0, Number((cur + Number(nextValOrDelta)).toFixed(2)))
      : Math.max(0, Number((Number(nextValOrDelta) || 0).toFixed(2)));
    if (isProd) {
      setProductos((prev) =>
        prev.map((p) => (String(p.id) === String(itemId) ? { ...p, stock_actual: next } : p))
      );
    } else {
      setIngredientes((prev) =>
        prev.map((i) => (String(i.id) === String(itemId) ? { ...i, stock_actual: next } : i))
      );
    }
    try {
      await postToSheet(scriptUrl, pin, {
        action: 'updateIngredienteStock',
        clientTxId: generateClientTxId('STK'),
        updates: [{ id: itemId, stock_actual: next }],
      });
    } catch (err) {
      showToast(err.message || 'No se pudo guardar inventario.');
    }
  };

  const handleSaveIngrediente = async (ing) => {
    const isEdit = Boolean(ing.id);
    const finalIng = { ...ing, id: ing.id || nextSequentialId('ING', ingredientes, 'id') };
    try {
      await postToSheet(scriptUrl, pin, {
        action: isEdit ? 'updateIngrediente' : 'addIngrediente',
        clientTxId: generateClientTxId('ING'),
        ingrediente: finalIng,
      });
      await postToSheet(scriptUrl, pin, {
        action: 'updateIngredienteStock',
        updates: [
          {
            id: finalIng.id,
            stock_actual: finalIng.stock_actual,
            stock_minimo: finalIng.stock_minimo,
          },
        ],
      }).catch(() => {});
      setIngredientes((prev) =>
        isEdit
          ? prev.map((i) => (String(i.id) === String(finalIng.id) ? finalIng : i))
          : [...prev, finalIng]
      );
      setIngModal({ open: false, item: null });
      showToast(isEdit ? 'Ingrediente actualizado.' : 'Ingrediente agregado.');
    } catch (err) {
      showToast(err.message || 'Error al guardar ingrediente.');
    }
  };

  const handleDeleteIngrediente = async (id) => {
    if (!window.confirm('¿Eliminar este ingrediente y quitarlo de las recetas?')) return;
    try {
      await postToSheet(scriptUrl, pin, { action: 'deleteIngrediente', id });
      setIngredientes((prev) => prev.filter((i) => String(i.id) !== String(id)));
      setRecetas((prev) => prev.filter((r) => String(r.id_ingrediente) !== String(id)));
      setIngModal({ open: false, item: null });
      showToast('Ingrediente eliminado.');
    } catch (err) {
      showToast(err.message || 'Error al eliminar.');
    }
  };

  const handleSaveProducto = async (prod, recipeItems) => {
    const isEdit = Boolean(prod.id);
    const finalProd = { ...prod, id: prod.id || nextSequentialId('PROD', productos, 'id') };
    try {
      await postToSheet(scriptUrl, pin, {
        action: isEdit ? 'updateProducto' : 'addProducto',
        clientTxId: generateClientTxId('PRD'),
        producto: finalProd,
      });
      await postToSheet(scriptUrl, pin, {
        action: 'saveReceta',
        id_producto: finalProd.id,
        items: recipeItems,
      });
      setProductos((prev) =>
        isEdit
          ? prev.map((p) => (String(p.id) === String(finalProd.id) ? finalProd : p))
          : [...prev, finalProd]
      );
      setRecetas((prev) => [
        ...prev.filter((r) => String(r.id_producto) !== String(finalProd.id)),
        ...recipeItems.map((it) => ({ ...it, id_producto: finalProd.id })),
      ]);
      setProdModal({ open: false, item: null });
      showToast(isEdit ? 'Producto actualizado.' : 'Producto agregado.');
    } catch (err) {
      showToast(err.message || 'Error al guardar producto.');
    }
  };

  const handleDeleteProducto = async (id) => {
    if (!window.confirm('¿Eliminar este producto y su receta?')) return;
    try {
      await postToSheet(scriptUrl, pin, { action: 'deleteProducto', id });
      setProductos((prev) => prev.filter((p) => String(p.id) !== String(id)));
      setRecetas((prev) => prev.filter((r) => String(r.id_producto) !== String(id)));
      setProdModal({ open: false, item: null });
      showToast('Producto eliminado.');
    } catch (err) {
      showToast(err.message || 'Error al eliminar.');
    }
  };

  // ---------- Pedidos ----------
  const handleSavePedido = async (ped) => {
    const isEdit = Boolean(ped.id);
    const finalPed = {
      ...ped,
      id: ped.id || nextSequentialId('PED', pedidos, 'id'),
      responsable,
    };
    setPedidos((prev) =>
      isEdit
        ? prev.map((p) => (String(p.id) === String(finalPed.id) ? { ...p, ...finalPed } : p))
        : [...prev, finalPed]
    );
    setPedModal({ open: false, item: null });
    setPickedLocations((prev) => ({ ...prev, pedido: null }));
    showToast(isEdit ? 'Pedido actualizado.' : 'Pedido guardado al instante.');
    saveQueue.enqueue({
      clientTxId: generateClientTxId('PED'),
      entity: 'pedido',
      tempIds: isEdit ? [] : [finalPed.id],
      payload: { action: isEdit ? 'updatePedido' : 'addPedido', pedido: finalPed },
    });
    if (!isEdit) {
      sendPedidoPushNotification({ pedido: finalPed, senderName: responsable, scriptUrl, pin });
    }
  };

  const handleDeliverPedido = async (ped) => {
    if (
      !window.confirm(
        `¿Marcar el pedido de ${ped.cliente} como entregado y registrar la venta?`
      )
    ) {
      return;
    }
    const movId = nextSequentialId('MOV', movimientos, 'id');
    const nuevoMov = {
      id: movId,
      fecha: todayISO(),
      tipo: 'Venta',
      concepto: `Pedido: ${ped.cliente}`,
      categoria: catalogos.categoriasVenta[0] || 'Venta de producto',
      responsable,
      metodo_pago: catalogos.metodosPago[0] || 'Efectivo',
      meses: 1,
      monto_total: Number(ped.total || 0),
      estado: 'Pagado',
      notas: `${ped.direccion || ''} ${ped.notas || ''}`.trim(),
      no_ticket: ped.no_ticket || '',
      tienda: ped.cliente || '',
    };
    setMovimientos((prev) => [nuevoMov, ...prev]);
    setPedidos((prev) =>
      prev.map((p) => (String(p.id) === String(ped.id) ? { ...p, estado: 'Entregado' } : p))
    );
    saveQueue.enqueue({
      clientTxId: generateClientTxId('MOV'),
      entity: 'movimiento',
      tempIds: [movId],
      payload: { action: 'addMovimiento', movimiento: nuevoMov, cuotas: [] },
    });
    saveQueue.enqueue({
      clientTxId: generateClientTxId('PED'),
      entity: 'pedido',
      tempIds: [],
      payload: { action: 'updatePedido', pedido: { id: ped.id, estado: 'Entregado' } },
    });
    showToast('Pedido entregado y venta registrada.');
  };

  const handleDeletePedido = async (id) => {
    if (!window.confirm('¿Eliminar este pedido?')) return;
    try {
      await postToSheet(scriptUrl, pin, { action: 'deletePedido', id });
      setPedidos((prev) => prev.filter((p) => String(p.id) !== String(id)));
      showToast('Pedido eliminado.');
    } catch (err) {
      showToast(err.message || 'No se pudo eliminar.');
    }
  };

  // ---------- Clientes ----------
  const handleSaveCliente = async (cli) => {
    const isEdit = Boolean(cli.id);
    const finalCli = { ...cli, id: cli.id || nextSequentialId('CLI', clientes, 'id') };
    setClientes((prev) =>
      isEdit
        ? prev.map((c) => (String(c.id) === String(finalCli.id) ? finalCli : c))
        : [...prev, finalCli]
    );
    setCliModal({ open: false, item: null });
    setPickedLocations((prev) => ({ ...prev, cliente: null }));
    showToast(isEdit ? 'Contacto actualizado.' : 'Contacto guardado al instante.');
    saveQueue.enqueue({
      clientTxId: generateClientTxId('CLI'),
      entity: 'cliente',
      tempIds: isEdit ? [] : [finalCli.id],
      payload: { action: isEdit ? 'updateCliente' : 'addCliente', cliente: finalCli },
    });
  };

  const handleDeleteCliente = async (id) => {
    if (!window.confirm('¿Eliminar este contacto?')) return;
    try {
      await postToSheet(scriptUrl, pin, { action: 'deleteCliente', id });
      setClientes((prev) => prev.filter((c) => String(c.id) !== String(id)));
      setCliModal({ open: false, item: null });
      showToast('Contacto eliminado.');
    } catch (err) {
      showToast(err.message || 'No se pudo eliminar.');
    }
  };

  const handleUpdateClienteDestino = (cliId, loc) => {
    const cli = clientes.find((c) => String(c.id) === String(cliId));
    if (!cli) return;
    const updated = {
      ...cli,
      direccion: loc.direccion || cli.direccion,
      lat: String(loc.lat),
      lng: String(loc.lng),
    };
    setClientes((prev) => prev.map((c) => (String(c.id) === String(cliId) ? updated : c)));
    saveQueue.enqueue({
      clientTxId: generateClientTxId('CLI'),
      entity: 'cliente',
      tempIds: [],
      payload: { action: 'updateCliente', cliente: updated },
    });
    showToast(`Destino guardado en ${cli.nombre}.`);
  };

  // ---------- WhatsApp Helpers ----------
  const handleShareTicketWa = (t) => {
    const lines = [
      '*MALVA · Comprobante*',
      `Ticket: #${t.ticket}`,
      `Fecha: ${t.fecha}`,
      t.tienda ? `Lugar / Cliente: ${t.tienda}` : '',
      '',
      ...t.items.map((it) => `• ${it.concepto}: $${Number(it.monto_total || 0).toFixed(2)}`),
      '',
      `*Total: $${Number(t.total || 0).toFixed(2)}*`,
    ].filter((l) => l !== '');
    const text = lines.join('\n');
    navigator.clipboard?.writeText?.(text).catch(() => {});
    showToast('Resumen copiado. Abriendo WhatsApp...');
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  const handleSharePedidoWa = (ped) => {
    let items = [];
    try {
      items = JSON.parse(ped.items_json || '[]');
    } catch {}
    // Usar siempre el NOMBRE FORMAL en WhatsApp (nunca el alias interno)
    const matchedCli = clientes.find(
      (c) =>
        c.nombre?.toLowerCase() === String(ped.cliente || '').toLowerCase() ||
        (c.alias && c.alias.toLowerCase() === String(ped.cliente || '').toLowerCase())
    );
    const formalName = matchedCli?.nombre || ped.cliente;
    const total = Number(ped.total || 0);
    const anticipo = Number(ped.anticipo || 0);
    const falta = Math.max(0, total - anticipo);
    const lines = [
      '*MALVA · Confirmación de Pedido*',
      `Cliente: ${formalName}`,
      `Entrega: ${ped.fecha_entrega}`,
      ped.direccion ? `Dirección: ${ped.direccion}` : '',
      '',
      ...items.map((it) => `• ${it.cantidad}× ${it.nombre}: $${Number(it.subtotal || 0).toFixed(2)}`),
      Number(ped.envio_monto || 0) > 0 ? `• Envío: $${Number(ped.envio_monto).toFixed(2)}` : '',
      '',
      `*Total: $${total.toFixed(2)}*`,
      anticipo > 0 ? `Anticipo: $${anticipo.toFixed(2)}` : '',
      `*Por pagar al entregar: $${falta.toFixed(2)}*`,
    ].filter(Boolean);
    const phone = String(ped.telefono || '').replace(/\D/g, '');
    const url =
      phone.length >= 10
        ? `https://wa.me/52${phone.slice(-10)}?text=${encodeURIComponent(lines.join('\n'))}`
        : `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
  };

  // Alertas automáticas:
  // 1) Pedidos a 3 días de entrega (máximo 1 vez al día por pedido)
  // 2) Inventario sin stock o por acabarse (cada 2 días)
  useEffect(() => {
    if (!scriptUrl || !pin) return;
    const today = todayISO();

    // Pedidos a 3 días
    const due3Key = 'malva_last_3day_alerts_v1';
    let sentMap = {};
    try {
      sentMap = JSON.parse(localStorage.getItem(due3Key) || '{}');
    } catch {}
    let changed = false;
    pedidos
      .filter((p) => p.estado !== 'Entregado' && getDaysUntilISO(p.fecha_entrega) === 3)
      .forEach((p) => {
        const tag = `${p.id}_${today}`;
        if (!sentMap[tag]) {
          sentMap[tag] = true;
          changed = true;
          sendPedidoPushNotification({
            pedido: p,
            senderName: 'Recordatorio (faltan 3 días)',
            scriptUrl,
            pin,
          });
        }
      });
    if (changed) {
      try {
        localStorage.setItem(due3Key, JSON.stringify(sentMap));
      } catch {}
    }

    // Inventario cada 2 días
    const stockAlertKey = 'malva_last_stock_alert_ts_v1';
    const lastTs = Number(localStorage.getItem(stockAlertKey) || 0);
    const twoDaysMs = 2 * 24 * 60 * 60 * 1000;
    if (Date.now() - lastTs >= twoDaysMs) {
      const lowItems = [
        ...productos
          .filter((p) => !isSubrecetaProd(p))
          .filter((p) => {
            const st = getStockStatus({
              stock_actual: p.stock_actual,
              stock_minimo: p.stock_minimo,
              unidad_base: p.rendimiento_unidad || 'pza',
            });
            return st.cls === 'out' || st.cls === 'low';
          })
          .map((p) => `${p.nombre} (${Number(p.stock_actual || 0)} ${p.rendimiento_unidad || 'pza'})`),
        ...ingredientes
          .filter((i) => {
            const st = getStockStatus(i);
            return st.cls === 'out' || st.cls === 'low';
          })
          .map((i) => `${i.nombre} (${Number(i.stock_actual || 0)} ${i.unidad_base || 'g'})`),
      ];
      if (lowItems.length > 0) {
        localStorage.setItem(stockAlertKey, String(Date.now()));
        postToSheet(scriptUrl, pin, { action: 'getPushSubs' })
          .then((res) => {
            const subs = Array.isArray(res?.subscriptions) ? res.subscriptions : [];
            if (!subs.length) return;
            return fetch('/api/push/notify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                title: `MALVA · Inventario bajo (${lowItems.length})`,
                body: lowItems.slice(0, 6).join(', ') + (lowItems.length > 6 ? '...' : ''),
                url: '/?tab=ingredientes',
                subscriptions: subs,
              }),
            });
          })
          .catch(() => {});
      }
    }
  }, [pedidos, productos, ingredientes, scriptUrl, pin]);

  // Badges de navegación
  const badges = useMemo(() => {
    const pendPed = pedidos.filter((p) => p.estado !== 'Entregado').length;
    const lowIng = ingredientes.filter((i) => {
      const st = getStockStatus(i);
      return st.cls === 'out' || st.cls === 'low';
    }).length;
    const lowProd = productos.filter((p) => {
      if (isSubrecetaProd(p)) return false;
      const st = getStockStatus({
        stock_actual: p.stock_actual,
        stock_minimo: p.stock_minimo,
        unidad_base: p.rendimiento_unidad || 'pza',
      });
      return st.cls === 'out' || st.cls === 'low';
    }).length;
    const pendMovs = movimientos.filter((m) => m.estado && m.estado !== 'Pagado').length;
    return {
      pedidos: pendPed,
      ingredientes: lowIng + lowProd,
      historial: pendMovs,
    };
  }, [pedidos, ingredientes, productos, movimientos]);

  // Crear y deshacer pedido rápido desde Chat
  const handleCreatePedidoFromChat = (ped) => {
    const finalPed = {
      ...ped,
      id: nextSequentialId('PED', pedidos, 'id'),
    };
    setPedidos((prev) => [...prev, finalPed]);
    saveQueue.enqueue({
      clientTxId: generateClientTxId('PED'),
      entity: 'pedido',
      tempIds: [finalPed.id],
      payload: { action: 'addPedido', pedido: finalPed },
    });
    sendPedidoPushNotification({ pedido: finalPed, senderName: responsable, scriptUrl, pin });
    return finalPed;
  };

  const handleUndoPedidoFromChat = (pedidoId) => {
    setPedidos((prev) => prev.filter((p) => String(p.id) !== String(pedidoId)));
    if (scriptUrl) {
      postToSheet(scriptUrl, pin, { action: 'deletePedido', id: pedidoId }).catch(() => {});
    }
    showToast('Pedido deshecho.');
  };

  // Guardar corte (snapshot) de inventario para estadísticas de consumo y merma
  const handleSaveCorteInventario = () => {
    const snapshot = [
      ...productos.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        stock: Number(p.stock_actual || 0),
        unidad: p.rendimiento_unidad || 'pza',
        tipo: isSubrecetaProd(p) ? 'subreceta' : 'producto',
      })),
      ...ingredientes.map((i) => ({
        id: i.id,
        nombre: i.nombre,
        stock: Number(i.stock_actual || 0),
        unidad: i.unidad_base || 'g',
        tipo: 'ingrediente',
      })),
    ];
    const corte = {
      id: nextSequentialId('CORTE', cortes, 'id'),
      fecha: todayISO(),
      responsable,
      snapshot_json: JSON.stringify(snapshot),
    };
    setCortes((prev) => [...prev, corte]);
    saveQueue.enqueue({
      clientTxId: generateClientTxId('CRT'),
      entity: 'corte',
      tempIds: [],
      payload: { action: 'saveCorteInventario', corte },
    });
    showToast(`Corte guardado (${corte.fecha}).`);
  };

  return (
    <>
      {appMode === 'chat' ? (
        <ChatRapidoView
          familiares={catalogos.familiares}
          responsable={responsable}
          onChangeResponsable={(val) => {
            setResponsable(val);
            localStorage.setItem(STORAGE_KEYS.RESPONSABLE, val);
          }}
          productos={productos}
          ingredientes={ingredientes}
          pedidos={pedidos}
          clientes={clientes}
          gasSettings={gasSettings}
          pickedLocation={pickedLocations.chat}
          onClearPickedLocation={() => setPickedLocations((prev) => ({ ...prev, chat: null }))}
          onOpenMapForChat={() => setMapModal({ open: true, mode: 'chat', pedidoId: null })}
          onOpenMapForPedido={(ped) =>
            setMapModal({ open: true, mode: 'chatPedido', pedidoId: ped.id })
          }
          onCreatePedidoFromChat={handleCreatePedidoFromChat}
          onUndoPedidoFromChat={handleUndoPedidoFromChat}
          onEditPedido={(item) => setPedModal({ open: true, item })}
          onDeliverPedido={handleDeliverPedido}
          onGoToFullMenu={() => setAppMode('menu')}
          onToast={showToast}
        />
      ) : (
        <div className="app-shell">
          <Topbar
            familiares={catalogos.familiares}
            responsable={responsable}
            onChangeResponsable={(val) => {
              setResponsable(val);
              localStorage.setItem(STORAGE_KEYS.RESPONSABLE, val);
            }}
            isConnected={Boolean(scriptUrl && pin)}
            onSyncNow={() => {
              if (saveQueue.pendingCount > 0) saveQueue.retry();
              loadFromSheet(scriptUrl, pin);
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            pendingCount={saveQueue.pendingCount}
            isSyncing={saveQueue.isSyncing}
            isPaused={saveQueue.isPaused}
            onRetryQueue={saveQueue.retry}
            onOpenChat={() => setAppMode('chat')}
          />

          <NavTabs activeTab={activeTab} onChangeTab={setActiveTab} badges={badges} />

          <main className="main-content">
        {activeTab === 'registrar' && (
          <RegistrarTab
            catalogos={catalogos}
            productos={productos}
            ingredientes={ingredientes}
            recetas={recetas}
            movimientos={movimientos}
            clientes={clientes}
            responsable={responsable}
            gasSettings={gasSettings}
            onChangeGasSettings={setGasSettings}
            pickedDelivery={pickedLocations.registrar}
            onOpenDeliveryMap={() => setMapModal({ open: true, mode: 'registrar' })}
            onSubmitOptimistic={handleSubmitOptimistic}
            onToast={showToast}
          />
        )}

        {activeTab === 'pedidos' && (
          <PedidosTab
            pedidos={pedidos}
            clientes={clientes}
            focusPedidoId={focusPedidoId}
            onClearFocusPedido={() => setFocusPedidoId(null)}
            pendingEntityIds={saveQueue.pendingEntityIds}
            hasPendingQueue={saveQueue.hasPending}
            onAddPedido={() => setPedModal({ open: true, item: null })}
            onEditPedido={(item) => setPedModal({ open: true, item })}
            onDeletePedido={handleDeletePedido}
            onDeliverPedido={handleDeliverPedido}
            onShareWhatsApp={handleSharePedidoWa}
          />
        )}

        {activeTab === 'ingredientes' && (
          <InventarioTab
            productos={productos}
            ingredientes={ingredientes}
            movimientos={movimientos}
            cortes={cortes}
            onSaveCorte={handleSaveCorteInventario}
            onAddIngrediente={() => setIngModal({ open: true, item: null })}
            onEditIngrediente={(item) => setIngModal({ open: true, item })}
            onEditProducto={(item) => setProdModal({ open: true, item })}
            onAdjustStock={handleAdjustStock}
          />
        )}

        {activeTab === 'productos' && (
          <ProductosTab
            productos={productos}
            ingredientes={ingredientes}
            recetas={recetas}
            movimientos={movimientos}
            onAddProducto={() => setProdModal({ open: true, item: null })}
            onEditProducto={(item) => setProdModal({ open: true, item })}
          />
        )}

        {activeTab === 'historial' && (
          <HistorialTab
            movimientos={movimientos}
            familiares={catalogos.familiares}
            pendingEntityIds={saveQueue.pendingEntityIds}
            hasPendingQueue={saveQueue.hasPending}
            pendingEditsCount={pendingEditsCount}
            isSavingBatchEdits={isSavingBatchEdits}
            onSaveBatchEdits={handleSaveBatchEdits}
            onDiscardBatchEdits={handleDiscardBatchEdits}
            onEditMovimiento={(item) => setEditMovModal({ open: true, item })}
            onMarkPaid={handleMarkPaid}
            onDeleteMovimiento={handleDeleteMovimiento}
            onOpenTicket={(item) => setTicketModal({ open: true, item })}
          />
        )}

        {activeTab === 'meses' && (
          <MesesTab
            pagosMeses={pagosMeses}
            onToggleCuota={handleToggleCuota}
            hasPendingQueue={saveQueue.hasPending}
          />
        )}

        {activeTab === 'clientes' && (
          <ClientesTab
            clientes={clientes}
            pendingEntityIds={saveQueue.pendingEntityIds}
            onAddCliente={() => setCliModal({ open: true, item: null })}
            onEditCliente={(item) => setCliModal({ open: true, item })}
            onUseForDelivery={(cli) => {
              setActiveTab('registrar');
              setPickedLocations((prev) => ({
                ...prev,
                registrar: {
                  dest: {
                    lat: parseFloat(cli.lat) || 0,
                    lng: parseFloat(cli.lng) || 0,
                    label: cli.direccion,
                  },
                },
              }));
              showToast(`Dirección de ${cli.nombre} lista para entrega.`);
            }}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardTab
            movimientos={movimientos}
            ingredientes={ingredientes}
            productos={productos}
            recetas={recetas}
            cortes={cortes}
          />
        )}
          </main>
        </div>
      )}

      {/* Modales */}
      <PinModal
        open={pinOpen}
        message={pinMessage}
        onSubmit={(enteredPin) => {
          setPin(enteredPin);
          localStorage.setItem(STORAGE_KEYS.PIN, enteredPin);
          loadFromSheet(scriptUrl, enteredPin);
        }}
      />

      <SettingsModal
        open={settingsOpen}
        scriptUrl={scriptUrl}
        pin={pin}
        responsable={responsable}
        familiares={catalogos.familiares}
        canInstallPwa={Boolean(pwaPrompt)}
        onInstallPwa={handleInstallPwa}
        onToast={showToast}
        onClose={() => setSettingsOpen(false)}
        onSaveConnection={async (url, nextPin) => {
          setScriptUrl(url);
          setPin(nextPin);
          localStorage.setItem(STORAGE_KEYS.SCRIPT_URL, url);
          localStorage.setItem(STORAGE_KEYS.PIN, nextPin);
          setSettingsOpen(false);
          await loadFromSheet(url, nextPin);
        }}
        onUseLocalMode={() => {
          setScriptUrl('');
          localStorage.removeItem(STORAGE_KEYS.SCRIPT_URL);
          setSettingsOpen(false);
          showToast('Modo Local activado.');
        }}
        onAddUser={async (name) => {
          const next = [...catalogos.familiares, name];
          setCatalogos((prev) => ({ ...prev, familiares: next }));
          await postToSheet(scriptUrl, pin, { action: 'updateFamiliares', familiares: next }).catch(() => {});
          showToast(`${name} agregado.`);
        }}
        onRemoveUser={async (name) => {
          const next = catalogos.familiares.filter((f) => f !== name);
          setCatalogos((prev) => ({ ...prev, familiares: next }));
          await postToSheet(scriptUrl, pin, { action: 'updateFamiliares', familiares: next }).catch(() => {});
          showToast(`${name} eliminado.`);
        }}
      />

      <IngredienteModal
        open={ingModal.open}
        ingrediente={ingModal.item}
        ingredientes={ingredientes}
        onClose={() => setIngModal({ open: false, item: null })}
        onSave={handleSaveIngrediente}
        onDelete={handleDeleteIngrediente}
        onToast={showToast}
      />

      <ProductoModal
        open={prodModal.open}
        producto={prodModal.item}
        productos={productos}
        ingredientes={ingredientes}
        recetas={recetas}
        movimientos={movimientos}
        onClose={() => setProdModal({ open: false, item: null })}
        onSave={handleSaveProducto}
        onDelete={handleDeleteProducto}
        onToast={showToast}
      />

      <PedidoModal
        open={pedModal.open}
        pedido={pedModal.item}
        productos={productos}
        clientes={clientes}
        gasPrecioLitro={gasSettings.precioLitro}
        gasRendimiento={gasSettings.rendimiento}
        idaVuelta={gasSettings.idaVuelta}
        pickedLocation={pickedLocations.pedido}
        onClose={() => setPedModal({ open: false, item: null })}
        onOpenMap={() => setMapModal({ open: true, mode: 'pedido' })}
        onSave={handleSavePedido}
        onUpdateClienteDestino={handleUpdateClienteDestino}
        onToast={showToast}
      />

      <ClienteModal
        open={cliModal.open}
        cliente={cliModal.item}
        pickedLocation={pickedLocations.cliente}
        onClose={() => setCliModal({ open: false, item: null })}
        onOpenMap={() => setMapModal({ open: true, mode: 'cliente' })}
        onSave={handleSaveCliente}
        onDelete={handleDeleteCliente}
        onToast={showToast}
      />

      <TicketModal
        open={ticketModal.open}
        ticket={ticketModal.item}
        hasPendingQueue={saveQueue.hasPending}
        onClose={() => setTicketModal({ open: false, item: null })}
        onDeleteTicket={handleDeleteTicket}
        onShareWhatsApp={handleShareTicketWa}
      />

      <EditMovimientoModal
        open={editMovModal.open}
        movimiento={editMovModal.item}
        catalogos={catalogos}
        ingredientes={ingredientes}
        onClose={() => setEditMovModal({ open: false, item: null })}
        onStageEdit={handleStageMovimientoEdit}
        onToast={showToast}
      />

      <MapRouteModal
        open={mapModal.open}
        mode={mapModal.mode === 'chatPedido' ? 'pedido' : mapModal.mode}
        gasPrecioLitro={gasSettings.precioLitro}
        gasRendimiento={gasSettings.rendimiento}
        idaVuelta={gasSettings.idaVuelta}
        onClose={() => setMapModal((prev) => ({ ...prev, open: false }))}
        onFinish={({ dest, distInfo }) => {
          const prevMode = mapModal.mode;
          const targetPedId = mapModal.pedidoId;
          setMapModal((prev) => ({ ...prev, open: false, pedidoId: null }));
          if (!dest) return;
          const payload = {
            direccion: dest.label || `${dest.lat.toFixed(5)}, ${dest.lng.toFixed(5)}`,
            lat: dest.lat.toFixed(6),
            lng: dest.lng.toFixed(6),
            dest,
            distInfo,
          };
          if (prevMode === 'chatPedido' && targetPedId) {
            const ped = pedidos.find((p) => String(p.id) === String(targetPedId));
            if (ped) {
              const oldEnvio = Number(ped.envio_monto || 0);
              const nextEnvio = Number(distInfo?.costo || 0);
              const baseItemsTotal = Math.max(0, Number(ped.total || 0) - oldEnvio);
              const nextTotal = Number((baseItemsTotal + nextEnvio).toFixed(2));
              const updated = {
                ...ped,
                direccion: payload.direccion,
                lat: payload.lat,
                lng: payload.lng,
                envio_monto: nextEnvio,
                total: nextTotal,
              };
              setPedidos((prev) =>
                prev.map((p) => (String(p.id) === String(targetPedId) ? updated : p))
              );
              saveQueue.enqueue({
                clientTxId: generateClientTxId('PED'),
                entity: 'pedido',
                tempIds: [],
                payload: { action: 'updatePedido', pedido: updated },
              });
              showToast(`Ubicación y envío ($${nextEnvio.toFixed(2)}) guardados. Total: $${nextTotal.toFixed(2)}`);
            }
            return;
          }
          setPickedLocations((prev) => ({ ...prev, [prevMode]: payload }));
        }}
        onToast={showToast}
      />

      <ToastContainer toasts={toasts} />
    </>
  );
}
