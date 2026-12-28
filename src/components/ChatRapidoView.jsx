import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatFriendlyDueDate,
  formatMoney,
  getDaysUntilISO,
  getStockStatus,
  haversineKm,
  isSubrecetaProd,
  todayISO,
} from '../utils/formatters.js';
import { parseChatMessage } from '../utils/chatParser.js';
import { STORAGE_KEYS } from '../utils/constants.js';
import { APP_VERSION, isDevChannel } from '../utils/version.js';

const CHAT_STORAGE_KEY = 'malva_chat_messages_v1';

function nowHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function loadChatMessages() {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch {}
  return [
    {
      id: 'welcome-1',
      from: 'bot',
      sender: 'MALVA Bot',
      time: nowHHMM(),
      text: '¡Hola! Escribe tu pedido como en WhatsApp y presiona Enter.\nEjemplos:\n• 2 pay jamaica grande mañana\n• 1 pastel zanahoria pasado mañana Sra. Lupita\n• Toca 📍 para agregar ubicación y costo de envío.\n• Escribe "inventario", "faltantes" o "pedidos".',
    },
  ];
}

function getPedidoCardUrgency(fechaEntrega) {
  const diff = getDaysUntilISO(fechaEntrega);
  const label = formatFriendlyDueDate(fechaEntrega);
  if (diff < 0) return { cardCls: 'due-urgent', badgeCls: 'today', label: `Atrasado (${label})` };
  if (diff <= 1) return { cardCls: 'due-urgent', badgeCls: 'today', label };
  if (diff <= 4) return { cardCls: 'due-soon', badgeCls: 'soon', label };
  return { cardCls: 'due-ok', badgeCls: 'done', label };
}

export default function ChatRapidoView({
  familiares,
  responsable,
  onChangeResponsable,
  productos,
  ingredientes,
  pedidos,
  clientes,
  gasSettings,
  pickedLocation,
  onClearPickedLocation,
  onOpenMapForChat,
  onOpenMapForPedido,
  onCreatePedidoFromChat,
  onUndoPedidoFromChat,
  onEditPedido,
  onDeliverPedido,
  onGoToFullMenu,
  onToast,
}) {
  const [messages, setMessages] = useState(() => loadChatMessages());
  const [inputText, setInputText] = useState('');
  const [mobilePanel, setMobilePanel] = useState('chat'); // 'chat' | 'pedidos' | 'inventario'
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    try {
      // Guardar últimos 80 mensajes para mantener localStorage ligero
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-80)));
    } catch {}
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, mobilePanel]);

  const pendingPedidos = useMemo(
    () =>
      (pedidos || [])
        .filter((p) => p.estado !== 'Entregado')
        .slice()
        .sort((a, b) => String(a.fecha_entrega || '').localeCompare(String(b.fecha_entrega || ''))),
    [pedidos]
  );

  const inventorySummary = useMemo(() => {
    const sellable = (productos || []).filter((p) => !isSubrecetaProd(p));
    return [
      ...sellable.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        stock: `${Number(p.stock_actual || 0)} ${p.rendimiento_unidad || 'pza'}`,
        rawStock: Number(p.stock_actual || 0),
        min: Number(p.stock_minimo || 0),
        isProd: true,
        st: getStockStatus({
          stock_actual: p.stock_actual,
          stock_minimo: p.stock_minimo,
          unidad_base: p.rendimiento_unidad || 'pza',
        }),
      })),
      ...(ingredientes || []).map((i) => ({
        id: i.id,
        nombre: i.nombre,
        stock: `${Number(i.stock_actual || 0)} ${i.unidad_base || 'g'}`,
        rawStock: Number(i.stock_actual || 0),
        min: Number(i.stock_minimo || 0),
        isProd: false,
        st: getStockStatus(i),
      })),
    ];
  }, [productos, ingredientes]);

  const lowCount = inventorySummary.filter((i) => i.st.cls === 'out' || i.st.cls === 'low').length;

  const computeQuickShipping = async (destLat, destLng) => {
    const dLat = parseFloat(destLat);
    const dLng = parseFloat(destLng);
    if (Number.isNaN(dLat) || Number.isNaN(dLng)) return null;
    const o = await new Promise((resolve) => {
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
          { timeout: 4500 }
        );
      } else {
        try {
          resolve(JSON.parse(localStorage.getItem(STORAGE_KEYS.ORIGIN_BASE) || 'null'));
        } catch {
          resolve(null);
        }
      }
    });
    if (!o) return null;
    let km = haversineKm(o, { lat: dLat, lng: dLng }) * 1.3;
    try {
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${o.lng},${o.lat};${dLng},${dLat}?overview=false`
      );
      const data = await res.json();
      if (data.code === 'Ok' && data.routes?.[0]) km = data.routes[0].distance / 1000;
    } catch {}
    const totalKm = km * (gasSettings.idaVuelta ? 2 : 1);
    const rate =
      (Number(gasSettings.precioLitro) || 24) / Math.max(0.1, Number(gasSettings.rendimiento) || 12);
    return {
      km,
      totalKm,
      costo: Number((totalKm * rate).toFixed(2)),
    };
  };

  const getDisplayClientName = (rawName) => {
    const cli = (clientes || []).find(
      (c) =>
        c.nombre?.toLowerCase() === String(rawName || '').toLowerCase() ||
        (c.alias && c.alias.toLowerCase() === String(rawName || '').toLowerCase())
    );
    return cli?.alias || rawName || 'Sin nombre';
  };

  const finalizePedidoFromChat = async (parsed, chosenCliente, originalText, sender, time, attachedLoc) => {
    let direccion = '';
    let lat = '';
    let lng = '';
    let envioMonto = 0;

    if (attachedLoc) {
      direccion = attachedLoc.direccion || '';
      lat = attachedLoc.lat || '';
      lng = attachedLoc.lng || '';
      envioMonto = Number(attachedLoc.distInfo?.costo || 0);
    } else if (chosenCliente?.lat && chosenCliente?.lng) {
      direccion = chosenCliente.direccion || '';
      lat = String(chosenCliente.lat);
      lng = String(chosenCliente.lng);
      const ship = await computeQuickShipping(lat, lng);
      if (ship) envioMonto = ship.costo;
    } else if (chosenCliente?.direccion) {
      direccion = chosenCliente.direccion;
    }

    const orderItems = (parsed.items || []).map(
      ({ id, nombre, cantidad, tarifa, precio_unit, subtotal }) => ({
        id,
        nombre,
        cantidad,
        tarifa: tarifa || parsed.tarifaLabel,
        precio_unit,
        subtotal,
      })
    );
    const total = Number((parsed.subtotal + envioMonto).toFixed(2));
    const displayCliente = chosenCliente?.alias || chosenCliente?.nombre || parsed.cliente;
    const savedCliente = chosenCliente?.nombre || parsed.cliente;

    const newPedido = onCreatePedidoFromChat({
      fecha_pedido: todayISO(),
      fecha_entrega: parsed.fechaEntrega,
      hora_entrega: parsed.horaEntrega,
      cliente: savedCliente,
      telefono: chosenCliente?.telefono || '',
      direccion,
      lat,
      lng,
      items_json: JSON.stringify(orderItems),
      envio_monto: envioMonto,
      total,
      anticipo: 0,
      estado: 'Pendiente',
      notas: orderItems.every((it) => Boolean(it.id)) ? '' : originalText,
      responsable: sender,
    });

    const itemLines = orderItems.map(
      (it) =>
        `• ${it.cantidad}× ${it.nombre} (${it.tarifa})${it.subtotal > 0 ? ` — ${formatMoney(it.subtotal)}` : ''}`
    );
    const confirmLines = [
      '✅ Pedido guardado en agenda:',
      ...itemLines,
      `• Entrega: ${parsed.fechaLabel}`,
      `• Cliente: ${displayCliente}`,
    ];
    if (direccion) confirmLines.push(`• Ubicación: ${direccion}`);
    if (envioMonto > 0) confirmLines.push(`• Envío: ${formatMoney(envioMonto)}`);
    confirmLines.push(`• Total del pedido: ${formatMoney(total)}`);
    confirmLines.push(`• Registró: ${sender}`);

    setMessages((prev) => [
      ...prev,
      {
        id: `b-${Date.now()}-${Math.random()}`,
        from: 'bot',
        sender: 'MALVA Bot',
        time,
        text: confirmLines.join('\n'),
        pedidoId: newPedido.id,
        hasLocation: Boolean(direccion),
        canUndo: true,
      },
    ]);
  };
  const handleSendCommand = async (rawText) => {
    const text = String(rawText || '').trim();
    if (!text) return;
    const time = nowHHMM();
    const sender = responsable || 'Familia';

    const userMsg = {
      id: `u-${Date.now()}-${Math.random()}`,
      from: 'user',
      sender,
      time,
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputText('');

    const parsed = parseChatMessage(text, productos, clientes);

    if (parsed.type === 'help') {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          from: 'bot',
          sender: 'MALVA Bot',
          time,
          text: 'Comandos disponibles:\n• <cant> <producto> <fecha> [cliente]\n  Ej: "2 pay jamaica grande mañana"\n• Toca 📍 antes de enviar para sumar ubicación y envío.\n• "inventario" — lista completa\n• "faltantes" — lo que está por acabarse\n• "pedidos" / "pedidos hoy" / "pedidos mañana"',
        },
      ]);
      return;
    }

    if (parsed.type === 'inventario') {
      const lines = inventorySummary.slice(0, 30).map((i) => {
        const icon = i.st.cls === 'out' ? '🔴' : i.st.cls === 'low' ? '⚠️' : '✅';
        return `• ${i.isProd ? '🍰 ' : ''}${i.nombre}: ${i.stock} ${icon}`;
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          from: 'bot',
          sender: 'MALVA Bot',
          time,
          text: lines.length
            ? `🧂 Inventario actual:\n${lines.join('\n')}`
            : 'No hay elementos en el inventario.',
        },
      ]);
      return;
    }

    if (parsed.type === 'faltantes') {
      const bajos = inventorySummary.filter((i) => i.st.cls === 'out' || i.st.cls === 'low');
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          from: 'bot',
          sender: 'MALVA Bot',
          time,
          text: bajos.length
            ? `⚠️ Sin stock / por acabarse (${bajos.length}):\n${bajos
                .map((i) => `• ${i.nombre}: ${i.stock} ${i.st.cls === 'out' ? '🔴' : '⚠️'}`)
                .join('\n')}`
            : '✅ Todo el inventario está en buen nivel.',
        },
      ]);
      return;
    }

    if (parsed.type === 'pedidos') {
      const today = todayISO();
      const [y, m, d] = today.split('-').map(Number);
      const tDate = new Date(y, m - 1, d + 1);
      const tomorrow = `${tDate.getFullYear()}-${String(tDate.getMonth() + 1).padStart(2, '0')}-${String(
        tDate.getDate()
      ).padStart(2, '0')}`;

      const filtered = pendingPedidos.filter((p) => {
        if (parsed.filter === 'hoy') return p.fecha_entrega === today;
        if (parsed.filter === 'manana') return p.fecha_entrega === tomorrow;
        return true;
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          from: 'bot',
          sender: 'MALVA Bot',
          time,
          text: filtered.length
            ? `📦 Pedidos (${filtered.length}):\n${filtered
                .map((p) => {
                  let items = [];
                  try {
                    items = JSON.parse(p.items_json || '[]');
                  } catch {}
                  const desc = items.length
                    ? items.map((it) => `${it.cantidad}× ${it.nombre}`).join(', ')
                    : p.notas || 'Pedido';
                  return `• ${desc} — ${p.fecha_entrega} (${p.cliente}) · ${formatMoney(p.total)}`;
                })
                .join('\n')}`
            : 'No hay pedidos pendientes para ese filtro.',
        },
      ]);
      return;
    }

    if (parsed.type === 'pedido') {
      const attachedLoc = pickedLocation ? { ...pickedLocation } : null;
      if (pickedLocation) onClearPickedLocation?.();

      // Si hay más de un cliente con nombre o alias parecido, pedir elegir antes de guardar
      if (parsed.ambiguousClientes?.length > 1) {
        setMessages((prev) => [
          ...prev,
          {
            id: `dis-${Date.now()}-${Math.random()}`,
            from: 'bot',
            sender: 'MALVA Bot',
            time,
            text: `Encontré varios clientes parecidos a "${parsed.cliente}". ¿Para cuál es el pedido?`,
            chooseClients: parsed.ambiguousClientes,
            pendingParsed: parsed,
            pendingText: text,
            pendingSender: sender,
            pendingTime: time,
            pendingLoc: attachedLoc,
          },
        ]);
        return;
      }

      await finalizePedidoFromChat(
        parsed,
        parsed.matchedCliente,
        text,
        sender,
        time,
        attachedLoc
      );
    }
  };

  const handleUndo = (msgId, pedidoId) => {
    onUndoPedidoFromChat?.(pedidoId);
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, canUndo: false, text: '↩ Pedido deshecho y quitado de la agenda.' }
          : m
      )
    );
  };

  const renderPedidosPanel = () => (
    <div className="chat-side-panel">
      <div className="chat-panel-header">
        <strong>📦 Pedidos pendientes</strong>
        <span className="tab-badge" style={{ position: 'static' }}>
          {pendingPedidos.length}
        </span>
      </div>
      <div className="chat-side-scroll">
        {!pendingPedidos.length ? (
          <p className="muted small-note">No hay pedidos pendientes.</p>
        ) : (
          pendingPedidos.map((p) => {
            const urg = getPedidoCardUrgency(p.fecha_entrega);
            const isConfirming = confirmDeleteId === p.id;
            let items = [];
            try {
              items = JSON.parse(p.items_json || '[]');
            } catch {}
            const desc = items.length
              ? items.map((it) => `${it.cantidad}× ${it.nombre}`).join(', ')
              : p.notas || 'Pedido';
            return (
              <div key={p.id} className={`chat-mini-card ${urg.cardCls}`}>
                <div className="chat-mini-card-top">
                  <strong>{desc}</strong>
                  <span className={`pedido-due-badge ${urg.badgeCls}`}>{urg.label}</span>
                </div>
                <div className="muted small-note">
                  👤 {getDisplayClientName(p.cliente)} · {formatMoney(p.total)}
                  {Number(p.envio_monto || 0) > 0 ? ` (envío ${formatMoney(p.envio_monto)})` : ''}
                </div>
                {p.direccion && <div className="muted small-note">📍 {p.direccion}</div>}
                <div className="chat-mini-actions">
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => onDeliverPedido(p)}
                  >
                    ✅ Entregado
                  </button>
                  <button
                    type="button"
                    className="btn-outline btn-sm"
                    onClick={() => onEditPedido(p)}
                  >
                    ✎ Editar
                  </button>
                  <button
                    type="button"
                    className="btn-danger-solid btn-sm"
                    title="Eliminar pedido"
                    aria-label="Eliminar pedido"
                    onClick={() => setConfirmDeleteId(isConfirming ? null : p.id)}
                  >
                    🗑
                  </button>
                </div>
                {isConfirming && (
                  <div className="delete-confirm-box" style={{ marginTop: 6 }}>
                    <p style={{ margin: '0 0 6px', fontSize: '0.82rem' }}>
                      <strong>⚠️ Doble verificación:</strong> ¿Eliminar este pedido?
                    </p>
                    <div className="delete-confirm-actions">
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="btn-danger-solid btn-sm"
                        onClick={() => {
                          onUndoPedidoFromChat?.(p.id);
                          setConfirmDeleteId(null);
                        }}
                      >
                        Sí, eliminar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  const renderInventarioPanel = () => (
    <div className="chat-side-panel">
      <div className="chat-panel-header">
        <strong>🧂 Inventario</strong>
        {lowCount > 0 && <span className="stock-pill low">⚠️ {lowCount} bajos</span>}
      </div>
      <div className="chat-side-scroll">
        {inventorySummary.map((i) => (
          <div key={i.id} className="chat-inv-row">
            <div style={{ minWidth: 0 }}>
              <div className="chat-inv-name">
                {i.isProd ? '🍰 ' : ''}
                {i.nombre}
              </div>
              <div className="muted small-note">{i.stock}</div>
            </div>
            <span className={`stock-pill ${i.st.cls}`}>{i.st.label}</span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="app-shell chat-app-shell">
      <header className="topbar">
        <div className="brand">
          <img src="/assets/logo-malva.png" alt="Logo MALVA" className="brand-logo" />
          <div className="brand-text">
            <h1>
              MALVA{' '}
              {isDevChannel && (
                <span
                  className="badge badge-warn"
                  style={{ fontSize: '0.62rem', verticalAlign: 'middle', letterSpacing: '0.04em' }}
                  title={`Versión de desarrollo v${APP_VERSION}`}
                >
                  DEV v{APP_VERSION}
                </span>
              )}
            </h1>
            <p className="brand-tagline">Chat rápido</p>
          </div>
        </div>

        <div className="topbar-controls">
          <div className="device-user-pill" title="Quién escribe en el chat">
            <span className="pill-label">Escribe:</span>
            <select
              aria-label="Usuario que escribe"
              value={responsable}
              onChange={(e) => onChangeResponsable(e.target.value)}
            >
              {(familiares || []).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <button type="button" className="btn-primary btn-sm" onClick={onGoToFullMenu}>
            ☰ Menú completo
          </button>
        </div>
      </header>

      {/* Selector rápido en móvil */}
      <div className="chat-mobile-switcher">
        <button
          type="button"
          className={`pill-filter ${mobilePanel === 'chat' ? 'active-view' : ''}`}
          onClick={() => setMobilePanel('chat')}
        >
          💬 Chat
        </button>
        <button
          type="button"
          className={`pill-filter ${mobilePanel === 'pedidos' ? 'active-view' : ''}`}
          onClick={() => setMobilePanel('pedidos')}
        >
          📦 Pedidos ({pendingPedidos.length})
        </button>
        <button
          type="button"
          className={`pill-filter ${mobilePanel === 'inventario' ? 'active-view' : ''}`}
          onClick={() => setMobilePanel('inventario')}
        >
          🧂 Inventario
        </button>
      </div>

      {/* Workspace: en escritorio muestra los 3 paneles a la vez */}
      <div className="chat-workspace-grid">
        {/* Columna Chat */}
        <div className={`card chat-main-card ${mobilePanel !== 'chat' ? 'chat-hide-mobile' : ''}`}>
          <div className="chat-panel-header">
            <strong>💬 Chat de pedidos y consultas</strong>
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={() => {
                if (window.confirm('¿Limpiar el historial visual del chat? (Tus pedidos no se borran)')) {
                  setMessages([loadChatMessages()[0]]);
                  localStorage.removeItem(CHAT_STORAGE_KEY);
                }
              }}
            >
              Limpiar chat
            </button>
          </div>

          <div ref={scrollRef} className="chat-messages-scroll">
            {messages.map((m) => {
              const isUser = m.from === 'user';
              const pedObj = m.pedidoId
                ? (pedidos || []).find((p) => String(p.id) === String(m.pedidoId))
                : null;
              return (
                <div key={m.id} className={`chat-bubble-row ${isUser ? 'user' : 'bot'}`}>
                  <div className={`chat-bubble ${isUser ? 'user' : 'bot'}`}>
                    <div className="chat-bubble-meta">
                      <strong>
                        {isUser ? '👤 ' : '🤖 '}
                        {m.sender}
                      </strong>
                      <span>{m.time}</span>
                    </div>
                    <div className="chat-bubble-text">{m.text}</div>
                    {m.chooseClients && (
                      <div className="chat-bubble-actions">
                        {m.chooseClients.map((cli) => (
                          <button
                            key={cli.id}
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={async () => {
                              setMessages((prev) =>
                                prev.map((x) =>
                                  x.id === m.id
                                    ? {
                                        ...x,
                                        chooseClients: null,
                                        text: `Seleccionaste: ${cli.alias || cli.nombre}`,
                                      }
                                    : x
                                )
                              );
                              await finalizePedidoFromChat(
                                m.pendingParsed,
                                cli,
                                m.pendingText,
                                m.pendingSender,
                                m.pendingTime,
                                m.pendingLoc
                              );
                            }}
                          >
                            👤 {cli.alias || cli.nombre}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="btn-outline btn-sm"
                          onClick={async () => {
                            setMessages((prev) =>
                              prev.map((x) =>
                                x.id === m.id
                                  ? { ...x, chooseClients: null, text: `Cliente: ${m.pendingParsed.cliente}` }
                                  : x
                              )
                            );
                            await finalizePedidoFromChat(
                              m.pendingParsed,
                              null,
                              m.pendingText,
                              m.pendingSender,
                              m.pendingTime,
                              m.pendingLoc
                            );
                          }}
                        >
                          Otro ({m.pendingParsed.cliente})
                        </button>
                      </div>
                    )}
                    {m.canUndo && (
                      <div className="chat-bubble-actions">
                        <button
                          type="button"
                          className="btn-outline btn-sm"
                          onClick={() => handleUndo(m.id, m.pedidoId)}
                        >
                          ↩ Deshacer
                        </button>
                        {pedObj && (
                          <button
                            type="button"
                            className="btn-outline btn-sm"
                            onClick={() => onOpenMapForPedido?.(pedObj)}
                          >
                            📍 {pedObj.direccion ? 'Cambiar envío' : 'Agregar envío'}
                          </button>
                        )}
                        {pedObj && (
                          <button
                            type="button"
                            className="btn-outline btn-sm"
                            onClick={() => onEditPedido(pedObj)}
                          >
                            ✎ Ajustar
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chips táctiles */}
          <div className="chat-quick-chips">
            <button
              type="button"
              className="chat-chip-btn"
              onClick={() => handleSendCommand('faltantes')}
            >
              ⚠️ faltantes
            </button>
            <button
              type="button"
              className="chat-chip-btn"
              onClick={() => handleSendCommand('inventario')}
            >
              🧂 inventario
            </button>
            <button
              type="button"
              className="chat-chip-btn"
              onClick={() => handleSendCommand('pedidos hoy')}
            >
              📦 pedidos hoy
            </button>
            <button
              type="button"
              className="chat-chip-btn"
              onClick={() => handleSendCommand('ayuda')}
            >
              ❓ ayuda
            </button>
          </div>

          {/* Ubicación adjunta antes de enviar */}
          {pickedLocation && (
            <div className="chat-location-chip">
              <span>
                📍 <strong>{pickedLocation.direccion}</strong>
                {pickedLocation.distInfo?.costo > 0
                  ? ` · Envío ${formatMoney(pickedLocation.distInfo.costo)}`
                  : ''}
              </span>
              <button
                type="button"
                className="btn-icon"
                aria-label="Quitar ubicación"
                onClick={onClearPickedLocation}
              >
                ✕
              </button>
            </div>
          )}

          <form
            className="chat-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              handleSendCommand(inputText);
            }}
          >
            <button
              type="button"
              className="btn-secondary btn-sm chat-loc-btn"
              title="Agregar ubicación y calcular envío"
              aria-label="Agregar ubicación y calcular envío"
              onClick={onOpenMapForChat}
            >
              📍
            </button>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ej: 2 pay jamaica grande mañana..."
              aria-label="Escribe un pedido o comando"
            />
            <button type="submit" className="btn-primary btn-sm">
              Enviar
            </button>
          </form>
        </div>

        {/* Columna Pedidos Pendientes */}
        <div className={`card chat-side-card ${mobilePanel !== 'pedidos' ? 'chat-hide-mobile' : ''}`}>
          {renderPedidosPanel()}
        </div>

        {/* Columna Inventario */}
        <div className={`card chat-side-card ${mobilePanel !== 'inventario' ? 'chat-hide-mobile' : ''}`}>
          {renderInventarioPanel()}
        </div>
      </div>
    </div>
  );
}
