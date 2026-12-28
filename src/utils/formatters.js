export function formatMoney(num) {
  const value = Number(num) || 0;
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
  }).format(value);
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addMonthsISO(isoDate, monthsToAdd) {
  const [y, m, d] = String(isoDate || todayISO()).split('-').map(Number);
  const date = new Date(y, m - 1 + monthsToAdd, Math.min(d || 1, 28));
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function monthKey(isoDate) {
  return String(isoDate || '').slice(0, 7);
}

/**
 * Formatea una fecha YYYY-MM-DD para notificaciones y alertas:
 * - hoy -> "Hoy"
 * - mañana -> "Mañana"
 * - 2 a 6 días -> nombre del día ("Miércoles", "Jueves", etc.)
 * - 7+ días (o pasada) -> "12 de enero"
 */
export function formatFriendlyDueDate(isoDate) {
  if (!isoDate) return 'Sin fecha';
  const match = String(isoDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return String(isoDate);

  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Mañana';
  if (diffDays >= 2 && diffDays <= 6) {
    const dayName = target.toLocaleDateString('es-MX', { weekday: 'long' });
    return dayName.charAt(0).toUpperCase() + dayName.slice(1);
  }
  const monthName = target.toLocaleDateString('es-MX', { month: 'long' });
  return `${target.getDate()} de ${monthName}`;
}

export function formatMonthLabel(ym) {
  if (!ym || ym === 'todos') return 'Todo el historial';
  if (/^\d{4}$/.test(ym)) return `Año ${ym}`;
  const [y, m] = ym.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, 1);
  return date.toLocaleDateString('es-MX', { month: 'short', year: 'numeric' });
}

export function normalizeExactName(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function generateClientTxId(prefix = 'TX') {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function nextSequentialId(prefix, list, key = 'id', offset = 0) {
  let max = 0;
  const re = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  (list || []).forEach((item) => {
    const m = String(item?.[key] || '').trim().match(re);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > max) max = n;
    }
  });
  return `${prefix}-${max + 1 + offset}`;
}

export function normalizeCantidad(qty, fromUnit, baseUnit) {
  const val = Number(qty) || 0;
  if (val <= 0) return { cantidad: 0, unidad: baseUnit || fromUnit || 'g' };
  const f = String(fromUnit || baseUnit || 'g').toLowerCase();
  const b = String(baseUnit || f).toLowerCase();
  if (f === b) return { cantidad: val, unidad: baseUnit || fromUnit };
  if (b === 'g') {
    if (f === 'kg') return { cantidad: val * 1000, unidad: 'g' };
    if (f === 'oz') return { cantidad: val * 28.3495, unidad: 'g' };
    if (f === 'lb') return { cantidad: val * 453.592, unidad: 'g' };
  }
  if (b === 'ml') {
    if (f === 'l') return { cantidad: val * 1000, unidad: 'ml' };
    if (f === 'oz') return { cantidad: val * 29.5735, unidad: 'ml' };
  }
  if (b === 'kg' && f === 'g') return { cantidad: val / 1000, unidad: 'kg' };
  if (b === 'l' && f === 'ml') return { cantidad: val / 1000, unidad: 'L' };
  return { cantidad: val, unidad: baseUnit || fromUnit };
}

export function isSubrecetaProd(p) {
  return Boolean(
    p && (p.es_subreceta === true || p.es_subreceta === 'TRUE' || p.es_subreceta === 'Sí')
  );
}

export function getStockStep(unidad) {
  if (unidad === 'pza') return 1;
  if (unidad === 'kg' || unidad === 'L') return 0.5;
  return 100;
}

export function getDefaultMinStock(unidad) {
  const u = String(unidad || 'g').toLowerCase();
  if (u === 'g' || u === 'ml') return 1000;
  if (u === 'kg' || u === 'l') return 1;
  return 3; // pza u otras unidades contables
}

export function getEffectiveMinStock(item) {
  const manual = Number(item?.stock_minimo || 0);
  if (manual > 0) return manual;
  return getDefaultMinStock(item?.unidad_base || item?.rendimiento_unidad || item?.unidad || 'g');
}

export function getStockStatus(item) {
  const stock = Number(item?.stock_actual || 0);
  const min = getEffectiveMinStock(item);
  if (stock <= 0) return { cls: 'out', label: '🔴 Sin stock' };
  if (stock < min) return { cls: 'low', label: '⚠️ Poco' };
  return { cls: 'ok', label: '✅ Bien' };
}

export function getDaysUntilISO(isoDate) {
  if (!isoDate) return 999;
  const match = String(isoDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return 999;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function getIngredientStats(ingId, ingredientes, movimientos) {
  const ing = (ingredientes || []).find((i) => String(i.id) === String(ingId));
  const unidad = ing?.unidad_base || 'g';
  const gastos = (movimientos || []).filter(
    (m) => m.tipo === 'Gasto' && String(m.ingrediente_id || '') === String(ingId)
  );
  const gastoAcumulado = gastos.reduce((s, m) => s + (Number(m.monto_total) || 0), 0);
  const cantidadTotal = gastos.reduce((s, m) => s + (Number(m.cantidad) || 0), 0);
  const manual = Number(ing?.costo_unitario_manual) || 0;
  const costoPromedio = cantidadTotal > 0 ? gastoAcumulado / cantidadTotal : manual;
  return { gastoAcumulado, cantidadTotal, unidad, costoPromedio };
}

export function getRecipeComponentStats(compId, productos, ingredientes, recetas, movimientos, visited = new Set()) {
  const prod = (productos || []).find((p) => String(p.id) === String(compId));
  if (prod) {
    const batchCost = getProductRecipeCost(prod.id, productos, ingredientes, recetas, movimientos, visited);
    const yieldQty = Math.max(0.0001, Number(prod.rendimiento_cantidad) || 1);
    return {
      nombre: prod.nombre,
      costoPromedio: batchCost / yieldQty,
      unidad: prod.rendimiento_unidad || 'pza',
      esSubreceta: true,
    };
  }
  const ing = (ingredientes || []).find((i) => String(i.id) === String(compId));
  const stats = getIngredientStats(compId, ingredientes, movimientos);
  return {
    nombre: ing?.nombre || 'Ingrediente',
    costoPromedio: stats.costoPromedio,
    unidad: stats.unidad,
    esSubreceta: false,
  };
}

export function getProductRecipeCost(prodId, productos, ingredientes, recetas, movimientos, visited = new Set()) {
  const key = String(prodId);
  if (visited.has(key)) return 0;
  const nextVisited = new Set(visited);
  nextVisited.add(key);

  const items = (recetas || []).filter((r) => String(r.id_producto) === key);
  return items.reduce((sum, item) => {
    const comp = getRecipeComponentStats(
      item.id_ingrediente,
      productos,
      ingredientes,
      recetas,
      movimientos,
      nextVisited
    );
    return sum + (Number(item.cantidad_receta) || 0) * comp.costoPromedio;
  }, 0);
}

export function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function normalizeTicketPhotos(raw) {
  return String(raw || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);
}

export function groupMovimientosIntoTickets(movimientos, tipoFilter = 'todos') {
  const map = new Map();
  (movimientos || []).forEach((m) => {
    if (tipoFilter !== 'todos') {
      if (tipoFilter === 'Muestra') {
        if (m.tipo !== 'Muestra' && m.tipo !== 'Merma') return;
      } else if (m.tipo !== tipoFilter) {
        return;
      }
    }
    const tk = String(m.no_ticket || '').trim();
    if (!tk) return;
    const key = `${m.tipo}::${tk}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        ticket: tk,
        tipo: m.tipo,
        fecha: m.fecha || '',
        tienda: m.tienda || '',
        responsable: m.responsable || '',
        total: 0,
        articulos: 0,
        items: [],
        photos: [],
      });
    }
    const group = map.get(key);
    group.items.push(m);
    group.articulos += 1;
    group.total += Number(m.monto_total) || 0;
    if (!group.tienda && m.tienda) group.tienda = m.tienda;
    if (m.fecha && (!group.fecha || m.fecha > group.fecha)) group.fecha = m.fecha;
    normalizeTicketPhotos(m.foto_ticket).forEach((url) => {
      if (!group.photos.includes(url)) group.photos.push(url);
    });
  });
  return Array.from(map.values()).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}
