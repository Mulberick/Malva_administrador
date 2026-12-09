// ============================================================
// MALVA — Control de Pérdidas y Ganancias
// ============================================================

const STORAGE_KEYS = {
  SCRIPT_URL: 'malva_script_url',
  PIN: 'malva_pin',
  RESPONSABLE: 'malva_responsable',
  LOCAL_DATA: 'malva_local_data_v1',
  ORIGIN_BASE: 'malva_origin_base',
  GAS_SETTINGS: 'malva_gas_settings',
};

const DEFAULT_CATALOGOS = {
  categoriasVenta: ['Venta de producto', 'Pedidos especiales', 'Eventos / Mayoreo', 'Otro ingreso'],
  categoriasGasto: ['Insumos / Ingredientes', 'Empaque', 'Envíos / Entregas', 'Equipo / Utensilios', 'Marketing', 'Servicios', 'Otro gasto'],
  categoriasMerma: ['Muestra / Degustación', 'Consignación', 'Merma / Quemado', 'Producto dañado / caducado'],
  familiares: ['Alexia', 'Juan', 'Erika', 'Daniel'],
  metodosPago: ['Efectivo', 'Transferencia', 'Tarjeta débito', 'Tarjeta crédito'],
};

const DEFAULT_PRODUCTS = [
  {
    id: 'PROD-1',
    nombre: 'Pay de jamaica individual',
    precio_cliente_individual: 0,
    precio_cliente_mayoreo: 0,
    precio_empresa_individual: 0,
    precio_empresa_mayoreo: 0,
    notas: '',
  },
  {
    id: 'PROD-2',
    nombre: 'Pay de jamaica grande',
    precio_cliente_individual: 0,
    precio_cliente_mayoreo: 0,
    precio_empresa_individual: 0,
    precio_empresa_mayoreo: 0,
    notas: '',
  },
  {
    id: 'PROD-3',
    nombre: 'Pastel de zanahoria grande',
    precio_cliente_individual: 0,
    precio_cliente_mayoreo: 0,
    precio_empresa_individual: 0,
    precio_empresa_mayoreo: 0,
    notas: '',
  },
  {
    id: 'PROD-4',
    nombre: 'Pastel de zanahoria individual',
    precio_cliente_individual: 0,
    precio_cliente_mayoreo: 0,
    precio_empresa_individual: 0,
    precio_empresa_mayoreo: 0,
    notas: '',
  },
];

const DEFAULT_INGREDIENTES = [
  { id: 'ING-1', nombre: 'Flor de Jamaica', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-2', nombre: 'Queso Crema', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-3', nombre: 'Leche Condensada', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-4', nombre: 'Leche Evaporada', categoria: 'Ingredientes', unidad_base: 'ml', costo_unitario_manual: 0 },
  { id: 'ING-5', nombre: 'Galleta María / Molida', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-6', nombre: 'Mantequilla', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-7', nombre: 'Azúcar', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-8', nombre: 'Grenetina / Fécula de Maíz', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-9', nombre: 'Zanahoria', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-10', nombre: 'Harina de Trigo', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-11', nombre: 'Huevo', categoria: 'Ingredientes', unidad_base: 'pza', costo_unitario_manual: 0 },
  { id: 'ING-12', nombre: 'Aceite Vegetal', categoria: 'Ingredientes', unidad_base: 'ml', costo_unitario_manual: 0 },
  { id: 'ING-13', nombre: 'Canela Molida', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-14', nombre: 'Polvo para Hornear / Bicarbonato', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-15', nombre: 'Nuez / Pasas', categoria: 'Ingredientes', unidad_base: 'g', costo_unitario_manual: 0 },
  { id: 'ING-16', nombre: 'Base / Molde Pay Individual', categoria: 'Empaques', unidad_base: 'pza', costo_unitario_manual: 0 },
  { id: 'ING-17', nombre: 'Base / Molde Pay Grande', categoria: 'Empaques', unidad_base: 'pza', costo_unitario_manual: 0 },
  { id: 'ING-18', nombre: 'Domo / Caja Pastel Individual', categoria: 'Empaques', unidad_base: 'pza', costo_unitario_manual: 0 },
  { id: 'ING-19', nombre: 'Domo / Caja Pastel Grande', categoria: 'Empaques', unidad_base: 'pza', costo_unitario_manual: 0 },
  { id: 'ING-20', nombre: 'Etiquetas / Cucharas / Servilletas', categoria: 'Insumos', unidad_base: 'pza', costo_unitario_manual: 0 },
];

const state = {
  scriptUrl: localStorage.getItem(STORAGE_KEYS.SCRIPT_URL) || '',
  pin: localStorage.getItem(STORAGE_KEYS.PIN) || '',
  responsable: localStorage.getItem(STORAGE_KEYS.RESPONSABLE) || '',
  movimientos: [],
  pagosMeses: [],
  productos: [],
  ingredientes: [],
  recetas: [],
  entregas: [],
  pedidos: [],
  clientes: [],
  draftRecipeItems: [],
  pedidoItems: [],
  pedModalItems: [],
  pedidosFilter: 'Pendiente',
  clientesFilter: 'todos',
  inventoryFilter: 'todos',
  mapPickerTarget: 'registrar',
  lowStockOnly: false,
  gastoTicketItems: [],
  gastoPhotos: [],
  activeTicket: null,
  editTicketDraft: null,
  delivery: {
    map: null,
    originMarker: null,
    destMarker: null,
    routeLine: null,
    origin: null,
    dest: null,
    originLabel: '',
    destLabel: '',
    pinMode: 'origin',
    distanceKm: 0,
    isStreetRoute: false,
  },
  catalogos: structuredClone(DEFAULT_CATALOGOS),
  selectedProjectionMonth: null,
};

// ---------- Utilidades ----------
const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(num) {
  const value = Number(num) || 0;
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
  }).format(value);
}

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addMonthsISO(isoDate, monthsToAdd) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1 + monthsToAdd, Math.min(d, 28));
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function monthKey(isoDate) {
  return String(isoDate || '').slice(0, 7);
}

function formatMonthLabel(ym) {
  if (!ym || ym === 'todos') return 'Todo el historial';
  const [y, m] = ym.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('es-MX', { month: 'short', year: 'numeric' });
}

function showToast(msg) {
  const container = $('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function bindEnterToAdd(inputIds, btnId) {
  inputIds.forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        $(btnId)?.click();
        if (document.activeElement && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
      }
    });
  });
}

function generateId(prefix = 'MOV') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function normalizeExactName(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function nextSequentialId(prefix, list, key = 'id', offset = 0) {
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

function enableDragScroll(el) {
  if (!el || el.dataset.dragBound === '1') return;
  el.dataset.dragBound = '1';

  let isDown = false;
  let startX = 0;
  let scrollLeft = 0;
  let moved = false;

  el.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    isDown = true;
    moved = false;
    startX = e.pageX - el.offsetLeft;
    scrollLeft = el.scrollLeft;
  });

  window.addEventListener('mouseup', () => {
    isDown = false;
    el.classList.remove('is-dragging');
  });

  el.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    const x = e.pageX - el.offsetLeft;
    const dx = x - startX;
    if (Math.abs(dx) > 5) {
      moved = true;
      el.classList.add('is-dragging');
      e.preventDefault();
      el.scrollLeft = scrollLeft - dx;
    }
  });

  el.addEventListener(
    'click',
    (e) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    },
    true
  );
}

function listMonthRange(startYm, endYm) {
  const [sy, sm] = startYm.split('-').map(Number);
  const [ey, em] = endYm.split('-').map(Number);
  const result = [];
  let y = sy;
  let m = sm;
  while (y < ey || (y === ey && m <= em)) {
    result.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return result;
}

// ---------- Persistencia (Local / Google Sheets) ----------
function saveLocalData() {
  localStorage.setItem(
    STORAGE_KEYS.LOCAL_DATA,
    JSON.stringify({
      movimientos: state.movimientos,
      pagosMeses: state.pagosMeses,
      productos: state.productos,
      ingredientes: state.ingredientes,
      recetas: state.recetas,
      entregas: state.entregas,
      pedidos: state.pedidos,
      clientes: state.clientes,
      catalogos: state.catalogos,
    })
  );
}

function loadLocalData() {
  const raw = localStorage.getItem(STORAGE_KEYS.LOCAL_DATA);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      state.movimientos = parsed.movimientos || [];
      state.pagosMeses = parsed.pagosMeses || [];
      state.productos = parsed.productos || structuredClone(DEFAULT_PRODUCTS);
      state.ingredientes = parsed.ingredientes || structuredClone(DEFAULT_INGREDIENTES);
      state.recetas = parsed.recetas || [];
      state.entregas = parsed.entregas || [];
      state.pedidos = parsed.pedidos || [];
      state.clientes = parsed.clientes || [];
      state.catalogos = parsed.catalogos || structuredClone(DEFAULT_CATALOGOS);
      return;
    } catch {
      // fallback to defaults
    }
  }
  state.movimientos = [];
  state.pagosMeses = [];
  state.productos = structuredClone(DEFAULT_PRODUCTS);
  state.ingredientes = structuredClone(DEFAULT_INGREDIENTES);
  state.recetas = [];
  state.pedidos = [];
  state.clientes = [];
  state.catalogos = structuredClone(DEFAULT_CATALOGOS);
}

function openPinModal(message = '') {
  const modal = $('pinModal');
  $('pinModalDesc').textContent =
    message ||
    'Ingresa el PIN familiar para conectar con tu hoja de Google Sheets. Se guardará en este dispositivo.';
  $('pinPromptInput').value = '';
  modal.classList.remove('hidden');
  $('pinPromptInput').focus();
}

async function fetchFromSheet() {
  if (!state.scriptUrl) {
    loadLocalData();
    updateConnectionBadge();
    renderAll();
    return;
  }

  if (!state.pin) {
    updateConnectionBadge();
    openPinModal();
    return;
  }

  try {
    const res = await fetch(
      `${state.scriptUrl}?action=getAll&pin=${encodeURIComponent(state.pin)}`
    );
    const data = await res.json();
    if (data.authError) {
      state.pin = '';
      localStorage.removeItem(STORAGE_KEYS.PIN);
      openPinModal('PIN incorrecto. Verifica el PIN configurado en Code.gs.');
      return;
    }
    if (!data.ok) throw new Error(data.error || 'Error al leer Google Sheet');

    $('pinModal').classList.add('hidden');
    const hasId = (row, key = 'id') => String(row?.[key] || '').trim() !== '';
    state.movimientos = (data.movimientos || []).filter((r) => hasId(r, 'id'));
    state.pagosMeses = (data.pagosMeses || []).filter((r) => hasId(r, 'id_cuota'));
    state.productos = (data.productos || []).filter((r) => hasId(r, 'id'));
    const rawIngs = (data.ingredientes || []).filter((r) => hasId(r, 'id'));
    state.ingredientes = rawIngs.length ? rawIngs : structuredClone(DEFAULT_INGREDIENTES);
    state.recetas = (data.recetas || []).filter((r) => hasId(r, 'id_receta'));
    state.entregas = (data.entregas || []).filter((r) => hasId(r, 'id_entrega'));
    state.pedidos = (data.pedidos || []).filter((r) => hasId(r, 'id'));
    state.clientes = (data.clientes || []).filter((r) => hasId(r, 'id'));
    if (data.catalogos) {
      state.catalogos = {
        categoriasVenta: data.catalogos.categoriasVenta?.length ? data.catalogos.categoriasVenta : DEFAULT_CATALOGOS.categoriasVenta,
        categoriasGasto: data.catalogos.categoriasGasto?.length ? data.catalogos.categoriasGasto : DEFAULT_CATALOGOS.categoriasGasto,
        familiares: data.catalogos.familiares?.length ? data.catalogos.familiares : DEFAULT_CATALOGOS.familiares,
        metodosPago: data.catalogos.metodosPago?.length ? data.catalogos.metodosPago : DEFAULT_CATALOGOS.metodosPago,
      };
    }
    updateConnectionBadge();
    renderAll();
  } catch (err) {
    console.error(err);
    showToast('No se pudo sincronizar con Google Sheets. Revisa la URL.');
  }
}

async function postToSheet(payload) {
  if (!state.scriptUrl) return { ok: true, local: true };

  const res = await fetch(state.scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, pin: state.pin }),
  });
  const data = await res.json();
  if (data.authError) {
    state.pin = '';
    localStorage.removeItem(STORAGE_KEYS.PIN);
    openPinModal('PIN incorrecto o actualizado. Ingrésalo nuevamente.');
    throw new Error(data.error || 'PIN incorrecto');
  }
  if (!data.ok) throw new Error(data.error || 'Error al guardar en Google Sheet');
  return data;
}

function updateConnectionBadge() {
  const dot = $('sheetStatusDot');
  const btn = $('btnOpenSettings');
  if (state.scriptUrl) {
    dot.classList.add('connected');
    btn.title = 'Configuración (Conectado a Google Sheet)';
  } else {
    dot.classList.remove('connected');
    btn.title = 'Configuración (Modo Local)';
  }
}

// ---------- Responsable automático por dispositivo ----------
function setDeviceResponsable(name) {
  state.responsable = name;
  localStorage.setItem(STORAGE_KEYS.RESPONSABLE, name);
  $('globalResponsable').value = name;
  $('inputResponsable').value = name;
}

function populateCatalogSelects() {
  const familiares = state.catalogos.familiares;

  // Selector global y del formulario
  [$('globalResponsable'), $('inputResponsable')].forEach((sel) => {
    sel.innerHTML = familiares.map((f) => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join('');
  });

  if (!state.responsable || !familiares.includes(state.responsable)) {
    setDeviceResponsable(familiares[0] || '');
  } else {
    $('globalResponsable').value = state.responsable;
    $('inputResponsable').value = state.responsable;
  }

  // Filtro de historial
  const histResp = $('histResponsable');
  const prevHist = histResp.value;
  histResp.innerHTML =
    `<option value="todos">Todos los familiares</option>` +
    familiares.map((f) => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join('');
  if (prevHist) histResp.value = prevHist;

  // Métodos de pago
  $('inputMetodo').innerHTML = state.catalogos.metodosPago
    .map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`)
    .join('');

  updateCategoryOptions();
}

function updateCategoryOptions() {
  const tipo = $('inputTipo').value;
  let list = state.catalogos.categoriasGasto;
  if (tipo === 'Venta') list = state.catalogos.categoriasVenta;
  else if (tipo === 'Muestra' || tipo === 'Merma') {
    list = state.catalogos.categoriasMerma || DEFAULT_CATALOGOS.categoriasMerma;
  }
  $('inputCategoria').innerHTML = list
    .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
    .join('');
}

// ---------- Navegación ----------
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      $(`tab-${btn.dataset.tab}`).classList.add('active');

      if (btn.dataset.tab === 'dashboard') {
        const scrollEl = $('monthlyChartScroll');
        if (scrollEl) scrollEl.scrollLeft = scrollEl.scrollWidth;
      }
      if (btn.dataset.tab === 'meses' && !state.selectedProjectionMonth) {
        scrollProjectionToCurrent();
      }
    });
  });
}

// ---------- Formulario de Registro ----------
function getSelectedMonths() {
  if (!$('toggleMeses').checked) return 1;
  const val = $('inputMeses').value;
  if (val === 'custom') {
    return Math.max(2, parseInt($('inputMesesCustom').value, 10) || 2);
  }
  return parseInt(val, 10) || 1;
}

function updateCuotaPreview() {
  const monto = parseFloat($('inputMonto').value) || 0;
  const meses = getSelectedMonths();
  const cuota = meses > 0 ? monto / meses : 0;
  $('cuotaPreview').textContent = `${formatMoney(cuota)} / mes (${meses} meses)`;
}

function initForm() {
  $('inputFecha').value = todayISO();

  $('btnTipoVenta').addEventListener('click', () => {
    $('inputTipo').value = 'Venta';
    $('btnTipoVenta').classList.add('active-venta');
    $('btnTipoGasto').classList.remove('active-gasto');
    $('btnTipoMerma').classList.remove('active-merma');
    $('ventaProductHelper').classList.remove('hidden');
    $('gastoTicketHelper').classList.add('hidden');
    $('mermaProductHelper').classList.add('hidden');
    $('installmentsBox').classList.remove('hidden');
    updateCategoryOptions();
  });

  $('btnTipoGasto').addEventListener('click', () => {
    $('inputTipo').value = 'Gasto';
    $('btnTipoGasto').classList.add('active-gasto');
    $('btnTipoVenta').classList.remove('active-venta');
    $('btnTipoMerma').classList.remove('active-merma');
    $('ventaProductHelper').classList.add('hidden');
    $('gastoTicketHelper').classList.remove('hidden');
    $('mermaProductHelper').classList.add('hidden');
    $('installmentsBox').classList.remove('hidden');
    updateCategoryOptions();
  });

  $('btnTipoMerma').addEventListener('click', () => {
    const motivo = $('inputMermaMotivo').value || 'Muestra';
    $('inputTipo').value = motivo;
    $('btnTipoMerma').classList.add('active-merma');
    $('btnTipoVenta').classList.remove('active-venta');
    $('btnTipoGasto').classList.remove('active-gasto');
    $('ventaProductHelper').classList.add('hidden');
    $('gastoTicketHelper').classList.add('hidden');
    $('mermaProductHelper').classList.remove('hidden');
    $('installmentsBox').classList.add('hidden');
    $('toggleMeses').checked = false;
    $('installmentsBody').classList.add('hidden');
    updateCategoryOptions();
    applyMermaProductAutofill();
  });

  ['inputMermaMotivo', 'inputMermaProducto', 'inputMermaCantidad'].forEach((id) => {
    $(id).addEventListener('change', applyMermaProductAutofill);
    $(id).addEventListener('input', applyMermaProductAutofill);
  });

  initPedidoEntregaControls();
  initGastoTicketMultiControls();
  initGastoPhotosControls();

  $('inputGastoIngrediente').addEventListener('change', () => {
    const ingId = $('inputGastoIngrediente').value;
    const ing = state.ingredientes.find((i) => String(i.id) === String(ingId));
    const prod = !ing ? state.productos.find((p) => String(p.id) === String(ingId)) : null;
    if (ing) {
      $('inputGastoUnidad').value = ing.unidad_base || 'g';
      if (!$('inputConcepto').value.trim()) {
        $('inputConcepto').value = ing.nombre;
      }
      const catSel = $('inputCategoria');
      const matchCat = Array.from(catSel.options).find((o) =>
        o.value.toLowerCase().includes(String(ing.categoria || '').toLowerCase().slice(0, 5))
      );
      if (matchCat) catSel.value = matchCat.value;
    } else if (prod) {
      $('inputGastoUnidad').value = prod.rendimiento_unidad || 'pza';
      if (!$('inputConcepto').value.trim()) {
        $('inputConcepto').value = prod.nombre;
      }
    }
    updateGastoUnitPreview();
  });

  ['inputGastoCantidad', 'inputGastoUnidad', 'inputMonto'].forEach((id) => {
    $(id).addEventListener('input', updateGastoUnitPreview);
    $(id).addEventListener('change', updateGastoUnitPreview);
  });

  ['inputVentaProducto', 'inputVentaTarifa', 'inputVentaCantidad'].forEach((id) => {
    $(id).addEventListener('change', applyVentaProductAutofill);
    $(id).addEventListener('input', applyVentaProductAutofill);
  });

  $('toggleMeses').addEventListener('change', (e) => {
    $('installmentsBody').classList.toggle('hidden', !e.target.checked);
    updateCuotaPreview();
  });

  $('inputMeses').addEventListener('change', (e) => {
    $('customMesesField').classList.toggle('hidden', e.target.value !== 'custom');
    updateCuotaPreview();
  });

  $('inputMesesCustom').addEventListener('input', updateCuotaPreview);
  $('inputMonto').addEventListener('input', updateCuotaPreview);

  // Sincronización bidireccional del responsable guardado por dispositivo
  $('globalResponsable').addEventListener('change', (e) => {
    setDeviceResponsable(e.target.value);
    showToast(`Dispositivo configurado como: ${e.target.value}`);
  });

  $('inputResponsable').addEventListener('change', (e) => {
    setDeviceResponsable(e.target.value);
  });

  $('movimientoForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const fecha = $('inputFecha').value;
    const tipo = $('inputTipo').value;
    const metodoPago = $('inputMetodo').value;
    const meses = getSelectedMonths();
    const responsable = $('inputResponsable').value;
    const estado = $('inputEstado').value;
    const notas = $('inputNotas').value.trim();
    const isPedidoMode = tipo === 'Venta' && $('togglePedidoEntrega')?.checked;

    if (isPedidoMode) {
      await submitPedidoEntrega({ fecha, metodoPago, meses, responsable, estado, notas });
      return;
    }

    const isGastoMulti = tipo === 'Gasto' && $('toggleGastoTicketMulti')?.checked;
    if (isGastoMulti) {
      await submitGastoTicketMulti({ fecha, metodoPago, meses, responsable, estado, notas });
      return;
    }

    const concepto = $('inputConcepto').value.trim();
    const categoria = $('inputCategoria').value;
    const montoTotal = parseFloat($('inputMonto').value);

    if (!fecha || !concepto || !montoTotal || montoTotal <= 0) {
      showToast('Completa fecha, concepto y un monto mayor a 0.');
      return;
    }

    setDeviceResponsable(responsable);

    const generarTicketVenta = tipo === 'Venta' && $('toggleVentaTicket')?.checked;
    const tienda =
      tipo === 'Gasto'
        ? $('inputTienda').value.trim()
        : tipo === 'Muestra'
          ? $('inputMermaTienda').value.trim()
          : generarTicketVenta
            ? 'Venta directa'
            : '';
    const noTicket =
      tipo === 'Gasto'
        ? tienda || state.gastoPhotos.length > 0
          ? nextSequentialId('TK', state.movimientos, 'no_ticket')
          : ''
        : generarTicketVenta
          ? nextSequentialId('VTA', state.movimientos, 'no_ticket')
          : '';
    const ingredienteId = tipo === 'Gasto' ? $('inputGastoIngrediente').value : '';
    const rawQty = tipo === 'Gasto' ? parseFloat($('inputGastoCantidad').value) || 0 : 0;
    const rawUnit = tipo === 'Gasto' ? $('inputGastoUnidad').value : '';
    const ingObj = state.ingredientes.find((i) => String(i.id) === String(ingredienteId));
    const normalized = normalizeCantidad(rawQty, rawUnit, ingObj?.unidad_base || '');

    const btn = $('btnSubmitMovimiento');
    btn.disabled = true;
    btn.textContent = state.gastoPhotos.length > 0 && tipo === 'Gasto' ? 'Subiendo foto(s)...' : 'Guardando...';

    let fotoTicket = '';
    try {
      if (tipo === 'Gasto' && state.gastoPhotos.length > 0) {
        fotoTicket = await uploadSelectedGastoPhotos(noTicket, fecha);
      }

      const movId = nextSequentialId('MOV', state.movimientos, 'id');
      const nuevoMovimiento = {
        id: movId,
        fecha,
        tipo,
        concepto,
        categoria,
        monto_total: Number(montoTotal.toFixed(2)),
        metodo_pago: metodoPago,
        meses,
        responsable,
        estado,
        notas,
        no_ticket: noTicket,
        tienda,
        ingrediente_id: ingredienteId,
        cantidad: normalized.cantidad,
        unidad: normalized.unidad,
        foto_ticket: fotoTicket,
      };

      const nuevasCuotas = [];
      if (meses > 1) {
        const cuotaBase = Math.floor((montoTotal / meses) * 100) / 100;
        const resto = Number((montoTotal - cuotaBase * meses).toFixed(2));
        for (let i = 0; i < meses; i++) {
          const montoCuota = i === 0 ? Number((cuotaBase + resto).toFixed(2)) : cuotaBase;
          nuevasCuotas.push({
            id_cuota: nextSequentialId('CUO', state.pagosMeses, 'id_cuota', i),
            id_movimiento: movId,
            tipo,
            concepto,
            responsable,
            numero_cuota: `${i + 1} de ${meses}`,
            fecha_cobro: addMonthsISO(fecha, i),
            monto_cuota: montoCuota,
            pagada: i === 0 && estado === 'Pagado',
          });
        }
      }

      await postToSheet({
        action: 'addMovimiento',
        movimiento: nuevoMovimiento,
        cuotas: nuevasCuotas,
      });

      state.movimientos.unshift(nuevoMovimiento);
      state.pagosMeses.push(...nuevasCuotas);
      if (tipo === 'Gasto') {
        if (ingredienteId && normalized.cantidad > 0) {
          addPurchasedStockLocalAndRemote([{ id: ingredienteId, delta: normalized.cantidad }]);
        }
        state.gastoPhotos = [];
        renderGastoPhotosPreview();
      }
      if (!state.scriptUrl) saveLocalData();

      $('movimientoForm').reset();
      $('inputFecha').value = todayISO();
      $('inputTipo').value = tipo;
      $('inputVentaCantidad').value = '1';
      $('inputMermaCantidad').value = '1';
      $('ventaProductHelper').classList.toggle('hidden', tipo !== 'Venta');
      $('gastoTicketHelper').classList.toggle('hidden', tipo !== 'Gasto');
      $('mermaProductHelper').classList.toggle('hidden', tipo !== 'Muestra' && tipo !== 'Merma');
      $('installmentsBox').classList.toggle('hidden', tipo === 'Muestra' || tipo === 'Merma');
      updateGastoUnitPreview();
      $('inputResponsable').value = state.responsable;
      $('toggleMeses').checked = false;
      $('installmentsBody').classList.add('hidden');
      $('customMesesField').classList.add('hidden');
      updateCategoryOptions();
      renderAll();
      showToast('Movimiento guardado correctamente.');
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Error al guardar el movimiento.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Guardar movimiento';
    }
  });
}

// ---------- Dashboard ----------
function populateMonthFilter() {
  const monthsSet = new Set([monthKey(todayISO())]);
  state.movimientos.forEach((m) => monthsSet.add(monthKey(m.fecha)));
  state.pagosMeses.forEach((c) => monthsSet.add(monthKey(c.fecha_cobro)));

  const sortedMonths = Array.from(monthsSet).filter(Boolean).sort().reverse();
  const yearsSet = new Set([String(new Date().getFullYear())]);
  sortedMonths.forEach((ym) => {
    const y = ym.slice(0, 4);
    if (/^\d{4}$/.test(y)) yearsSet.add(y);
  });
  const sortedYears = Array.from(yearsSet).sort().reverse();

  const sel = $('dashMonthFilter');
  const prev = sel.value || monthKey(todayISO());

  const monthOpts = sortedMonths
    .map((ym) => `<option value="${ym}">${formatMonthLabel(ym)}</option>`)
    .join('');
  const yearOpts = sortedYears
    .map((y) => `<option value="year:${y}">Año ${y} (Todos los meses)</option>`)
    .join('');

  sel.innerHTML = `
    <option value="todos">Todo el historial (Todos los años)</option>
    <optgroup label="Por año">${yearOpts}</optgroup>
    <optgroup label="Por mes">${monthOpts}</optgroup>
  `;

  const validValues = new Set([
    ...sortedMonths,
    ...sortedYears.map((y) => `year:${y}`),
    'todos',
  ]);
  sel.value = validValues.has(prev) ? prev : sortedMonths[0];
}

function matchesPeriod(isoDate, period) {
  if (!period || period === 'todos') return true;
  if (period.startsWith('year:')) {
    const y = period.slice(5);
    return String(isoDate || '').startsWith(`${y}-`);
  }
  return monthKey(isoDate) === period;
}

function getPeriodTotals(period) {
  // Movimientos de contado (meses === 1)
  const contado = state.movimientos.filter(
    (m) => Number(m.meses) <= 1 && matchesPeriod(m.fecha, period)
  );

  // Cuotas de movimientos a meses que caen en el periodo
  const cuotas = state.pagosMeses.filter((c) => matchesPeriod(c.fecha_cobro, period));

  let ventas = 0;
  let gastos = 0;
  let muestras = 0;
  let mermas = 0;
  let ventasCount = 0;

  contado.forEach((m) => {
    const val = Number(m.monto_total) || 0;
    if (m.tipo === 'Venta') {
      ventas += val;
      ventasCount++;
    } else if (m.tipo === 'Gasto') {
      gastos += val;
    } else if (m.tipo === 'Muestra') {
      muestras += val;
    } else if (m.tipo === 'Merma') {
      mermas += val;
    }
  });

  cuotas.forEach((c) => {
    const val = Number(c.monto_cuota) || 0;
    if (c.tipo === 'Venta') {
      ventas += val;
      ventasCount++;
    } else if (c.tipo === 'Gasto') {
      gastos += val;
    }
  });

  return { ventas, gastos, muestras, mermas, neto: ventas - gastos, ventasCount };
}

function renderDashboard() {
  const ym = $('dashMonthFilter').value || monthKey(todayISO());
  const { ventas, gastos, muestras, mermas, neto, ventasCount } = getPeriodTotals(ym);

  $('kpiVentas').textContent = formatMoney(ventas);
  $('kpiVentasCount').textContent = `${ventasCount} registro(s)`;
  $('kpiGastos').textContent = formatMoney(gastos);
  $('kpiNeto').textContent = formatMoney(neto);

  const margen = ventas > 0 ? ((neto / ventas) * 100).toFixed(1) : '0.0';
  $('kpiMargen').textContent = `Margen: ${margen}%`;

  const cuotasPendientes = state.pagosMeses.filter((c) => !c.pagada && c.tipo === 'Gasto');
  const totalPendienteMeses = cuotasPendientes.reduce((acc, c) => acc + (Number(c.monto_cuota) || 0), 0);
  $('kpiPendienteMeses').textContent = formatMoney(totalPendienteMeses);
  $('kpiCuotasCount').textContent = `${cuotasPendientes.length} cuota(s) por pagar`;

  $('kpiMerma').textContent = formatMoney(muestras + mermas);
  $('kpiMermaSub').textContent = `Muestras: ${formatMoney(muestras)} · Merma: ${formatMoney(mermas)}`;

  renderMonthlyChart();
  renderCategoryBreakdown(ym);
  renderDashVentasPie(ym);
  renderDashVentasCanal(ym);
  renderDashGastosGenerales(ym);
  renderDashTickets(ym);
  renderFamilySummary(ym);
}

function populateChartYearFilter() {
  const sel = $('chartYearFilter');
  if (!sel) return;

  const currentYear = String(new Date().getFullYear());
  const yearsSet = new Set([currentYear]);
  state.movimientos.forEach((m) => {
    const y = String(m.fecha || '').slice(0, 4);
    if (/^\d{4}$/.test(y)) yearsSet.add(y);
  });
  state.pagosMeses.forEach((c) => {
    const y = String(c.fecha_cobro || '').slice(0, 4);
    if (/^\d{4}$/.test(y)) yearsSet.add(y);
  });

  const sorted = Array.from(yearsSet).sort().reverse();
  const prev = sel.value || currentYear;

  sel.innerHTML = sorted.map((y) => `<option value="${y}">${y}</option>`).join('');
  sel.value = sorted.includes(prev) ? prev : currentYear;
}

function formatCompactMoney(num) {
  const v = Number(num) || 0;
  if (v >= 1000) return `$${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k`;
  return `$${Math.round(v)}`;
}

function renderMonthlyChart() {
  const container = $('monthlyChartContainer');
  const currentYear = String(new Date().getFullYear());
  const selectedYear = $('chartYearFilter')?.value || currentYear;
  const months = [];
  for (let m = 1; m <= 12; m++) {
    const ym = `${selectedYear}-${String(m).padStart(2, '0')}`;
    months.push({ ym, label: formatMonthLabel(ym), ...getPeriodTotals(ym) });
  }

  const maxVal = Math.max(100, ...months.flatMap((m) => [m.ventas, m.gastos]));

  container.innerHTML = `
    <div class="chart-scroll" id="monthlyChartScroll" role="region" aria-label="Gráfica de 12 meses, deslizable horizontalmente">
      <div class="bar-chart">
        ${months
          .map((m) => {
            const vh = Math.round((m.ventas / maxVal) * 130);
            const gh = Math.round((m.gastos / maxVal) * 130);
            return `
              <div class="bar-group" title="${escapeHtml(m.label)}: Ventas ${formatMoney(m.ventas)} | Gastos ${formatMoney(m.gastos)}">
                <div class="bars-pair">
                  <div class="bar-col">
                    ${m.ventas > 0 ? `<span class="bar-val">${formatCompactMoney(m.ventas)}</span>` : ''}
                    <div class="bar venta" style="height: ${vh}px"></div>
                  </div>
                  <div class="bar-col">
                    ${m.gastos > 0 ? `<span class="bar-val">${formatCompactMoney(m.gastos)}</span>` : ''}
                    <div class="bar gasto" style="height: ${gh}px"></div>
                  </div>
                </div>
                <span class="bar-label">${escapeHtml(m.label.split(' ')[0])}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
    <div class="chart-legend">
      <span><i class="legend-dot" style="background: var(--venta)"></i>Ventas</span>
      <span><i class="legend-dot" style="background: var(--gasto)"></i>Gastos</span>
    </div>
  `;

  const scrollEl = $('monthlyChartScroll');
  enableDragScroll(scrollEl);
  if (selectedYear === currentYear) {
    const monthRatio = (new Date().getMonth() + 1) / 12;
    scrollEl.scrollLeft = Math.max(0, scrollEl.scrollWidth * monthRatio - scrollEl.clientWidth);
  } else {
    scrollEl.scrollLeft = 0;
  }
}

function normalizeProductConcept(concepto, fallback) {
  const clean = String(concepto || '')
    .replace(/^\d+\s*x\s+/i, '')
    .trim();
  if (/^Env[íi]o\s*\/\s*Entrega\b/i.test(clean)) {
    return 'Envío / Entrega (Gasolina)';
  }
  return clean || fallback || 'Sin especificar';
}

function renderCategoryBreakdown(period) {
  const type = $('catBreakdownType').value;
  const filtered = state.movimientos.filter(
    (m) => m.tipo === type && matchesPeriod(m.fecha, period)
  );

  const byKey = {};
  filtered.forEach((m) => {
    const key =
      type === 'Venta'
        ? normalizeProductConcept(m.concepto, m.categoria)
        : m.categoria || 'Sin categoría';
    byKey[key] = (byKey[key] || 0) + (Number(m.monto_total) || 0);
  });

  const entries = Object.entries(byKey).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((acc, [, v]) => acc + v, 0);
  const container = $('categoryBreakdown');

  if (!entries.length) {
    container.innerHTML = `<p class="muted">Sin registros de ${type.toLowerCase()} en este periodo.</p>`;
    return;
  }

  container.innerHTML = entries
    .map(([cat, val]) => {
      const pct = total > 0 ? Math.round((val / total) * 100) : 0;
      return `
        <div class="breakdown-row">
          <div class="breakdown-meta">
            <span>${escapeHtml(cat)}</span>
            <span>${formatMoney(val)} (${pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

function getTicketsGrouped(period = 'todos', tipoFilter = 'todos') {
  const list = state.movimientos.filter((m) => {
    if (m.tipo !== 'Gasto' && m.tipo !== 'Venta' && m.tipo !== 'Muestra') return false;
    if (tipoFilter !== 'todos' && m.tipo !== tipoFilter) return false;
    if (!m.no_ticket && !m.tienda) return false;
    return matchesPeriod(m.fecha, period);
  });
  const map = {};
  list.forEach((m) => {
    const ticket = m.no_ticket || (m.tipo === 'Muestra' ? 'Muestra' : 'S/N');
    const tienda =
      m.tienda ||
      (m.tipo === 'Venta' ? 'Venta directa' : m.tipo === 'Muestra' ? 'Sin lugar' : 'Sin tienda');
    const key = `${m.tipo}__${ticket}__${tienda}__${m.fecha}`;
    if (!map[key]) {
      map[key] = {
        key,
        tipo: m.tipo,
        ticket,
        tienda,
        fecha: m.fecha,
        responsable: m.responsable || '—',
        articulos: 0,
        total: 0,
        items: [],
        photos: [],
      };
    }
    map[key].articulos += 1;
    map[key].total += Number(m.monto_total) || 0;
    map[key].items.push(m);
    String(m.foto_ticket || '')
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean)
      .forEach((u) => {
        if (!map[key].photos.includes(u)) map[key].photos.push(u);
      });
  });
  return Object.values(map).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

function openTicketModal(ticketKey) {
  const tickets = getTicketsGrouped('todos', 'todos');
  const t = tickets.find((x) => x.key === ticketKey);
  if (!t) return;
  state.activeTicket = t;
  $('deleteTicketConfirmBox').classList.add('hidden');

  const brandEl = document.querySelector('#ticketModal .ticket-brand');
  if (brandEl) {
    brandEl.textContent =
      t.tipo === 'Venta'
        ? 'MALVA · TICKET DE VENTA'
        : t.tipo === 'Muestra'
          ? 'MALVA · REGISTRO DE MUESTRA'
          : 'MALVA · TICKET DE COMPRA';
  }
  $('ticketModalTitle').textContent = `Ticket #${t.ticket}`;
  $('ticketReceiptBody').innerHTML = `
    <div class="ticket-meta-row"><span>TIPO:</span><strong>${escapeHtml(t.tipo)}</strong></div>
    <div class="ticket-meta-row"><span>${t.tipo === 'Venta' ? 'MODALIDAD:' : 'LUGAR:'}</span><strong>${escapeHtml(t.tienda)}</strong></div>
    <div class="ticket-meta-row"><span>RESPONSABLE:</span><strong>${escapeHtml(t.responsable || '—')}</strong></div>
    <div class="ticket-meta-row"><span>FECHA:</span><strong>${escapeHtml(t.fecha)}</strong></div>
    <div class="ticket-meta-row"><span>ARTÍCULOS:</span><strong>${t.articulos}</strong></div>
    <hr class="ticket-divider" />
    <div class="ticket-items-list">
      ${t.items
        .map((item) => {
          const qtyStr =
            Number(item.cantidad) > 0
              ? `${item.cantidad} ${escapeHtml(item.unidad || '')}`
              : escapeHtml(item.notas || item.categoria || '');
          return `
            <div class="ticket-item-row">
              <div class="ticket-item-name">
                <span>${escapeHtml(item.concepto)}</span>
                ${qtyStr ? `<span class="ticket-item-sub">${qtyStr}</span>` : ''}
              </div>
              <strong>${formatMoney(item.monto_total)}</strong>
            </div>
          `;
        })
        .join('')}
    </div>
    <hr class="ticket-divider" />
    <div class="ticket-total-row">
      <span>TOTAL</span>
      <span>${formatMoney(t.total)}</span>
    </div>
  `;

  const photosRow = $('ticketPhotosRow');
  if (photosRow) {
    if (t.photos && t.photos.length > 0) {
      photosRow.classList.remove('hidden');
      photosRow.innerHTML = t.photos
        .map(
          (url, idx) =>
            `<a href="${escapeHtml(url)}" target="_blank" rel="noopener" class="btn-outline btn-sm">🖼 Ver foto ${idx + 1}</a>`
        )
        .join('');
    } else {
      photosRow.classList.add('hidden');
      photosRow.innerHTML = '';
    }
  }

  $('ticketModal').classList.remove('hidden');
}

function initTicketModal() {
  const modal = $('ticketModal');
  $('btnCloseTicketModal').addEventListener('click', () => modal.classList.add('hidden'));
  $('btnDoneTicketModal').addEventListener('click', () => modal.classList.add('hidden'));
  $('btnShareTicketWa')?.addEventListener('click', () => {
    if (state.activeTicket) shareTicketOnWhatsApp(state.activeTicket);
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  $('btnStartDeleteTicket').addEventListener('click', () => {
    if (!state.activeTicket) return;
    $('deleteTicketCount').textContent = `${state.activeTicket.articulos} art.`;
    $('deleteTicketConfirmBox').classList.remove('hidden');
  });

  $('btnCancelDeleteTicket').addEventListener('click', () => {
    $('deleteTicketConfirmBox').classList.add('hidden');
  });

  $('btnConfirmDeleteTicket').addEventListener('click', async () => {
    const t = state.activeTicket;
    if (!t) return;
    const ids = t.items.map((m) => String(m.id));
    const btn = $('btnConfirmDeleteTicket');
    btn.disabled = true;
    btn.textContent = 'Eliminando...';
    try {
      await postToSheet({
        action: 'deleteTicket',
        ids,
        no_ticket: t.ticket !== 'S/N' ? t.ticket : '',
      });
      const idSet = new Set(ids);
      state.movimientos = state.movimientos.filter((m) => !idSet.has(String(m.id)));
      state.pagosMeses = state.pagosMeses.filter((c) => !idSet.has(String(c.id_movimiento)));
      if (t.ticket !== 'S/N') {
        state.entregas = state.entregas.filter((e) => String(e.no_ticket) !== String(t.ticket));
      }
      if (!state.scriptUrl) saveLocalData();
      modal.classList.add('hidden');
      renderAll();
      showToast(`Ticket #${t.ticket} eliminado (${ids.length} registro(s)).`);
    } catch (err) {
      showToast(err.message || 'Error al eliminar el ticket.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sí, eliminar todo';
    }
  });

  $('btnOpenEditTicket').addEventListener('click', () => {
    if (!state.activeTicket) return;
    modal.classList.add('hidden');
    openEditTicketModal(state.activeTicket);
  });
}

function parseTicketItemQty(item) {
  if (item.tipo === 'Venta') {
    const m = String(item.concepto || '').match(/^(\d+)\s*x\s+(.+)$/i);
    if (m) {
      const q = Math.max(1, parseInt(m[1], 10) || 1);
      return { qty: q, baseName: m[2].trim(), unitPrice: (Number(item.monto_total) || 0) / q };
    }
    return { qty: 1, baseName: String(item.concepto || '').trim(), unitPrice: Number(item.monto_total) || 0 };
  }
  const q = Number(item.cantidad) > 0 ? Number(item.cantidad) : 1;
  return { qty: q, baseName: String(item.concepto || '').trim(), unitPrice: 0 };
}

function renderEditTicketItems() {
  const draft = state.editTicketDraft;
  if (!draft) return;

  const listEl = $('etItemsList');
  let total = 0;

  if (!draft.items.length) {
    listEl.innerHTML = `<p class="muted small-note">Sin artículos restantes. Si guardas así, se eliminará el ticket.</p>`;
  } else {
    listEl.innerHTML = draft.items
      .map((item, idx) => {
        total += Number(item.monto_total) || 0;
        const qtyVal = item._qty ?? 1;
        return `
          <div class="et-item-card">
            <div class="et-item-card-top">
              <div class="field">
                <label>Cantidad</label>
                <input type="number" step="any" min="0.01" data-et-qty="${idx}" value="${qtyVal}" required />
              </div>
              <div class="field">
                <label>Monto ($)</label>
                <input type="number" step="0.01" min="0.01" data-et-monto="${idx}" value="${Number(item.monto_total) || 0}" required />
              </div>
              <button type="button" class="btn-outline btn-sm" data-et-remove="${idx}" title="Quitar artículo">✕</button>
            </div>
            <div class="field">
              <label>Concepto</label>
              <input type="text" data-et-concepto="${idx}" value="${escapeHtml(item.concepto)}" required />
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-et-qty]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const idx = Number(e.target.dataset.etQty);
        const item = draft.items[idx];
        const newQty = Math.max(0.01, parseFloat(e.target.value) || 1);
        item._qty = newQty;

        if (draft.tipo === 'Venta' && !String(item.concepto || '').startsWith('Envío')) {
          const intQty = Math.max(1, Math.round(newQty));
          item.concepto = intQty > 1 ? `${intQty}x ${item._baseName}` : item._baseName;
          const conceptoInp = listEl.querySelector(`[data-et-concepto="${idx}"]`);
          if (conceptoInp) conceptoInp.value = item.concepto;
          if (item._unitPrice > 0) {
            item.monto_total = Number((item._unitPrice * intQty).toFixed(2));
            const montoInp = listEl.querySelector(`[data-et-monto="${idx}"]`);
            if (montoInp) montoInp.value = item.monto_total;
          }
        } else {
          item.cantidad = newQty;
        }
        const newSum = draft.items.reduce((s, it) => s + (Number(it.monto_total) || 0), 0);
        $('etTotalBadge').textContent = `Total: ${formatMoney(newSum)}`;
      });
    });

    listEl.querySelectorAll('[data-et-concepto]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const idx = Number(e.target.dataset.etConcepto);
        draft.items[idx].concepto = e.target.value;
        draft.items[idx]._baseName = e.target.value.replace(/^\d+\s*x\s+/i, '').trim();
      });
    });

    listEl.querySelectorAll('[data-et-monto]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const idx = Number(e.target.dataset.etMonto);
        const item = draft.items[idx];
        item.monto_total = parseFloat(e.target.value) || 0;
        if (item._qty > 0) item._unitPrice = item.monto_total / item._qty;
        const newSum = draft.items.reduce((s, it) => s + (Number(it.monto_total) || 0), 0);
        $('etTotalBadge').textContent = `Total: ${formatMoney(newSum)}`;
      });
    });

    listEl.querySelectorAll('[data-et-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.etRemove);
        const [removed] = draft.items.splice(idx, 1);
        if (removed && !removed._isNew) draft.deletedIds.push(String(removed.id));
        renderEditTicketItems();
      });
    });
  }

  $('etTotalBadge').textContent = `Total: ${formatMoney(total)}`;
}

function applyEtNewProductAutofill() {
  const prodId = $('etNewProd').value;
  if (!prodId) return;
  const prod = state.productos.find((p) => String(p.id) === String(prodId));
  if (!prod) return;

  const tarifaKey = $('etNewTarifa').value;
  const qty = Math.max(1, parseInt($('etNewQty').value, 10) || 1);
  const price = Number(prod[tarifaKey]) || 0;
  $('etNewConcepto').value = qty > 1 ? `${qty}x ${prod.nombre}` : prod.nombre;
  if (price > 0) $('etNewMonto').value = (price * qty).toFixed(2);
}

function openEditTicketModal(t) {
  const first = t.items[0] || {};
  state.editTicketDraft = {
    tipo: t.tipo || first.tipo || 'Gasto',
    oldTicket: t.ticket !== 'S/N' ? t.ticket : '',
    items: t.items.map((m) => {
      const parsed = parseTicketItemQty(m);
      return {
        ...m,
        _qty: parsed.qty,
        _baseName: parsed.baseName,
        _unitPrice: parsed.unitPrice,
        _isNew: false,
      };
    }),
    deletedIds: [],
  };

  $('etNoTicket').value = t.ticket !== 'S/N' ? t.ticket : '';
  $('etTienda').value = t.tienda || '';
  $('etFecha').value = t.fecha || todayISO();

  $('etResponsable').innerHTML = state.catalogos.familiares
    .map((f) => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`)
    .join('');
  $('etResponsable').value = first.responsable || state.catalogos.familiares[0] || '';

  $('etMetodo').innerHTML = state.catalogos.metodosPago
    .map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`)
    .join('');
  $('etMetodo').value = first.metodo_pago || state.catalogos.metodosPago[0] || '';

  $('etEstado').value = first.estado || 'Pagado';

  const isVenta = state.editTicketDraft.tipo === 'Venta';
  $('etAddVentaRow').classList.toggle('hidden', !isVenta);
  if (isVenta) {
    $('etNewProd').innerHTML =
      `<option value="">— Artículo manual —</option>` +
      state.productos
        .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.nombre)}</option>`)
        .join('');
  }
  $('etNewQty').value = '1';
  $('etNewConcepto').value = '';
  $('etNewMonto').value = '';

  renderEditTicketItems();
  $('editTicketModal').classList.remove('hidden');
}

function initEditTicketModal() {
  const modal = $('editTicketModal');
  $('btnCloseEditTicket').addEventListener('click', () => modal.classList.add('hidden'));
  $('btnCancelEditTicket').addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  ['etNewProd', 'etNewTarifa', 'etNewQty'].forEach((id) => {
    $(id).addEventListener('change', applyEtNewProductAutofill);
    $(id).addEventListener('input', applyEtNewProductAutofill);
  });

  bindEnterToAdd(['etNewQty', 'etNewConcepto', 'etNewMonto'], 'btnEtAddItem');

  $('btnEtAddItem').addEventListener('click', () => {
    const draft = state.editTicketDraft;
    if (!draft) return;

    const qty = Math.max(0.01, parseFloat($('etNewQty').value) || 1);
    const concepto = $('etNewConcepto').value.trim();
    const monto = parseFloat($('etNewMonto').value);
    if (!concepto || !monto || monto <= 0) {
      showToast('Escribe el concepto y un monto mayor a 0.');
      return;
    }

    const parsed = parseTicketItemQty({ tipo: draft.tipo, concepto, monto_total: monto, cantidad: qty });
    const defaultCat =
      draft.tipo === 'Venta'
        ? state.catalogos.categoriasVenta?.[0] || 'Venta de producto'
        : state.catalogos.categoriasGasto?.[0] || 'Insumos / Ingredientes';

    draft.items.push({
      id: nextSequentialId('MOV', [...state.movimientos, ...draft.items], 'id'),
      fecha: $('etFecha').value || todayISO(),
      tipo: draft.tipo,
      concepto,
      categoria: defaultCat,
      monto_total: Number(monto.toFixed(2)),
      metodo_pago: $('etMetodo').value,
      meses: 1,
      responsable: $('etResponsable').value,
      estado: $('etEstado').value,
      notas: draft.oldTicket ? `${draft.oldTicket}` : '',
      no_ticket: $('etNoTicket').value.trim(),
      tienda: $('etTienda').value.trim(),
      ingrediente_id: '',
      cantidad: draft.tipo === 'Gasto' ? qty : 0,
      unidad: '',
      _qty: parsed.qty,
      _baseName: parsed.baseName,
      _unitPrice: parsed.unitPrice,
      _isNew: true,
    });

    if ($('etNewProd')) $('etNewProd').value = '';
    $('etNewQty').value = '1';
    $('etNewConcepto').value = '';
    $('etNewMonto').value = '';
    renderEditTicketItems();
  });

  $('editTicketForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const draft = state.editTicketDraft;
    if (!draft) return;

    const noTicket = $('etNoTicket').value.trim();
    const tienda = $('etTienda').value.trim();
    const fecha = $('etFecha').value;
    const responsable = $('etResponsable').value;
    const metodoPago = $('etMetodo').value;
    const estado = $('etEstado').value;

    const cleanMov = (item) => {
      const { _qty, _baseName, _unitPrice, _isNew, ...rest } = item;
      return {
        ...rest,
        no_ticket: noTicket,
        tienda,
        fecha,
        responsable,
        metodo_pago: metodoPago,
        estado,
        concepto: String(item.concepto || '').trim() || 'Artículo',
        monto_total: Number((Number(item.monto_total) || 0).toFixed(2)),
      };
    };

    const updatedMovs = draft.items.filter((i) => !i._isNew).map(cleanMov);
    const addedMovs = draft.items.filter((i) => i._isNew).map(cleanMov);

    const btn = $('btnSaveEditTicket');
    btn.disabled = true;
    btn.textContent = 'Guardando...';
    try {
      await postToSheet({
        action: 'updateTicket',
        updatedMovs,
        addedMovs,
        deletedIds: draft.deletedIds,
        oldTicket: draft.oldTicket,
        newTicket: noTicket,
      });

      const delSet = new Set(draft.deletedIds);
      const updMap = new Map(updatedMovs.map((m) => [String(m.id), m]));
      state.movimientos = [
        ...addedMovs,
        ...state.movimientos
          .filter((m) => !delSet.has(String(m.id)))
          .map((m) => updMap.get(String(m.id)) || m),
      ];
      state.pagosMeses = state.pagosMeses.filter((c) => !delSet.has(String(c.id_movimiento)));

      if (draft.oldTicket && noTicket && draft.oldTicket !== noTicket) {
        state.entregas.forEach((ent) => {
          if (String(ent.no_ticket) === String(draft.oldTicket)) {
            ent.no_ticket = noTicket;
          }
        });
      }

      if (!state.scriptUrl) saveLocalData();
      modal.classList.add('hidden');
      renderAll();
      showToast('Ticket actualizado.');
    } catch (err) {
      showToast(err.message || 'Error al actualizar el ticket.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Guardar ticket';
    }
  });
}

const PIE_COLORS = ['#4D1D20', '#A63434', '#B26A1D', '#266941', '#7A4B3A', '#5B6D8E', '#9C7A54'];

function renderDashVentasPie(period) {
  const tbody = $('dashVentasPieBody');
  const cardsEl = $('dashVentasPieCards');
  const pieWrap = $('dashVentasPieWrap');
  const pieEl = $('dashVentasPie');
  const legendEl = $('dashVentasPieLegend');
  const colHeader = $('dashVentasColHeader');
  if (!tbody) return;

  const mode = $('dashVentasPieMode')?.value || 'cantidad';
  if (colHeader) {
    colHeader.textContent = mode === 'cantidad' ? 'Cant.' : mode === 'ganancia' ? 'Ganancia' : 'Ingresos';
  }

  const ventas = state.movimientos.filter(
    (m) => m.tipo === 'Venta' && matchesPeriod(m.fecha, period)
  );
  const byProd = {};
  ventas.forEach((m) => {
    const rawConcept = String(m.concepto || '').trim();
    if (/^Env[íi]o\s*\/\s*Entrega\b/i.test(rawConcept)) return;

    const match = rawConcept.match(/^(\d+)\s*x\s+(.+)$/i);
    const qty = match ? Math.max(1, parseInt(match[1], 10) || 1) : 1;
    const name = match ? match[2].trim() : normalizeProductConcept(rawConcept, m.categoria);
    const ingresos = Number(m.monto_total) || 0;

    let val = qty;
    if (mode === 'ingresos') {
      val = ingresos;
    } else if (mode === 'ganancia') {
      const prod = state.productos.find(
        (p) => String(p.nombre || '').trim().toLowerCase() === name.toLowerCase()
      );
      const unitCost = prod ? getProductRecipeCost(prod.id) : 0;
      val = Math.max(0, ingresos - unitCost * qty);
    }

    byProd[name] = (byProd[name] || 0) + val;
  });

  const entries = Object.entries(byProd).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0);

  if (!entries.length || total <= 0) {
    if (pieWrap) pieWrap.classList.add('hidden');
    tbody.innerHTML = `<tr><td colspan="3" class="muted">Sin ventas de productos en este periodo.</td></tr>`;
    if (cardsEl) cardsEl.innerHTML = `<p class="muted">Sin ventas de productos en este periodo.</p>`;
    return;
  }

  const fmtVal = (v) => (mode === 'cantidad' ? `${Math.round(v)} pzas` : formatMoney(v));

  if (pieWrap && pieEl && legendEl) {
    pieWrap.classList.remove('hidden');
    let accPct = 0;
    const stops = entries.map(([, val], idx) => {
      const pct = (val / total) * 100;
      const start = accPct;
      accPct += pct;
      const color = PIE_COLORS[idx % PIE_COLORS.length];
      return `${color} ${start.toFixed(2)}% ${accPct.toFixed(2)}%`;
    });
    pieEl.style.background = `conic-gradient(${stops.join(', ')})`;
    legendEl.innerHTML = entries
      .map(([name, val], idx) => {
        const color = PIE_COLORS[idx % PIE_COLORS.length];
        const pct = ((val / total) * 100).toFixed(1);
        return `
          <div class="pie-legend-item">
            <span class="pie-dot" style="background: ${color}"></span>
            <span>${escapeHtml(name)}: <strong>${pct}%</strong></span>
          </div>
        `;
      })
      .join('');
  }

  tbody.innerHTML =
    entries
      .map(([name, val]) => {
        const pct = ((val / total) * 100).toFixed(1);
        return `
          <tr>
            <td>${escapeHtml(name)}</td>
            <td><strong>${fmtVal(val)}</strong></td>
            <td>${pct}%</td>
          </tr>
        `;
      })
      .join('') +
    `<tr style="background: var(--malva-soft); font-weight: 700;">
      <td>TOTAL</td>
      <td>${fmtVal(total)}</td>
      <td>100.0%</td>
    </tr>`;

  if (cardsEl) {
    cardsEl.innerHTML =
      entries
        .map(([name, val]) => {
          const pct = ((val / total) * 100).toFixed(1);
          return `
            <div class="ing-card">
              <div class="ing-card-top">
                <strong>${escapeHtml(name)}</strong>
                <strong>${fmtVal(val)}</strong>
              </div>
              <div class="ing-card-meta">
                <span>Participación</span>
                <span>${pct}%</span>
              </div>
            </div>
          `;
        })
        .join('') +
      `<div class="ing-card" style="background: var(--malva-soft);">
        <div class="ing-card-top">
          <strong>TOTAL</strong>
          <strong>${fmtVal(total)}</strong>
        </div>
      </div>`;
  }
}

function detectSaleChannel(m) {
  const txt = `${m.notas || ''} ${m.concepto || ''}`.toLowerCase();
  if (/^env[íi]o\s*\/\s*entrega/i.test(String(m.concepto || ''))) return 'Envíos / Entregas';
  if (txt.includes('empresa') && txt.includes('mayoreo')) return 'Empresa · Mayoreo';
  if (txt.includes('empresa') && txt.includes('indiv')) return 'Empresa · Individual';
  if (txt.includes('cliente') && txt.includes('mayoreo')) return 'Cliente · Mayoreo';
  if (txt.includes('cliente') && txt.includes('indiv')) return 'Cliente · Individual';
  return m.categoria || 'Venta directa';
}

function renderDashVentasCanal(period) {
  const container = $('dashVentasCanalChart');
  if (!container) return;

  const ventas = state.movimientos.filter(
    (m) => m.tipo === 'Venta' && matchesPeriod(m.fecha, period)
  );
  const byCanal = {};
  let total = 0;
  ventas.forEach((m) => {
    const canal = detectSaleChannel(m);
    const val = Number(m.monto_total) || 0;
    byCanal[canal] = (byCanal[canal] || 0) + val;
    total += val;
  });

  const entries = Object.entries(byCanal).sort((a, b) => b[1] - a[1]);
  if (!entries.length || total <= 0) {
    container.innerHTML = `<p class="muted">Sin ventas en este periodo.</p>`;
    return;
  }

  container.innerHTML = entries
    .map(([canal, val]) => {
      const pct = ((val / total) * 100).toFixed(1);
      return `
        <div class="breakdown-row">
          <div class="breakdown-meta">
            <span>${escapeHtml(canal)}</span>
            <span>${formatMoney(val)} (${pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${pct}%; background: var(--venta);"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderDashGastosGenerales(period) {
  const tbody = $('dashGastosGeneralesBody');
  const cardsEl = $('dashGastosGeneralesCards');
  const pieWrap = $('dashGastosPieWrap');
  const pieEl = $('dashGastosPie');
  const legendEl = $('dashGastosPieLegend');
  if (!tbody) return;

  const gastos = state.movimientos.filter(
    (m) => m.tipo === 'Gasto' && matchesPeriod(m.fecha, period)
  );
  const byCat = {};
  let total = 0;
  gastos.forEach((m) => {
    const cat = m.categoria || 'Sin categoría';
    const val = Number(m.monto_total) || 0;
    byCat[cat] = (byCat[cat] || 0) + val;
    total += val;
  });

  const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  if (!entries.length) {
    if (pieWrap) pieWrap.classList.add('hidden');
    tbody.innerHTML = `<tr><td colspan="3" class="muted">Sin gastos en este periodo.</td></tr>`;
    if (cardsEl) cardsEl.innerHTML = `<p class="muted">Sin gastos en este periodo.</p>`;
    return;
  }

  if (pieWrap && pieEl && legendEl && total > 0) {
    pieWrap.classList.remove('hidden');
    let accPct = 0;
    const stops = entries.map(([, val], idx) => {
      const pct = (val / total) * 100;
      const start = accPct;
      accPct += pct;
      const color = PIE_COLORS[idx % PIE_COLORS.length];
      return `${color} ${start.toFixed(2)}% ${accPct.toFixed(2)}%`;
    });
    pieEl.style.background = `conic-gradient(${stops.join(', ')})`;
    legendEl.innerHTML = entries
      .map(([cat, val], idx) => {
        const color = PIE_COLORS[idx % PIE_COLORS.length];
        const pct = ((val / total) * 100).toFixed(1);
        return `
          <div class="pie-legend-item">
            <span class="pie-dot" style="background: ${color}"></span>
            <span>${escapeHtml(cat)}: <strong>${pct}%</strong></span>
          </div>
        `;
      })
      .join('');
  }

  tbody.innerHTML =
    entries
      .map(([cat, val]) => {
        const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
        return `
          <tr>
            <td>${escapeHtml(cat)}</td>
            <td><strong>${formatMoney(val)}</strong></td>
            <td>${pct}%</td>
          </tr>
        `;
      })
      .join('') +
    `<tr style="background: var(--malva-soft); font-weight: 700;">
      <td>TOTAL GENERAL</td>
      <td>${formatMoney(total)}</td>
      <td>100.0%</td>
    </tr>`;

  if (cardsEl) {
    cardsEl.innerHTML =
      entries
        .map(([cat, val]) => {
          const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
          return `
            <div class="ing-card">
              <div class="ing-card-top">
                <strong>${escapeHtml(cat)}</strong>
                <strong>${formatMoney(val)}</strong>
              </div>
              <div class="ing-card-meta">
                <span>% del gasto</span>
                <span>${pct}%</span>
              </div>
            </div>
          `;
        })
        .join('') +
      `<div class="ing-card" style="background: var(--malva-soft);">
        <div class="ing-card-top">
          <strong>TOTAL GENERAL</strong>
          <strong>${formatMoney(total)}</strong>
        </div>
      </div>`;
  }
}

function renderDashTickets(period) {
  const tbody = $('dashTicketsBody');
  const cardsEl = $('dashTicketsCards');
  const storesWrap = $('dashTopStoresWrap');
  const storesChart = $('dashTopStoresChart');
  const totalBar = $('dashTicketsTotalBar');
  if (!tbody) return;

  const rows = getTicketsGrouped(period, 'Gasto').sort((a, b) => b.total - a.total);
  if (!rows.length) {
    if (storesWrap) storesWrap.classList.add('hidden');
    if (totalBar) totalBar.classList.add('hidden');
    tbody.innerHTML = `<tr><td colspan="5" class="muted">Sin tickets en este periodo.</td></tr>`;
    if (cardsEl) cardsEl.innerHTML = `<p class="muted">Sin tickets en este periodo.</p>`;
    return;
  }

  // Top 10 tiendas con mayor gasto
  if (storesWrap && storesChart) {
    const byStore = {};
    rows.forEach((r) => {
      const store = r.tienda || 'Sin tienda';
      byStore[store] = (byStore[store] || 0) + r.total;
    });
    const topStores = Object.entries(byStore)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    const maxStore = topStores[0]?.[1] || 1;
    storesWrap.classList.remove('hidden');
    storesChart.innerHTML = topStores
      .map(([store, val]) => {
        const pct = Math.max(4, Math.round((val / maxStore) * 100));
        return `
          <div class="breakdown-row">
            <div class="breakdown-meta">
              <span>${escapeHtml(store)}</span>
              <span>${formatMoney(val)}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  const totalArticulos = rows.reduce((s, r) => s + r.articulos, 0);
  const totalMonto = rows.reduce((s, r) => s + r.total, 0);

  if (totalBar) {
    totalBar.classList.remove('hidden');
    totalBar.innerHTML = `
      <span>TOTAL TICKETS (${rows.length} tickets · ${totalArticulos} art.)</span>
      <strong>${formatMoney(totalMonto)}</strong>
    `;
  }

  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr class="clickable-row" data-ticket-key="${escapeHtml(r.key)}" title="Clic para ver ticket">
        <td><strong>${escapeHtml(r.ticket)}</strong></td>
        <td>${escapeHtml(r.tienda)}</td>
        <td>${escapeHtml(r.fecha)}</td>
        <td>${r.articulos}</td>
        <td><strong>${formatMoney(r.total)}</strong></td>
      </tr>
    `
    )
    .join('');

  if (cardsEl) {
    cardsEl.innerHTML = rows
      .map(
        (r) => `
        <button type="button" class="ing-card" data-ticket-key="${escapeHtml(r.key)}">
          <div class="ing-card-top">
            <strong>Ticket #${escapeHtml(r.ticket)}</strong>
            <strong>${formatMoney(r.total)}</strong>
          </div>
          <div class="ing-card-meta">
            <span>${escapeHtml(r.tienda)} · ${escapeHtml(r.responsable)}</span>
            <span>${escapeHtml(r.fecha)} · ${r.articulos} art.</span>
          </div>
        </button>
      `
      )
      .join('');
  }

  [tbody, cardsEl].forEach((container) => {
    if (!container) return;
    container.querySelectorAll('[data-ticket-key]').forEach((el) => {
      el.addEventListener('click', () => openTicketModal(el.dataset.ticketKey));
    });
  });
}

function renderFamilySummary(period) {
  const container = $('familySummary');
  const map = {};

  state.catalogos.familiares.forEach((f) => {
    map[f] = { ventas: 0, gastos: 0, reembolsar: 0 };
  });

  state.movimientos.forEach((m) => {
    if (!matchesPeriod(m.fecha, period)) return;
    if (!map[m.responsable]) map[m.responsable] = { ventas: 0, gastos: 0, reembolsar: 0 };
    const val = Number(m.monto_total) || 0;
    if (m.tipo === 'Venta') map[m.responsable].ventas += val;
    else if (m.tipo === 'Gasto') map[m.responsable].gastos += val;
    if (m.estado === 'Por reembolsar') map[m.responsable].reembolsar += val;
  });

  container.innerHTML = Object.entries(map)
    .map(
      ([name, s]) => `
      <div class="family-card">
        <h4>${escapeHtml(name)}</h4>
        <div class="family-stat"><span>Ventas registradas</span><strong>${formatMoney(s.ventas)}</strong></div>
        <div class="family-stat"><span>Gastos registrados</span><strong>${formatMoney(s.gastos)}</strong></div>
        <div class="family-stat"><span>Por reembolsar</span><strong style="color: ${s.reembolsar > 0 ? 'var(--warn)' : 'inherit'}">${formatMoney(s.reembolsar)}</strong></div>
      </div>
    `
    )
    .join('');
}

// ---------- Pagos a Meses ----------
function scrollProjectionToCurrent() {
  const projEl = $('mesesProjection');
  if (!projEl) return;
  const nowYm = monthKey(todayISO());
  const currentBtn = projEl.querySelector(`[data-ym="${nowYm}"]`);
  if (currentBtn) {
    projEl.scrollLeft = Math.max(0, currentBtn.offsetLeft - projEl.offsetLeft);
  }
}

function renderMesesTab(preserveScroll = false) {
  const nowYm = monthKey(todayISO());
  const thisMonthDue = state.pagosMeses
    .filter((c) => !c.pagada && c.tipo === 'Gasto' && monthKey(c.fecha_cobro) === nowYm)
    .reduce((acc, c) => acc + (Number(c.monto_cuota) || 0), 0);

  $('mesesTotalResumen').innerHTML = `Comprometido este mes: <strong>${formatMoney(thisMonthDue)}</strong>`;

  // Rango completo de proyecciones según la base de datos (siempre incluyendo al menos el mes actual y 3 meses adelante)
  const projEl = $('mesesProjection');
  const prevScroll = projEl.scrollLeft;
  const cuotaMonths = state.pagosMeses
    .map((c) => monthKey(c.fecha_cobro))
    .filter(Boolean)
    .sort();

  const defaultEndYm = monthKey(addMonthsISO(todayISO(), 3));
  const minYm = cuotaMonths.length && cuotaMonths[0] < nowYm ? cuotaMonths[0] : nowYm;
  const maxYm =
    cuotaMonths.length && cuotaMonths[cuotaMonths.length - 1] > defaultEndYm
      ? cuotaMonths[cuotaMonths.length - 1]
      : defaultEndYm;

  const allMonths = listMonthRange(minYm, maxYm);

  projEl.innerHTML = allMonths
    .map((ym) => {
      const gastosMes = state.pagosMeses.filter(
        (c) => c.tipo === 'Gasto' && monthKey(c.fecha_cobro) === ym
      );
      const totalPendiente = gastosMes
        .filter((c) => !c.pagada)
        .reduce((acc, c) => acc + (Number(c.monto_cuota) || 0), 0);
      const isCurrent = ym === nowYm;
      const isSelected = state.selectedProjectionMonth === ym;

      return `
        <button
          type="button"
          class="proj-item ${isCurrent ? 'is-current' : ''} ${isSelected ? 'is-selected' : ''}"
          data-ym="${escapeHtml(ym)}"
          aria-pressed="${isSelected}"
        >
          <span>${escapeHtml(formatMonthLabel(ym))}${isCurrent ? ' · Hoy' : ''}</span>
          <strong>${formatMoney(totalPendiente)}</strong>
          <small>${gastosMes.length} ${gastosMes.length === 1 ? 'gasto' : 'gastos'}</small>
        </button>
      `;
    })
    .join('');

  enableDragScroll(projEl);

  projEl.querySelectorAll('.proj-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ym = btn.dataset.ym;
      state.selectedProjectionMonth = state.selectedProjectionMonth === ym ? null : ym;
      renderMesesTab(true);
    });
  });

  if (preserveScroll) {
    projEl.scrollLeft = prevScroll;
  } else {
    scrollProjectionToCurrent();
  }

  // Chip indicador del mes seleccionado
  const badgeEl = $('cuotasMonthBadge');
  if (state.selectedProjectionMonth) {
    badgeEl.classList.remove('hidden');
    badgeEl.innerHTML = `
      <span>Mes: ${escapeHtml(formatMonthLabel(state.selectedProjectionMonth))}</span>
      <button type="button" id="btnClearMonthProj" aria-label="Ver todos los meses">✕</button>
    `;
    $('btnClearMonthProj').addEventListener('click', () => {
      state.selectedProjectionMonth = null;
      renderMesesTab(true);
    });
  } else {
    badgeEl.classList.add('hidden');
    badgeEl.innerHTML = '';
  }

  const filter = $('cuotasFilter').value;
  const list = state.pagosMeses
    .filter((c) => {
      if (state.selectedProjectionMonth && monthKey(c.fecha_cobro) !== state.selectedProjectionMonth) {
        return false;
      }
      if (filter === 'pendientes') return !c.pagada;
      if (filter === 'pagadas') return Boolean(c.pagada);
      return true;
    })
    .sort((a, b) => String(a.fecha_cobro).localeCompare(String(b.fecha_cobro)));

  const listEl = $('cuotasList');
  if (!list.length) {
    listEl.innerHTML = `<p class="muted">No hay cuotas ${state.selectedProjectionMonth ? `en ${escapeHtml(formatMonthLabel(state.selectedProjectionMonth))}` : 'en esta vista'}.</p>`;
    return;
  }

  listEl.innerHTML = list
    .map(
      (c) => `
      <div class="cuota-item ${c.pagada ? 'is-paid' : ''}">
        <div class="cuota-info">
          <strong>${escapeHtml(c.concepto)}</strong>
          <div class="cuota-meta">
            Cuota ${escapeHtml(c.numero_cuota)} · Vence: ${escapeHtml(c.fecha_cobro)} · ${escapeHtml(c.responsable)}
          </div>
        </div>
        <div class="cuota-right">
          <strong>${formatMoney(c.monto_cuota)}</strong>
          <button type="button" class="btn-outline btn-sm" data-cuota-id="${escapeHtml(c.id_cuota)}">
            ${c.pagada ? '✓ Pagada' : 'Marcar pagada'}
          </button>
        </div>
      </div>
    `
    )
    .join('');

  listEl.querySelectorAll('[data-cuota-id]').forEach((btn) => {
    btn.addEventListener('click', () => toggleCuotaPagada(btn.dataset.cuotaId));
  });
}

async function toggleCuotaPagada(idCuota) {
  const cuota = state.pagosMeses.find((c) => c.id_cuota === idCuota);
  if (!cuota) return;

  const nuevoEstado = !cuota.pagada;
  try {
    await postToSheet({ action: 'toggleCuotaPagada', id_cuota: idCuota, pagada: nuevoEstado });
    cuota.pagada = nuevoEstado;
    if (!state.scriptUrl) saveLocalData();
    renderAll();
    showToast(nuevoEstado ? 'Cuota marcada como pagada.' : 'Cuota marcada como pendiente.');
  } catch (err) {
    showToast(err.message || 'Error al actualizar cuota.');
  }
}

// ---------- Helpers Gastos, Tickets e Ingredientes ----------
function normalizeCantidad(qty, unit, baseUnit = '') {
  const n = Number(qty) || 0;
  if (unit === 'kg') return { cantidad: Number((n * 1000).toFixed(4)), unidad: 'g' };
  if (unit === 'lb') return { cantidad: Number((n * 453.592).toFixed(4)), unidad: 'g' };
  if (unit === 'oz') {
    if (baseUnit === 'ml') return { cantidad: Number((n * 29.5735).toFixed(4)), unidad: 'ml' };
    return { cantidad: Number((n * 28.3495).toFixed(4)), unidad: 'g' };
  }
  if (unit === 'L') return { cantidad: Number((n * 1000).toFixed(4)), unidad: 'ml' };
  return { cantidad: n, unidad: unit || '' };
}

function populateGastoIngredienteSelect() {
  const sellableProds = state.productos.filter((p) => !isSubrecetaProd(p));
  const prodOpts = sellableProds
    .map(
      (p) =>
        `<option value="${escapeHtml(p.id)}">${escapeHtml(p.nombre)} (${escapeHtml(p.rendimiento_unidad || 'pza')})</option>`
    )
    .join('');
  const ingOpts = state.ingredientes
    .map(
      (i) =>
        `<option value="${escapeHtml(i.id)}">${escapeHtml(i.nombre)} (${escapeHtml(i.unidad_base)})</option>`
    )
    .join('');
  const html =
    `<option value="">— Compra general / No aplica —</option>` +
    (prodOpts ? `<optgroup label="🍰 Productos disponibles (suma a inventario)">${prodOpts}</optgroup>` : '') +
    (ingOpts ? `<optgroup label="🧂 Ingredientes y empaques">${ingOpts}</optgroup>` : '');
  [$('inputGastoIngrediente'), $('gtIngrediente')].forEach((sel) => {
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = html;
    if (prev) sel.value = prev;
  });
  const gtCat = $('gtCategoria');
  if (gtCat) {
    const prevCat = gtCat.value;
    gtCat.innerHTML = (state.catalogos.categoriasGasto || [])
      .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join('');
    if (prevCat) gtCat.value = prevCat;
  }
}

function populateTicketAndTiendaOptions() {
  const ticketList = $('ticketOptions');
  const tiendaList = $('tiendaOptions');
  if (!ticketList || !tiendaList) return;

  const tickets = [];
  const tiendas = [];
  const seenTickets = new Set();
  const seenTiendas = new Set();

  state.movimientos.forEach((m) => {
    const t = String(m.no_ticket || '').trim();
    if (t && !seenTickets.has(t)) {
      seenTickets.add(t);
      tickets.push(t);
    }
    const td = String(m.tienda || '').trim();
    if (td && !seenTiendas.has(td.toLowerCase())) {
      seenTiendas.add(td.toLowerCase());
      tiendas.push(td);
    }
  });

  ticketList.innerHTML = tickets
    .map((t) => `<option value="${escapeHtml(t)}"></option>`)
    .join('');
  tiendaList.innerHTML = tiendas
    .sort((a, b) => a.localeCompare(b))
    .map((td) => `<option value="${escapeHtml(td)}"></option>`)
    .join('');
}

function updateGastoUnitPreview() {
  const el = $('gastoUnitPreview');
  if (!el) return;
  const monto = parseFloat($('inputMonto').value) || 0;
  const rawQty = parseFloat($('inputGastoCantidad').value) || 0;
  const rawUnit = $('inputGastoUnidad').value;
  const ingId = $('inputGastoIngrediente').value;
  const ingObj = state.ingredientes.find((i) => String(i.id) === String(ingId));
  const { cantidad, unidad } = normalizeCantidad(rawQty, rawUnit, ingObj?.unidad_base || '');

  if (monto > 0 && cantidad > 0) {
    const unitCost = monto / cantidad;
    el.textContent = `Costo unitario: $${unitCost.toFixed(4)} / ${unidad} (${Number(cantidad.toFixed(2))} ${unidad})`;
  } else {
    el.textContent = 'Costo unitario: —';
  }
}

function renderTicketsSummary() {
  const tbody = $('ticketsSummaryBody');
  const cardsEl = $('ticketsSummaryCards');
  if (!tbody) return;

  const tipoFilter = $('histTicketsTipoFilter')?.value || 'todos';
  const rows = getTicketsGrouped('todos', tipoFilter);
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted">No hay tickets registrados.</td></tr>`;
    if (cardsEl) cardsEl.innerHTML = `<p class="muted">No hay tickets registrados.</p>`;
    return;
  }

  tbody.innerHTML = rows
    .map((r) => {
      const badgeCls =
        r.tipo === 'Venta' ? 'badge-venta' : r.tipo === 'Gasto' ? 'badge-gasto' : 'badge-warn';
      return `
      <tr class="clickable-row" data-ticket-key="${escapeHtml(r.key)}" title="Clic para ver ticket">
        <td><span class="badge ${badgeCls}">${escapeHtml(r.tipo)}</span></td>
        <td><strong>${escapeHtml(r.ticket)}</strong>${r.photos?.length ? ' 📸' : ''}</td>
        <td>${escapeHtml(r.tienda)}</td>
        <td>${escapeHtml(r.fecha)}</td>
        <td>${r.articulos}</td>
        <td><strong>${formatMoney(r.total)}</strong></td>
      </tr>
    `;
    })
    .join('');

  if (cardsEl) {
    cardsEl.innerHTML = rows
      .map((r) => {
        const badgeCls =
          r.tipo === 'Venta' ? 'badge-venta' : r.tipo === 'Gasto' ? 'badge-gasto' : 'badge-warn';
        return `
        <button type="button" class="ing-card" data-ticket-key="${escapeHtml(r.key)}">
          <div class="ing-card-top">
            <span><span class="badge ${badgeCls}">${escapeHtml(r.tipo)}</span> <strong>#${escapeHtml(r.ticket)}</strong>${r.photos?.length ? ' 📸' : ''}</span>
            <strong>${formatMoney(r.total)}</strong>
          </div>
          <div class="ing-card-meta">
            <span>${escapeHtml(r.tienda)} · ${escapeHtml(r.responsable)}</span>
            <span>${escapeHtml(r.fecha)} · ${r.articulos} art.</span>
          </div>
        </button>
      `;
      })
      .join('');
  }

  [tbody, cardsEl].forEach((container) => {
    if (!container) return;
    container.querySelectorAll('[data-ticket-key]').forEach((el) => {
      el.addEventListener('click', () => openTicketModal(el.dataset.ticketKey));
    });
  });
}

// ---------- Historial ----------
function renderHistorial() {
  renderCuentasPendientes();
  renderTicketsSummary();
  const search = $('histSearch').value.trim().toLowerCase();
  const tipo = $('histTipo').value;
  const resp = $('histResponsable').value;
  const estado = $('histEstado').value;

  const rows = state.movimientos.filter((m) => {
    if (tipo !== 'todos' && m.tipo !== tipo) return false;
    if (resp !== 'todos' && m.responsable !== resp) return false;
    if (estado !== 'todos' && m.estado !== estado) return false;
    if (search) {
      const hay = `${m.concepto} ${m.categoria} ${m.notas || ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const tbody = $('historialBody');
  const cardsEl = $('historialCards');
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="muted">No hay movimientos que coincidan con el filtro.</td></tr>`;
    if (cardsEl) cardsEl.innerHTML = `<p class="muted">No hay movimientos que coincidan con el filtro.</p>`;
    return;
  }

  tbody.innerHTML = rows
    .map((m) => {
      const tipoBadge =
        m.tipo === 'Venta'
          ? 'badge-venta'
          : m.tipo === 'Gasto'
            ? 'badge-gasto'
            : 'badge-warn';
      const estadoBadge = m.estado === 'Por reembolsar' ? 'badge-warn' : 'badge-neutral';
      return `
        <tr>
          <td>${escapeHtml(m.fecha)}</td>
          <td><span class="badge ${tipoBadge}">${escapeHtml(m.tipo)}</span></td>
          <td>${escapeHtml(m.concepto)}${m.tipo === 'Muestra' && m.tienda ? `<br><small class="muted">📍 ${escapeHtml(m.tienda)}</small>` : ''}</td>
          <td>${escapeHtml(m.categoria)}</td>
          <td>${escapeHtml(m.responsable)}</td>
          <td>${Number(m.meses) > 1 ? `${m.meses}m` : 'Contado'}</td>
          <td><strong>${formatMoney(m.monto_total)}</strong></td>
          <td><span class="badge ${estadoBadge}">${escapeHtml(m.estado)}</span></td>
          <td>
            <button type="button" class="btn-outline btn-sm" data-edit-mov="${escapeHtml(m.id)}" title="Editar">✎</button>
            ${
              m.estado !== 'Pagado'
                ? `<button type="button" class="btn-outline btn-sm" data-mark-paid="${escapeHtml(m.id)}">✓ Pagado</button>`
                : ''
            }
            <button type="button" class="btn-outline btn-sm" data-delete-mov="${escapeHtml(m.id)}" title="Eliminar">🗑</button>
          </td>
        </tr>
      `;
    })
    .join('');

  if (cardsEl) {
    cardsEl.innerHTML = rows
      .map((m) => {
        const tipoBadge =
          m.tipo === 'Venta'
            ? 'badge-venta'
            : m.tipo === 'Gasto'
              ? 'badge-gasto'
              : 'badge-warn';
        const estadoBadge = m.estado === 'Por reembolsar' ? 'badge-warn' : 'badge-neutral';
        return `
          <div class="ing-card">
            <div class="ing-card-top">
              <span class="badge ${tipoBadge}">${escapeHtml(m.tipo)}</span>
              <strong>${formatMoney(m.monto_total)}</strong>
            </div>
            <div><strong>${escapeHtml(m.concepto)}</strong>${m.tipo === 'Muestra' && m.tienda ? `<div class="muted" style="font-size:0.78rem;">📍 ${escapeHtml(m.tienda)}</div>` : ''}</div>
            <div class="ing-card-meta">
              <span>${escapeHtml(m.categoria)} · ${escapeHtml(m.responsable)}</span>
              <span>${escapeHtml(m.fecha)}${Number(m.meses) > 1 ? ` · ${m.meses}m` : ''}</span>
            </div>
            <div class="hist-card-actions">
              <span class="badge ${estadoBadge}">${escapeHtml(m.estado)}</span>
              <div class="hist-card-btns">
                <button type="button" class="btn-outline btn-sm" data-edit-mov="${escapeHtml(m.id)}" title="Editar">✎</button>
                ${
                  m.estado !== 'Pagado'
                    ? `<button type="button" class="btn-outline btn-sm" data-mark-paid="${escapeHtml(m.id)}">✓ Pagado</button>`
                    : ''
                }
                <button type="button" class="btn-outline btn-sm" data-delete-mov="${escapeHtml(m.id)}" title="Eliminar">🗑</button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  [tbody, cardsEl].forEach((container) => {
    if (!container) return;
    container.querySelectorAll('[data-edit-mov]').forEach((btn) => {
      btn.addEventListener('click', () => openEditMovimientoModal(btn.dataset.editMov));
    });
    container.querySelectorAll('[data-mark-paid]').forEach((btn) => {
      btn.addEventListener('click', () => markMovimientoPaid(btn.dataset.markPaid));
    });
    container.querySelectorAll('[data-delete-mov]').forEach((btn) => {
      btn.addEventListener('click', () => deleteMovimiento(btn.dataset.deleteMov));
    });
  });
}

function populateEditMovCategories(tipo, selectedCat = '') {
  let list = state.catalogos.categoriasGasto;
  if (tipo === 'Venta') list = state.catalogos.categoriasVenta;
  else if (tipo === 'Muestra' || tipo === 'Merma') {
    list = state.catalogos.categoriasMerma || DEFAULT_CATALOGOS.categoriasMerma;
  }
  const sel = $('editMovCategoria');
  sel.innerHTML = list
    .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
    .join('');
  if (selectedCat && list.includes(selectedCat)) {
    sel.value = selectedCat;
  }
}

function openEditMovimientoModal(id) {
  const mov = state.movimientos.find((m) => String(m.id) === String(id));
  if (!mov) return;

  $('editMovId').value = mov.id;
  $('editMovFecha').value = mov.fecha || todayISO();
  $('editMovTipo').value = mov.tipo || 'Gasto';
  $('editMovConcepto').value = mov.concepto || '';
  populateEditMovCategories($('editMovTipo').value, mov.categoria);
  $('editMovMonto').value = Number(mov.monto_total) || '';

  $('editMovMetodo').innerHTML = state.catalogos.metodosPago
    .map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`)
    .join('');
  $('editMovMetodo').value = mov.metodo_pago || state.catalogos.metodosPago[0] || '';

  $('editMovResponsable').innerHTML = state.catalogos.familiares
    .map((f) => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`)
    .join('');
  $('editMovResponsable').value = mov.responsable || state.catalogos.familiares[0] || '';

  $('editMovEstado').value = mov.estado || 'Pagado';
  $('editMovTicket').value = mov.no_ticket || '';
  $('editMovTienda').value = mov.tienda || '';
  $('editMovNotas').value = mov.notas || '';

  $('editMovIngrediente').innerHTML =
    `<option value="">— Compra general / No aplica —</option>` +
    state.ingredientes
      .map(
        (i) =>
          `<option value="${escapeHtml(i.id)}">${escapeHtml(i.nombre)} (${escapeHtml(i.unidad_base)})</option>`
      )
      .join('');
  $('editMovIngrediente').value = mov.ingrediente_id || '';
  $('editMovCantidad').value = Number(mov.cantidad) > 0 ? mov.cantidad : '';
  $('editMovUnidad').value = mov.unidad || 'g';
  $('editMovIngBox').classList.toggle('hidden', $('editMovTipo').value !== 'Gasto');

  $('editMovModal').classList.remove('hidden');
}

function initEditMovimientoModal() {
  const modal = $('editMovModal');
  $('btnCloseEditMov').addEventListener('click', () => modal.classList.add('hidden'));
  $('btnCancelEditMov').addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  $('editMovTipo').addEventListener('change', (e) => {
    populateEditMovCategories(e.target.value);
    $('editMovIngBox').classList.toggle('hidden', e.target.value !== 'Gasto');
  });

  $('editMovIngrediente').addEventListener('change', () => {
    const ing = state.ingredientes.find(
      (i) => String(i.id) === String($('editMovIngrediente').value)
    );
    if (ing) $('editMovUnidad').value = ing.unidad_base || 'g';
  });

  $('editMovForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('editMovId').value;
    const orig = state.movimientos.find((m) => String(m.id) === String(id));
    if (!orig) return;

    const fecha = $('editMovFecha').value;
    const tipo = $('editMovTipo').value;
    const concepto = $('editMovConcepto').value.trim();
    const montoTotal = parseFloat($('editMovMonto').value);
    if (!fecha || !concepto || !montoTotal || montoTotal <= 0) {
      showToast('Completa fecha, concepto y un monto mayor a 0.');
      return;
    }

    const ingredienteId = tipo === 'Gasto' ? $('editMovIngrediente').value : '';
    const rawQty = tipo === 'Gasto' ? parseFloat($('editMovCantidad').value) || 0 : 0;
    const rawUnit = tipo === 'Gasto' ? $('editMovUnidad').value : '';
    const ingObj = state.ingredientes.find((i) => String(i.id) === String(ingredienteId));
    const normalized = normalizeCantidad(rawQty, rawUnit, ingObj?.unidad_base || '');

    const updated = {
      ...orig,
      fecha,
      tipo,
      concepto,
      categoria: $('editMovCategoria').value,
      monto_total: Number(montoTotal.toFixed(2)),
      metodo_pago: $('editMovMetodo').value,
      responsable: $('editMovResponsable').value,
      estado: $('editMovEstado').value,
      no_ticket: $('editMovTicket').value.trim(),
      tienda: $('editMovTienda').value.trim(),
      ingrediente_id: ingredienteId,
      cantidad: normalized.cantidad,
      unidad: normalized.unidad,
      notas: $('editMovNotas').value.trim(),
    };

    const btn = $('btnSaveEditMov');
    btn.disabled = true;
    btn.textContent = 'Guardando...';
    try {
      await postToSheet({ action: 'updateMovimiento', movimiento: updated });
      const idx = state.movimientos.findIndex((m) => String(m.id) === String(id));
      if (idx >= 0) state.movimientos[idx] = updated;
      if (!state.scriptUrl) saveLocalData();
      modal.classList.add('hidden');
      renderAll();
      showToast('Movimiento actualizado.');
    } catch (err) {
      showToast(err.message || 'Error al actualizar el movimiento.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Guardar cambios';
    }
  });
}

async function markMovimientoPaid(id) {
  const mov = state.movimientos.find((m) => m.id === id);
  if (!mov) return;
  try {
    await postToSheet({ action: 'updateEstadoMovimiento', id, estado: 'Pagado' });
    mov.estado = 'Pagado';
    if (!state.scriptUrl) saveLocalData();
    renderAll();
    showToast('Estado actualizado a Pagado.');
  } catch (err) {
    showToast(err.message || 'Error al actualizar estado.');
  }
}

async function deleteMovimiento(id) {
  if (!confirm('¿Eliminar este movimiento y sus cuotas asociadas?')) return;
  try {
    await postToSheet({ action: 'deleteMovimiento', id });
    state.movimientos = state.movimientos.filter((m) => m.id !== id);
    state.pagosMeses = state.pagosMeses.filter((c) => c.id_movimiento !== id);
    if (!state.scriptUrl) saveLocalData();
    renderAll();
    showToast('Movimiento eliminado.');
  } catch (err) {
    showToast(err.message || 'Error al eliminar.');
  }
}

// ---------- Administración de Usuarios ----------
function renderUsersAdmin() {
  const container = $('usersAdminList');
  if (!container) return;

  const list = state.catalogos.familiares || [];
  container.innerHTML = list
    .map(
      (name) => `
      <span class="user-chip">
        <span>${escapeHtml(name)}</span>
        <button type="button" data-remove-user="${escapeHtml(name)}" aria-label="Eliminar ${escapeHtml(name)}" title="Eliminar usuario">✕</button>
      </span>
    `
    )
    .join('');

  container.querySelectorAll('[data-remove-user]').forEach((btn) => {
    btn.addEventListener('click', () => removeUser(btn.dataset.removeUser));
  });
}

async function saveFamiliares(nextList) {
  try {
    await postToSheet({ action: 'updateFamiliares', familiares: nextList });
    state.catalogos.familiares = nextList;
    if (!state.scriptUrl) saveLocalData();
    renderAll();
    return true;
  } catch (err) {
    showToast(err.message || 'Error al actualizar usuarios.');
    return false;
  }
}

async function addUser() {
  const input = $('inputNewUser');
  const name = input.value.trim();
  if (!name) {
    showToast('Escribe el nombre del usuario.');
    return;
  }
  const exists = state.catalogos.familiares.some(
    (f) => f.toLowerCase() === name.toLowerCase()
  );
  if (exists) {
    showToast('Ese usuario ya existe.');
    return;
  }

  const ok = await saveFamiliares([...state.catalogos.familiares, name]);
  if (ok) {
    input.value = '';
    showToast(`Usuario "${name}" agregado.`);
  }
}

async function removeUser(name) {
  if (state.catalogos.familiares.length <= 1) {
    showToast('Debe quedar al menos un usuario.');
    return;
  }
  if (!confirm(`¿Quitar a "${name}" de la lista de usuarios?`)) return;

  const nextList = state.catalogos.familiares.filter((f) => f !== name);
  const ok = await saveFamiliares(nextList);
  if (ok) showToast(`Usuario "${name}" eliminado.`);
}

// ---------- Modal Settings ----------
function initSettingsModal() {
  const modal = $('settingsModal');
  $('btnOpenSettings').addEventListener('click', () => {
    $('inputScriptUrl').value = state.scriptUrl;
    $('inputPin').value = state.pin;
    renderUsersAdmin();
    modal.classList.remove('hidden');
  });
  $('btnAddUser').addEventListener('click', addUser);
  $('inputNewUser').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addUser();
    }
  });
  $('btnCloseSettings').addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  $('btnSaveScriptUrl').addEventListener('click', async () => {
    const url = $('inputScriptUrl').value.trim();
    const pin = $('inputPin').value.trim();
    if (!url.startsWith('https://script.google.com/')) {
      showToast('Ingresa una URL válida de Google Apps Script.');
      return;
    }
    if (!pin) {
      showToast('Ingresa el PIN familiar.');
      return;
    }
    state.scriptUrl = url;
    state.pin = pin;
    localStorage.setItem(STORAGE_KEYS.SCRIPT_URL, url);
    localStorage.setItem(STORAGE_KEYS.PIN, pin);
    modal.classList.add('hidden');
    await fetchFromSheet();
    if (state.pin) showToast('Conectado a Google Sheets.');
  });

  $('btnUseLocalMode').addEventListener('click', () => {
    state.scriptUrl = '';
    localStorage.removeItem(STORAGE_KEYS.SCRIPT_URL);
    modal.classList.add('hidden');
    fetchFromSheet();
    showToast('Cambiado a Modo Local.');
  });

  $('pinForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = $('pinPromptInput').value.trim();
    if (!pin) {
      showToast('Ingresa el PIN.');
      return;
    }
    state.pin = pin;
    localStorage.setItem(STORAGE_KEYS.PIN, pin);
    await fetchFromSheet();
    if (state.pin) showToast('Acceso concedido.');
  });

  $('btnPinSwitchLocal').addEventListener('click', () => {
    state.scriptUrl = '';
    localStorage.removeItem(STORAGE_KEYS.SCRIPT_URL);
    $('pinModal').classList.add('hidden');
    fetchFromSheet();
    showToast('Cambiado a Modo Local.');
  });

  $('btnSyncNow').addEventListener('click', async () => {
    await fetchFromSheet();
    showToast('Datos actualizados.');
  });
}

// ---------- Pedido Grande / Mapa de Entrega y Gasolina ----------
function loadGasSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.GAS_SETTINGS) || '{}');
    if (saved.precioLitro) $('gasPrecioLitro').value = saved.precioLitro;
    if (saved.rendimiento) $('gasRendimiento').value = saved.rendimiento;
    if (typeof saved.idaVuelta === 'boolean') $('gasIdaVuelta').checked = saved.idaVuelta;
  } catch {
    // defaults
  }
}

function saveGasSettings() {
  localStorage.setItem(
    STORAGE_KEYS.GAS_SETTINGS,
    JSON.stringify({
      precioLitro: parseFloat($('gasPrecioLitro').value) || 24,
      rendimiento: parseFloat($('gasRendimiento').value) || 12,
      idaVuelta: $('gasIdaVuelta').checked,
    })
  );
}

function setPedidoModeUI(active) {
  $('ventaSimpleRow').classList.toggle('hidden', active);
  $('pedidoEntregaPanel').classList.toggle('hidden', !active);
  ['fieldMontoSimple', 'fieldConceptoSimple', 'fieldCategoriaSimple'].forEach((id) => {
    $(id).classList.toggle('hidden', active);
  });
  if (active) {
    renderPedidoItems();
  }
}

function openDeliveryMapModal(target = 'registrar') {
  state.mapPickerTarget = target;
  $('mapFullscreenModal').classList.remove('hidden');
  $('mapFormulaPopover').classList.add('hidden');
  initDeliveryMap();
  if (target === 'cliente' || target === 'pedido') {
    state.delivery.pinMode = 'dest';
    $('btnPinDestino')?.classList.add('active-view');
    $('btnPinOrigen')?.classList.remove('active-view');
  }
}

function closeDeliveryMapModal(saveSelection = false) {
  $('mapFullscreenModal').classList.add('hidden');
  $('mapFormulaPopover').classList.add('hidden');
  if (!saveSelection) {
    state.mapPickerTarget = 'registrar';
    return;
  }

  const dest = state.delivery.dest;
  const destAddr =
    state.delivery.destLabel || (dest ? `${dest.lat.toFixed(5)}, ${dest.lng.toFixed(5)}` : '');

  if (state.mapPickerTarget === 'cliente') {
    if ($('cliDireccion') && destAddr) $('cliDireccion').value = destAddr;
    if ($('cliLat') && dest) $('cliLat').value = dest.lat.toFixed(6);
    if ($('cliLng') && dest) $('cliLng').value = dest.lng.toFixed(6);
    if (dest) showToast('Ubicación seleccionada para el contacto.');
  } else if (state.mapPickerTarget === 'pedido') {
    if ($('pedDireccion') && destAddr) $('pedDireccion').value = destAddr;
    if ($('pedLat') && dest) $('pedLat').value = dest.lat.toFixed(6);
    if ($('pedLng') && dest) $('pedLng').value = dest.lng.toFixed(6);
    const envio = parseFloat($('inputEnvioMonto')?.value) || 0;
    if ($('pedEnvio')) $('pedEnvio').value = envio.toFixed(2);
    if ($('pedDeliverySummary') && $('deliveryCostSummary')) {
      $('pedDeliverySummary').textContent = $('deliveryCostSummary').textContent;
    }
    updatePedModalTotals();

    const selectedCliId = $('pedClienteSelect')?.value;
    if (selectedCliId && dest) {
      const cli = state.clientes.find((c) => String(c.id) === String(selectedCliId));
      if (cli) {
        cli.direccion = destAddr;
        cli.lat = dest.lat.toFixed(6);
        cli.lng = dest.lng.toFixed(6);
        if (!state.scriptUrl) saveLocalData();
        postToSheet({ action: 'updateCliente', cliente: cli }).catch(() => {});
        showToast(`Envío calculado y destino guardado en ${cli.nombre}.`);
      }
    }
  }
  state.mapPickerTarget = 'registrar';
}

async function quickCalculateShippingToClient(destLat, destLng, onDone) {
  const dLat = parseFloat(destLat);
  const dLng = parseFloat(destLng);
  if (Number.isNaN(dLat) || Number.isNaN(dLng)) return;

  const getOrigin = () =>
    new Promise((resolve) => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, fromGps: true }),
          () => {
            try {
              const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORIGIN_BASE) || 'null');
              if (saved?.lat && saved?.lng) return resolve({ ...saved, fromGps: false });
            } catch {}
            resolve(state.delivery.origin ? { ...state.delivery.origin, fromGps: false } : null);
          },
          { timeout: 5000 }
        );
      } else {
        try {
          const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORIGIN_BASE) || 'null');
          if (saved?.lat && saved?.lng) return resolve({ ...saved, fromGps: false });
        } catch {}
        resolve(state.delivery.origin ? { ...state.delivery.origin, fromGps: false } : null);
      }
    });

  const o = await getOrigin();
  if (!o) return;
  const d = { lat: dLat, lng: dLng };
  let km = haversineKm(o, d) * 1.3;
  let streetMode = false;
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${o.lng},${o.lat};${d.lng},${d.lat}?overview=false`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.code === 'Ok' && data.routes?.[0]) {
      km = data.routes[0].distance / 1000;
      streetMode = true;
    }
  } catch {}

  const precioLitro = parseFloat($('gasPrecioLitro')?.value) || 24;
  const rendimiento = Math.max(0.1, parseFloat($('gasRendimiento')?.value) || 12);
  const idaVuelta = $('gasIdaVuelta') ? $('gasIdaVuelta').checked : true;
  const totalKm = km * (idaVuelta ? 2 : 1);
  const costo = Number((totalKm * (precioLitro / rendimiento)).toFixed(2));
  onDone({ costo, km, totalKm, idaVuelta, streetMode, fromGps: o.fromGps });
}

function initPedidoEntregaControls() {
  loadGasSettings();

  $('togglePedidoEntrega').addEventListener('change', (e) => {
    setPedidoModeUI(e.target.checked);
  });

  $('btnOpenDeliveryMap').addEventListener('click', () => openDeliveryMapModal('registrar'));
  $('btnCloseMapModal').addEventListener('click', () => closeDeliveryMapModal(false));
  $('btnFinishMapRoute').addEventListener('click', () => closeDeliveryMapModal(true));
  $('btnMapFormulaInfo').addEventListener('click', () => {
    $('mapFormulaPopover').classList.toggle('hidden');
  });

  bindEnterToAdd(['pedidoProdQty'], 'btnAddPedidoItem');

  // Asegurar que al cambiar de tipo a Gasto/Merma se desactive visualmente el modo pedido
  [$('btnTipoGasto'), $('btnTipoMerma')].forEach((btn) => {
    btn.addEventListener('click', () => {
      ['fieldMontoSimple', 'fieldConceptoSimple', 'fieldCategoriaSimple'].forEach((id) => {
        $(id).classList.remove('hidden');
      });
    });
  });

  $('btnTipoVenta').addEventListener('click', () => {
    setPedidoModeUI($('togglePedidoEntrega').checked);
  });

  $('btnAddPedidoItem').addEventListener('click', () => {
    const prodId = $('pedidoProdSelect').value;
    const prod = state.productos.find((p) => String(p.id) === String(prodId));
    if (!prod) return;

    const tarifaKey = $('pedidoTarifaSelect').value;
    const tarifaLabel = $('pedidoTarifaSelect').selectedOptions[0]?.textContent || '';
    const cantidad = Math.max(1, parseInt($('pedidoProdQty').value, 10) || 1);
    const precioUnit = Number(prod[tarifaKey]) || 0;

    state.pedidoItems.push({
      prodId: prod.id,
      nombre: prod.nombre,
      tarifaKey,
      tarifaLabel,
      cantidad,
      precioUnit,
    });
    $('pedidoProdQty').value = '1';
    renderPedidoItems();
  });

  $('btnPinDestino').addEventListener('click', () => {
    state.delivery.pinMode = 'dest';
    $('btnPinDestino').classList.add('active-view');
    $('btnPinOrigen').classList.remove('active-view');
  });

  $('btnPinOrigen').addEventListener('click', () => {
    state.delivery.pinMode = 'origin';
    $('btnPinOrigen').classList.add('active-view');
    $('btnPinDestino').classList.remove('active-view');
  });

  $('btnUseMyLocation').addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Tu navegador no soporta GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOriginPoint(pos.coords.latitude, pos.coords.longitude, true);
        showToast('Ubicación actual fijada como origen.');
      },
      () => showToast('No se pudo obtener tu ubicación actual.')
    );
  });

  $('btnSaveOriginBase').addEventListener('click', () => {
    if (!state.delivery.origin) {
      showToast('Primero marca el origen en el mapa.');
      return;
    }
    localStorage.setItem(STORAGE_KEYS.ORIGIN_BASE, JSON.stringify(state.delivery.origin));
    showToast('Origen base guardado en este dispositivo.');
  });

  $('btnSearchAddress').addEventListener('click', searchDeliveryAddress);
  $('deliverySearchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      searchDeliveryAddress();
    }
  });

  ['gasPrecioLitro', 'gasRendimiento', 'gasIdaVuelta'].forEach((id) => {
    $(id).addEventListener('input', () => {
      saveGasSettings();
      recalcGasCostOnly();
    });
    $(id).addEventListener('change', () => {
      saveGasSettings();
      recalcGasCostOnly();
    });
  });

  $('inputEnvioMonto').addEventListener('input', updatePedidoTotalBar);
}

function renderPedidoItems() {
  const listEl = $('pedidoItemsList');
  if (!state.pedidoItems.length) {
    listEl.innerHTML = `<p class="muted small-note">Agrega uno o más productos al pedido.</p>`;
  } else {
    listEl.innerHTML = state.pedidoItems
      .map((item, idx) => {
        const sub = item.precioUnit * item.cantidad;
        return `
          <div class="recipe-item-row">
            <span><strong>${item.cantidad}x</strong> ${escapeHtml(item.nombre)} <small class="muted">(${escapeHtml(item.tarifaLabel)})</small></span>
            <span>
              <strong>${formatMoney(sub)}</strong>
              <button type="button" data-remove-pedido-idx="${idx}" aria-label="Quitar">✕</button>
            </span>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-remove-pedido-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pedidoItems.splice(Number(btn.dataset.removePedidoIdx), 1);
        renderPedidoItems();
      });
    });
  }
  updatePedidoTotalBar();
}

function updatePedidoTotalBar() {
  const prodTotal = state.pedidoItems.reduce((s, i) => s + i.precioUnit * i.cantidad, 0);
  const envio = parseFloat($('inputEnvioMonto').value) || 0;
  $('pedidoTotalBar').innerHTML = `
    <span>Total del pedido (${state.pedidoItems.length} prod. + envío):</span>
    <strong>${formatMoney(prodTotal + envio)}</strong>
  `;
}

function initDeliveryMap() {
  if (typeof L === 'undefined') {
    $('deliveryCostSummary').textContent = 'Mapa no disponible sin conexión.';
    return;
  }

  if (!state.delivery.map) {
    let savedOrigin = null;
    try {
      savedOrigin = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORIGIN_BASE) || 'null');
    } catch {
      savedOrigin = null;
    }
    const start = savedOrigin || { lat: 24.8091, lng: -107.3940 }; // Culiacán, Sinaloa
    const map = L.map('deliveryMap').setView([start.lat, start.lng], 14);
    const isLocalFile = window.location.protocol === 'file:';
    const tileUrl = isLocalFile
      ? 'https://tile.openstreetmap.de/{z}/{x}/{y}.png'
      : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (e) => {
      if (state.delivery.pinMode === 'origin') {
        setOriginPoint(e.latlng.lat, e.latlng.lng, false);
        state.delivery.pinMode = 'dest';
        $('btnPinDestino').classList.add('active-view');
        $('btnPinOrigen').classList.remove('active-view');
      } else {
        setDestPoint(e.latlng.lat, e.latlng.lng);
      }
    });

    state.delivery.map = map;
    setOriginPoint(start.lat, start.lng, false);

    // Detectar GPS automáticamente al iniciar el mapa
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setOriginPoint(pos.coords.latitude, pos.coords.longitude, true);
          state.delivery.pinMode = 'dest';
          $('btnPinDestino').classList.add('active-view');
          $('btnPinOrigen').classList.remove('active-view');
        },
        () => {
          // Mantiene origen guardado o Culiacán si no se autoriza GPS
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  }

  setTimeout(() => state.delivery.map?.invalidateSize(), 150);
}

async function reverseGeocodeShort(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17`
    );
    const data = await res.json();
    const a = data.address || {};
    const parts = [
      a.road ? `${a.road}${a.house_number ? ` ${a.house_number}` : ''}` : '',
      a.neighbourhood || a.suburb || '',
      a.city || a.town || '',
    ].filter(Boolean);
    return parts.length ? parts.join(', ') : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

function setOriginPoint(lat, lng, center = false) {
  const map = state.delivery.map;
  if (!map) return;
  state.delivery.origin = { lat, lng };
  state.delivery.originLabel = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  if ($('mapOriginPreview')) $('mapOriginPreview').textContent = state.delivery.originLabel;
  reverseGeocodeShort(lat, lng).then((label) => {
    state.delivery.originLabel = label;
    if ($('mapOriginPreview')) $('mapOriginPreview').textContent = label;
  });
  if (state.delivery.originMarker) {
    state.delivery.originMarker.setLatLng([lat, lng]);
  } else {
    state.delivery.originMarker = L.circleMarker([lat, lng], {
      radius: 8,
      color: '#4D1D20',
      fillColor: '#4D1D20',
      fillOpacity: 0.9,
    })
      .addTo(map)
      .bindPopup('Origen (Inicio)');
  }
  if (center) map.setView([lat, lng], 15);
  if (state.delivery.dest) calculateDeliveryDistance();
}

function setDestPoint(lat, lng, customLabel = '') {
  const map = state.delivery.map;
  if (!map) return;
  state.delivery.dest = { lat, lng };
  state.delivery.destLabel = customLabel || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  if ($('deliverySearchInput') && customLabel) $('deliverySearchInput').value = customLabel;
  if (!customLabel) {
    reverseGeocodeShort(lat, lng).then((label) => {
      state.delivery.destLabel = label;
      if ($('deliverySearchInput')) $('deliverySearchInput').value = label;
    });
  }
  if (state.delivery.destMarker) {
    state.delivery.destMarker.setLatLng([lat, lng]);
  } else {
    state.delivery.destMarker = L.circleMarker([lat, lng], {
      radius: 8,
      color: '#266941',
      fillColor: '#266941',
      fillOpacity: 0.9,
    })
      .addTo(map)
      .bindPopup('Destino de entrega');
  }
  calculateDeliveryDistance();
}

function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function calculateDeliveryDistance() {
  const o = state.delivery.origin;
  const d = state.delivery.dest;
  if (!o || !d) return;

  $('deliveryCostSummary').textContent = 'Calculando ruta...';
  let km = haversineKm(o, d) * 1.3;
  let streetMode = false;

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${o.lng},${o.lat};${d.lng},${d.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.code === 'Ok' && data.routes?.[0]) {
      km = data.routes[0].distance / 1000;
      streetMode = true;
      if (state.delivery.routeLine) state.delivery.map.removeLayer(state.delivery.routeLine);
      const coords = data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      state.delivery.routeLine = L.polyline(coords, { color: '#4D1D20', weight: 4 }).addTo(
        state.delivery.map
      );
      state.delivery.map.fitBounds(state.delivery.routeLine.getBounds(), { padding: [24, 24] });
    }
  } catch {
    if (state.delivery.routeLine) state.delivery.map.removeLayer(state.delivery.routeLine);
    state.delivery.routeLine = L.polyline(
      [
        [o.lat, o.lng],
        [d.lat, d.lng],
      ],
      { color: '#4D1D20', weight: 3, dashArray: '6,6' }
    ).addTo(state.delivery.map);
  }

  state.delivery.distanceKm = km;
  state.delivery.isStreetRoute = streetMode;
  recalcGasCostOnly();
}

function recalcGasCostOnly() {
  const km = state.delivery.distanceKm;
  if (!km || km <= 0) return;

  const precioLitro = parseFloat($('gasPrecioLitro').value) || 0;
  const rendimiento = Math.max(0.1, parseFloat($('gasRendimiento').value) || 12);
  const idaVuelta = $('gasIdaVuelta').checked;
  const totalKm = km * (idaVuelta ? 2 : 1);
  const ratePerKm = precioLitro / rendimiento;
  const costo = totalKm * ratePerKm;

  $('inputEnvioMonto').value = costo.toFixed(2);
  $('deliveryCostSummary').textContent = `Distancia ${state.delivery.isStreetRoute ? 'por calle' : 'estimada'}: ${km.toFixed(1)} km (${idaVuelta ? `ida y vuelta: ${totalKm.toFixed(1)} km` : 'solo ida'}) · Tasa: $${ratePerKm.toFixed(2)}/km → ${formatMoney(costo)}`;

  if ($('mapDistancePill')) {
    $('mapDistancePill').classList.remove('hidden');
    $('mapPillKm').textContent = `${totalKm.toFixed(1)} km${idaVuelta ? ' (i/v)' : ''}`;
    $('mapPillCost').textContent = formatMoney(costo);
    $('mapFormulaPopover').innerHTML = `
      <strong>Cálculo de envío:</strong><br/>
      • Base (${state.delivery.isStreetRoute ? 'por calle' : 'estimada'}): ${km.toFixed(2)} km<br/>
      • Factor: ${idaVuelta ? '× 2 (ida y vuelta)' : '× 1 (solo ida)'} = <strong>${totalKm.toFixed(2)} km</strong><br/>
      • Gasolina: $${precioLitro.toFixed(2)}/L ÷ ${rendimiento} km/L = <strong>$${ratePerKm.toFixed(2)}/km</strong><br/>
      • Total: ${totalKm.toFixed(2)} × $${ratePerKm.toFixed(2)} = <strong>${formatMoney(costo)}</strong>
    `;
  }
  updatePedidoTotalBar();
}

async function searchDeliveryAddress() {
  const q = $('deliverySearchInput').value.trim();
  if (!q) return;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
    );
    const data = await res.json();
    if (!data?.length) {
      showToast('No se encontró esa dirección.');
      return;
    }
    const lat = parseFloat(data[0].lat);
    const lng = parseFloat(data[0].lon);
    setDestPoint(lat, lng, q);
    state.delivery.map?.setView([lat, lng], 15);
  } catch {
    showToast('No se pudo buscar la dirección.');
  }
}

async function submitPedidoEntrega({ fecha, metodoPago, meses, responsable, estado, notas }) {
  const envioMonto = parseFloat($('inputEnvioMonto').value) || 0;
  if (!state.pedidoItems.length && envioMonto <= 0) {
    showToast('Agrega al menos un producto al pedido.');
    return;
  }

  setDeviceResponsable(responsable);
  const pedidoId = nextSequentialId('PED', state.movimientos, 'no_ticket');
  const tiendaEntrega = envioMonto > 0 ? 'Entrega a domicilio' : 'Pedido directo';
  const movs = [];
  const cuotas = [];

  const getSuggestedCat = (tarifaKey) => {
    const list = state.catalogos.categoriasVenta || [];
    if (tarifaKey.includes('mayoreo')) {
      return list.find((c) => c.toLowerCase().includes('mayoreo')) || list[0] || 'Venta de producto';
    }
    return list.find((c) => c.toLowerCase().includes('venta')) || list[0] || 'Venta de producto';
  };

  state.pedidoItems.forEach((item, idx) => {
    const movId = nextSequentialId('MOV', [...state.movimientos, ...movs], 'id');
    const montoTotal = Number((item.precioUnit * item.cantidad).toFixed(2));
    const concepto = item.cantidad > 1 ? `${item.cantidad}x ${item.nombre}` : item.nombre;
    const mov = {
      id: movId,
      fecha,
      tipo: 'Venta',
      concepto,
      categoria: getSuggestedCat(item.tarifaKey),
      monto_total: montoTotal,
      metodo_pago: metodoPago,
      meses,
      responsable,
      estado,
      notas: `${pedidoId} · ${item.tarifaLabel}${notas ? ` · ${notas}` : ''}`,
      no_ticket: pedidoId,
      tienda: tiendaEntrega,
      ingrediente_id: '',
      cantidad: 0,
      unidad: '',
    };
    movs.push(mov);

    if (meses > 1) {
      const cuotaBase = Math.floor((montoTotal / meses) * 100) / 100;
      const resto = Number((montoTotal - cuotaBase * meses).toFixed(2));
      for (let i = 0; i < meses; i++) {
        cuotas.push({
          id_cuota: nextSequentialId('CUO', [...state.pagosMeses, ...cuotas], 'id_cuota'),
          id_movimiento: movId,
          tipo: 'Venta',
          concepto,
          responsable,
          numero_cuota: `${i + 1} de ${meses}`,
          fecha_cobro: addMonthsISO(fecha, i),
          monto_cuota: i === 0 ? Number((cuotaBase + resto).toFixed(2)) : cuotaBase,
          pagada: i === 0 && estado === 'Pagado',
        });
      }
    }
  });

  if (envioMonto > 0) {
    const movId = nextSequentialId('MOV', [...state.movimientos, ...movs], 'id');
    const kmTxt = state.delivery.distanceKm > 0 ? `${state.delivery.distanceKm.toFixed(1)} km` : 'Entrega';
    const routeTxt =
      state.delivery.originLabel && state.delivery.destLabel
        ? ` · De: ${state.delivery.originLabel} → A: ${state.delivery.destLabel}`
        : '';
    movs.push({
      id: movId,
      fecha,
      tipo: 'Venta',
      concepto: `Envío / Entrega (${pedidoId})`,
      categoria: 'Envíos / Entregas',
      monto_total: Number(envioMonto.toFixed(2)),
      metodo_pago: metodoPago,
      meses: 1,
      responsable,
      estado,
      notas: `${pedidoId} · ${kmTxt}${routeTxt}${notas ? ` · ${notas}` : ''}`,
      no_ticket: pedidoId,
      tienda: tiendaEntrega,
      ingrediente_id: '',
      cantidad: 0,
      unidad: '',
    });
  }

  const prodTotal = state.pedidoItems.reduce((s, i) => s + i.precioUnit * i.cantidad, 0);
  const hasDeliveryData = envioMonto > 0 || Boolean(state.delivery.dest);
  let entrega = null;

  if (hasDeliveryData) {
    const o = state.delivery.origin;
    const d = state.delivery.dest;
    const nowTime = new Date().toTimeString().slice(0, 8);
    entrega = {
      id_entrega: nextSequentialId('ENT', state.entregas, 'id_entrega'),
      no_ticket: pedidoId,
      fecha,
      hora: nowTime,
      responsable,
      direccion_origen: state.delivery.originLabel || '',
      coords_origen: o ? `${o.lat.toFixed(6)}, ${o.lng.toFixed(6)}` : '',
      direccion_destino: state.delivery.destLabel || '',
      coords_destino: d ? `${d.lat.toFixed(6)}, ${d.lng.toFixed(6)}` : '',
      distancia_km: Number((state.delivery.distanceKm || 0).toFixed(2)),
      ida_y_vuelta: $('gasIdaVuelta').checked ? 'Sí' : 'No',
      precio_gasolina_l: parseFloat($('gasPrecioLitro').value) || 0,
      rendimiento_km_l: parseFloat($('gasRendimiento').value) || 0,
      costo_envio: Number(envioMonto.toFixed(2)),
      total_pedido: Number((prodTotal + envioMonto).toFixed(2)),
      productos_resumen: state.pedidoItems
        .map((i) => `${i.cantidad}x ${i.nombre}`)
        .join(', '),
      notas,
    };
  }

  const btn = $('btnSubmitMovimiento');
  btn.disabled = true;
  btn.textContent = 'Guardando pedido...';

  try {
    await postToSheet({ action: 'addMovimientosBatch', movimientos: movs, cuotas, entrega });
    state.movimientos.unshift(...movs.reverse());
    const stockAdds = movs
      .filter((m) => m.ingrediente_id && Number(m.cantidad || 0) > 0)
      .map((m) => ({ id: m.ingrediente_id, delta: Number(m.cantidad) }));
    if (stockAdds.length) addPurchasedStockLocalAndRemote(stockAdds);
    state.pagosMeses.push(...cuotas);
    if (entrega) state.entregas.push(entrega);
    if (!state.scriptUrl) saveLocalData();

    state.pedidoItems = [];
    $('inputEnvioMonto').value = '0';
    $('inputNotas').value = '';
    $('toggleMeses').checked = false;
    $('installmentsBody').classList.add('hidden');
    renderPedidoItems();
    renderAll();
    showToast(`Pedido ${pedidoId} guardado (${movs.length} registro(s)).`);
  } catch (err) {
    showToast(err.message || 'Error al guardar el pedido.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Guardar movimiento';
  }
}

// ---------- Gasto con Ticket Múltiple ----------
function setGastoMultiUI(active) {
  $('gastoSimpleRow').classList.toggle('hidden', active);
  $('gastoMultiPanel').classList.toggle('hidden', !active);
  ['fieldMontoSimple', 'fieldConceptoSimple', 'fieldCategoriaSimple'].forEach((id) => {
    $(id).classList.toggle('hidden', active);
  });
  if (active) renderGastoTicketItems();
}

function initGastoTicketMultiControls() {
  $('toggleGastoTicketMulti').addEventListener('change', (e) => {
    setGastoMultiUI(e.target.checked);
  });

  $('btnTipoGasto').addEventListener('click', () => {
    setGastoMultiUI($('toggleGastoTicketMulti').checked);
  });

  $('gtIngrediente').addEventListener('change', () => {
    const ingId = $('gtIngrediente').value;
    const ing = state.ingredientes.find((i) => String(i.id) === String(ingId));
    if (ing) {
      $('gtUnidad').value = ing.unidad_base || 'g';
      if (!$('gtConcepto').value.trim()) $('gtConcepto').value = ing.nombre;
      const catSel = $('gtCategoria');
      const matchCat = Array.from(catSel.options).find((o) =>
        o.value.toLowerCase().includes(String(ing.categoria || '').toLowerCase().slice(0, 5))
      );
      if (matchCat) catSel.value = matchCat.value;
    }
  });

  $('btnAddGtItem').addEventListener('click', () => {
    const concepto = $('gtConcepto').value.trim();
    const monto = parseFloat($('gtMonto').value);
    if (!concepto || !monto || monto <= 0) {
      showToast('Escribe el concepto y un costo mayor a 0.');
      return;
    }
    const ingId = $('gtIngrediente').value;
    const ingObj = state.ingredientes.find((i) => String(i.id) === String(ingId));
    const rawQty = parseFloat($('gtCantidad').value) || 0;
    const rawUnit = $('gtUnidad').value;
    const normalized = normalizeCantidad(rawQty, rawUnit, ingObj?.unidad_base || '');

    state.gastoTicketItems.push({
      concepto,
      categoria: $('gtCategoria').value,
      ingrediente_id: ingId,
      cantidad: normalized.cantidad,
      unidad: normalized.unidad,
      monto_total: Number(monto.toFixed(2)),
    });

    $('gtIngrediente').value = '';
    $('gtConcepto').value = '';
    $('gtCantidad').value = '';
    $('gtMonto').value = '';
    renderGastoTicketItems();
  });

  bindEnterToAdd(['gtConcepto', 'gtCantidad', 'gtMonto'], 'btnAddGtItem');
}

function renderGastoTicketItems() {
  const listEl = $('gtItemsList');
  if (!state.gastoTicketItems.length) {
    listEl.innerHTML = `<p class="muted small-note">Agrega los artículos del ticket.</p>`;
  } else {
    listEl.innerHTML = state.gastoTicketItems
      .map((item, idx) => {
        const qtyStr = item.cantidad > 0 ? ` · ${Number(item.cantidad.toFixed(2))} ${escapeHtml(item.unidad)}` : '';
        return `
          <div class="recipe-item-row">
            <span><strong>${escapeHtml(item.concepto)}</strong> <small class="muted">(${escapeHtml(item.categoria)}${qtyStr})</small></span>
            <span>
              <strong>${formatMoney(item.monto_total)}</strong>
              <button type="button" data-remove-gt-idx="${idx}" aria-label="Quitar">✕</button>
            </span>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-remove-gt-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.gastoTicketItems.splice(Number(btn.dataset.removeGtIdx), 1);
        renderGastoTicketItems();
      });
    });
  }

  const total = state.gastoTicketItems.reduce((s, i) => s + i.monto_total, 0);
  $('gtTotalBar').innerHTML = `
    <span>Total del ticket (${state.gastoTicketItems.length} art.):</span>
    <strong>${formatMoney(total)}</strong>
  `;
}

async function submitGastoTicketMulti({ fecha, metodoPago, meses, responsable, estado, notas }) {
  if (!state.gastoTicketItems.length) {
    showToast('Agrega al menos un artículo al ticket.');
    return;
  }

  setDeviceResponsable(responsable);
  const noTicket = nextSequentialId('TK', state.movimientos, 'no_ticket');
  const tienda = $('inputTienda').value.trim();
  const movs = [];
  const cuotas = [];

  const btn = $('btnSubmitMovimiento');
  btn.disabled = true;
  btn.textContent = state.gastoPhotos.length > 0 ? 'Subiendo foto(s)...' : 'Guardando ticket...';

  try {
    const fotoTicket = state.gastoPhotos.length > 0 ? await uploadSelectedGastoPhotos(noTicket, fecha) : '';

    state.gastoTicketItems.forEach((item) => {
      const movId = nextSequentialId('MOV', [...state.movimientos, ...movs], 'id');
      movs.push({
        id: movId,
        fecha,
        tipo: 'Gasto',
        concepto: item.concepto,
        categoria: item.categoria,
        monto_total: item.monto_total,
        metodo_pago: metodoPago,
        meses,
        responsable,
        estado,
        notas,
        no_ticket: noTicket,
        tienda,
        ingrediente_id: item.ingrediente_id,
        cantidad: item.cantidad,
        unidad: item.unidad,
        foto_ticket: fotoTicket,
      });

      if (meses > 1) {
        const cuotaBase = Math.floor((item.monto_total / meses) * 100) / 100;
        const resto = Number((item.monto_total - cuotaBase * meses).toFixed(2));
        for (let i = 0; i < meses; i++) {
          cuotas.push({
            id_cuota: nextSequentialId('CUO', [...state.pagosMeses, ...cuotas], 'id_cuota'),
            id_movimiento: movId,
            tipo: 'Gasto',
            concepto: item.concepto,
            responsable,
            numero_cuota: `${i + 1} de ${meses}`,
            fecha_cobro: addMonthsISO(fecha, i),
            monto_cuota: i === 0 ? Number((cuotaBase + resto).toFixed(2)) : cuotaBase,
            pagada: i === 0 && estado === 'Pagado',
          });
        }
      }
    });

    await postToSheet({ action: 'addMovimientosBatch', movimientos: movs, cuotas });
    state.movimientos.unshift(...movs.reverse());
    const stockAdds = movs
      .filter((m) => m.ingrediente_id && Number(m.cantidad || 0) > 0)
      .map((m) => ({ id: m.ingrediente_id, delta: Number(m.cantidad) }));
    if (stockAdds.length) addPurchasedStockLocalAndRemote(stockAdds);
    state.pagosMeses.push(...cuotas);
    state.gastoPhotos = [];
    renderGastoPhotosPreview();
    if (!state.scriptUrl) saveLocalData();

    state.gastoTicketItems = [];
    $('inputTienda').value = '';
    $('inputNotas').value = '';
    $('toggleMeses').checked = false;
    $('installmentsBody').classList.add('hidden');
    renderGastoTicketItems();
    renderAll();
    showToast(`Ticket #${noTicket} guardado (${movs.length} artículo(s)).`);
  } catch (err) {
    showToast(err.message || 'Error al guardar el ticket.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Guardar movimiento';
  }
}

// ---------- Fotos del Ticket (Compresión, Subida y OCR) ----------
function compressImageToJpeg(file, maxWidth = 1000, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagen no válida'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({
          name: `${file.name.replace(/\.[^.]+$/, '')}.jpg`,
          mimeType: 'image/jpeg',
          base64: dataUrl.split(',')[1],
          dataUrl,
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handleSelectedGastoPhotoFiles(inputEl) {
  const files = Array.from(inputEl.files || []);
  if (!files.length) return;
  for (const f of files) {
    try {
      const compressed = await compressImageToJpeg(f);
      state.gastoPhotos.push(compressed);
    } catch {
      showToast(`No se pudo procesar ${f.name}`);
    }
  }
  inputEl.value = '';
  renderGastoPhotosPreview();
}

function initGastoPhotosControls() {
  const camBtn = $('btnCameraGastoFoto');
  const camInput = $('inputGastoCamara');
  if (camBtn && camInput) {
    camBtn.addEventListener('click', () => camInput.click());
    camInput.addEventListener('change', (e) => handleSelectedGastoPhotoFiles(e.target));
  }
  $('btnPickGastoFotos').addEventListener('click', () => $('inputGastoFotos').click());
  $('inputGastoFotos').addEventListener('change', (e) => handleSelectedGastoPhotoFiles(e.target));
  $('btnScanTicketOcr').addEventListener('click', runTicketOcrOnPhotos);
}

function renderGastoPhotosPreview() {
  const preview = $('gastoFotosPreview');
  const ocrBtn = $('btnScanTicketOcr');
  if (!preview) return;

  if (ocrBtn) ocrBtn.classList.toggle('hidden', state.gastoPhotos.length === 0);
  preview.innerHTML = state.gastoPhotos
    .map(
      (p, idx) => `
      <div class="photo-thumb-wrap">
        <img src="${p.dataUrl}" alt="Foto ticket ${idx + 1}" />
        <button type="button" data-remove-photo="${idx}" aria-label="Quitar foto">✕</button>
      </div>
    `
    )
    .join('');

  preview.querySelectorAll('[data-remove-photo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.gastoPhotos.splice(Number(btn.dataset.removePhoto), 1);
      renderGastoPhotosPreview();
    });
  });
}

async function uploadSelectedGastoPhotos(ticketId = 'TK', fecha = todayISO()) {
  if (!state.gastoPhotos.length) return '';
  if (!state.scriptUrl) {
    return state.gastoPhotos.map((p) => p.dataUrl).join(', ');
  }
  const res = await postToSheet({
    action: 'uploadTicketPhotos',
    ticketId,
    fecha,
    photos: state.gastoPhotos.map((p) => ({
      name: p.name,
      mimeType: p.mimeType,
      base64: p.base64,
    })),
  });
  return (res.urls || []).join(', ');
}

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

async function runTicketOcrOnPhotos() {
  if (!state.gastoPhotos.length) return;
  const btn = $('btnScanTicketOcr');
  btn.disabled = true;
  btn.textContent = 'Leyendo ticket...';

  try {
    await loadTesseractScript();
    let fullText = '';
    for (const p of state.gastoPhotos) {
      const res = await window.Tesseract.recognize(p.dataUrl, 'spa');
      fullText += `\n${res?.data?.text || ''}`;
    }

    const lines = fullText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    // Detectar tienda conocida si el campo está vacío
    if (!$('inputTienda').value.trim()) {
      const normFull = normalizeExactName(fullText);
      const knownStores = Array.from($('tiendaOptions')?.options || []).map((o) => o.value);
      const matchedStore = knownStores.find((st) => normFull.includes(normalizeExactName(st)));
      if (matchedStore) $('inputTienda').value = matchedStore;
    }

    // Buscar líneas que coincidan con ingredientes de la base de datos y tengan precio
    const detected = [];
    lines.forEach((line) => {
      const normLine = normalizeExactName(line);
      const ing = state.ingredientes.find((i) => {
        const normIng = normalizeExactName(i.nombre);
        return normIng.length >= 4 && normLine.includes(normIng);
      });
      if (!ing) return;
      const priceMatches = line.match(/(\d+[.,]\d{2})/g);
      const price = priceMatches
        ? parseFloat(priceMatches[priceMatches.length - 1].replace(',', '.'))
        : 0;
      if (price > 0) {
        detected.push({ ing, price });
      }
    });

    if (!detected.length) {
      showToast('No se detectaron ingredientes conocidos en la foto.');
      return;
    }

    if (detected.length === 1 && !$('toggleGastoTicketMulti').checked) {
      const { ing, price } = detected[0];
      $('inputGastoIngrediente').value = ing.id;
      $('inputGastoUnidad').value = ing.unidad_base || 'g';
      $('inputConcepto').value = ing.nombre;
      $('inputMonto').value = price.toFixed(2);
      updateGastoUnitPreview();
      showToast(`Detectado: ${ing.nombre} (${formatMoney(price)}). Verifica la cantidad.`);
      return;
    }

    if (!$('toggleGastoTicketMulti').checked) {
      $('toggleGastoTicketMulti').checked = true;
      setGastoMultiUI(true);
    }
    detected.forEach(({ ing, price }) => {
      state.gastoTicketItems.push({
        concepto: ing.nombre,
        categoria: ing.categoria || 'Ingredientes',
        ingrediente_id: ing.id,
        cantidad: 0,
        unidad: ing.unidad_base || 'g',
        monto_total: Number(price.toFixed(2)),
      });
    });
    renderGastoTicketItems();
    showToast(`Se detectaron ${detected.length} ingrediente(s). Revisa cantidades antes de guardar.`);
  } catch (err) {
    showToast(err.message || 'No se pudo leer la imagen.');
  } finally {
    btn.disabled = false;
    btn.textContent = '🔍 Leer ingredientes (OCR)';
  }
}

// ---------- Autorrelleno de Muestra / Merma ----------
function populateMermaProductSelect() {
  const sel = $('inputMermaProducto');
  if (!sel) return;
  const sellable = state.productos.filter((p) => !isSubrecetaProd(p));
  const prev = sel.value;
  sel.innerHTML =
    `<option value="">— Captura manual —</option>` +
    sellable
      .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.nombre)}</option>`)
      .join('');
  if (prev && sellable.some((p) => String(p.id) === String(prev))) {
    sel.value = prev;
  }
}

function applyMermaProductAutofill() {
  const motivo = $('inputMermaMotivo').value || 'Muestra';
  $('inputTipo').value = motivo;
  $('mermaTiendaField')?.classList.toggle('hidden', motivo !== 'Muestra');

  // Sincronizar categoría sugerida según motivo
  const catSel = $('inputCategoria');
  const matchCat = Array.from(catSel.options).find((o) =>
    o.value.toLowerCase().includes(motivo.toLowerCase())
  );
  if (matchCat) catSel.value = matchCat.value;

  const prodId = $('inputMermaProducto').value;
  if (!prodId) {
    $('mermaCostPreview').textContent =
      'Captura el costo estimado manualmente (no duplica el gasto de insumos en caja).';
    return;
  }

  const prod = state.productos.find((p) => String(p.id) === String(prodId));
  if (!prod) return;

  const cantidad = Math.max(1, parseInt($('inputMermaCantidad').value, 10) || 1);
  const unitCost = getProductRecipeCost(prod.id);
  const totalCost = unitCost * cantidad;

  $('inputConcepto').value = `${cantidad > 1 ? `${cantidad}x ` : ''}${prod.nombre} (${motivo})`;
  if (totalCost > 0) {
    $('inputMonto').value = totalCost.toFixed(2);
    $('mermaCostPreview').textContent = `Costo estimado por receta: ${formatMoney(unitCost)} × ${cantidad} = ${formatMoney(totalCost)} (no duplica gastos en caja).`;
  } else {
    $('mermaCostPreview').textContent =
      'Este producto aún no tiene receta/costos registrados; escribe el costo estimado en Monto total.';
  }
}

// ---------- Autorrelleno de Venta desde Productos ----------
function populateVentaProductSelect() {
  const sellable = state.productos.filter((p) => !isSubrecetaProd(p));
  const sel = $('inputVentaProducto');
  const pedidoSel = $('pedidoProdSelect');
  if (sel) {
    const prev = sel.value;
    sel.innerHTML =
      `<option value="">— Captura manual —</option>` +
      sellable
        .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.nombre)}</option>`)
        .join('');
    if (prev && sellable.some((p) => String(p.id) === String(prev))) {
      sel.value = prev;
    }
  }
  if (pedidoSel) {
    const prevP = pedidoSel.value;
    pedidoSel.innerHTML = sellable
      .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.nombre)}</option>`)
      .join('');
    if (prevP && sellable.some((p) => String(p.id) === String(prevP))) {
      pedidoSel.value = prevP;
    }
  }
}

function applyVentaProductAutofill() {
  const prodId = $('inputVentaProducto').value;
  if (!prodId) return;

  const prod = state.productos.find((p) => String(p.id) === String(prodId));
  if (!prod) return;

  const tarifaKey = $('inputVentaTarifa').value;
  const tarifaLabel = $('inputVentaTarifa').selectedOptions[0]?.textContent || '';
  const cantidad = Math.max(1, parseInt($('inputVentaCantidad').value, 10) || 1);
  const precioUnit = Number(prod[tarifaKey]) || 0;

  $('inputConcepto').value = cantidad > 1 ? `${cantidad}x ${prod.nombre}` : prod.nombre;

  if (precioUnit > 0) {
    $('inputMonto').value = (precioUnit * cantidad).toFixed(2);
    updateCuotaPreview();
  }

  // Seleccionar categoría sugerida si existe
  const catSel = $('inputCategoria');
  const mayoreoCat = Array.from(catSel.options).find((o) =>
    o.value.toLowerCase().includes('mayoreo')
  );
  const ventaCat = Array.from(catSel.options).find((o) =>
    o.value.toLowerCase().includes('venta')
  );
  if (tarifaKey.includes('mayoreo') && mayoreoCat) {
    catSel.value = mayoreoCat.value;
  } else if (ventaCat) {
    catSel.value = ventaCat.value;
  }

  $('inputNotas').value = tarifaLabel
    ? `${tarifaLabel}${precioUnit > 0 ? ` (${formatMoney(precioUnit)} c/u)` : ''}`
    : '';
}

// ---------- Ingredientes y Costo Promedio ----------
function getIngredientStats(ingId) {
  const ing = state.ingredientes.find((i) => String(i.id) === String(ingId));
  if (!ing) return { gastoAcumulado: 0, cantidadTotal: 0, costoPromedio: 0, unidad: 'g' };

  let gastoAcumulado = 0;
  let cantidadTotal = 0;
  state.movimientos.forEach((m) => {
    if (m.tipo === 'Gasto' && String(m.ingrediente_id) === String(ingId)) {
      gastoAcumulado += Number(m.monto_total) || 0;
      const norm = normalizeCantidad(m.cantidad, m.unidad || ing.unidad_base);
      cantidadTotal += norm.cantidad;
    }
  });

  const costoPromedio =
    cantidadTotal > 0
      ? gastoAcumulado / cantidadTotal
      : Number(ing.costo_unitario_manual) || 0;

  return {
    gastoAcumulado,
    cantidadTotal,
    costoPromedio,
    unidad: ing.unidad_base || 'g',
  };
}

function getStockStep(unidad) {
  if (unidad === 'pza') return 1;
  if (unidad === 'kg' || unidad === 'L') return 0.5;
  return 100;
}

function getStockStatus(ing) {
  const stock = Number(ing.stock_actual || 0);
  const min = Number(ing.stock_minimo || 0);
  if (stock <= 0 && min > 0) return { cls: 'out', label: '🔴 Agotado' };
  if (min > 0 && stock <= min) return { cls: 'low', label: '⚠️ Poco' };
  if (stock > 0) return { cls: 'ok', label: '✅ Bien' };
  return { cls: 'ok', label: `${stock} ${ing.unidad_base || 'g'}` };
}

function findInventoryItem(itemId) {
  const ing = state.ingredientes.find((i) => String(i.id) === String(itemId));
  if (ing) return { item: ing, isProduct: false };
  const prod = state.productos.find((p) => String(p.id) === String(itemId));
  if (prod) return { item: prod, isProduct: true };
  return null;
}

async function adjustIngredienteStock(itemId, nextValOrDelta, isDelta = false) {
  const found = findInventoryItem(itemId);
  if (!found) return;
  const { item } = found;
  const cur = Number(item.stock_actual || 0);
  const next = isDelta
    ? Math.max(0, Number((cur + nextValOrDelta).toFixed(2)))
    : Math.max(0, Number((Number(nextValOrDelta) || 0).toFixed(2)));
  item.stock_actual = next;
  if (!state.scriptUrl) saveLocalData();
  renderIngredientes();
  updateTabBadges();
  try {
    await postToSheet({
      action: 'updateIngredienteStock',
      updates: [{ id: item.id, stock_actual: next }],
    });
  } catch (err) {
    showToast(err.message || 'No se pudo guardar el inventario.');
  }
}

function addPurchasedStockLocalAndRemote(updates) {
  if (!updates || !updates.length) return;
  updates.forEach((u) => {
    const found = findInventoryItem(u.id);
    if (found) {
      found.item.stock_actual = Number(
        Math.max(0, Number(found.item.stock_actual || 0) + u.delta).toFixed(2)
      );
    }
  });
  if (!state.scriptUrl) saveLocalData();
  postToSheet({ action: 'updateIngredienteStock', updates }).catch(() => {});
}

function renderIngredientes() {
  const tbody = $('ingredientesBody');
  const cardsEl = $('ingredientesCards');
  if (!tbody || !cardsEl) return;

  const sellableProds = state.productos.filter((p) => !isSubrecetaProd(p));
  const combinedItems = [
    ...sellableProds.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      categoria: 'Producto disponible',
      unidad: p.rendimiento_unidad || 'pza',
      costoPromedio: Number(p.precio_cliente_individual || 0),
      stock_actual: Number(p.stock_actual || 0),
      stock_minimo: Number(p.stock_minimo || 0),
      isProduct: true,
    })),
    ...state.ingredientes.map((ing) => {
      const s = getIngredientStats(ing.id);
      return {
        id: ing.id,
        nombre: ing.nombre,
        categoria: ing.categoria || 'Ingredientes',
        unidad: s.unidad,
        costoPromedio: s.costoPromedio,
        stock_actual: Number(ing.stock_actual || 0),
        stock_minimo: Number(ing.stock_minimo || 0),
        isProduct: false,
      };
    }),
  ];

  const lowList = combinedItems.filter(
    (i) => i.stock_minimo > 0 && i.stock_actual <= i.stock_minimo
  );
  const banner = $('stockAlertBanner');
  if (banner) {
    banner.classList.toggle('hidden', lowList.length === 0);
    if ($('stockAlertText')) {
      $('stockAlertText').textContent = `${lowList.length} elemento(s): ${lowList
        .slice(0, 3)
        .map((i) => i.nombre)
        .join(', ')}${lowList.length > 3 ? '...' : ''}`;
    }
  }
  const lowBtn = $('btnToggleLowStockOnly');
  if (lowBtn) lowBtn.classList.toggle('active-view', state.lowStockOnly);

  const q = ($('ingredienteSearch')?.value || '').trim().toLowerCase();
  const list = combinedItems.filter((i) => {
    if (state.inventoryFilter === 'productos' && !i.isProduct) return false;
    if (state.inventoryFilter === 'ingredientes' && i.isProduct) return false;
    if (state.lowStockOnly && !(i.stock_minimo > 0 && i.stock_actual <= i.stock_minimo)) {
      return false;
    }
    if (!q) return true;
    return `${i.nombre} ${i.categoria}`.toLowerCase().includes(q);
  });

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted">No hay elementos en esta vista.</td></tr>`;
    cardsEl.innerHTML = `<p class="muted">No hay elementos en esta vista.</p>`;
    return;
  }

  tbody.innerHTML = list
    .map((item) => {
      const step = getStockStep(item.unidad);
      const st = getStockStatus({ stock_actual: item.stock_actual, stock_minimo: item.stock_minimo, unidad_base: item.unidad });
      return `
        <tr>
          <td><strong>${item.isProduct ? '🍰 ' : ''}${escapeHtml(item.nombre)}</strong></td>
          <td>${escapeHtml(item.categoria)}</td>
          <td>
            <div class="stock-stepper">
              <button type="button" class="stock-step-btn" data-stock-dec="${escapeHtml(item.id)}" data-step="${step}" aria-label="Restar">－</button>
              <input type="number" class="stock-inline-input" data-stock-input="${escapeHtml(item.id)}" value="${item.stock_actual}" step="any" min="0" aria-label="Existencia ${escapeHtml(item.nombre)}" />
              <span class="muted">${escapeHtml(item.unidad)}</span>
              <button type="button" class="stock-step-btn" data-stock-inc="${escapeHtml(item.id)}" data-step="${step}" aria-label="Sumar">＋</button>
            </div>
          </td>
          <td><span class="stock-pill ${st.cls}">${st.label}</span></td>
          <td><strong>${item.isProduct ? formatMoney(item.costoPromedio) : `$${item.costoPromedio.toFixed(4)}`}</strong></td>
          <td>
            <button type="button" class="btn-outline btn-sm" ${item.isProduct ? `data-edit-prod-inv="${escapeHtml(item.id)}"` : `data-edit-ing="${escapeHtml(item.id)}"`}>✎ Editar</button>
          </td>
        </tr>
      `;
    })
    .join('');

  cardsEl.innerHTML = list
    .map((item) => {
      const step = getStockStep(item.unidad);
      const st = getStockStatus({ stock_actual: item.stock_actual, stock_minimo: item.stock_minimo, unidad_base: item.unidad });
      return `
        <div class="ing-card">
          <div class="ing-card-top">
            <strong>${item.isProduct ? '🍰 ' : ''}${escapeHtml(item.nombre)}</strong>
            <span class="stock-pill ${st.cls}">${st.label}</span>
          </div>
          <div class="ing-card-meta">
            <span>${escapeHtml(item.categoria)} · ${item.isProduct ? formatMoney(item.costoPromedio) : `$${item.costoPromedio.toFixed(4)} / ${escapeHtml(item.unidad)}`}</span>
            <button type="button" class="btn-outline btn-sm" ${item.isProduct ? `data-edit-prod-inv="${escapeHtml(item.id)}"` : `data-edit-ing="${escapeHtml(item.id)}"`}>✎ Editar</button>
          </div>
          <div class="stock-stepper" style="margin-top: 8px; justify-content: space-between; width: 100%;">
            <button type="button" class="stock-step-btn" data-stock-dec="${escapeHtml(item.id)}" data-step="${step}" aria-label="Restar">－</button>
            <div style="display:flex; align-items:center; gap:6px;">
              <input type="number" class="stock-inline-input" data-stock-input="${escapeHtml(item.id)}" value="${item.stock_actual}" step="any" min="0" aria-label="Existencia ${escapeHtml(item.nombre)}" />
              <strong>${escapeHtml(item.unidad)}</strong>
            </div>
            <button type="button" class="stock-step-btn" data-stock-inc="${escapeHtml(item.id)}" data-step="${step}" aria-label="Sumar">＋</button>
          </div>
        </div>
      `;
    })
    .join('');

  [tbody, cardsEl].forEach((container) => {
    container.querySelectorAll('[data-edit-ing]').forEach((el) => {
      el.addEventListener('click', () => openIngredienteModal(el.dataset.editIng));
    });
    container.querySelectorAll('[data-edit-prod-inv]').forEach((el) => {
      el.addEventListener('click', () => openProductModal(el.dataset.editProdInv));
    });
    container.querySelectorAll('[data-stock-dec]').forEach((el) => {
      el.addEventListener('click', () =>
        adjustIngredienteStock(el.dataset.stockDec, -Number(el.dataset.step), true)
      );
    });
    container.querySelectorAll('[data-stock-inc]').forEach((el) => {
      el.addEventListener('click', () =>
        adjustIngredienteStock(el.dataset.stockInc, Number(el.dataset.step), true)
      );
    });
    container.querySelectorAll('[data-stock-input]').forEach((el) => {
      el.addEventListener('change', () =>
        adjustIngredienteStock(el.dataset.stockInput, el.value, false)
      );
    });
  });
}

function updateIngCalc() {
  const baseUnit = $('ingUnidad').value || 'g';
  $('ingBaseUnitLabel').textContent = baseUnit;

  const precio = parseFloat($('ingPrecioCompra').value) || 0;
  const cant = parseFloat($('ingCantCompra').value) || 0;
  const unit = $('ingUnidadCompra').value;

  if (precio > 0 && cant > 0) {
    const norm = normalizeCantidad(cant, unit, baseUnit);
    if (norm.cantidad > 0) {
      const perUnit = precio / norm.cantidad;
      $('ingCostoManual').value = perUnit.toFixed(4);
      $('ingCalcPreview').textContent = `${formatMoney(precio)} ÷ ${Number(norm.cantidad.toFixed(2))} ${norm.unidad} = $${perUnit.toFixed(4)} / ${baseUnit}`;
      return;
    }
  }
  $('ingCalcPreview').textContent = `Ingresa precio y peso para calcular por ${baseUnit}.`;
}

function openIngredienteModal(ingId = null) {
  const modal = $('ingredienteModal');
  const isEdit = Boolean(ingId);
  const ing = isEdit ? state.ingredientes.find((i) => String(i.id) === String(ingId)) : null;

  $('ingModalTitle').textContent = isEdit ? 'Editar ingrediente' : 'Agregar ingrediente';
  $('ingId').value = ing ? ing.id : '';
  $('ingNombre').value = ing ? ing.nombre : '';
  $('ingCategoria').value = ing ? ing.categoria || 'Ingredientes' : 'Ingredientes';
  const baseUnit = ing ? ing.unidad_base || 'g' : 'g';
  $('ingUnidad').value = baseUnit;
  $('ingBaseUnitLabel').textContent = baseUnit;
  if ($('ingStockUnitLabel1')) $('ingStockUnitLabel1').textContent = baseUnit;
  $('ingCostoManual').value = ing && ing.costo_unitario_manual > 0 ? ing.costo_unitario_manual : '';
  if ($('ingStockActual')) $('ingStockActual').value = ing ? Number(ing.stock_actual || 0) : '';
  if ($('ingStockMinimo')) $('ingStockMinimo').value = ing ? Number(ing.stock_minimo || 0) : '';

  $('ingPrecioCompra').value = '';
  $('ingCantCompra').value = '1';
  $('ingUnidadCompra').value = baseUnit === 'ml' ? 'L' : baseUnit === 'pza' ? 'pza' : 'kg';
  $('ingCalcPreview').textContent = `Ingresa precio y peso para calcular por ${baseUnit}.`;

  $('btnDeleteIngrediente').classList.toggle('hidden', !isEdit);
  modal.classList.remove('hidden');
}

function initIngredienteModal() {
  const modal = $('ingredienteModal');
  $('btnAddIngrediente').addEventListener('click', () => openIngredienteModal(null));
  $('btnCloseIngModal').addEventListener('click', () => modal.classList.add('hidden'));
  $('btnCancelIngrediente').addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
  $('ingredienteSearch').addEventListener('input', renderIngredientes);

  ['ingPrecioCompra', 'ingCantCompra', 'ingUnidadCompra', 'ingUnidad'].forEach((id) => {
    $(id).addEventListener('input', updateIngCalc);
    $(id).addEventListener('change', updateIngCalc);
  });

  $('btnDeleteIngrediente').addEventListener('click', async () => {
    const id = $('ingId').value;
    if (!id || !confirm('¿Eliminar este ingrediente y quitarlo de las recetas?')) return;
    try {
      await postToSheet({ action: 'deleteIngrediente', id });
      state.ingredientes = state.ingredientes.filter((i) => String(i.id) !== String(id));
      state.recetas = state.recetas.filter((r) => String(r.id_ingrediente) !== String(id));
      if (!state.scriptUrl) saveLocalData();
      modal.classList.add('hidden');
      renderAll();
      showToast('Ingrediente eliminado.');
    } catch (err) {
      showToast(err.message || 'Error al eliminar ingrediente.');
    }
  });

  $('ingredienteForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('ingId').value;
    const nombre = $('ingNombre').value.trim();
    if (!nombre) {
      showToast('Escribe el nombre del ingrediente.');
      return;
    }

    const normNew = normalizeExactName(nombre);
    const dupIng = state.ingredientes.find(
      (i) => String(i.id) !== String(id) && normalizeExactName(i.nombre) === normNew
    );
    if (dupIng) {
      showToast(`Ya existe el ingrediente "${dupIng.nombre}".`);
      return;
    }

    const ingrediente = {
      id: id || nextSequentialId('ING', state.ingredientes, 'id'),
      nombre,
      categoria: $('ingCategoria').value,
      unidad_base: $('ingUnidad').value,
      costo_unitario_manual: parseFloat($('ingCostoManual').value) || 0,
      stock_actual: parseFloat($('ingStockActual')?.value) || 0,
      stock_minimo: parseFloat($('ingStockMinimo')?.value) || 0,
    };

    try {
      await postToSheet({ action: id ? 'updateIngrediente' : 'addIngrediente', ingrediente });
      await postToSheet({
        action: 'updateIngredienteStock',
        updates: [
          {
            id: ingrediente.id,
            stock_actual: ingrediente.stock_actual,
            stock_minimo: ingrediente.stock_minimo,
          },
        ],
      }).catch(() => {});
      if (id) {
        const idx = state.ingredientes.findIndex((i) => String(i.id) === String(id));
        if (idx >= 0) state.ingredientes[idx] = ingrediente;
      } else {
        state.ingredientes.push(ingrediente);
      }
      if (!state.scriptUrl) saveLocalData();
      modal.classList.add('hidden');
      renderAll();
      showToast(id ? 'Ingrediente actualizado.' : 'Ingrediente agregado.');
    } catch (err) {
      showToast(err.message || 'Error al guardar ingrediente.');
    }
  });
}

// ---------- Productos y Costeo de Receta ----------
function isSubrecetaProd(p) {
  return p && (p.es_subreceta === true || p.es_subreceta === 'TRUE' || p.es_subreceta === 'Sí');
}

function getRecipeComponentStats(compId, visited = new Set()) {
  const prod = state.productos.find((p) => String(p.id) === String(compId));
  if (prod) {
    const batchCost = getProductRecipeCost(prod.id, visited);
    const yieldQty = Math.max(0.0001, Number(prod.rendimiento_cantidad) || 1);
    return {
      nombre: prod.nombre,
      costoPromedio: batchCost / yieldQty,
      unidad: prod.rendimiento_unidad || 'pza',
      esSubreceta: true,
    };
  }
  const ing = state.ingredientes.find((i) => String(i.id) === String(compId));
  const stats = getIngredientStats(compId);
  return {
    nombre: ing?.nombre || 'Ingrediente',
    costoPromedio: stats.costoPromedio,
    unidad: stats.unidad,
    esSubreceta: false,
  };
}

function getProductRecipeCost(prodId, visited = new Set()) {
  const key = String(prodId);
  if (visited.has(key)) return 0;
  const nextVisited = new Set(visited);
  nextVisited.add(key);

  return state.recetas
    .filter((r) => String(r.id_producto) === key)
    .reduce((sum, r) => {
      const comp = getRecipeComponentStats(r.id_ingrediente, nextVisited);
      return sum + (Number(r.cantidad_receta) || 0) * comp.costoPromedio;
    }, 0);
}

function renderRecipeEditor() {
  const currentProdId = $('prodId').value;
  const ingSel = $('recipeIngSelect');
  const ingOpts = state.ingredientes
    .map(
      (i) =>
        `<option value="${escapeHtml(i.id)}">${escapeHtml(i.nombre)} (${escapeHtml(i.unidad_base)})</option>`
    )
    .join('');

  const otherProds = state.productos.filter((p) => String(p.id) !== String(currentProdId));
  const subOpts = otherProds
    .sort((a, b) => Number(isSubrecetaProd(b)) - Number(isSubrecetaProd(a)))
    .map(
      (p) =>
        `<option value="${escapeHtml(p.id)}">${isSubrecetaProd(p) ? '🧪 ' : ''}${escapeHtml(p.nombre)} (${escapeHtml(p.rendimiento_unidad || 'pza')})</option>`
    )
    .join('');

  ingSel.innerHTML = `
    <optgroup label="Ingredientes">${ingOpts}</optgroup>
    ${subOpts ? `<optgroup label="Sub-recetas / Productos">${subOpts}</optgroup>` : ''}
  `;

  const listEl = $('recipeItemsList');
  let totalCost = 0;

  if (!state.draftRecipeItems.length) {
    listEl.innerHTML = `<p class="muted small-note">Sin ingredientes asignados aún en esta receta.</p>`;
  } else {
    listEl.innerHTML =
      state.draftRecipeItems
        .map((item, idx) => {
          const comp = getRecipeComponentStats(
            item.id_ingrediente,
            currentProdId ? new Set([String(currentProdId)]) : new Set()
          );
          const subCost = (Number(item.cantidad_receta) || 0) * comp.costoPromedio;
          totalCost += subCost;
          return `
            <div class="recipe-item-row">
              <span>${comp.esSubreceta ? '🧪 ' : ''}${escapeHtml(comp.nombre)} · <strong>${item.cantidad_receta} ${escapeHtml(comp.unidad)}</strong></span>
              <span>
                <strong>${formatMoney(subCost)}</strong>
                <button type="button" data-remove-recipe-idx="${idx}" aria-label="Quitar">✕</button>
              </span>
            </div>
          `;
        })
        .join('') +
      `<div class="recipe-item-row" style="background: var(--malva-soft); font-weight: 700;">
        <span>Total (${state.draftRecipeItems.length} ing.)</span>
        <strong>${formatMoney(totalCost)}</strong>
      </div>`;

    listEl.querySelectorAll('[data-remove-recipe-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.draftRecipeItems.splice(Number(btn.dataset.removeRecipeIdx), 1);
        renderRecipeEditor();
      });
    });
  }

  $('recipeTotalCostBadge').textContent = `Costo: ${formatMoney(totalCost)}`;

  const isSub = $('prodEsSubreceta').checked;
  const yieldQty = Math.max(0.0001, parseFloat($('prodRendimientoQty').value) || 1);
  const yieldUnit = $('prodRendimientoUnit').value || 'g';
  $('prodSubCostPerUnit').textContent = `Costo por ${yieldUnit}: $${(totalCost / yieldQty).toFixed(4)} (${formatMoney(totalCost)} ÷ ${yieldQty} ${yieldUnit})`;
  $('recipeMarginsBox').classList.toggle('hidden', isSub);

  const prices = [
    { label: 'Cliente Indiv.', val: parseFloat($('prodClienteInd').value) || 0 },
    { label: 'Cliente May.', val: parseFloat($('prodClienteMay').value) || 0 },
    { label: 'Empresa Indiv.', val: parseFloat($('prodEmpresaInd').value) || 0 },
    { label: 'Empresa May.', val: parseFloat($('prodEmpresaMay').value) || 0 },
  ];

  $('recipeMarginsBox').innerHTML = prices
    .map((p) => {
      if (p.val <= 0) {
        return `<div class="margin-pill"><span>${p.label}</span><span>—</span></div>`;
      }
      const util = p.val - totalCost;
      const pct = ((util / p.val) * 100).toFixed(1);
      return `<div class="margin-pill"><span>${p.label}</span><strong style="color:${util >= 0 ? 'var(--venta)' : 'var(--gasto)'}">${formatMoney(util)} (${pct}%)</strong></div>`;
    })
    .join('');
}

function formatPriceOrDash(val) {
  const n = Number(val);
  return n > 0 ? formatMoney(n) : '—';
}

function renderProductos() {
  const grid = $('productosGrid');
  if (!grid) return;

  const query = ($('productSearch')?.value || '').trim().toLowerCase();
  const list = state.productos.filter((p) => {
    if (!query) return true;
    return `${p.nombre} ${p.notas || ''}`.toLowerCase().includes(query);
  });

  if (!list.length) {
    grid.innerHTML = `<p class="muted">No hay productos registrados${query ? ' que coincidan con tu búsqueda' : ''}.</p>`;
    return;
  }

  grid.innerHTML = list
    .map((p) => {
      const cost = getProductRecipeCost(p.id);
      const isSub = isSubrecetaProd(p);
      if (isSub) {
        const yQty = Math.max(0.0001, Number(p.rendimiento_cantidad) || 1);
        const yUnit = p.rendimiento_unidad || 'g';
        const perUnit = cost / yQty;
        return `
        <button type="button" class="product-card" data-product-id="${escapeHtml(p.id)}">
          <div class="product-card-header">
            <h3>${escapeHtml(p.nombre)}</h3>
            <span class="product-badge-sub">🧪 Sub-receta</span>
          </div>
          <div class="product-cost-bar">
            <span>Lote (${yQty} ${escapeHtml(yUnit)}): ${formatMoney(cost)}</span>
            <strong>$${perUnit.toFixed(4)} / ${escapeHtml(yUnit)}</strong>
          </div>
          ${p.notas ? `<p class="product-notes">${escapeHtml(p.notas)}</p>` : ''}
        </button>
      `;
      }

      const refPrice = Number(p.precio_cliente_individual) || 0;
      const marginTxt =
        refPrice > 0 && cost > 0
          ? `Margen: ${(((refPrice - cost) / refPrice) * 100).toFixed(0)}%`
          : 'Sin receta/precio';
      return `
      <button type="button" class="product-card" data-product-id="${escapeHtml(p.id)}">
        <div class="product-card-header">
          <h3>${escapeHtml(p.nombre)}</h3>
          <span class="product-edit-hint">✎ Editar</span>
        </div>
        <div class="product-cost-bar">
          <span>Costo prod.: ${formatMoney(cost)}</span>
          <span>${marginTxt}</span>
        </div>
        <div class="product-prices">
          <div class="product-price-col">
            <h5>Clientes</h5>
            <div class="price-line"><span>Indiv.</span><strong>${formatPriceOrDash(p.precio_cliente_individual)}</strong></div>
            <div class="price-line"><span>Mayoreo</span><strong>${formatPriceOrDash(p.precio_cliente_mayoreo)}</strong></div>
          </div>
          <div class="product-price-col">
            <h5>Empresas</h5>
            <div class="price-line"><span>Indiv.</span><strong>${formatPriceOrDash(p.precio_empresa_individual)}</strong></div>
            <div class="price-line"><span>Mayoreo</span><strong>${formatPriceOrDash(p.precio_empresa_mayoreo)}</strong></div>
          </div>
        </div>
        ${p.notas ? `<p class="product-notes">${escapeHtml(p.notas)}</p>` : ''}
      </button>
    `;
    })
    .join('');

  grid.querySelectorAll('[data-product-id]').forEach((card) => {
    card.addEventListener('click', () => openProductModal(card.dataset.productId));
  });
}

function openProductModal(productId = null) {
  const modal = $('productModal');
  const isEdit = Boolean(productId);
  const prod = isEdit ? state.productos.find((p) => String(p.id) === String(productId)) : null;

  $('productModalTitle').textContent = isEdit ? 'Editar producto' : 'Agregar producto';
  $('btnSaveProduct').textContent = isEdit ? 'Guardar cambios' : 'Guardar producto';
  $('prodId').value = prod ? prod.id : '';
  $('prodNombre').value = prod ? prod.nombre : '';
  $('prodClienteInd').value = prod && prod.precio_cliente_individual > 0 ? prod.precio_cliente_individual : '';
  $('prodClienteMay').value = prod && prod.precio_cliente_mayoreo > 0 ? prod.precio_cliente_mayoreo : '';
  $('prodEmpresaInd').value = prod && prod.precio_empresa_individual > 0 ? prod.precio_empresa_individual : '';
  $('prodEmpresaMay').value = prod && prod.precio_empresa_mayoreo > 0 ? prod.precio_empresa_mayoreo : '';
  $('prodNotas').value = prod ? prod.notas || '' : '';

  const isSub = isSubrecetaProd(prod);
  $('prodEsSubreceta').checked = isSub;
  $('prodRendimientoQty').value = prod && Number(prod.rendimiento_cantidad) > 0 ? prod.rendimiento_cantidad : (isSub ? 100 : 1);
  $('prodRendimientoUnit').value = prod?.rendimiento_unidad || (isSub ? 'g' : 'pza');
  $('prodSubrecetaBox').classList.toggle('hidden', !isSub);
  $('prodPricesGrid').classList.toggle('hidden', isSub);

  $('btnStartDeleteProduct').classList.toggle('hidden', !isEdit);
  $('deleteConfirmBox').classList.add('hidden');
  state.draftRecipeItems = prod
    ? state.recetas
        .filter((r) => String(r.id_producto) === String(prod.id))
        .map((r) => ({ ...r }))
    : [];
  renderRecipeEditor();
  modal.classList.remove('hidden');
}

function initProductModal() {
  const modal = $('productModal');

  $('btnAddProduct').addEventListener('click', () => openProductModal(null));
  $('btnCloseProductModal').addEventListener('click', () => modal.classList.add('hidden'));
  $('btnCancelProduct').addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  $('productSearch').addEventListener('input', renderProductos);
  bindEnterToAdd(['recipeIngQty'], 'btnAddRecipeItem');

  $('prodEsSubreceta').addEventListener('change', (e) => {
    const isSub = e.target.checked;
    $('prodSubrecetaBox').classList.toggle('hidden', !isSub);
    $('prodPricesGrid').classList.toggle('hidden', isSub);
    if (isSub && Number($('prodRendimientoQty').value) <= 1) {
      $('prodRendimientoUnit').value = 'g';
    }
    renderRecipeEditor();
  });

  ['prodRendimientoQty', 'prodRendimientoUnit'].forEach((id) => {
    $(id).addEventListener('input', renderRecipeEditor);
    $(id).addEventListener('change', renderRecipeEditor);
  });

  $('btnAddRecipeItem').addEventListener('click', () => {
    const ingId = $('recipeIngSelect').value;
    const qty = parseFloat($('recipeIngQty').value);
    if (!ingId || !qty || qty <= 0) {
      showToast('Elige un ingrediente y una cantidad mayor a 0.');
      return;
    }
    const existing = state.draftRecipeItems.find((i) => String(i.id_ingrediente) === String(ingId));
    if (existing) {
      existing.cantidad_receta = Number((Number(existing.cantidad_receta) + qty).toFixed(2));
    } else {
      state.draftRecipeItems.push({
        id_receta: nextSequentialId('REC', [...state.recetas, ...state.draftRecipeItems], 'id_receta'),
        id_producto: $('prodId').value || '',
        id_ingrediente: ingId,
        cantidad_receta: qty,
      });
    }
    $('recipeIngQty').value = '';
    renderRecipeEditor();
  });

  ['prodClienteInd', 'prodClienteMay', 'prodEmpresaInd', 'prodEmpresaMay'].forEach((id) => {
    $(id).addEventListener('input', renderRecipeEditor);
  });

  // Doble verificación de eliminación
  $('btnStartDeleteProduct').addEventListener('click', () => {
    $('deleteProductName').textContent = `"${$('prodNombre').value.trim()}"`;
    $('deleteConfirmBox').classList.remove('hidden');
  });

  $('btnCancelDelete').addEventListener('click', () => {
    $('deleteConfirmBox').classList.add('hidden');
  });

  $('btnConfirmDelete').addEventListener('click', async () => {
    const id = $('prodId').value;
    if (!id) return;

    const btn = $('btnConfirmDelete');
    btn.disabled = true;
    btn.textContent = 'Eliminando...';
    try {
      await postToSheet({ action: 'deleteProducto', id });
      state.productos = state.productos.filter((p) => String(p.id) !== String(id));
      if (!state.scriptUrl) saveLocalData();
      modal.classList.add('hidden');
      renderProductos();
      populateVentaProductSelect();
      showToast('Producto eliminado.');
    } catch (err) {
      showToast(err.message || 'Error al eliminar el producto.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sí, eliminar definitivamente';
    }
  });

  $('productForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('prodId').value;
    const nombre = $('prodNombre').value.trim();
    if (!nombre) {
      showToast('Escribe el nombre del producto.');
      return;
    }

    const normNew = normalizeExactName(nombre);
    const dupProd = state.productos.find(
      (p) => String(p.id) !== String(id) && normalizeExactName(p.nombre) === normNew
    );
    if (dupProd) {
      showToast(`Ya existe el producto "${dupProd.nombre}".`);
      return;
    }

    const isSub = $('prodEsSubreceta').checked;
    const producto = {
      id: id || nextSequentialId('PROD', state.productos, 'id'),
      nombre,
      precio_cliente_individual: isSub ? 0 : parseFloat($('prodClienteInd').value) || 0,
      precio_cliente_mayoreo: isSub ? 0 : parseFloat($('prodClienteMay').value) || 0,
      precio_empresa_individual: isSub ? 0 : parseFloat($('prodEmpresaInd').value) || 0,
      precio_empresa_mayoreo: isSub ? 0 : parseFloat($('prodEmpresaMay').value) || 0,
      notas: $('prodNotas').value.trim(),
      es_subreceta: isSub,
      rendimiento_cantidad: isSub ? Math.max(0.01, parseFloat($('prodRendimientoQty').value) || 1) : 1,
      rendimiento_unidad: isSub ? $('prodRendimientoUnit').value || 'g' : 'pza',
    };

    const btn = $('btnSaveProduct');
    btn.disabled = true;
    btn.textContent = 'Guardando...';

    try {
      const action = id ? 'updateProducto' : 'addProducto';
      await postToSheet({ action, producto });

      const recipeItems = state.draftRecipeItems.map((item, idx) => ({
        id_receta: item.id_receta || nextSequentialId('REC', state.recetas, 'id_receta', idx),
        id_producto: producto.id,
        id_ingrediente: item.id_ingrediente,
        cantidad_receta: Number(item.cantidad_receta) || 0,
      }));
      await postToSheet({
        action: 'saveReceta',
        id_producto: producto.id,
        items: recipeItems,
      });

      if (id) {
        const idx = state.productos.findIndex((p) => String(p.id) === String(id));
        if (idx >= 0) state.productos[idx] = producto;
      } else {
        state.productos.push(producto);
      }
      state.recetas = state.recetas
        .filter((r) => String(r.id_producto) !== String(producto.id))
        .concat(recipeItems);

      if (!state.scriptUrl) saveLocalData();
      modal.classList.add('hidden');
      renderProductos();
      populateVentaProductSelect();
      showToast(id ? 'Producto y receta actualizados.' : 'Producto agregado.');
    } catch (err) {
      showToast(err.message || 'Error al guardar el producto.');
    } finally {
      btn.disabled = false;
      btn.textContent = id ? 'Guardar cambios' : 'Guardar producto';
    }
  });
}

// ---------- Render All & Init ----------
function updateTabBadges() {
  const pendPed = state.pedidos.filter((p) => p.estado !== 'Entregado').length;
  const pedBadge = $('pedidosBadge');
  if (pedBadge) {
    pedBadge.textContent = pendPed;
    pedBadge.classList.toggle('hidden', pendPed === 0);
  }

  const lowIng = state.ingredientes.filter(
    (i) => Number(i.stock_minimo || 0) > 0 && Number(i.stock_actual || 0) <= Number(i.stock_minimo || 0)
  ).length;
  const lowProd = state.productos.filter(
    (p) => !isSubrecetaProd(p) && Number(p.stock_minimo || 0) > 0 && Number(p.stock_actual || 0) <= Number(p.stock_minimo || 0)
  ).length;
  const lowStock = lowIng + lowProd;
  const stockBadge = $('stockLowBadge');
  if (stockBadge) {
    stockBadge.textContent = lowStock;
    stockBadge.classList.toggle('hidden', lowStock === 0);
  }

  const pendMovs = state.movimientos.filter((m) => m.estado && m.estado !== 'Pagado').length;
  const movBadge = $('pendientesBadge');
  if (movBadge) {
    movBadge.textContent = pendMovs;
    movBadge.classList.toggle('hidden', pendMovs === 0);
  }
}

// ---------- WhatsApp Comprobante ----------
function shareTicketOnWhatsApp(t) {
  const lines = [
    `*MALVA · Comprobante*`,
    `Ticket: #${t.ticket}`,
    `Fecha: ${t.fecha}`,
    t.tienda ? `Lugar / Cliente: ${t.tienda}` : '',
    '',
    ...t.items.map((it) => `• ${it.concepto}: ${formatMoney(it.monto_total)}`),
    '',
    `*Total: ${formatMoney(t.total)}*`,
  ].filter((l) => l !== null && l !== undefined);
  const text = lines.join('\n');
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  showToast('Resumen copiado. Abriendo WhatsApp...');
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

// ---------- Cuentas por Cobrar y Reembolsos ----------
function renderCuentasPendientes() {
  const card = $('cuentasPendientesCard');
  const body = $('cuentasPendientesBody');
  if (!card || !body) return;

  const porCobrar = state.movimientos.filter(
    (m) => m.tipo === 'Venta' && m.estado === 'Pendiente'
  );
  const porReembolsar = state.movimientos.filter((m) => m.estado === 'Por reembolsar');

  if (!porCobrar.length && !porReembolsar.length) {
    card.classList.add('hidden');
    return;
  }

  card.classList.remove('hidden');
  const totalCobrar = porCobrar.reduce((s, m) => s + Number(m.monto_total || 0), 0);
  const totalReemb = porReembolsar.reduce((s, m) => s + Number(m.monto_total || 0), 0);

  const byPerson = {};
  porReembolsar.forEach((m) => {
    const who = m.responsable || 'Sin asignar';
    byPerson[who] = (byPerson[who] || 0) + Number(m.monto_total || 0);
  });

  body.innerHTML = `
    <div class="pendiente-col">
      <h4>💵 Por cobrar (${formatMoney(totalCobrar)})</h4>
      ${
        porCobrar.length
          ? porCobrar
              .map(
                (m) => `
          <div class="pendiente-item">
            <div>
              <strong>${escapeHtml(m.concepto)}</strong>
              <div class="muted small-note">${escapeHtml(m.fecha)} · ${formatMoney(m.monto_total)}</div>
            </div>
            <button type="button" class="btn-outline btn-sm" data-quick-paid="${escapeHtml(m.id)}">✅ Cobrado</button>
          </div>
        `
              )
              .join('')
          : '<p class="muted small-note">Sin ventas pendientes de cobro.</p>'
      }
    </div>
    <div class="pendiente-col">
      <h4>💸 Por reembolsar (${formatMoney(totalReemb)})</h4>
      ${
        Object.keys(byPerson).length
          ? `<p class="small-note" style="margin-bottom:8px;">${Object.entries(byPerson)
              .map(([k, v]) => `<strong>${escapeHtml(k)}:</strong> ${formatMoney(v)}`)
              .join(' · ')}</p>`
          : ''
      }
      ${
        porReembolsar.length
          ? porReembolsar
              .map(
                (m) => `
          <div class="pendiente-item">
            <div>
              <strong>${escapeHtml(m.concepto)}</strong>
              <div class="muted small-note">${escapeHtml(m.responsable)} · ${escapeHtml(m.fecha)} · ${formatMoney(m.monto_total)}</div>
            </div>
            <button type="button" class="btn-outline btn-sm" data-quick-paid="${escapeHtml(m.id)}">💸 Reembolsado</button>
          </div>
        `
              )
              .join('')
          : '<p class="muted small-note">Sin reembolsos pendientes.</p>'
      }
    </div>
  `;

  body.querySelectorAll('[data-quick-paid]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.quickPaid;
      btn.disabled = true;
      try {
        await postToSheet({ action: 'updateEstadoMovimiento', id, estado: 'Pagado' });
        const mov = state.movimientos.find((m) => String(m.id) === String(id));
        if (mov) mov.estado = 'Pagado';
        if (!state.scriptUrl) saveLocalData();
        renderAll();
        showToast('Marcado como pagado.');
      } catch (err) {
        btn.disabled = false;
        showToast(err.message || 'No se pudo actualizar.');
      }
    });
  });
}

// ---------- Pedidos Pendientes / Agenda de Entregas ----------
function getPedidoDueBadge(ped) {
  if (ped.estado === 'Entregado') return { cls: 'done', label: '✅ Entregado' };
  const today = todayISO();
  if (ped.fecha_entrega === today) return { cls: 'today', label: `🔴 HOY ${ped.hora_entrega || ''}` };
  if (ped.fecha_entrega && ped.fecha_entrega < today) return { cls: 'today', label: `⚠️ Atrasado (${ped.fecha_entrega})` };
  return { cls: 'soon', label: `📅 ${ped.fecha_entrega || 'Sin fecha'} ${ped.hora_entrega || ''}` };
}

function renderPedidos() {
  const container = $('pedidosList');
  if (!container) return;

  const list = state.pedidos
    .filter((p) => (state.pedidosFilter === 'todos' ? true : p.estado === state.pedidosFilter))
    .slice()
    .sort((a, b) => String(a.fecha_entrega || '').localeCompare(String(b.fecha_entrega || '')));

  if (!list.length) {
    container.innerHTML = `<p class="muted">No hay pedidos en esta vista.</p>`;
    return;
  }

  container.innerHTML = list
    .map((p) => {
      const badge = getPedidoDueBadge(p);
      let items = [];
      try {
        items = JSON.parse(p.items_json || '[]');
      } catch {
        items = [];
      }
      const total = Number(p.total || 0);
      const anticipo = Number(p.anticipo || 0);
      const falta = Math.max(0, total - anticipo);
      const itemsHtml = items.length
        ? items.map((it) => `${it.cantidad}× ${escapeHtml(it.nombre)}`).join(', ')
        : escapeHtml(p.notas || 'Pedido personalizado');

      return `
        <div class="pedido-card">
          <div class="pedido-card-top">
            <div>
              <div class="pedido-card-client">${escapeHtml(p.cliente)}</div>
              ${p.telefono ? `<div class="muted small-note">📞 <a href="tel:${escapeHtml(p.telefono)}">${escapeHtml(p.telefono)}</a></div>` : ''}
            </div>
            <span class="pedido-due-badge ${badge.cls}">${escapeHtml(badge.label)}</span>
          </div>
          <div class="small-note"><strong>Productos:</strong> ${itemsHtml}</div>
          ${p.direccion ? `<div class="small-note">📍 ${escapeHtml(p.direccion)}</div>` : ''}
          ${p.notas ? `<div class="muted small-note">📝 ${escapeHtml(p.notas)}</div>` : ''}
          <div class="pedido-money-grid">
            <div><span>Total</span><strong>${formatMoney(total)}</strong></div>
            <div><span>Anticipo</span><strong>${formatMoney(anticipo)}</strong></div>
            <div><span>Falta cobrar</span><strong style="color:${falta > 0 ? 'var(--gasto)' : 'var(--venta)'};">${formatMoney(falta)}</strong></div>
          </div>
          <div class="pedido-card-actions">
            ${
              p.estado !== 'Entregado'
                ? `<button type="button" class="btn-primary btn-sm" data-deliver-ped="${escapeHtml(p.id)}">✅ Entregado y cobrado</button>`
                : ''
            }
            <button type="button" class="btn-secondary btn-sm" data-wa-ped="${escapeHtml(p.id)}">💬 WhatsApp</button>
            <button type="button" class="btn-outline btn-sm" data-edit-ped="${escapeHtml(p.id)}">✎ Editar</button>
            <button type="button" class="btn-outline btn-sm" data-del-ped="${escapeHtml(p.id)}">🗑</button>
          </div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('[data-deliver-ped]').forEach((btn) => {
    btn.addEventListener('click', () => markPedidoDelivered(btn.dataset.deliverPed));
  });
  container.querySelectorAll('[data-wa-ped]').forEach((btn) => {
    btn.addEventListener('click', () => sharePedidoWhatsApp(btn.dataset.waPed));
  });
  container.querySelectorAll('[data-edit-ped]').forEach((btn) => {
    btn.addEventListener('click', () => openPedidoModal(btn.dataset.editPed));
  });
  container.querySelectorAll('[data-del-ped]').forEach((btn) => {
    btn.addEventListener('click', () => deletePedidoById(btn.dataset.delPed));
  });
}

async function markPedidoDelivered(pedId) {
  const ped = state.pedidos.find((p) => String(p.id) === String(pedId));
  if (!ped) return;
  if (!confirm(`¿Marcar el pedido de ${ped.cliente} como entregado y registrar la venta de ${formatMoney(ped.total)}?`)) return;

  const movId = nextSequentialId('MOV', state.movimientos, 'id');
  const nuevoMov = {
    id: movId,
    fecha: todayISO(),
    tipo: 'Venta',
    concepto: `Pedido: ${ped.cliente}`,
    categoria: state.catalogos.categoriasVenta[0] || 'Venta de Producto',
    responsable: state.responsable || state.catalogos.familiares[0] || 'Erick',
    metodo_pago: state.catalogos.metodosPago[0] || 'Efectivo',
    meses: 1,
    monto_total: Number(ped.total || 0),
    estado: 'Pagado',
    notas: `${ped.direccion || ''} ${ped.notas || ''}`.trim(),
    no_ticket: ped.no_ticket || '',
    tienda: ped.cliente || '',
  };

  try {
    await postToSheet({ action: 'addMovimiento', movimiento: nuevoMov, cuotas: [] });
    await postToSheet({ action: 'updatePedido', pedido: { id: ped.id, estado: 'Entregado' } });
    state.movimientos.unshift(nuevoMov);
    ped.estado = 'Entregado';
    if (!state.scriptUrl) saveLocalData();
    renderAll();
    showToast('Pedido entregado y venta registrada.');
  } catch (err) {
    showToast(err.message || 'Error al registrar entrega.');
  }
}

function sharePedidoWhatsApp(pedId) {
  const ped = state.pedidos.find((p) => String(p.id) === String(pedId));
  if (!ped) return;
  let items = [];
  try {
    items = JSON.parse(ped.items_json || '[]');
  } catch {
    items = [];
  }
  const total = Number(ped.total || 0);
  const anticipo = Number(ped.anticipo || 0);
  const falta = Math.max(0, total - anticipo);
  const lines = [
    `*MALVA · Confirmación de Pedido*`,
    `Cliente: ${ped.cliente}`,
    `Entrega: ${ped.fecha_entrega} ${ped.hora_entrega || ''}`,
    ped.direccion ? `Dirección: ${ped.direccion}` : '',
    '',
    ...items.map((it) => `• ${it.cantidad}× ${it.nombre}: ${formatMoney(it.subtotal)}`),
    Number(ped.envio_monto || 0) > 0 ? `• Envío: ${formatMoney(ped.envio_monto)}` : '',
    '',
    `*Total: ${formatMoney(total)}*`,
    anticipo > 0 ? `Anticipo: ${formatMoney(anticipo)}` : '',
    `*Por pagar al entregar: ${formatMoney(falta)}*`,
  ].filter(Boolean);
  const text = lines.join('\n');
  const phone = String(ped.telefono || '').replace(/\D/g, '');
  const url = phone.length >= 10
    ? `https://wa.me/52${phone.slice(-10)}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener');
}

async function deletePedidoById(pedId) {
  if (!confirm('¿Eliminar este pedido?')) return;
  try {
    await postToSheet({ action: 'deletePedido', id: pedId });
    state.pedidos = state.pedidos.filter((p) => String(p.id) !== String(pedId));
    if (!state.scriptUrl) saveLocalData();
    renderAll();
    showToast('Pedido eliminado.');
  } catch (err) {
    showToast(err.message || 'No se pudo eliminar.');
  }
}

function updatePedModalTotals() {
  const itemsSum = state.pedModalItems.reduce((s, it) => s + Number(it.subtotal || 0), 0);
  const envio = parseFloat($('pedEnvio').value) || 0;
  if (state.pedModalItems.length > 0) {
    $('pedTotal').value = (itemsSum + envio).toFixed(2);
  }
  const total = parseFloat($('pedTotal').value) || 0;
  const anticipo = parseFloat($('pedAnticipo').value) || 0;
  $('pedSaldoPreview').textContent = formatMoney(Math.max(0, total - anticipo));
}

function renderPedModalItems() {
  const list = $('pedModalItemsList');
  if (!list) return;
  list.innerHTML = state.pedModalItems
    .map(
      (it, idx) => `
      <div class="recipe-item-row">
        <span><strong>${it.cantidad}×</strong> ${escapeHtml(it.nombre)} (${formatMoney(it.subtotal)})</span>
        <button type="button" class="btn-outline btn-sm" data-rm-ped-item="${idx}">✕</button>
      </div>
    `
    )
    .join('');
  list.querySelectorAll('[data-rm-ped-item]').forEach((b) => {
    b.addEventListener('click', () => {
      state.pedModalItems.splice(Number(b.dataset.rmPedItem), 1);
      renderPedModalItems();
      updatePedModalTotals();
    });
  });
}

function openPedidoModal(pedId = null) {
  const modal = $('pedidoModal');
  const ped = pedId ? state.pedidos.find((p) => String(p.id) === String(pedId)) : null;
  $('pedidoModalTitle').textContent = ped ? 'Editar Pedido' : 'Nuevo Pedido';
  $('pedId').value = ped ? ped.id : '';
  $('pedFechaEntrega').value = ped ? ped.fecha_entrega : todayISO();
  $('pedHoraEntrega').value = ped ? ped.hora_entrega || '15:00' : '15:00';
  $('pedClienteSelect').value = '';
  $('pedCliente').value = ped ? ped.cliente : '';
  $('pedTelefono').value = ped ? ped.telefono || '' : '';
  $('pedDireccion').value = ped ? ped.direccion || '' : '';
  if ($('pedLat')) $('pedLat').value = ped ? ped.lat || '' : '';
  if ($('pedLng')) $('pedLng').value = ped ? ped.lng || '' : '';
  if ($('pedDeliverySummary')) $('pedDeliverySummary').textContent = '';
  $('pedEnvio').value = ped ? Number(ped.envio_monto || 0) : 0;
  $('pedTotal').value = ped ? Number(ped.total || 0) : 0;
  $('pedAnticipo').value = ped ? Number(ped.anticipo || 0) : 0;
  $('pedNotas').value = ped ? ped.notas || '' : '';
  try {
    state.pedModalItems = ped ? JSON.parse(ped.items_json || '[]') : [];
  } catch {
    state.pedModalItems = [];
  }

  const sellable = state.productos.filter((p) => !isSubrecetaProd(p));
  $('pedProdSelect').innerHTML = sellable
    .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.nombre)}</option>`)
    .join('');

  renderPedModalItems();
  updatePedModalTotals();
  modal.classList.remove('hidden');
}

function initPedidosFeature() {
  document.querySelectorAll('[data-ped-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-ped-filter]').forEach((b) => b.classList.remove('active-view'));
      btn.classList.add('active-view');
      state.pedidosFilter = btn.dataset.pedFilter;
      renderPedidos();
    });
  });

  $('btnAddPedido')?.addEventListener('click', () => openPedidoModal(null));
  $('btnClosePedidoModal')?.addEventListener('click', () => $('pedidoModal').classList.add('hidden'));
  $('btnCancelPedidoModal')?.addEventListener('click', () => $('pedidoModal').classList.add('hidden'));
  $('btnOpenPedMap')?.addEventListener('click', () => openDeliveryMapModal('pedido'));

  $('pedClienteSelect')?.addEventListener('change', (e) => {
    const cli = state.clientes.find((c) => String(c.id) === String(e.target.value));
    if (!cli) return;
    $('pedCliente').value = cli.nombre;
    $('pedTelefono').value = cli.telefono || '';
    $('pedDireccion').value = cli.direccion || '';
    if ($('pedLat')) $('pedLat').value = cli.lat || '';
    if ($('pedLng')) $('pedLng').value = cli.lng || '';
    if (cli.lat && cli.lng) {
      if ($('pedDeliverySummary')) $('pedDeliverySummary').textContent = 'Calculando envío desde tu ubicación...';
      quickCalculateShippingToClient(cli.lat, cli.lng, ({ costo, km, totalKm, idaVuelta }) => {
        $('pedEnvio').value = costo.toFixed(2);
        if ($('pedDeliverySummary')) {
          $('pedDeliverySummary').textContent = `Envío rápido: ${km.toFixed(1)} km${idaVuelta ? ` (i/v: ${totalKm.toFixed(1)} km)` : ''} → ${formatMoney(costo)}`;
        }
        updatePedModalTotals();
        showToast(`Envío calculado: ${formatMoney(costo)}`);
      });
    }
  });

  $('btnAddPedModalItem')?.addEventListener('click', () => {
    const prod = state.productos.find((p) => String(p.id) === String($('pedProdSelect').value));
    if (!prod) return;
    const tarifa = $('pedTarifaSelect').value;
    const qty = Math.max(1, parseInt($('pedProdQty').value, 10) || 1);
    const unit = Number(prod[tarifa] || 0);
    state.pedModalItems.push({
      id: prod.id,
      nombre: prod.nombre,
      cantidad: qty,
      precio_unit: unit,
      subtotal: Number((unit * qty).toFixed(2)),
    });
    renderPedModalItems();
    updatePedModalTotals();
  });

  ['pedEnvio', 'pedTotal', 'pedAnticipo'].forEach((id) => {
    $(id)?.addEventListener('input', updatePedModalTotals);
  });

  $('pedidoModalForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('pedId').value;
    const cliente = $('pedCliente').value.trim();
    if (!cliente) {
      showToast('Escribe el nombre del cliente.');
      return;
    }
    const pedido = {
      id: id || nextSequentialId('PED', state.pedidos, 'id'),
      fecha_pedido: todayISO(),
      fecha_entrega: $('pedFechaEntrega').value || todayISO(),
      hora_entrega: $('pedHoraEntrega').value || '',
      cliente,
      telefono: $('pedTelefono').value.trim(),
      direccion: $('pedDireccion').value.trim(),
      lat: $('pedLat')?.value || '',
      lng: $('pedLng')?.value || '',
      items_json: JSON.stringify(state.pedModalItems),
      envio_monto: parseFloat($('pedEnvio').value) || 0,
      total: parseFloat($('pedTotal').value) || 0,
      anticipo: parseFloat($('pedAnticipo').value) || 0,
      estado: 'Pendiente',
      notas: $('pedNotas').value.trim(),
      responsable: state.responsable || state.catalogos.familiares[0] || 'Erick',
      no_ticket: '',
    };

    try {
      await postToSheet({ action: id ? 'updatePedido' : 'addPedido', pedido });
      if (id) {
        const idx = state.pedidos.findIndex((p) => String(p.id) === String(id));
        if (idx >= 0) state.pedidos[idx] = { ...state.pedidos[idx], ...pedido };
      } else {
        state.pedidos.push(pedido);
      }
      if (!state.scriptUrl) saveLocalData();
      $('pedidoModal').classList.add('hidden');
      renderAll();
      showToast(id ? 'Pedido actualizado.' : 'Pedido guardado en la agenda.');
    } catch (err) {
      showToast(err.message || 'No se pudo guardar el pedido.');
    }
  });
}

// ---------- Directorio de Clientes y Puntos de Muestra ----------
function populateClienteSelects() {
  const opts = state.clientes
    .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.nombre)} (${escapeHtml(c.tipo)})</option>`)
    .join('');
  if ($('pedidoClienteSelect')) {
    $('pedidoClienteSelect').innerHTML = `<option value="">— Elegir cliente o usar mapa —</option>${opts}`;
  }
  if ($('pedClienteSelect')) {
    $('pedClienteSelect').innerHTML = `<option value="">— Escribir cliente nuevo —</option>${opts}`;
  }
  const muestraSpots = state.clientes.filter((c) => c.tipo === 'Tienda / Muestra' || c.tipo === 'Ambos');
  if ($('clientesMuestraOptions')) {
    const names = Array.from(new Set([...muestraSpots.map((c) => c.nombre)]));
    $('clientesMuestraOptions').innerHTML = names.map((n) => `<option value="${escapeHtml(n)}"></option>`).join('');
  }
}

function renderClientes() {
  const grid = $('clientesGrid');
  if (!grid) return;
  const q = ($('clienteSearch')?.value || '').trim().toLowerCase();
  const list = state.clientes.filter((c) => {
    if (state.clientesFilter !== 'todos' && c.tipo !== state.clientesFilter && c.tipo !== 'Ambos') return false;
    if (!q) return true;
    return `${c.nombre} ${c.telefono} ${c.direccion} ${c.notas}`.toLowerCase().includes(q);
  });

  if (!list.length) {
    grid.innerHTML = `<p class="muted">Aún no hay contactos guardados. Toca "＋ Agregar contacto".</p>`;
    return;
  }

  grid.innerHTML = list
    .map(
      (c) => `
      <div class="pedido-card">
        <div class="pedido-card-top">
          <div>
            <div class="pedido-card-client">${escapeHtml(c.nombre)}</div>
            ${c.telefono ? `<div class="muted small-note">📞 <a href="tel:${escapeHtml(c.telefono)}">${escapeHtml(c.telefono)}</a></div>` : ''}
          </div>
          <span class="badge badge-neutral">${escapeHtml(c.tipo)}</span>
        </div>
        ${c.direccion ? `<div class="small-note">📍 ${escapeHtml(c.direccion)}</div>` : ''}
        ${c.notas ? `<div class="muted small-note">📝 ${escapeHtml(c.notas)}</div>` : ''}
        <div class="pedido-card-actions">
          ${c.direccion ? `<button type="button" class="btn-secondary btn-sm" data-use-cli-addr="${escapeHtml(c.id)}">🚚 Usar en entrega</button>` : ''}
          <button type="button" class="btn-outline btn-sm" data-edit-cli="${escapeHtml(c.id)}">✎ Editar</button>
        </div>
      </div>
    `
    )
    .join('');

  grid.querySelectorAll('[data-edit-cli]').forEach((b) => {
    b.addEventListener('click', () => openClienteModal(b.dataset.editCli));
  });
  grid.querySelectorAll('[data-use-cli-addr]').forEach((b) => {
    b.addEventListener('click', () => {
      const cli = state.clientes.find((c) => String(c.id) === String(b.dataset.useCliAddr));
      if (!cli) return;
      document.querySelector('.tab-btn[data-tab="registrar"]')?.click();
      $('btnTipoVenta')?.click();
      if (!$('togglePedidoEntrega').checked) $('togglePedidoEntrega').click();
      state.delivery.destLabel = cli.direccion;
      if ($('deliverySummary')) $('deliverySummary').textContent = `Destino: ${cli.direccion}`;
      if ($('inputNotas') && !$('inputNotas').value) $('inputNotas').value = cli.nombre;
      showToast(`Dirección de ${cli.nombre} lista para entrega.`);
    });
  });
}

function openClienteModal(cliId = null) {
  const modal = $('clienteModal');
  const cli = cliId ? state.clientes.find((c) => String(c.id) === String(cliId)) : null;
  $('clienteModalTitle').textContent = cli ? 'Editar contacto' : 'Nuevo contacto';
  $('cliId').value = cli ? cli.id : '';
  $('cliNombre').value = cli ? cli.nombre : '';
  $('cliTipo').value = cli ? cli.tipo || 'Cliente' : 'Cliente';
  $('cliTelefono').value = cli ? cli.telefono || '' : '';
  $('cliDireccion').value = cli ? cli.direccion || '' : '';
  if ($('cliLat')) $('cliLat').value = cli ? cli.lat || '' : '';
  if ($('cliLng')) $('cliLng').value = cli ? cli.lng || '' : '';
  $('cliNotas').value = cli ? cli.notas || '' : '';
  $('btnDeleteCliente')?.classList.toggle('hidden', !cli);
  modal.classList.remove('hidden');
}

function initClientesFeature() {
  $('btnAddCliente')?.addEventListener('click', () => openClienteModal(null));
  $('btnCloseClienteModal')?.addEventListener('click', () => $('clienteModal').classList.add('hidden'));
  $('btnCancelClienteModal')?.addEventListener('click', () => $('clienteModal').classList.add('hidden'));
  $('btnOpenCliMap')?.addEventListener('click', () => openDeliveryMapModal('cliente'));
  $('clienteSearch')?.addEventListener('input', renderClientes);

  document.querySelectorAll('[data-cli-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-cli-filter]').forEach((b) => b.classList.remove('active-view'));
      btn.classList.add('active-view');
      state.clientesFilter = btn.dataset.cliFilter;
      renderClientes();
    });
  });

  $('btnDeleteCliente')?.addEventListener('click', async () => {
    const id = $('cliId').value;
    if (!id || !confirm('¿Eliminar este contacto?')) return;
    try {
      await postToSheet({ action: 'deleteCliente', id });
      state.clientes = state.clientes.filter((c) => String(c.id) !== String(id));
      if (!state.scriptUrl) saveLocalData();
      $('clienteModal').classList.add('hidden');
      renderAll();
      showToast('Contacto eliminado.');
    } catch (err) {
      showToast(err.message || 'No se pudo eliminar.');
    }
  });

  $('clienteForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('cliId').value;
    const nombre = $('cliNombre').value.trim();
    if (!nombre) {
      showToast('Escribe el nombre del contacto.');
      return;
    }
    const cliente = {
      id: id || nextSequentialId('CLI', state.clientes, 'id'),
      nombre,
      tipo: $('cliTipo').value,
      telefono: $('cliTelefono').value.trim(),
      direccion: $('cliDireccion').value.trim(),
      lat: $('cliLat')?.value || '',
      lng: $('cliLng')?.value || '',
      notas: $('cliNotas').value.trim(),
    };
    try {
      await postToSheet({ action: id ? 'updateCliente' : 'addCliente', cliente });
      if (id) {
        const idx = state.clientes.findIndex((c) => String(c.id) === String(id));
        if (idx >= 0) state.clientes[idx] = cliente;
      } else {
        state.clientes.push(cliente);
      }
      if (!state.scriptUrl) saveLocalData();
      $('clienteModal').classList.add('hidden');
      renderAll();
      showToast(id ? 'Contacto actualizado.' : 'Contacto guardado.');
    } catch (err) {
      showToast(err.message || 'No se pudo guardar.');
    }
  });

  // Botones de filtro rápido en Inventario
  const toggleLow = () => {
    state.lowStockOnly = !state.lowStockOnly;
    renderIngredientes();
  };
  $('btnToggleLowStockOnly')?.addEventListener('click', toggleLow);
  $('btnFilterLowStock')?.addEventListener('click', () => {
    state.lowStockOnly = true;
    renderIngredientes();
  });

  document.querySelectorAll('[data-inv-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-inv-filter]').forEach((b) => b.classList.remove('active-view'));
      btn.classList.add('active-view');
      state.inventoryFilter = btn.dataset.invFilter;
      renderIngredientes();
    });
  });

  $('pedidoClienteSelect')?.addEventListener('change', (e) => {
    const cli = state.clientes.find((c) => String(c.id) === String(e.target.value));
    if (!cli) return;
    if (cli.direccion) state.delivery.destLabel = cli.direccion;
    if ($('inputNotas') && !$('inputNotas').value) $('inputNotas').value = cli.nombre;
    if (cli.lat && cli.lng) {
      state.delivery.dest = { lat: parseFloat(cli.lat), lng: parseFloat(cli.lng) };
      if ($('deliveryCostSummary')) $('deliveryCostSummary').textContent = 'Calculando envío desde tu ubicación...';
      quickCalculateShippingToClient(cli.lat, cli.lng, ({ costo, km, totalKm, idaVuelta }) => {
        if ($('inputEnvioMonto')) $('inputEnvioMonto').value = costo.toFixed(2);
        if ($('deliveryCostSummary')) {
          $('deliveryCostSummary').textContent = `Envío a ${cli.nombre}: ${km.toFixed(1)} km${idaVuelta ? ` (i/v: ${totalKm.toFixed(1)} km)` : ''} → ${formatMoney(costo)}`;
        }
        updatePedidoTotalBar();
        showToast(`Envío calculado: ${formatMoney(costo)}`);
      });
    } else if ($('deliveryCostSummary')) {
      $('deliveryCostSummary').textContent = cli.direccion
        ? `Destino guardado: ${cli.direccion} (toca Determinar ruta para calcular envío)`
        : `Cliente: ${cli.nombre}`;
    }
  });
}

function renderAll() {
  populateCatalogSelects();
  populateVentaProductSelect();
  populateMermaProductSelect();
  populateGastoIngredienteSelect();
  populateTicketAndTiendaOptions();
  populateClienteSelects();
  populateMonthFilter();
  populateChartYearFilter();
  renderUsersAdmin();
  renderProductos();
  renderIngredientes();
  renderPedidos();
  renderClientes();
  renderDashboard();
  renderMesesTab();
  renderHistorial();
  updateTabBadges();
}

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initForm();
  initTicketModal();
  initEditTicketModal();
  initEditMovimientoModal();
  initProductModal();
  initIngredienteModal();
  initPedidosFeature();
  initClientesFeature();
  initSettingsModal();

  $('btnHistViewMovs').addEventListener('click', () => {
    $('btnHistViewMovs').classList.add('active-view');
    $('btnHistViewTickets').classList.remove('active-view');
    $('histMovsCard').classList.remove('hidden');
    $('histTicketsCard').classList.add('hidden');
  });

  $('btnHistViewTickets').addEventListener('click', () => {
    $('btnHistViewTickets').classList.add('active-view');
    $('btnHistViewMovs').classList.remove('active-view');
    $('histTicketsCard').classList.remove('hidden');
    $('histMovsCard').classList.add('hidden');
  });

  $('dashMonthFilter').addEventListener('change', renderDashboard);
  $('chartYearFilter').addEventListener('change', renderMonthlyChart);
  $('dashVentasPieMode')?.addEventListener('change', () => renderDashVentasPie($('dashMonthFilter').value));
  $('catBreakdownType').addEventListener('change', () => renderCategoryBreakdown($('dashMonthFilter').value));
  $('cuotasFilter').addEventListener('change', renderMesesTab);
  $('histTicketsTipoFilter')?.addEventListener('change', renderTicketsSummary);
  ['histSearch', 'histTipo', 'histResponsable', 'histEstado'].forEach((id) => {
    $(id).addEventListener('input', renderHistorial);
    $(id).addEventListener('change', renderHistorial);
  });

  fetchFromSheet();
});
