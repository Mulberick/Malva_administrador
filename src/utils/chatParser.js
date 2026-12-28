import { isSubrecetaProd, normalizeExactName, todayISO } from './formatters.js';

const NUMBER_WORDS = {
  un: 1,
  una: 1,
  uno: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  doce: 12,
};

const WEEKDAYS = {
  domingo: 0,
  lunes: 1,
  martes: 2,
  miercoles: 3,
  jueves: 4,
  viernes: 5,
  sabado: 6,
};

function addDaysISO(baseISO, days) {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function extractDateInfo(rawText) {
  const norm = normalizeExactName(rawText);
  const today = todayISO();

  if (/\bpasado\s+manana\b/.test(norm)) {
    return {
      iso: addDaysISO(today, 2),
      label: 'Pasado mañana',
      matchedRegex: /pasado\s+ma[ñn]ana/gi,
    };
  }
  if (/\bmanana\b/.test(norm)) {
    return {
      iso: addDaysISO(today, 1),
      label: 'Mañana',
      matchedRegex: /ma[ñn]ana/gi,
    };
  }
  if (/\bhoy\b/.test(norm)) {
    return {
      iso: today,
      label: 'Hoy',
      matchedRegex: /\bhoy\b/gi,
    };
  }

  for (const [dayName, targetDow] of Object.entries(WEEKDAYS)) {
    const re = new RegExp(`\\b${dayName}\\b`, 'i');
    if (re.test(norm)) {
      const now = new Date();
      let diff = (targetDow - now.getDay() + 7) % 7;
      if (diff === 0) diff = 7;
      const iso = addDaysISO(today, diff);
      const nice = dayName.charAt(0).toUpperCase() + dayName.slice(1);
      return {
        iso,
        label: `${nice} (${iso})`,
        matchedRegex: new RegExp(dayName.replace('i', '[ií]').replace('a', '[aá]'), 'gi'),
      };
    }
  }

  const slashMatch = rawText.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]);
    const year = slashMatch[3]
      ? slashMatch[3].length === 2
        ? 2000 + Number(slashMatch[3])
        : Number(slashMatch[3])
      : new Date().getFullYear();
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return {
      iso,
      label: iso,
      matchedLiteral: slashMatch[0],
    };
  }

  return { iso: today, label: 'Hoy', matchedRegex: null };
}

export function extractTime(rawText) {
  const m = rawText.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)\b/i);
  if (m) {
    let hr = Number(m[1]);
    const min = Number(m[2] || 0);
    const isPm = m[3].toLowerCase().startsWith('p');
    if (isPm && hr < 12) hr += 12;
    if (!isPm && hr === 12) hr = 0;
    return `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  }
  return '15:00';
}

export function findBestProduct(query, productos) {
  const sellable = (productos || []).filter((p) => !isSubrecetaProd(p));
  const qNorm = normalizeExactName(query);
  const qTokens = qNorm
    .split(' ')
    .filter((t) => t.length >= 2 && !['de', 'del', 'la', 'el', 'con', 'para', 'por', 'x'].includes(t));

  let best = null;
  let bestScore = 0;

  sellable.forEach((p) => {
    const pNorm = normalizeExactName(p.nombre);
    const pTokens = pNorm.split(' ').filter((t) => t.length >= 2);
    let score = 0;

    if (qNorm.includes(pNorm)) score += 10;
    qTokens.forEach((qt) => {
      if (pNorm.includes(qt)) score += 2;
      else if (qt.length >= 4 && pTokens.some((pt) => pt.startsWith(qt.slice(0, 4)))) score += 1.5;
    });
    // Coincidencia de tamaño (grande / individual)
    if (qNorm.includes('grande') && pNorm.includes('grande')) score += 2;
    if ((qNorm.includes('indiv') || qNorm.includes('mini') || qNorm.includes('chico')) && pNorm.includes('individual')) {
      score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  });

  return bestScore >= 2 ? best : null;
}

export function parseChatMessage(rawText, productos = [], clientes = []) {
  const text = String(rawText || '').trim();
  const norm = normalizeExactName(text);

  if (!text) return { type: 'empty' };
  if (norm === 'ayuda' || norm === 'help' || norm === '?') return { type: 'help' };
  if (norm === 'inventario' || norm === 'inv' || norm === 'stock') return { type: 'inventario' };
  if (norm === 'faltantes' || norm === 'bajos' || norm === 'falta') return { type: 'faltantes' };
  if (norm === 'pedidos hoy') return { type: 'pedidos', filter: 'hoy' };
  if (norm === 'pedidos manana') return { type: 'pedidos', filter: 'manana' };
  if (norm === 'pedidos' || norm === 'pendientes') return { type: 'pedidos', filter: 'todos' };

  // Extraer fecha y hora
  const dateInfo = extractDateInfo(text);
  const horaEntrega = extractTime(text);

  let working = text;
  if (dateInfo.matchedRegex) working = working.replace(dateInfo.matchedRegex, ' ');
  if (dateInfo.matchedLiteral) working = working.replace(dateInfo.matchedLiteral, ' ');
  working = working.replace(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)\b/gi, ' ');
  working = working.replace(/\s+/g, ' ').trim();

  // Extraer cantidad inicial o explícita
  let cantidad = 1;
  const qtyMatch = working.match(/^(\d+)\s*(?:x|×)?\s+/i);
  if (qtyMatch) {
    cantidad = Math.max(1, parseInt(qtyMatch[1], 10) || 1);
    working = working.slice(qtyMatch[0].length).trim();
  } else {
    const firstWord = normalizeExactName(working.split(' ')[0]);
    if (NUMBER_WORDS[firstWord]) {
      cantidad = NUMBER_WORDS[firstWord];
      working = working.split(' ').slice(1).join(' ').trim();
    }
  }

  // Detectar cliente guardado si aparece en el texto
  let matchedCliente = null;
  for (const c of clientes || []) {
    const cNorm = normalizeExactName(c.nombre);
    if (cNorm.length >= 3 && normalizeExactName(working).includes(cNorm)) {
      matchedCliente = c;
      break;
    }
  }

  // Si no hay cliente guardado, detectar nombre propio al final (ej: "Sra. Lupita", "Ana")
  let clienteNombre = matchedCliente?.nombre || 'Sin nombre';
  if (!matchedCliente) {
    const explicitPara = working.match(/\bpara\s+([A-ZÁÉÍÓÚÑa-záéíóúñ.\s]{2,30})$/i);
    if (explicitPara) {
      clienteNombre = explicitPara[1].trim();
      working = working.replace(explicitPara[0], '').trim();
    } else {
      const parts = working.split(' ');
      if (parts.length >= 2) {
        const last = parts[parts.length - 1];
        const prev = parts[parts.length - 2] || '';
        const isSizeOrUnit = /^(grande|chico|individual|indiv|mini|pza|pay|pastel|jamaica|zanahoria)$/i.test(
          normalizeExactName(last)
        );
        if (!isSizeOrUnit && /^[A-ZÁÉÍÓÚÑ]/.test(last)) {
          if (/^(sra\.?|sr\.?|doña|don)$/i.test(prev)) {
            clienteNombre = `${prev} ${last}`;
            working = parts.slice(0, -2).join(' ').trim();
          } else {
            clienteNombre = last;
            working = parts.slice(0, -1).join(' ').trim();
          }
        }
      }
    }
  }

  const prod = findBestProduct(working, productos);
  const itemName = prod ? prod.nombre : working || 'Pedido personalizado';
  const unitPrice = prod ? Number(prod.precio_cliente_individual || 0) : 0;
  const subtotal = Number((unitPrice * cantidad).toFixed(2));

  return {
    type: 'pedido',
    cantidad,
    producto: prod,
    itemName,
    unitPrice,
    subtotal,
    fechaEntrega: dateInfo.iso,
    fechaLabel: dateInfo.label,
    horaEntrega,
    cliente: clienteNombre,
    matchedCliente,
    rawNotas: working,
  };
}
