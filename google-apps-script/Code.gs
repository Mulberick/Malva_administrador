// =====================================================================
// MALVA — Backend en Google Apps Script para Google Sheets
// =====================================================================
// Instrucciones:
// 1. Crea una nueva Google Sheet en https://sheets.new
// 2. Ve a Extensiones -> Apps Script
// 3. Pega este archivo completo y guarda
// 4. Ejecuta la función `setup` una vez para crear las pestañas
// 5. Ve a Implementar -> Nueva implementación -> Aplicación web
//    (Ejecutar como: Yo | Quién tiene acceso: Cualquier usuario)
// =====================================================================

// Cambia este PIN por una clave secreta para tu familia antes de implementar
const ACCESS_PIN = '2026';

const SHEETS = {
  MOVIMIENTOS: 'Movimientos',
  PAGOS_MESES: 'Pagos_Meses',
  CATALOGOS: 'Catalogos',
  PRODUCTOS: 'Productos',
  INGREDIENTES: 'Ingredientes',
  RECETAS: 'Recetas',
};

function isAuthorized(pin) {
  if (!ACCESS_PIN) return true;
  return String(pin || '').trim() === String(ACCESS_PIN).trim();
}

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const movSheet = ensureSheet(ss, SHEETS.MOVIMIENTOS, [
    'id',
    'fecha',
    'tipo',
    'concepto',
    'categoria',
    'monto_total',
    'metodo_pago',
    'meses',
    'responsable',
    'estado',
    'notas',
    'no_ticket',
    'tienda',
    'ingrediente_id',
    'cantidad',
    'unidad',
  ]);
  ensureMovimientosExtraColumns(movSheet);

  ensureSheet(ss, SHEETS.PAGOS_MESES, [
    'id_cuota',
    'id_movimiento',
    'tipo',
    'concepto',
    'responsable',
    'numero_cuota',
    'fecha_cobro',
    'monto_cuota',
    'pagada',
  ]);

  const catSheet = ensureSheet(ss, SHEETS.CATALOGOS, [
    'categoriasVenta',
    'categoriasGasto',
    'familiares',
    'metodosPago',
  ]);

  if (catSheet.getLastRow() <= 1) {
    const defaults = [
      ['Venta de producto', 'Insumos / Ingredientes', 'Alexia', 'Efectivo'],
      ['Pedidos especiales', 'Empaque', 'Juan', 'Transferencia'],
      ['Eventos / Mayoreo', 'Envíos / Entregas', 'Erika', 'Tarjeta débito'],
      ['Otro ingreso', 'Equipo / Utensilios', 'Daniel', 'Tarjeta crédito'],
      ['', 'Marketing', '', ''],
      ['', 'Servicios', '', ''],
      ['', 'Otro gasto', '', ''],
    ];
    catSheet.getRange(2, 1, defaults.length, 4).setValues(defaults);
  }

  ensureProductosSheet(ss);
  ensureIngredientesSheet(ss);
  ensureRecetasSheet(ss);
}

function ensureMovimientosExtraColumns(movSheet) {
  if (!movSheet) return;
  const extraHeaders = ['no_ticket', 'tienda', 'ingrediente_id', 'cantidad', 'unidad'];
  const lastCol = movSheet.getLastColumn();
  if (lastCol < 16) {
    const range = movSheet.getRange(1, 12, 1, extraHeaders.length);
    range.setValues([extraHeaders]);
    range.setBackground('#4D1D20');
    range.setFontColor('#FFFDF9');
    range.setFontWeight('bold');
  }
}

function ensureIngredientesSheet(ss) {
  const ingSheet = ensureSheet(ss, SHEETS.INGREDIENTES, [
    'id',
    'nombre',
    'categoria',
    'unidad_base',
    'costo_unitario_manual',
  ]);
  if (ingSheet.getLastRow() <= 1) {
    const defaults = [
      ['ING-1', 'Flor de Jamaica', 'Ingredientes', 'g', 0],
      ['ING-2', 'Queso Crema', 'Ingredientes', 'g', 0],
      ['ING-3', 'Leche Condensada', 'Ingredientes', 'g', 0],
      ['ING-4', 'Leche Evaporada', 'Ingredientes', 'ml', 0],
      ['ING-5', 'Galleta María / Molida', 'Ingredientes', 'g', 0],
      ['ING-6', 'Mantequilla', 'Ingredientes', 'g', 0],
      ['ING-7', 'Azúcar', 'Ingredientes', 'g', 0],
      ['ING-8', 'Grenetina / Fécula de Maíz', 'Ingredientes', 'g', 0],
      ['ING-9', 'Zanahoria', 'Ingredientes', 'g', 0],
      ['ING-10', 'Harina de Trigo', 'Ingredientes', 'g', 0],
      ['ING-11', 'Huevo', 'Ingredientes', 'pza', 0],
      ['ING-12', 'Aceite Vegetal', 'Ingredientes', 'ml', 0],
      ['ING-13', 'Canela Molida', 'Ingredientes', 'g', 0],
      ['ING-14', 'Polvo para Hornear / Bicarbonato', 'Ingredientes', 'g', 0],
      ['ING-15', 'Nuez / Pasas', 'Ingredientes', 'g', 0],
      ['ING-16', 'Base / Molde Pay Individual', 'Empaques', 'pza', 0],
      ['ING-17', 'Base / Molde Pay Grande', 'Empaques', 'pza', 0],
      ['ING-18', 'Domo / Caja Pastel Individual', 'Empaques', 'pza', 0],
      ['ING-19', 'Domo / Caja Pastel Grande', 'Empaques', 'pza', 0],
      ['ING-20', 'Etiquetas / Cucharas / Servilletas', 'Insumos', 'pza', 0],
    ];
    ingSheet.getRange(2, 1, defaults.length, 5).setValues(defaults);
  }
  return ingSheet;
}

function ensureRecetasSheet(ss) {
  return ensureSheet(ss, SHEETS.RECETAS, [
    'id_receta',
    'id_producto',
    'id_ingrediente',
    'cantidad_receta',
  ]);
}

function ensureProductosSheet(ss) {
  const prodSheet = ensureSheet(ss, SHEETS.PRODUCTOS, [
    'id',
    'nombre',
    'precio_cliente_individual',
    'precio_cliente_mayoreo',
    'precio_empresa_individual',
    'precio_empresa_mayoreo',
    'notas',
  ]);

  if (prodSheet.getLastRow() <= 1) {
    const defaultProds = [
      ['PROD-1', 'Pay de jamaica individual', 0, 0, 0, 0, ''],
      ['PROD-2', 'Pay de jamaica grande', 0, 0, 0, 0, ''],
      ['PROD-3', 'Pastel de zanahoria grande', 0, 0, 0, 0, ''],
      ['PROD-4', 'Pastel de zanahoria individual', 0, 0, 0, 0, ''],
    ];
    prodSheet.getRange(2, 1, defaultProds.length, 7).setValues(defaultProds);
  }
  return prodSheet;
}

function ensureSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground('#4D1D20');
    headerRange.setFontColor('#FFFDF9');
    headerRange.setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet(e) {
  try {
    const pin = e && e.parameter && e.parameter.pin;
    if (!isAuthorized(pin)) {
      return jsonResponse({ ok: false, authError: true, error: 'PIN incorrecto o no autorizado' });
    }

    const action = (e && e.parameter && e.parameter.action) || 'getAll';
    if (action === 'getAll') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      ensureMovimientosExtraColumns(ss.getSheetByName(SHEETS.MOVIMIENTOS));
      ensureProductosSheet(ss);
      ensureIngredientesSheet(ss);
      ensureRecetasSheet(ss);
      return jsonResponse({
        ok: true,
        movimientos: readTable(SHEETS.MOVIMIENTOS),
        pagosMeses: readTable(SHEETS.PAGOS_MESES).map((r) => ({
          ...r,
          pagada: r.pagada === true || r.pagada === 'TRUE' || r.pagada === 'Sí',
        })),
        productos: readTable(SHEETS.PRODUCTOS),
        ingredientes: readTable(SHEETS.INGREDIENTES),
        recetas: readTable(SHEETS.RECETAS),
        catalogos: readCatalogos(),
      });
    }
    return jsonResponse({ ok: false, error: 'Acción GET no soportada' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (!isAuthorized(body.pin)) {
      return jsonResponse({ ok: false, authError: true, error: 'PIN incorrecto o no autorizado' });
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (body.action === 'addMovimiento') {
      const mov = body.movimiento;
      const movSheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
      ensureMovimientosExtraColumns(movSheet);
      movSheet.appendRow([
        mov.id,
        mov.fecha,
        mov.tipo,
        mov.concepto,
        mov.categoria,
        mov.monto_total,
        mov.metodo_pago,
        mov.meses,
        mov.responsable,
        mov.estado,
        mov.notas || '',
        mov.no_ticket || '',
        mov.tienda || '',
        mov.ingrediente_id || '',
        mov.cantidad || 0,
        mov.unidad || '',
      ]);

      if (Array.isArray(body.cuotas) && body.cuotas.length > 0) {
        const cuotasSheet = ss.getSheetByName(SHEETS.PAGOS_MESES);
        body.cuotas.forEach((c) => {
          cuotasSheet.appendRow([
            c.id_cuota,
            c.id_movimiento,
            c.tipo,
            c.concepto,
            c.responsable,
            c.numero_cuota,
            c.fecha_cobro,
            c.monto_cuota,
            Boolean(c.pagada),
          ]);
        });
      }
      return jsonResponse({ ok: true });
    }

    if (body.action === 'toggleCuotaPagada') {
      const sheet = ss.getSheetByName(SHEETS.PAGOS_MESES);
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (data[i][0] === body.id_cuota) {
          sheet.getRange(i + 1, 9).setValue(Boolean(body.pagada));
          break;
        }
      }
      return jsonResponse({ ok: true });
    }

    if (body.action === 'updateEstadoMovimiento') {
      const sheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (data[i][0] === body.id) {
          sheet.getRange(i + 1, 10).setValue(body.estado);
          break;
        }
      }
      return jsonResponse({ ok: true });
    }

    if (body.action === 'deleteMovimiento') {
      deleteRowsByColumn(ss.getSheetByName(SHEETS.MOVIMIENTOS), 0, body.id);
      deleteRowsByColumn(ss.getSheetByName(SHEETS.PAGOS_MESES), 1, body.id);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'addProducto') {
      const p = body.producto;
      const prodSheet = ensureProductosSheet(ss);
      prodSheet.appendRow([
        p.id,
        p.nombre,
        p.precio_cliente_individual || 0,
        p.precio_cliente_mayoreo || 0,
        p.precio_empresa_individual || 0,
        p.precio_empresa_mayoreo || 0,
        p.notas || '',
      ]);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'updateProducto') {
      const p = body.producto;
      const prodSheet = ensureProductosSheet(ss);
      const data = prodSheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(p.id)) {
          prodSheet.getRange(i + 1, 1, 1, 7).setValues([
            [
              p.id,
              p.nombre,
              p.precio_cliente_individual || 0,
              p.precio_cliente_mayoreo || 0,
              p.precio_empresa_individual || 0,
              p.precio_empresa_mayoreo || 0,
              p.notas || '',
            ],
          ]);
          break;
        }
      }
      return jsonResponse({ ok: true });
    }

    if (body.action === 'deleteProducto') {
      deleteRowsByColumn(ensureProductosSheet(ss), 0, body.id);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'updateFamiliares') {
      const catSheet = ss.getSheetByName(SHEETS.CATALOGOS);
      const list = Array.isArray(body.familiares) ? body.familiares : [];
      const maxRows = Math.max(catSheet.getLastRow() - 1, list.length, 1);
      catSheet.getRange(2, 3, maxRows, 1).clearContent();
      if (list.length > 0) {
        catSheet.getRange(2, 3, list.length, 1).setValues(list.map((name) => [name]));
      }
      return jsonResponse({ ok: true });
    }

    if (body.action === 'addIngrediente') {
      const ing = body.ingrediente;
      ensureIngredientesSheet(ss).appendRow([
        ing.id,
        ing.nombre,
        ing.categoria || 'Ingredientes',
        ing.unidad_base || 'g',
        ing.costo_unitario_manual || 0,
      ]);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'updateIngrediente') {
      const ing = body.ingrediente;
      const sheet = ensureIngredientesSheet(ss);
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(ing.id)) {
          sheet.getRange(i + 1, 1, 1, 5).setValues([
            [
              ing.id,
              ing.nombre,
              ing.categoria || 'Ingredientes',
              ing.unidad_base || 'g',
              ing.costo_unitario_manual || 0,
            ],
          ]);
          break;
        }
      }
      return jsonResponse({ ok: true });
    }

    if (body.action === 'deleteIngrediente') {
      deleteRowsByColumn(ensureIngredientesSheet(ss), 0, body.id);
      deleteRowsByColumn(ensureRecetasSheet(ss), 2, body.id);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'saveReceta') {
      const recSheet = ensureRecetasSheet(ss);
      deleteRowsByColumn(recSheet, 1, body.id_producto);
      const items = Array.isArray(body.items) ? body.items : [];
      items.forEach((item) => {
        recSheet.appendRow([
          item.id_receta,
          body.id_producto,
          item.id_ingrediente,
          item.cantidad_receta || 0,
        ]);
      });
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ ok: false, error: 'Acción POST no soportada' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function readTable(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];

  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  return values.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, idx) => {
      let val = row[idx];
      if (val instanceof Date) {
        val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      }
      obj[h] = val;
    });
    return obj;
  });
}

function readCatalogos() {
  const rows = readTable(SHEETS.CATALOGOS);
  const result = {
    categoriasVenta: [],
    categoriasGasto: [],
    familiares: [],
    metodosPago: [],
  };
  rows.forEach((r) => {
    if (r.categoriasVenta) result.categoriasVenta.push(String(r.categoriasVenta).trim());
    if (r.categoriasGasto) result.categoriasGasto.push(String(r.categoriasGasto).trim());
    if (r.familiares) result.familiares.push(String(r.familiares).trim());
    if (r.metodosPago) result.metodosPago.push(String(r.metodosPago).trim());
  });
  return result;
}

function deleteRowsByColumn(sheet, colIndex, matchValue) {
  if (!sheet) return;
  const data = sheet.getDataRange().getValues();
  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][colIndex] === matchValue) {
      sheet.deleteRow(i + 1);
    }
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
