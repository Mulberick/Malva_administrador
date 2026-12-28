export const APP_CHANNEL = 'dev'; // 'dev' en rama dev | 'prod' en rama main
export const isDevChannel = APP_CHANNEL === 'dev';
export const APP_VERSION = '1.13.2';

export const VERSION_HISTORY = [
  {
    version: '1.13.2',
    date: '2026-12-28',
    notes: 'Cortes de inventario (botón 📸 Guardar corte) y tabla de Consumo real vs. teórico (% de merma) en Resumen.',
  },
  {
    version: '1.13.1',
    date: '2026-12-28',
    notes: 'Inicio del flujo de desarrollo en rama dev (con etiqueta visible DEV) separado de la versión pública estable en main (v1.13).',
  },
  {
    version: '1.13',
    date: '2026-12-28',
    notes: 'Al tocar una notificación push ahora abre directamente el apartado correspondiente: en pedidos hace scroll y resalta el pedido exacto, y en alertas de stock abre Inventario.',
  },
  {
    version: '1.12',
    date: '2026-12-28',
    notes: 'Actualización de ejemplos de nombre y alias en el formulario de cliente (Juan / Chayanne).',
  },
  {
    version: '1.11',
    date: '2026-12-27',
    notes: 'Ordenamiento en Productos (Alfabético por defecto, Precio mayor/menor y Recetas/Subrecetas) y en Inventario (3 secciones separadas A–Z: Productos, Subrecetas e Ingredientes, además de Stock menor a mayor / mayor a menor).',
  },
  {
    version: '1.10',
    date: '2026-12-27',
    notes: 'Fechas escritas en el chat (ej. "30 de diciembre"), alias interno para clientes (nombre formal en WhatsApp y alias en pedidos), selector cuando hay clientes similares en el chat, y precios simplificados a solo Menudeo y Mayoreo.',
  },
  {
    version: '1.9',
    date: '2026-12-27',
    notes: 'Corregido desborde de tarjetas de pedidos en iPhone, fecha corta sin hora (quitando el error 1899-12-30 de Sheets) y rediseño de Editar Pedido con secciones claras y resumen estilo ticket de restaurante.',
  },
  {
    version: '1.8',
    date: '2026-12-27',
    notes: 'Agregadas VAPID_PUBLIC_KEY y VAPID_SUBJECT en wrangler.jsonc para que Cloudflare conserve las llaves de notificaciones en cada despliegue.',
  },
  {
    version: '1.7',
    date: '2026-12-27',
    notes: 'Semáforo por urgencia en tarjetas de pedidos rápidos (rojo hoy/mañana, amarillo 2-4 días, verde 5+), botón rojo de eliminar con doble verificación, corrección de stock en 0 como rojo con mínimos por defecto (<1000 g/ml, <3 pza) y alertas cada 2 días de faltantes y a 3 días de entrega.',
  },
  {
    version: '1.6',
    date: '2026-12-27',
    notes: 'Corregido el mapa a pantalla completa (botón cerrar ✕, costo instantáneo de envío y reinicio limpio al abrirlo de nuevo) y mejora en detección de cliente en el chat (ej. "para el lunes para Elisa").',
  },
  {
    version: '1.5',
    date: '2026-12-27',
    notes: 'El chat ahora reconoce pedidos con varios productos separados por "y", aplica precio individual (< 3 productos) o mayoreo (3+ o si escribes "mayoreo"), y muestra siempre el Total del pedido.',
  },
  {
    version: '1.4',
    date: '2026-12-27',
    notes: 'Chat móvil ajustado exactamente a la pantalla (sin arrastrar), botón de notificaciones reubicado junto a la conexión en Configuración, detalle solo de la última actualización y mejor acomodo del menú completo en pantallas pequeñas.',
  },
  {
    version: '1.3',
    date: '2026-12-27',
    notes: 'Notificaciones push (Web Push en Cloudflare Worker + Service Worker + Suscripciones_Push) al registrar pedidos, iniciando con fecha amigable (Hoy, Mañana, día de la semana o "12 de enero").',
  },
  {
    version: '1.2',
    date: '2026-12-27',
    notes: 'Nuevo Modo Chat Rápido al entrar (3 paneles en escritorio: Chat, Pedidos pendientes e Inventario), soporte de ubicación y costo de envío en el chat, confirmaciones con Deshacer/Ajustar y botón para volver al Menú completo.',
  },
  {
    version: '1.1',
    date: '2026-12-27',
    notes: 'Botón de descarga/instalación movido a Configuración, control de versión visible y registro de cambios.',
  },
];

/**
 * Regla de versionado de MALVA:
 * 1.1 → 1.2 → ... → 1.99 → 1.1.1 → 1.1.2 → ... → 1.99.99
 */
export function getNextVersion(current = APP_VERSION) {
  const parts = String(current)
    .trim()
    .split('.')
    .map((n) => parseInt(n, 10) || 0);

  if (parts.length === 2) {
    const [major, minor] = parts;
    if (minor < 99) return `${major}.${minor + 1}`;
    return `${major}.1.1`;
  }
  if (parts.length >= 3) {
    const [major, minor, patch] = parts;
    if (patch < 99) return `${major}.${minor}.${patch + 1}`;
    if (minor < 99) return `${major}.${minor + 1}.1`;
    return `${major + 1}.1.1`;
  }
  return '1.1';
}
