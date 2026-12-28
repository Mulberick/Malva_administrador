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
      matchedRegex: /\b(?:para\s+(?:el\s+)?)?pasado\s+ma[ñn]ana\b/gi,
    };
  }
  if (/\bmanana\b/.test(norm)) {
    return {
      iso: addDaysISO(today, 1),
      label: 'Mañana',
      matchedRegex: /\b(?:para\s+(?:el\s+)?)?ma[ñn]ana\b/gi,
    };
  }
  if (/\bhoy\b/.test(norm)) {
    return {
      iso: today,
      label: 'Hoy',
      matchedRegex: /\b(?:para\s+(?:el\s+)?)?hoy\b/gi,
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
      const dayPattern = dayName.replace(/i/g, '[ií]').replace(/a/g, '[aá]').replace(/e/g, '[eé]');
      return {
        iso,
        label: `${nice} (${iso})`,
        matchedRegex: new RegExp(`\\b(?:para\\s+)?(?:el\\s+)?${dayPattern}\\b`, 'gi'),
      };
    }
  }

  const MONTHS_ES = {
    enero: 0,
    febrero: 1,
    marzo: 2,
    abril: 3,
    mayo: 4,
    junio: 5,
    julio: 6,
    agosto: 7,
    septiembre: 8,
    setiembre: 8,
    octubre: 9,
    noviembre: 10,
    diciembre: 11,
  };
  const monthNamesRe = Object.keys(MONTHS_ES).join('|');
  const namedDateMatch = rawText.match(
    new RegExp(`\\b(?:para\\s+)?(?:el\\s+)?(\\d{1,2})\\s+de\\s+(${monthNamesRe})(?:\\s+(?:de\\s+)?(\\d{4}))?\\b`, 'i')
  );
  if (namedDateMatch) {
    const day = Number(namedDateMatch[1]);
    const monthKey = normalizeExactName(namedDateMatch[2]);
    const monthIdx = MONTHS_ES[monthKey];
    if (monthIdx !== undefined && day >= 1 && day <= 31) {
      const now = new Date();
      const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      let year = namedDateMatch[3] ? Number(namedDateMatch[3]) : now.getFullYear();
      let candidate = new Date(year, monthIdx, day);
      if (!namedDateMatch[3] && candidate < todayMid) {
        year += 1;
        candidate = new Date(year, monthIdx, day);
      }
      const iso = `${candidate.getFullYear()}-${String(candidate.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(candidate.getDate()).padStart(2, '0')}`;
      return {
        iso,
        label: `${candidate.getDate()} de ${namedDateMatch[2].toLowerCase()}`,
        matchedLiteral: namedDateMatch[0],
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
  // Normalizar plurales simples en español ("pays" -> "pay", "grandes" -> "grande", "pasteles" -> "pastel")
  const singularize = (w) => {
    if (w.endsWith('es') && w.length > 4) {
      if (w.endsWith('eles')) return w.slice(0, -2); // pasteles -> pastel
      return w.slice(0, -1); // grandes -> grande
    }
    if (w.endsWith('s') && w.length > 3) return w.slice(0, -1); // pays -> pay
    return w;
  };
  const qTokens = qNorm
    .split(' ')
    .filter((t) => t.length >= 2 && !['de', 'del', 'la', 'el', 'con', 'para', 'por', 'x'].includes(t))
    .map(singularize);

  let best = null;
  let bestScore = 0;

  sellable.forEach((p) => {
    const pNorm = normalizeExactName(p.nombre);
    const pTokens = pNorm.split(' ').filter((t) => t.length >= 2).map(singularize);
    let score = 0;

    if (qNorm.includes(pNorm)) score += 10;
    qTokens.forEach((qt) => {
      if (pTokens.includes(qt)) score += 2.5;
      else if (pNorm.includes(qt)) score += 1.8;
      else if (qt.length >= 4 && pTokens.some((pt) => pt.startsWith(qt.slice(0, 4)))) score += 1.5;
    });
    // Coincidencia de tamaño (grande / individual)
    if (qTokens.includes('grande') && pTokens.includes('grande')) score += 2.5;
    if (
      (qTokens.some((t) => t.startsWith('indiv')) || qTokens.includes('mini') || qTokens.includes('chico')) &&
      pTokens.includes('individual')
    ) {
      score += 2.5;
    }

    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  });

  return bestScore >= 2 ? best : null;
}

function parseSingleSegment(segment) {
  let text = String(segment || '').trim();
  let cantidad = 1;
  const qtyMatch = text.match(/^(\d+)\s*(?:x|×)?\s+/i);
  if (qtyMatch) {
    cantidad = Math.max(1, parseInt(qtyMatch[1], 10) || 1);
    text = text.slice(qtyMatch[0].length).trim();
  } else {
    const firstWord = normalizeExactName(text.split(' ')[0]);
    if (NUMBER_WORDS[firstWord]) {
      cantidad = NUMBER_WORDS[firstWord];
      text = text.split(' ').slice(1).join(' ').trim();
    }
  }
  return { cantidad, text };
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

  // Detectar si pidió explícitamente tarifa mayoreo o individual
  const explicitMayoreo = /\bmayoreo\b/i.test(norm);
  const explicitIndividual = /\bindividual\b/i.test(norm) && !/\b(?:pay|pastel|tarta).*individual\b/i.test(norm);

  // Extraer fecha y hora
  const dateInfo = extractDateInfo(text);
  const horaEntrega = extractTime(text);

  let working = text;
  if (dateInfo.matchedRegex) working = working.replace(dateInfo.matchedRegex, ' ');
  if (dateInfo.matchedLiteral) working = working.replace(dateInfo.matchedLiteral, ' ');
  working = working.replace(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)\b/gi, ' ');
  working = working.replace(/\b(?:precio\s+(?:de\s+)?)?mayoreo\b/gi, ' ');
  working = working.replace(/\bpara\s*$/gi, ' ');
  working = working.replace(/\s+/g, ' ').trim();

  // Detectar cliente guardado (por nombre o alias, incluyendo coincidencias similares)
  let matchedCliente = null;
  let ambiguousClientes = [];

  const exactCandidates = [];
  for (const c of clientes || []) {
    const nNorm = normalizeExactName(c.nombre);
    const aNorm = normalizeExactName(c.alias || '');
    const wNorm = normalizeExactName(working);
    if (
      (nNorm.length >= 3 && wNorm.includes(nNorm)) ||
      (aNorm.length >= 3 && wNorm.includes(aNorm))
    ) {
      exactCandidates.push(c);
    }
  }

  let candidateQuery = '';
  const explicitPara = working.match(/\bpara\s+([A-ZÁÉÍÓÚÑa-záéíóúñ.\s]{2,30})$/i);
  const stopWords = /^(el|la|los|las|un|una|de|del|al|para|por|con|en|a|y|o|hoy|manana|pasado|grande|grandes|chico|chicos|individual|individuales|indiv|mini|pza|pay|pays|pastel|pasteles|jamaica|zanahoria|mayoreo|menudeo)$/i;

  if (explicitPara && !stopWords.test(normalizeExactName(explicitPara[1].trim().split(' ')[0]))) {
    candidateQuery = explicitPara[1].trim();
    working = working.replace(explicitPara[0], '').trim();
  } else if (exactCandidates.length === 1) {
    matchedCliente = exactCandidates[0];
    [matchedCliente.nombre, matchedCliente.alias].filter(Boolean).forEach((tok) => {
      const reTok = new RegExp(tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      working = working.replace(reTok, ' ');
    });
    working = working.replace(/\s+/g, ' ').trim();
  } else {
    const parts = working.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      const last = parts[parts.length - 1];
      const prev = parts[parts.length - 2] || '';
      if (!stopWords.test(normalizeExactName(last)) && /^[A-ZÁÉÍÓÚÑ]/.test(last)) {
        if (/^(sra\.?|sr\.?|doña|don)$/i.test(prev)) {
          candidateQuery = `${prev} ${last}`;
          working = parts.slice(0, -2).join(' ').trim();
        } else {
          candidateQuery = last;
          working = parts.slice(0, -1).join(' ').trim();
        }
      }
    }
  }

  let clienteNombre = matchedCliente?.nombre || 'Sin nombre';
  if (!matchedCliente && candidateQuery) {
    const qNorm = normalizeExactName(candidateQuery).replace(/^(sra|sr|dona|don)\.?\s+/, '');
    const similar = (clientes || []).filter((c) => {
      const nNorm = normalizeExactName(c.nombre);
      const aNorm = normalizeExactName(c.alias || '');
      const firstN = nNorm.split(' ')[0] || '';
      const firstA = aNorm.split(' ')[0] || '';
      if (!qNorm || qNorm.length < 3) return false;
      return (
        nNorm.includes(qNorm) ||
        aNorm.includes(qNorm) ||
        (firstN.length >= 4 && firstN.startsWith(qNorm.slice(0, 4))) ||
        (firstA.length >= 4 && firstA.startsWith(qNorm.slice(0, 4)))
      );
    });

    if (similar.length === 1) {
      matchedCliente = similar[0];
      clienteNombre = matchedCliente.nombre;
    } else if (similar.length > 1) {
      ambiguousClientes = similar;
      clienteNombre = candidateQuery;
    } else {
      clienteNombre = candidateQuery;
    }
  } else if (!matchedCliente && exactCandidates.length > 1) {
    ambiguousClientes = exactCandidates;
  }

  // Limpiar palabra suelta "para" al final (ej: "2 pays jamaica grandes para mañana")
  working = working.replace(/\s+\bpara\b\s*$/i, '').replace(/[,;+]+$/g, '').trim();

  // Separar múltiples productos por "y", ",", "+" o ";"
  const segments = working
    .split(/\s*(?:,|;|\+|\by\b)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const parsedRaw = (segments.length ? segments : [working]).map((seg) => {
    const { cantidad, text: segText } = parseSingleSegment(seg);
    const prod = findBestProduct(segText, productos);
    return { cantidad, segText, prod };
  });

  const totalQty = parsedRaw.reduce((s, it) => s + it.cantidad, 0);
  // Por defecto precio menudeo si son menos de 3 productos; mayoreo si dice "mayoreo" (o 3+ sin pedir menudeo)
  const useMayoreo = explicitMayoreo || (!explicitIndividual && totalQty >= 3);
  const tarifaLabel = useMayoreo ? 'Mayoreo' : 'Menudeo';

  const items = parsedRaw.map(({ cantidad, segText, prod }) => {
    const pInd = prod ? Number(prod.precio_cliente_individual || 0) : 0;
    const pMay = prod ? Number(prod.precio_cliente_mayoreo || 0) : 0;
    const unitPrice = useMayoreo ? (pMay > 0 ? pMay : pInd) : pInd;
    return {
      id: prod?.id || '',
      nombre: prod ? prod.nombre : segText || 'Pedido personalizado',
      cantidad,
      tarifa: tarifaLabel,
      precio_unit: unitPrice,
      subtotal: Number((unitPrice * cantidad).toFixed(2)),
      producto: prod,
    };
  });

  const subtotal = Number(items.reduce((s, it) => s + it.subtotal, 0).toFixed(2));
  const first = items[0] || { cantidad: 1, nombre: 'Pedido personalizado', precio_unit: 0, subtotal: 0, producto: null };

  return {
    type: 'pedido',
    items,
    totalQty,
    useMayoreo,
    tarifaLabel,
    cantidad: first.cantidad,
    producto: first.producto,
    itemName: first.nombre,
    unitPrice: first.precio_unit,
    subtotal,
    fechaEntrega: dateInfo.iso,
    fechaLabel: dateInfo.label,
    horaEntrega,
    cliente: clienteNombre,
    matchedCliente,
    ambiguousClientes,
    rawNotas: working,
  };
}
