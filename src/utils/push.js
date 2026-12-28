import { postToSheet } from './api.js';
import { formatFriendlyDueDate } from './formatters.js';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function getCurrentPushSubscription() {
  if (!isPushSupported()) return null;
  const reg = await navigator.serviceWorker.ready.catch(() => null);
  if (!reg) return null;
  return reg.pushManager.getSubscription();
}

export async function subscribeDeviceForPush({ scriptUrl, pin, usuario }) {
  if (!isPushSupported()) {
    throw new Error('Este navegador no soporta notificaciones push.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Permiso de notificaciones denegado.');
  }

  const keyRes = await fetch('/api/push/public-key');
  const keyData = await keyRes.json().catch(() => ({}));
  if (!keyData?.ok || !keyData?.publicKey) {
    throw new Error('Faltan las llaves VAPID en Cloudflare Workers.');
  }

  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
  });

  const json = sub.toJSON();
  const payload = {
    action: 'savePushSub',
    subscription: {
      usuario: usuario || 'Familia',
      endpoint: json.endpoint,
      p256dh: json.keys?.p256dh || '',
      auth: json.keys?.auth || '',
      fecha: new Date().toISOString().slice(0, 10),
    },
  };

  if (scriptUrl && pin) {
    await postToSheet(scriptUrl, pin, payload);
  }
  return sub;
}

export async function unsubscribeDeviceFromPush({ scriptUrl, pin }) {
  const sub = await getCurrentPushSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await sub.unsubscribe().catch(() => {});
  if (scriptUrl && pin && endpoint) {
    await postToSheet(scriptUrl, pin, { action: 'deletePushSub', endpoint }).catch(() => {});
  }
}

export function buildPedidoNotificationText(pedido, senderName) {
  const fechaLabel = formatFriendlyDueDate(pedido?.fecha_entrega);
  let itemsText = pedido?.notas || 'Pedido';
  try {
    const items = JSON.parse(pedido?.items_json || '[]');
    if (Array.isArray(items) && items.length) {
      itemsText = items.map((it) => `${it.cantidad}× ${it.nombre}`).join(', ');
    }
  } catch {}
  const cliente = pedido?.cliente && pedido.cliente !== 'Sin nombre' ? ` (${pedido.cliente})` : '';
  const quien = senderName || pedido?.responsable || '';
  return {
    title: 'MALVA · Nuevo pedido',
    body: `${fechaLabel} — ${itemsText}${cliente}${quien ? ` · ${quien}` : ''}`,
    url: `/?tab=pedidos${pedido?.id ? `&pedido=${encodeURIComponent(pedido.id)}` : ''}`,
  };
}

export async function sendPedidoPushNotification({ pedido, senderName, scriptUrl, pin }) {
  if (!scriptUrl || !pin) return;
  try {
    const msg = buildPedidoNotificationText(pedido, senderName);
    const subRes = await postToSheet(scriptUrl, pin, { action: 'getPushSubs' });
    const subs = Array.isArray(subRes?.subscriptions) ? subRes.subscriptions : [];
    if (!subs.length) return;

    await fetch('/api/push/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: msg.title,
        body: msg.body,
        url: msg.url,
        subscriptions: subs,
      }),
    });
  } catch {
    // Nunca interrumpir el guardado si falla el aviso push
  }
}
