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
  COSTEO: 'Costeo_Productos',
  GRAFICAS: 'Graficas',
  REGISTRO: 'Registro_Rapido',
  ENTREGAS: 'Entregas',
  PEDIDOS: 'Pedidos',
  CLIENTES: 'Clientes',
  PUSH_SUBS: 'Suscripciones_Push',
  CORTES: 'Cortes_Inventario',
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('MALVA')
    .addItem('Configurar selects, costeo y gráficas', 'setup')
    .addItem('Actualizar tablas de Costeo', 'refreshCosteoSheet')
    .addItem('Actualizar hoja de Gráficas', 'refreshGraficasSheet')
    .addItem('Renumerar IDs existentes (1, 2, 3...)', 'renumerarIds')
    .addItem('Limpiar fotos de tickets (> 1 año)', 'limpiarTicketsAntiguos')
    .addToUi();
}

function onEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  const name = sheet.getName();
  const row = e.range.getRow();
  const col = e.range.getColumn();
  const ss = e.source;

  // 1. Botón (checkbox) en Costeo_Productos -> G1
  if (name === SHEETS.COSTEO && row === 1 && col === 7 && e.value === 'TRUE') {
    e.range.setValue(false);
    buildCosteoSheet(ss);
    ss.toast('Tablas de Costeo_Productos actualizadas.', 'MALVA');
    return;
  }

  // 2. Botón (checkbox) en Registro_Rapido -> C20
  if (name === SHEETS.REGISTRO && row === 20 && col === 3 && e.value === 'TRUE') {
    e.range.setValue(false);
    submitRegistroRapido(ss, sheet);
    return;
  }

  // 3. Auto-ID secuencial cuando se edita manualmente una fila en Movimientos, Productos o Ingredientes
  if (row >= 2 && col > 1 && e.range.getValue() !== '') {
    const idCell = sheet.getRange(row, 1);
    if (!idCell.getValue()) {
      if (name === SHEETS.MOVIMIENTOS) idCell.setValue(nextSeqId(sheet, 'MOV'));
      else if (name === SHEETS.PRODUCTOS) idCell.setValue(nextSeqId(sheet, 'PROD'));
      else if (name === SHEETS.INGREDIENTES) idCell.setValue(nextSeqId(sheet, 'ING'));
    }
  }
}

function nextSeqId(sheet, prefix, offset = 0) {
  let max = 0;
  if (sheet && sheet.getLastRow() > 1) {
    const ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
    const re = new RegExp('^' + prefix + '-(\\d+)$', 'i');
    ids.forEach((r) => {
      const m = String(r[0] || '').trim().match(re);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > max) max = n;
      }
    });
  }
  return prefix + '-' + (max + 1 + offset);
}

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
    'foto_ticket',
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
  ensureEntregasSheet(ss);
  applyDataValidations(ss);
  buildCosteoSheet(ss);
  buildGraficasSheet(ss);
  buildRegistroRapidoSheet(ss);
}

function refreshCosteoSheet() {
  buildCosteoSheet(SpreadsheetApp.getActiveSpreadsheet());
}

function refreshGraficasSheet() {
  buildGraficasSheet(SpreadsheetApp.getActiveSpreadsheet());
}

function renumerarIds() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const movSheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
  const cuotasSheet = ss.getSheetByName(SHEETS.PAGOS_MESES);
  const prodSheet = ss.getSheetByName(SHEETS.PRODUCTOS);
  const ingSheet = ss.getSheetByName(SHEETS.INGREDIENTES);
  const recSheet = ss.getSheetByName(SHEETS.RECETAS);

  const mapIds = (sheet, prefix) => {
    const map = {};
    if (!sheet || sheet.getLastRow() <= 1) return map;
    const vals = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
    let seq = 1;
    const updated = vals.map((r) => {
      const oldId = String(r[0] || '').trim();
      if (!oldId) return [''];
      const newId = `${prefix}-${seq++}`;
      map[oldId] = newId;
      return [newId];
    });
    sheet.getRange(2, 1, updated.length, 1).setValues(updated);
    return map;
  };

  const replaceRefs = (sheet, colNum, map) => {
    if (!sheet || sheet.getLastRow() <= 1) return;
    const range = sheet.getRange(2, colNum, sheet.getLastRow() - 1, 1);
    const vals = range.getValues().map((r) => {
      const oldVal = String(r[0] || '').trim();
      return [map[oldVal] || r[0]];
    });
    range.setValues(vals);
  };

  const movMap = mapIds(movSheet, 'MOV');
  const prodMap = mapIds(prodSheet, 'PROD');
  const ingMap = mapIds(ingSheet, 'ING');
  mapIds(cuotasSheet, 'CUO');
  mapIds(recSheet, 'REC');

  replaceRefs(cuotasSheet, 2, movMap);
  replaceRefs(movSheet, 14, ingMap);
  replaceRefs(recSheet, 2, prodMap);
  replaceRefs(recSheet, 3, ingMap);

  buildCosteoSheet(ss);
  buildGraficasSheet(ss);
}

function ensureMovimientosExtraColumns(movSheet) {
  if (!movSheet) return;
  const extraHeaders = ['no_ticket', 'tienda', 'ingrediente_id', 'cantidad', 'unidad', 'foto_ticket'];
  const lastCol = movSheet.getLastColumn();
  if (lastCol < 17) {
    const startCol = Math.max(12, lastCol + 1);
    const slice = extraHeaders.slice(startCol - 12);
    if (slice.length > 0) {
      const range = movSheet.getRange(1, startCol, 1, slice.length);
      range.setValues([slice]);
      range.setBackground('#4D1D20');
      range.setFontColor('#FFFDF9');
      range.setFontWeight('bold');
    }
  }
}

function getOrCreateSubfolder(parent, name) {
  const folders = parent.getFoldersByName(name);
  if (folders.hasNext()) return folders.next();
  return parent.createFolder(name);
}

function getOrCreateTicketsMonthFolder(fecha) {
  const root = DriveApp.getRootFolder();
  const malvaFolder = getOrCreateSubfolder(root, 'Malva');
  const ticketsFolder = getOrCreateSubfolder(malvaFolder, 'Tickets');
  const ym = String(fecha || '').slice(0, 7) || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM');
  return getOrCreateSubfolder(ticketsFolder, ym);
}

function limpiarTicketsAntiguos() {
  const root = DriveApp.getRootFolder();
  const malvaFolders = root.getFoldersByName('Malva');
  if (!malvaFolders.hasNext()) return 0;
  const ticketsFolders = malvaFolders.next().getFoldersByName('Tickets');
  if (!ticketsFolders.hasNext()) return 0;

  const ticketsRoot = ticketsFolders.next();
  const cutoff = Date.now() - 365 * 24 * 60 * 60 * 1000;
  let removed = 0;

  const monthFolders = ticketsRoot.getFolders();
  while (monthFolders.hasNext()) {
    const mf = monthFolders.next();
    const files = mf.getFiles();
    while (files.hasNext()) {
      const f = files.next();
      if (f.getDateCreated().getTime() < cutoff) {
        f.setTrashed(true);
        removed++;
      }
    }
    if (!mf.getFiles().hasNext() && !mf.getFolders().hasNext()) {
      mf.setTrashed(true);
    }
  }
  return removed;
}

function ensureIngredientesSheet(ss) {
  const ingSheet = ensureSheet(ss, SHEETS.INGREDIENTES, [
    'id',
    'nombre',
    'categoria',
    'unidad_base',
    'costo_unitario_manual',
    'gasto_acumulado',
    'cantidad_total',
    'costo_promedio_auto',
    'stock_actual',
    'stock_minimo',
  ]);
  if (ingSheet.getLastColumn() < 8) {
    const extra = ['gasto_acumulado', 'cantidad_total', 'costo_promedio_auto'];
    const r = ingSheet.getRange(1, 6, 1, extra.length);
    r.setValues([extra]);
    r.setBackground('#4D1D20');
    r.setFontColor('#FFFDF9');
    r.setFontWeight('bold');
  }
  if (ingSheet.getLastColumn() < 10) {
    const stockCols = ['stock_actual', 'stock_minimo'];
    const r2 = ingSheet.getRange(1, 9, 1, stockCols.length);
    r2.setValues([stockCols]);
    r2.setBackground('#4D1D20');
    r2.setFontColor('#FFFDF9');
    r2.setFontWeight('bold');
  }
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
  applyIngredientesFormulas(ingSheet);
  return ingSheet;
}

function applyIngredientesFormulas(ingSheet) {
  const lastRow = ingSheet.getLastRow();
  if (lastRow < 2) return;
  const formulas = [];
  for (let r = 2; r <= lastRow; r++) {
    formulas.push([
      `=IF(A${r}="","",SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Gasto",Movimientos!$N$2:$N,A${r}))`,
      `=IF(A${r}="","",SUMIFS(Movimientos!$O$2:$O,Movimientos!$C$2:$C,"Gasto",Movimientos!$N$2:$N,A${r}))`,
      `=IF(A${r}="","",IF(G${r}>0,F${r}/G${r},E${r}))`,
    ]);
  }
  ingSheet.getRange(2, 6, formulas.length, 3).setFormulas(formulas);
  ingSheet.getRange(2, 6, formulas.length, 1).setNumberFormat('$#,##0.00');
  ingSheet.getRange(2, 7, formulas.length, 1).setNumberFormat('#,##0.00');
  ingSheet.getRange(2, 8, formulas.length, 1).setNumberFormat('$#,##0.0000');
}

function applyDataValidations(ss) {
  const movSheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
  const catSheet = ss.getSheetByName(SHEETS.CATALOGOS);
  const ingSheet = ss.getSheetByName(SHEETS.INGREDIENTES);
  const prodSheet = ss.getSheetByName(SHEETS.PRODUCTOS);
  const recSheet = ss.getSheetByName(SHEETS.RECETAS);
  const cuotasSheet = ss.getSheetByName(SHEETS.PAGOS_MESES);

  if (movSheet) {
    const rows = 500;
    movSheet.getRange(2, 3, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(['Venta', 'Gasto', 'Muestra', 'Merma'], true).build()
    );
    movSheet.getRange(2, 5, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(catSheet.getRange('A2:B50'), true).build()
    );
    movSheet.getRange(2, 7, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(catSheet.getRange('D2:D50'), true).build()
    );
    movSheet.getRange(2, 9, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(catSheet.getRange('C2:C50'), true).build()
    );
    movSheet.getRange(2, 10, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(['Pagado', 'Por reembolsar', 'Pendiente'], true).build()
    );
    movSheet.getRange(2, 12, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(movSheet.getRange('L2:L1000'), true).setAllowInvalid(true).build()
    );
    movSheet.getRange(2, 13, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(movSheet.getRange('M2:M1000'), true).setAllowInvalid(true).build()
    );
    movSheet.getRange(2, 14, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(ingSheet.getRange('A2:A100'), true).build()
    );
    movSheet.getRange(2, 16, rows, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(['g', 'kg', 'oz', 'lb', 'ml', 'L', 'pza'], true).build()
    );
    movSheet.getRange(2, 6, rows, 1).setNumberFormat('$#,##0.00');
  }

  if (ingSheet) {
    ingSheet.getRange(2, 3, 100, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(['Ingredientes', 'Empaques'], true).build()
    );
    ingSheet.getRange(2, 4, 100, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(['g', 'ml', 'pza'], true).build()
    );
  }

  if (recSheet && prodSheet && ingSheet) {
    recSheet.getRange(2, 2, 300, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(prodSheet.getRange('A2:A100'), true).build()
    );
    recSheet.getRange(2, 3, 300, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(ingSheet.getRange('A2:A100'), true).build()
    );
  }

  if (cuotasSheet) {
    cuotasSheet.getRange(2, 9, 500, 1).insertCheckboxes();
  }
}

function buildCosteoSheet(ss) {
  let sheet = ss.getSheetByName(SHEETS.COSTEO);
  if (!sheet) sheet = ss.insertSheet(SHEETS.COSTEO);
  sheet.clear();

  const ingSheet = ss.getSheetByName(SHEETS.INGREDIENTES);
  const productos = readTable(SHEETS.PRODUCTOS);
  const recetas = readTable(SHEETS.RECETAS);
  const ingredientes = readTable(SHEETS.INGREDIENTES);
  const ingNameById = {};
  ingredientes.forEach((i) => {
    ingNameById[String(i.id)] = i.nombre;
  });

  sheet.getRange('A1').setValue('COSTEO DE PRODUCCIÓN POR PRODUCTO — MALVA').setFontSize(14).setFontWeight('bold').setFontColor('#4D1D20');
  sheet.getRange('A2').setValue('Edita los ingredientes y cantidades en cada tabla; los costos unitarios se toman automáticamente de la hoja Ingredientes.').setFontStyle('italic').setFontColor('#765E5A');
  sheet.getRange('G1').insertCheckboxes().setValue(false);
  sheet.getRange('H1').setValue('← Clic aquí para actualizar tablas de Costeo').setFontWeight('bold').setFontColor('#4D1D20');

  let row = 4;
  productos.forEach((prod, idx) => {
    const prodRowInSheet = idx + 2;
    const prodRecetas = recetas.filter((r) => String(r.id_producto) === String(prod.id));
    const slots = Math.max(prodRecetas.length + 4, 10);

    sheet.getRange(row, 1).setValue(`PRODUCTO: ${prod.nombre}`).setFontWeight('bold').setFontSize(11).setFontColor('#4D1D20');
    row++;

    const headers = ['Ingrediente / Empaque', 'Unidad', 'Cant. Receta', 'Costo Unitario', 'Costo Total', '% del Costo'];
    sheet.getRange(row, 1, 1, 6).setValues([headers]).setBackground('#4D1D20').setFontColor('#FFFDF9').setFontWeight('bold');
    row++;

    const startDataRow = row;
    const endDataRow = startDataRow + slots - 1;
    const totalRow = endDataRow + 1;

    for (let i = 0; i < slots; i++) {
      const r = startDataRow + i;
      const rec = prodRecetas[i];
      if (rec) {
        sheet.getRange(r, 1).setValue(ingNameById[String(rec.id_ingrediente)] || '');
        sheet.getRange(r, 3).setValue(Number(rec.cantidad_receta) || 0);
      } else {
        sheet.getRange(r, 3).setValue(0);
      }
      sheet.getRange(r, 2).setFormula(`=IF(A${r}="","",IFERROR(INDEX(Ingredientes!$D$2:$D,MATCH(A${r},Ingredientes!$B$2:$B,0)),""))`);
      sheet.getRange(r, 4).setFormula(`=IF(A${r}="","",IFERROR(INDEX(Ingredientes!$H$2:$H,MATCH(A${r},Ingredientes!$B$2:$B,0)),0))`);
      sheet.getRange(r, 5).setFormula(`=IF(A${r}="",0,C${r}*D${r})`);
      sheet.getRange(r, 6).setFormula(`=IF($E$${totalRow}>0,E${r}/$E$${totalRow},0)`);
    }

    sheet.getRange(startDataRow, 1, slots, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInRange(ingSheet.getRange('B2:B100'), true).build()
    );
    sheet.getRange(startDataRow, 3, slots, 1).setNumberFormat('#,##0.00');
    sheet.getRange(startDataRow, 4, slots, 1).setNumberFormat('$#,##0.0000');
    sheet.getRange(startDataRow, 5, slots, 1).setNumberFormat('$#,##0.00');
    sheet.getRange(startDataRow, 6, slots, 1).setNumberFormat('0.0%');

    sheet.getRange(totalRow, 1, 1, 6).setBackground('#F3E6E3').setFontWeight('bold');
    sheet.getRange(totalRow, 1).setValue(`COSTO TOTAL PRODUCCIÓN (${prod.nombre})`);
    sheet.getRange(totalRow, 5).setFormula(`=SUM(E${startDataRow}:E${endDataRow})`).setNumberFormat('$#,##0.00');
    sheet.getRange(totalRow, 6).setFormula(`=SUM(F${startDataRow}:F${endDataRow})`).setNumberFormat('0.0%');

    const summaryStart = totalRow + 1;
    sheet.getRange(summaryStart, 1).setValue('Margen Deseado (%) — editable');
    sheet.getRange(summaryStart, 5).setValue(0.5).setNumberFormat('0.0%').setBackground('#FFFDF9');
    sheet.getRange(summaryStart + 1, 1).setValue('Precio de Venta Sugerido');
    sheet.getRange(summaryStart + 1, 5).setFormula(`=IF(E${summaryStart}<1,E${totalRow}/(1-E${summaryStart}),0)`).setNumberFormat('$#,##0.00').setFontWeight('bold');
    sheet.getRange(summaryStart + 2, 1).setValue('Precio Actual (Cliente Individual)');
    sheet.getRange(summaryStart + 2, 5).setFormula(`=IFERROR(Productos!C${prodRowInSheet},0)`).setNumberFormat('$#,##0.00');
    sheet.getRange(summaryStart + 3, 1).setValue('Utilidad Bruta por Pieza');
    sheet.getRange(summaryStart + 3, 5).setFormula(`=E${summaryStart + 2}-E${totalRow}`).setNumberFormat('$#,##0.00').setFontWeight('bold');
    sheet.getRange(summaryStart + 4, 1).setValue('Margen Real (%)');
    sheet.getRange(summaryStart + 4, 5).setFormula(`=IF(E${summaryStart + 2}>0,(E${summaryStart + 2}-E${totalRow})/E${summaryStart + 2},0)`).setNumberFormat('0.0%');

    row = summaryStart + 6;
  });

  sheet.autoResizeColumns(1, 6);
}

function buildGraficasSheet(ss) {
  let sheet = ss.getSheetByName(SHEETS.GRAFICAS);
  if (!sheet) sheet = ss.insertSheet(SHEETS.GRAFICAS);
  sheet.clear();
  sheet.getCharts().forEach((ch) => sheet.removeChart(ch));

  const currentYear = new Date().getFullYear();
  const yearsSet = new Set([String(currentYear)]);
  readTable(SHEETS.MOVIMIENTOS).forEach((m) => {
    const y = String(m.fecha || '').slice(0, 4);
    if (/^\d{4}$/.test(y)) yearsSet.add(y);
  });
  const yearsList = ['Todos', ...Array.from(yearsSet).sort().reverse()];

  sheet.getRange('A1').setValue('DASHBOARD DE GRÁFICAS — MALVA').setFontSize(14).setFontWeight('bold').setFontColor('#4D1D20');
  sheet.getRange('A2').setValue('Año a graficar:').setFontWeight('bold').setFontColor('#4D1D20');
  sheet.getRange('B2')
    .setValue(String(currentYear))
    .setBackground('#FFFDF9')
    .setFontWeight('bold')
    .setBorder(true, true, true, true, true, true)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(yearsList, true).build());

  // 1. Resumen Mensual (Ene - Dic según selector B2, o Todos los años agrupados)
  const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  sheet.getRange('A3').setValue('Resumen Mensual').setFontWeight('bold').setFontColor('#4D1D20');
  sheet.getRange('A4:F4').setValues([['Mes', 'Ventas', 'Gastos', 'Ganancia Neta', 'Muestras', 'Merma']]).setBackground('#4D1D20').setFontColor('#FFFDF9').setFontWeight('bold');
  for (let m = 1; m <= 12; m++) {
    const r = 4 + m;
    const mm = String(m).padStart(2, '0');
    const nextStart = m === 12 ? '($B$2+1)&"-01-01"' : `$B$2&"-${String(m + 1).padStart(2, '0')}-01"`;
    const curStart = `$B$2&"-${mm}-01"`;

    sheet.getRange(r, 1).setValue(monthNames[m - 1]);
    sheet.getRange(r, 2).setFormula(`=IF($B$2="Todos",SUMPRODUCT((IFERROR(MONTH(Movimientos!$B$2:$B),0)=${m})*(Movimientos!$C$2:$C="Venta")*IFERROR(VALUE(Movimientos!$F$2:$F),0)),SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Venta",Movimientos!$B$2:$B,">="&${curStart},Movimientos!$B$2:$B,"<"&${nextStart}))`);
    sheet.getRange(r, 3).setFormula(`=IF($B$2="Todos",SUMPRODUCT((IFERROR(MONTH(Movimientos!$B$2:$B),0)=${m})*(Movimientos!$C$2:$C="Gasto")*IFERROR(VALUE(Movimientos!$F$2:$F),0)),SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Gasto",Movimientos!$B$2:$B,">="&${curStart},Movimientos!$B$2:$B,"<"&${nextStart}))`);
    sheet.getRange(r, 4).setFormula(`=B${r}-C${r}`);
    sheet.getRange(r, 5).setFormula(`=IF($B$2="Todos",SUMPRODUCT((IFERROR(MONTH(Movimientos!$B$2:$B),0)=${m})*(Movimientos!$C$2:$C="Muestra")*IFERROR(VALUE(Movimientos!$F$2:$F),0)),SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Muestra",Movimientos!$B$2:$B,">="&${curStart},Movimientos!$B$2:$B,"<"&${nextStart}))`);
    sheet.getRange(r, 6).setFormula(`=IF($B$2="Todos",SUMPRODUCT((IFERROR(MONTH(Movimientos!$B$2:$B),0)=${m})*(Movimientos!$C$2:$C="Merma")*IFERROR(VALUE(Movimientos!$F$2:$F),0)),SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Merma",Movimientos!$B$2:$B,">="&${curStart},Movimientos!$B$2:$B,"<"&${nextStart}))`);
  }
  sheet.getRange('A17:F17').setBackground('#F3E6E3').setFontWeight('bold');
  sheet.getRange('A17').setValue('TOTAL');
  sheet.getRange('B17').setFormula('=SUM(B5:B16)');
  sheet.getRange('C17').setFormula('=SUM(C5:C16)');
  sheet.getRange('D17').setFormula('=SUM(D5:D16)');
  sheet.getRange('E17').setFormula('=SUM(E5:E16)');
  sheet.getRange('F17').setFormula('=SUM(F5:F16)');
  sheet.getRange('B5:F17').setNumberFormat('$#,##0.00');

  // 2. Resumen de Gastos Generales (Cols H:J)
  sheet.getRange('H3').setValue('1. RESUMEN DE GASTOS GENERALES').setFontWeight('bold').setFontColor('#4D1D20');
  sheet.getRange('H4:J4').setValues([['Categoría', 'Gasto Total', '% del Gasto']]).setBackground('#4D1D20').setFontColor('#FFFDF9').setFontWeight('bold');
  const catGastos = readCatalogos().categoriasGasto;
  const cats = catGastos.length ? catGastos : ['Insumos / Ingredientes', 'Empaque', 'Envíos / Entregas', 'Equipo / Utensilios', 'Marketing', 'Servicios', 'Otro gasto'];
  const catTotalRow = 5 + cats.length;
  cats.forEach((cat, idx) => {
    const r = 5 + idx;
    sheet.getRange(r, 8).setValue(cat);
    sheet.getRange(r, 9).setFormula(`=IF($B$2="Todos",SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Gasto",Movimientos!$E$2:$E,H${r}),SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Gasto",Movimientos!$E$2:$E,H${r},Movimientos!$B$2:$B,">="&$B$2&"-01-01",Movimientos!$B$2:$B,"<"&($B$2+1)&"-01-01"))`);
    sheet.getRange(r, 10).setFormula(`=IF($I$${catTotalRow}>0,I${r}/$I$${catTotalRow},0)`);
  });
  sheet.getRange(catTotalRow, 8, 1, 3).setBackground('#F3E6E3').setFontWeight('bold');
  sheet.getRange(catTotalRow, 8).setValue('TOTAL GENERAL');
  sheet.getRange(catTotalRow, 9).setFormula(`=SUM(I5:I${catTotalRow - 1})`);
  sheet.getRange(catTotalRow, 10).setFormula(`=SUM(J5:J${catTotalRow - 1})`);
  sheet.getRange(5, 9, cats.length + 1, 1).setNumberFormat('$#,##0.00');
  sheet.getRange(5, 10, cats.length + 1, 1).setNumberFormat('0.0%');

  // 3. Ventas y Gastos por Familiar (Cols L:N)
  sheet.getRange('L3').setValue('Resumen por Familiar').setFontWeight('bold').setFontColor('#4D1D20');
  sheet.getRange('L4:N4').setValues([['Familiar', 'Ventas', 'Gastos']]).setBackground('#4D1D20').setFontColor('#FFFDF9').setFontWeight('bold');
  const fams = readCatalogos().familiares;
  const famList = fams.length ? fams : ['Alexia', 'Juan', 'Erika', 'Daniel'];
  famList.forEach((f, idx) => {
    const r = 5 + idx;
    sheet.getRange(r, 12).setValue(f);
    sheet.getRange(r, 13).setFormula(`=IF($B$2="Todos",SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Venta",Movimientos!$I$2:$I,L${r}),SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Venta",Movimientos!$I$2:$I,L${r},Movimientos!$B$2:$B,">="&$B$2&"-01-01",Movimientos!$B$2:$B,"<"&($B$2+1)&"-01-01"))`);
    sheet.getRange(r, 14).setFormula(`=IF($B$2="Todos",SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Gasto",Movimientos!$I$2:$I,L${r}),SUMIFS(Movimientos!$F$2:$F,Movimientos!$C$2:$C,"Gasto",Movimientos!$I$2:$I,L${r},Movimientos!$B$2:$B,">="&$B$2&"-01-01",Movimientos!$B$2:$B,"<"&($B$2+1)&"-01-01"))`);
  });
  sheet.getRange(5, 13, famList.length, 2).setNumberFormat('$#,##0.00');

  // 4. Gastos Totales por Ticket (Cols P:T)
  sheet.getRange('P3').setValue('2. GASTOS TOTALES POR TICKET').setFontWeight('bold').setFontColor('#4D1D20');
  sheet.getRange('P4:T4').setValues([['No. Ticket', 'Tienda', 'Fecha', 'Artículos', 'Total Ticket']]).setBackground('#4D1D20').setFontColor('#FFFDF9').setFontWeight('bold');
  const ticketMap = {};
  readTable(SHEETS.MOVIMIENTOS).forEach((m) => {
    if (m.tipo === 'Gasto' && (m.no_ticket || m.tienda)) {
      const ticket = m.no_ticket || 'S/N';
      const tienda = m.tienda || 'Sin tienda';
      const key = `${ticket}__${tienda}__${m.fecha}`;
      if (!ticketMap[key]) {
        ticketMap[key] = { ticket, tienda, fecha: m.fecha, articulos: 0, total: 0 };
      }
      ticketMap[key].articulos += 1;
      ticketMap[key].total += Number(m.monto_total) || 0;
    }
  });
  const ticketRows = Object.values(ticketMap).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  if (ticketRows.length > 0) {
    const tVals = ticketRows.map((t) => [t.ticket, t.tienda, t.fecha, t.articulos, t.total]);
    sheet.getRange(5, 16, tVals.length, 5).setValues(tVals);
    sheet.getRange(5, 20, tVals.length, 1).setNumberFormat('$#,##0.00');
    const tTotalRow = 5 + tVals.length;
    sheet.getRange(tTotalRow, 16, 1, 5).setBackground('#F3E6E3').setFontWeight('bold');
    sheet.getRange(tTotalRow, 16).setValue('TOTAL TICKETS LISTADOS');
    sheet.getRange(tTotalRow, 19).setFormula(`=SUM(S5:S${tTotalRow - 1})`);
    sheet.getRange(tTotalRow, 20).setFormula(`=SUM(T5:T${tTotalRow - 1})`).setNumberFormat('$#,##0.00');
  } else {
    sheet.getRange('P5').setValue('Sin tickets registrados').setFontColor('#765E5A');
  }

  // Gráfica 1: Ventas vs Gastos Mensuales
  const chartMonthly = sheet
    .newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(sheet.getRange('A4:C16'))
    .setPosition(19, 1, 0, 0)
    .setOption('title', 'Ventas vs. Gastos Mensuales')
    .setOption('colors', ['#266941', '#A63434'])
    .setOption('width', 560)
    .setOption('height', 300)
    .build();
  sheet.insertChart(chartMonthly);

  // Gráfica 2: Gastos por Categoría
  const chartCat = sheet
    .newChart()
    .setChartType(Charts.ChartType.PIE)
    .addRange(sheet.getRange(4, 8, cats.length + 1, 2))
    .setPosition(19, 8, 0, 0)
    .setOption('title', 'Distribución de Gastos por Categoría')
    .setOption('width', 460)
    .setOption('height', 300)
    .build();
  sheet.insertChart(chartCat);

  // Gráfica 3: Por Familiar
  const chartFam = sheet
    .newChart()
    .setChartType(Charts.ChartType.BAR)
    .addRange(sheet.getRange(4, 12, famList.length + 1, 3))
    .setPosition(36, 1, 0, 0)
    .setOption('title', 'Ventas y Gastos por Familiar')
    .setOption('colors', ['#266941', '#A63434'])
    .setOption('width', 560)
    .setOption('height', 260)
    .build();
  sheet.insertChart(chartFam);

  // Gráfica 4: Muestras y Merma Mensual
  const chartMerma = sheet
    .newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(sheet.getRange('A4:A16'))
    .addRange(sheet.getRange('E4:F16'))
    .setPosition(36, 8, 0, 0)
    .setOption('title', 'Muestras y Merma Mensual')
    .setOption('colors', ['#B26A1D', '#7A4B3A'])
    .setOption('width', 460)
    .setOption('height', 260)
    .build();
  sheet.insertChart(chartMerma);

  sheet.autoResizeColumns(1, 20);
}

function buildRegistroRapidoSheet(ss) {
  let sheet = ss.getSheetByName(SHEETS.REGISTRO);
  if (!sheet) sheet = ss.insertSheet(SHEETS.REGISTRO);
  sheet.clear();

  const catSheet = ss.getSheetByName(SHEETS.CATALOGOS);
  const ingSheet = ss.getSheetByName(SHEETS.INGREDIENTES);

  sheet.getRange('B1').setValue('REGISTRO RÁPIDO DE MOVIMIENTOS — MALVA').setFontSize(14).setFontWeight('bold').setFontColor('#4D1D20');
  sheet.getRange('B2').setValue('Llena los campos y marca la casilla "Guardar Movimiento" en C20. El ID y las cuotas a meses se generan solos.').setFontStyle('italic').setFontColor('#765E5A');

  const fields = [
    ['Fecha', new Date()],
    ['Tipo', 'Venta'],
    ['Concepto', ''],
    ['Categoría', 'Venta de producto'],
    ['Monto total', 0],
    ['Método de pago', 'Efectivo'],
    ['Meses (1 = contado)', 1],
    ['Responsable', 'Alexia'],
    ['Estado', 'Pagado'],
    ['No. Ticket (opcional)', ''],
    ['Tienda / Proveedor (opcional)', ''],
    ['Ingrediente ID (opcional)', ''],
    ['Cantidad (opcional)', 0],
    ['Unidad (opcional)', 'g'],
    ['Notas (opcional)', ''],
  ];

  sheet.getRange(4, 2, fields.length, 2).setValues(fields);
  sheet.getRange(4, 2, fields.length, 1).setBackground('#4D1D20').setFontColor('#FFFDF9').setFontWeight('bold');
  sheet.getRange(4, 3, fields.length, 1).setBackground('#FFFDF9').setBorder(true, true, true, true, true, true);

  sheet.getRange('C4').setNumberFormat('yyyy-mm-dd');
  sheet.getRange('C8').setNumberFormat('$#,##0.00');
  sheet.getRange('C10').setNumberFormat('0');
  sheet.getRange('C16').setNumberFormat('#,##0.00');

  // Selects del formulario
  sheet.getRange('C5').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Venta', 'Gasto', 'Muestra', 'Merma'], true).build());
  sheet.getRange('C7').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(catSheet.getRange('A2:B50'), true).build());
  sheet.getRange('C9').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(catSheet.getRange('D2:D50'), true).build());
  sheet.getRange('C11').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(catSheet.getRange('C2:C50'), true).build());
  sheet.getRange('C12').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Pagado', 'Por reembolsar', 'Pendiente'], true).build());
  const movSheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
  sheet.getRange('C13').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(movSheet.getRange('L2:L1000'), true).setAllowInvalid(true).build());
  sheet.getRange('C14').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(movSheet.getRange('M2:M1000'), true).setAllowInvalid(true).build());
  sheet.getRange('C15').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(ingSheet.getRange('A2:A100'), true).build());
  sheet.getRange('C17').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['g', 'kg', 'oz', 'lb', 'ml', 'L', 'pza'], true).build());

  // Botón checkbox para guardar en fila 20
  sheet.getRange('B20').setValue('✅ Guardar Movimiento').setBackground('#266941').setFontColor('#FFFDF9').setFontWeight('bold');
  sheet.getRange('C20').insertCheckboxes().setValue(false).setBackground('#E7F3EC');

  sheet.setColumnWidth(2, 230);
  sheet.setColumnWidth(3, 280);
}

function submitRegistroRapido(ss, regSheet) {
  const vals = regSheet.getRange('C4:C18').getValues().map((r) => r[0]);
  const fechaRaw = vals[0];
  const tipo = String(vals[1] || 'Venta').trim();
  const concepto = String(vals[2] || '').trim();
  const categoria = String(vals[3] || '').trim();
  const monto = Number(vals[4]) || 0;
  const metodo = String(vals[5] || 'Efectivo').trim();
  const meses = Math.max(1, parseInt(vals[6], 10) || 1);
  const responsable = String(vals[7] || '').trim();
  const estado = String(vals[8] || 'Pagado').trim();
  const noTicket = String(vals[9] || '').trim();
  const tienda = String(vals[10] || '').trim();
  const ingId = String(vals[11] || '').trim();
  let cantidad = Number(vals[12]) || 0;
  let unidad = String(vals[13] || '').trim();
  const notas = String(vals[14] || '').trim();

  if (!fechaRaw || !concepto || monto <= 0) {
    ss.toast('Completa Fecha, Concepto y un Monto mayor a 0.', 'Faltan datos');
    return;
  }

  if (unidad === 'kg') {
    cantidad = Number((cantidad * 1000).toFixed(4));
    unidad = 'g';
  } else if (unidad === 'lb') {
    cantidad = Number((cantidad * 453.592).toFixed(4));
    unidad = 'g';
  } else if (unidad === 'oz') {
    cantidad = Number((cantidad * 28.3495).toFixed(4));
    unidad = 'g';
  } else if (unidad === 'L') {
    cantidad = Number((cantidad * 1000).toFixed(4));
    unidad = 'ml';
  }

  const fechaObj = fechaRaw instanceof Date ? fechaRaw : new Date(fechaRaw);
  const fechaISO = Utilities.formatDate(fechaObj, Session.getScriptTimeZone(), 'yyyy-MM-dd');

  const movSheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
  ensureMovimientosExtraColumns(movSheet);
  const movId = nextSeqId(movSheet, 'MOV');
  movSheet.appendRow([
    movId,
    fechaISO,
    tipo,
    concepto,
    categoria,
    monto,
    metodo,
    meses,
    responsable,
    estado,
    notas,
    noTicket,
    tienda,
    ingId,
    cantidad,
    unidad,
  ]);

  if (meses > 1 && (tipo === 'Venta' || tipo === 'Gasto')) {
    const cuotasSheet = ss.getSheetByName(SHEETS.PAGOS_MESES);
    const cuotaBase = Math.floor((monto / meses) * 100) / 100;
    const resto = Number((monto - cuotaBase * meses).toFixed(2));
    for (let i = 0; i < meses; i++) {
      const d = new Date(fechaObj.getFullYear(), fechaObj.getMonth() + i, Math.min(fechaObj.getDate(), 28));
      const fCobro = Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      const mCuota = i === 0 ? Number((cuotaBase + resto).toFixed(2)) : cuotaBase;
      cuotasSheet.appendRow([
        nextSeqId(cuotasSheet, 'CUO'),
        movId,
        tipo,
        concepto,
        responsable,
        `${i + 1} de ${meses}`,
        fCobro,
        mCuota,
        i === 0 && estado === 'Pagado',
      ]);
    }
  }

  // Limpiar campos variables conservando fecha y responsable
  regSheet.getRange('C6').setValue('');
  regSheet.getRange('C8').setValue(0);
  regSheet.getRange('C10').setValue(1);
  regSheet.getRange('C13:C16').setValues([[''], [''], [''], [0]]);
  regSheet.getRange('C18').setValue('');
  ss.toast(`Movimiento "${concepto}" guardado con ID ${movId}.`, 'MALVA');
}

function ensureRecetasSheet(ss) {
  return ensureSheet(ss, SHEETS.RECETAS, [
    'id_receta',
    'id_producto',
    'id_ingrediente',
    'cantidad_receta',
  ]);
}

function ensureEntregasSheet(ss) {
  return ensureSheet(ss, SHEETS.ENTREGAS, [
    'id_entrega',
    'no_ticket',
    'fecha',
    'hora',
    'responsable',
    'direccion_origen',
    'coords_origen',
    'direccion_destino',
    'coords_destino',
    'distancia_km',
    'ida_y_vuelta',
    'precio_gasolina_l',
    'rendimiento_km_l',
    'costo_envio',
    'total_pedido',
    'productos_resumen',
    'notas',
  ]);
}

function ensurePedidosSheet(ss) {
  return ensureSheet(ss, SHEETS.PEDIDOS, [
    'id',
    'fecha_pedido',
    'fecha_entrega',
    'hora_entrega',
    'cliente',
    'telefono',
    'direccion',
    'lat',
    'lng',
    'items_json',
    'envio_monto',
    'total',
    'anticipo',
    'estado',
    'notas',
    'responsable',
    'no_ticket',
  ]);
}

function ensureClientesSheet(ss) {
  const sheet = ensureSheet(ss, SHEETS.CLIENTES, [
    'id',
    'nombre',
    'tipo',
    'telefono',
    'direccion',
    'lat',
    'lng',
    'notas',
    'alias',
  ]);
  if (sheet.getLastColumn() < 9) {
    const r = sheet.getRange(1, 9, 1, 1);
    r.setValue('alias');
    r.setBackground('#4D1D20');
    r.setFontColor('#FFFDF9');
    r.setFontWeight('bold');
  }
  return sheet;
}

function ensurePushSubsSheet(ss) {
  return ensureSheet(ss, SHEETS.PUSH_SUBS, [
    'id',
    'usuario',
    'endpoint',
    'p256dh',
    'auth',
    'fecha',
  ]);
}

function ensureCortesSheet(ss) {
  return ensureSheet(ss, SHEETS.CORTES, [
    'id',
    'fecha',
    'responsable',
    'snapshot_json',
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
    'es_subreceta',
    'rendimiento_cantidad',
    'rendimiento_unidad',
    'stock_actual',
    'stock_minimo',
  ]);
  if (prodSheet.getLastColumn() < 10) {
    const extra = ['es_subreceta', 'rendimiento_cantidad', 'rendimiento_unidad'];
    const r = prodSheet.getRange(1, 8, 1, extra.length);
    r.setValues([extra]);
    r.setBackground('#4D1D20');
    r.setFontColor('#FFFDF9');
    r.setFontWeight('bold');
  }
  if (prodSheet.getLastColumn() < 12) {
    const stockCols = ['stock_actual', 'stock_minimo'];
    const r2 = prodSheet.getRange(1, 11, 1, stockCols.length);
    r2.setValues([stockCols]);
    r2.setBackground('#4D1D20');
    r2.setFontColor('#FFFDF9');
    r2.setFontWeight('bold');
  }

  if (prodSheet.getLastRow() <= 1) {
    const defaultProds = [
      ['PROD-1', 'Pay de jamaica individual', 0, 0, 0, 0, '', false, 1, 'pza'],
      ['PROD-2', 'Pay de jamaica grande', 0, 0, 0, 0, '', false, 1, 'pza'],
      ['PROD-3', 'Pastel de zanahoria grande', 0, 0, 0, 0, '', false, 1, 'pza'],
      ['PROD-4', 'Pastel de zanahoria individual', 0, 0, 0, 0, '', false, 1, 'pza'],
    ];
    prodSheet.getRange(2, 1, defaultProds.length, 10).setValues(defaultProds);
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
      ensureEntregasSheet(ss);
      ensurePedidosSheet(ss);
      ensureClientesSheet(ss);
      ensureCortesSheet(ss);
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
        entregas: readTable(SHEETS.ENTREGAS),
        pedidos: readTable(SHEETS.PEDIDOS),
        clientes: readTable(SHEETS.CLIENTES),
        cortes: readTable(SHEETS.CORTES),
        catalogos: readCatalogos(),
      });
    }
    return jsonResponse({ ok: false, error: 'Acción GET no soportada' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let acquired = false;
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (!isAuthorized(body.pin)) {
      return jsonResponse({ ok: false, authError: true, error: 'PIN incorrecto o no autorizado' });
    }

    acquired = lock.tryLock(15000);
    if (!acquired) {
      return jsonResponse({ ok: false, error: 'Servidor ocupado. Intenta de nuevo en unos segundos.' });
    }

    // Anti-duplicados por clientTxId con CacheService (10 minutos)
    const cache = CacheService.getScriptCache();
    const txId = body.clientTxId ? String(body.clientTxId).trim() : '';
    if (txId && cache.get(`tx_${txId}`)) {
      return jsonResponse({ ok: true, duplicate: true, clientTxId: txId });
    }
    const markTxDone = (id) => {
      if (id) cache.put(`tx_${id}`, '1', 600);
    };

    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // Procesamiento en lote desde la cola de guardado offline/optimista
    if (body.action === 'importBatch') {
      const items = Array.isArray(body.items) ? body.items : [];
      const movSheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
      ensureMovimientosExtraColumns(movSheet);
      const cuotasSheet = ss.getSheetByName(SHEETS.PAGOS_MESES);
      const bulkMovRows = [];
      const bulkCuotaRows = [];
      const results = [];

      items.forEach((entry) => {
        const entryTx = entry && entry.clientTxId ? String(entry.clientTxId).trim() : '';
        if (entryTx && cache.get(`tx_${entryTx}`)) {
          results.push({ clientTxId: entryTx, ok: true, duplicate: true });
          return;
        }
        const p = (entry && entry.payload) || {};
        if (p.action === 'addMovimiento' && p.movimiento) {
          const m = p.movimiento;
          const id = m.id || nextSeqId(movSheet, 'MOV');
          bulkMovRows.push([
            id,
            m.fecha,
            m.tipo,
            m.concepto,
            m.categoria,
            m.monto_total,
            m.metodo_pago,
            m.meses,
            m.responsable,
            m.estado,
            m.notas || '',
            m.no_ticket || '',
            m.tienda || '',
            m.ingrediente_id || '',
            m.cantidad || '',
            m.unidad || '',
            m.foto_ticket || '',
          ]);
          if (Array.isArray(p.cuotas)) {
            p.cuotas.forEach((c) => {
              bulkCuotaRows.push([
                c.id_cuota,
                id,
                c.tipo,
                c.concepto,
                c.responsable,
                c.numero_cuota,
                c.fecha_cobro,
                c.monto_cuota,
                c.pagada ? 'Sí' : 'No',
              ]);
            });
          }
          markTxDone(entryTx);
          results.push({ clientTxId: entryTx, ok: true, id: id });
        } else if (p.action === 'addMovimientosBatch' && Array.isArray(p.movimientos)) {
          p.movimientos.forEach((m) => {
            bulkMovRows.push([
              m.id,
              m.fecha,
              m.tipo,
              m.concepto,
              m.categoria,
              m.monto_total,
              m.metodo_pago,
              m.meses,
              m.responsable,
              m.estado,
              m.notas || '',
              m.no_ticket || '',
              m.tienda || '',
              m.ingrediente_id || '',
              m.cantidad || '',
              m.unidad || '',
              m.foto_ticket || '',
            ]);
          });
          if (Array.isArray(p.cuotas)) {
            p.cuotas.forEach((c) => {
              bulkCuotaRows.push([
                c.id_cuota,
                c.id_movimiento,
                c.tipo,
                c.concepto,
                c.responsable,
                c.numero_cuota,
                c.fecha_cobro,
                c.monto_cuota,
                c.pagada ? 'Sí' : 'No',
              ]);
            });
          }
          markTxDone(entryTx);
          results.push({ clientTxId: entryTx, ok: true });
        } else if (p.action === 'addPedido' && p.pedido) {
          const ped = p.pedido;
          const pedSheet = ensurePedidosSheet(ss);
          const id = ped.id || nextSeqId(pedSheet, 'PED');
          pedSheet.appendRow([
            id,
            ped.fecha_pedido || '',
            ped.fecha_entrega || '',
            ped.hora_entrega || '',
            ped.cliente || '',
            ped.telefono || '',
            ped.direccion || '',
            ped.lat || '',
            ped.lng || '',
            ped.items_json || '[]',
            Number(ped.envio_monto || 0),
            Number(ped.total || 0),
            Number(ped.anticipo || 0),
            ped.estado || 'Pendiente',
            ped.notas || '',
            ped.responsable || '',
            ped.no_ticket || '',
          ]);
          markTxDone(entryTx);
          results.push({ clientTxId: entryTx, ok: true, id: id });
        } else if (p.action === 'addCliente' && p.cliente) {
          const c = p.cliente;
          const cliSheet = ensureClientesSheet(ss);
          const id = c.id || nextSeqId(cliSheet, 'CLI');
          cliSheet.appendRow([
            id,
            c.nombre || '',
            c.tipo || 'Cliente',
            c.telefono || '',
            c.direccion || '',
            c.lat || '',
            c.lng || '',
            c.notas || '',
            c.alias || '',
          ]);
          markTxDone(entryTx);
          results.push({ clientTxId: entryTx, ok: true, id: id });
        } else {
          markTxDone(entryTx);
          results.push({ clientTxId: entryTx, ok: true });
        }
      });

      // Escritura masiva (setValues) en una sola llamada por hoja
      if (bulkMovRows.length > 0) {
        const startRow = movSheet.getLastRow() + 1;
        movSheet.getRange(startRow, 1, bulkMovRows.length, bulkMovRows[0].length).setValues(bulkMovRows);
      }
      if (bulkCuotaRows.length > 0 && cuotasSheet) {
        const startRowC = cuotasSheet.getLastRow() + 1;
        cuotasSheet.getRange(startRowC, 1, bulkCuotaRows.length, bulkCuotaRows[0].length).setValues(bulkCuotaRows);
      }

      markTxDone(txId);
      return jsonResponse({ ok: true, results: results });
    }

    // Edición en lote con validación estricta de existencia de ID (nunca crea un registro nuevo)
    if (body.action === 'batchEdit') {
      const edits = Array.isArray(body.edits) ? body.edits : [];
      const movSheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
      ensureMovimientosExtraColumns(movSheet);
      const data = movSheet.getDataRange().getValues();
      const rowById = {};
      for (let i = 1; i < data.length; i++) {
        const rowId = String(data[i][0] || '').trim();
        if (rowId) rowById[rowId] = i;
      }
      let updated = 0;
      edits.forEach((ed) => {
        if (!ed || !ed.id || !ed.data) return;
        const idx = rowById[String(ed.id).trim()];
        if (idx === undefined) return; // Nunca crear registro nuevo en una edición
        const m = ed.data;
        movSheet.getRange(idx + 1, 1, 1, 17).setValues([
          [
            data[idx][0],
            m.fecha !== undefined ? m.fecha : data[idx][1],
            m.tipo !== undefined ? m.tipo : data[idx][2],
            m.concepto !== undefined ? m.concepto : data[idx][3],
            m.categoria !== undefined ? m.categoria : data[idx][4],
            m.monto_total !== undefined ? m.monto_total : data[idx][5],
            m.metodo_pago !== undefined ? m.metodo_pago : data[idx][6],
            m.meses !== undefined ? m.meses : data[idx][7],
            m.responsable !== undefined ? m.responsable : data[idx][8],
            m.estado !== undefined ? m.estado : data[idx][9],
            m.notas !== undefined ? m.notas : data[idx][10],
            m.no_ticket !== undefined ? m.no_ticket : data[idx][11],
            m.tienda !== undefined ? m.tienda : data[idx][12],
            m.ingrediente_id !== undefined ? m.ingrediente_id : data[idx][13],
            m.cantidad !== undefined ? m.cantidad : data[idx][14],
            m.unidad !== undefined ? m.unidad : data[idx][15],
            m.foto_ticket !== undefined ? m.foto_ticket : data[idx][16],
          ],
        ]);
        updated += 1;
      });
      markTxDone(txId);
      return jsonResponse({ ok: true, updated: updated });
    }

    if (body.action === 'uploadTicketPhotos') {
      const folder = getOrCreateTicketsMonthFolder(body.fecha);
      const ticketId = String(body.ticketId || 'TK').trim();
      const photos = Array.isArray(body.photos) ? body.photos : [];
      const urls = [];
      photos.forEach((p, idx) => {
        if (!p || !p.base64) return;
        const fileName = `${ticketId}_${idx + 1}.jpg`;
        const bytes = Utilities.base64Decode(p.base64);
        const blob = Utilities.newBlob(bytes, p.mimeType || 'image/jpeg', fileName);
        const file = folder.createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        urls.push(file.getUrl());
      });
      limpiarTicketsAntiguos();
      return jsonResponse({ ok: true, urls });
    }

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
        mov.foto_ticket || '',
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
      if (body.entrega) {
        const e = body.entrega;
        const entSheet = ensureEntregasSheet(ss);
        entSheet.appendRow([
          e.id_entrega || nextSeqId(entSheet, 'ENT'),
          e.no_ticket || '',
          e.fecha || '',
          e.hora || '',
          e.responsable || '',
          e.direccion_origen || '',
          e.coords_origen || '',
          e.direccion_destino || '',
          e.coords_destino || '',
          e.distancia_km || 0,
          e.ida_y_vuelta || 'Sí',
          e.precio_gasolina_l || 0,
          e.rendimiento_km_l || 0,
          e.costo_envio || 0,
          e.total_pedido || 0,
          e.productos_resumen || '',
          e.notas || '',
        ]);
      }
      return jsonResponse({ ok: true });
    }

    if (body.action === 'addMovimientosBatch') {
      const movSheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
      ensureMovimientosExtraColumns(movSheet);
      const movs = Array.isArray(body.movimientos) ? body.movimientos : [];
      movs.forEach((mov) => {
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
      });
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
      if (body.entrega) {
        const e = body.entrega;
        const entSheet = ensureEntregasSheet(ss);
        entSheet.appendRow([
          e.id_entrega || nextSeqId(entSheet, 'ENT'),
          e.no_ticket || '',
          e.fecha || '',
          e.hora || '',
          e.responsable || '',
          e.direccion_origen || '',
          e.coords_origen || '',
          e.direccion_destino || '',
          e.coords_destino || '',
          e.distancia_km || 0,
          e.ida_y_vuelta || 'Sí',
          e.precio_gasolina_l || 0,
          e.rendimiento_km_l || 0,
          e.costo_envio || 0,
          e.total_pedido || 0,
          e.productos_resumen || '',
          e.notas || '',
        ]);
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

    if (body.action === 'updateMovimiento') {
      const mov = body.movimiento;
      const sheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
      ensureMovimientosExtraColumns(sheet);
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(mov.id)) {
          sheet.getRange(i + 1, 1, 1, 17).setValues([
            [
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
              mov.foto_ticket || '',
            ],
          ]);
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

    if (body.action === 'deleteTicket') {
      const ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
      const movSheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
      const cuotasSheet = ss.getSheetByName(SHEETS.PAGOS_MESES);
      ids.forEach((id) => {
        deleteRowsByColumn(movSheet, 0, id);
        deleteRowsByColumn(cuotasSheet, 1, id);
      });
      if (body.no_ticket) {
        deleteRowsByColumn(ss.getSheetByName(SHEETS.ENTREGAS), 1, body.no_ticket);
      }
      return jsonResponse({ ok: true });
    }

    if (body.action === 'updateTicket') {
      const movSheet = ss.getSheetByName(SHEETS.MOVIMIENTOS);
      ensureMovimientosExtraColumns(movSheet);
      const cuotasSheet = ss.getSheetByName(SHEETS.PAGOS_MESES);
      const deletedIds = Array.isArray(body.deletedIds) ? body.deletedIds.map(String) : [];
      deletedIds.forEach((id) => {
        deleteRowsByColumn(movSheet, 0, id);
        deleteRowsByColumn(cuotasSheet, 1, id);
      });

      const updatedMovs = Array.isArray(body.updatedMovs) ? body.updatedMovs : [];
      if (updatedMovs.length > 0) {
        const data = movSheet.getDataRange().getValues();
        const rowById = {};
        for (let i = 1; i < data.length; i++) {
          rowById[String(data[i][0])] = i + 1;
        }
        updatedMovs.forEach((mov) => {
          const rowNum = rowById[String(mov.id)];
          if (rowNum) {
            movSheet.getRange(rowNum, 1, 1, 17).setValues([
              [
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
                mov.foto_ticket || '',
              ],
            ]);
          }
        });
      }

      const addedMovs = Array.isArray(body.addedMovs) ? body.addedMovs : [];
      addedMovs.forEach((mov) => {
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
      });

      if (body.oldTicket && body.newTicket && body.oldTicket !== body.newTicket) {
        const entSheet = ss.getSheetByName(SHEETS.ENTREGAS);
        if (entSheet && entSheet.getLastRow() > 1) {
          const eData = entSheet.getDataRange().getValues();
          for (let i = 1; i < eData.length; i++) {
            if (String(eData[i][1]) === String(body.oldTicket)) {
              entSheet.getRange(i + 1, 2).setValue(body.newTicket);
            }
          }
        }
      }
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
        Boolean(p.es_subreceta),
        p.rendimiento_cantidad || 1,
        p.rendimiento_unidad || 'pza',
      ]);
      buildCosteoSheet(ss);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'updateProducto') {
      const p = body.producto;
      const prodSheet = ensureProductosSheet(ss);
      const data = prodSheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(p.id)) {
          prodSheet.getRange(i + 1, 1, 1, 10).setValues([
            [
              p.id,
              p.nombre,
              p.precio_cliente_individual || 0,
              p.precio_cliente_mayoreo || 0,
              p.precio_empresa_individual || 0,
              p.precio_empresa_mayoreo || 0,
              p.notas || '',
              Boolean(p.es_subreceta),
              p.rendimiento_cantidad || 1,
              p.rendimiento_unidad || 'pza',
            ],
          ]);
          break;
        }
      }
      buildCosteoSheet(ss);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'deleteProducto') {
      deleteRowsByColumn(ensureProductosSheet(ss), 0, body.id);
      buildCosteoSheet(ss);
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
      const ingSheet = ensureIngredientesSheet(ss);
      ingSheet.appendRow([
        ing.id,
        ing.nombre,
        ing.categoria || 'Ingredientes',
        ing.unidad_base || 'g',
        ing.costo_unitario_manual || 0,
      ]);
      applyIngredientesFormulas(ingSheet);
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
      buildCosteoSheet(ss);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'updateIngredienteStock' || body.action === 'updateStock') {
      const updates = Array.isArray(body.updates) ? body.updates : [body];
      const ingUpdates = updates.filter((u) => !String(u.id || '').startsWith('PROD'));
      const prodUpdates = updates.filter((u) => String(u.id || '').startsWith('PROD'));

      const applyStockToSheet = (sheet, startCol, list) => {
        if (!list.length) return;
        const data = sheet.getDataRange().getValues();
        list.forEach((u) => {
          for (let i = 1; i < data.length; i++) {
            if (String(data[i][0]) === String(u.id)) {
              const curStock = Number(data[i][startCol - 1] || 0);
              const curMin = Number(data[i][startCol] || 0);
              const nextStock =
                u.stock_actual !== undefined
                  ? Math.max(0, Number(u.stock_actual) || 0)
                  : Math.max(0, curStock + (Number(u.delta) || 0));
              const nextMin =
                u.stock_minimo !== undefined ? Math.max(0, Number(u.stock_minimo) || 0) : curMin;
              sheet.getRange(i + 1, startCol, 1, 2).setValues([[nextStock, nextMin]]);
              data[i][startCol - 1] = nextStock;
              data[i][startCol] = nextMin;
              break;
            }
          }
        });
      };

      applyStockToSheet(ensureIngredientesSheet(ss), 9, ingUpdates);
      applyStockToSheet(ensureProductosSheet(ss), 11, prodUpdates);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'addPedido') {
      const p = body.pedido || {};
      const sheet = ensurePedidosSheet(ss);
      const id = p.id || nextSeqId(sheet, 'PED');
      sheet.appendRow([
        id,
        p.fecha_pedido || '',
        p.fecha_entrega || '',
        p.hora_entrega || '',
        p.cliente || '',
        p.telefono || '',
        p.direccion || '',
        p.lat || '',
        p.lng || '',
        p.items_json || '[]',
        Number(p.envio_monto || 0),
        Number(p.total || 0),
        Number(p.anticipo || 0),
        p.estado || 'Pendiente',
        p.notas || '',
        p.responsable || '',
        p.no_ticket || '',
      ]);
      return jsonResponse({ ok: true, id: id });
    }

    if (body.action === 'updatePedido') {
      const p = body.pedido || {};
      const sheet = ensurePedidosSheet(ss);
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(p.id)) {
          sheet.getRange(i + 1, 1, 1, 17).setValues([
            [
              p.id,
              p.fecha_pedido !== undefined ? p.fecha_pedido : data[i][1],
              p.fecha_entrega !== undefined ? p.fecha_entrega : data[i][2],
              p.hora_entrega !== undefined ? p.hora_entrega : data[i][3],
              p.cliente !== undefined ? p.cliente : data[i][4],
              p.telefono !== undefined ? p.telefono : data[i][5],
              p.direccion !== undefined ? p.direccion : data[i][6],
              p.lat !== undefined ? p.lat : data[i][7],
              p.lng !== undefined ? p.lng : data[i][8],
              p.items_json !== undefined ? p.items_json : data[i][9],
              p.envio_monto !== undefined ? Number(p.envio_monto || 0) : data[i][10],
              p.total !== undefined ? Number(p.total || 0) : data[i][11],
              p.anticipo !== undefined ? Number(p.anticipo || 0) : data[i][12],
              p.estado !== undefined ? p.estado : data[i][13],
              p.notas !== undefined ? p.notas : data[i][14],
              p.responsable !== undefined ? p.responsable : data[i][15],
              p.no_ticket !== undefined ? p.no_ticket : data[i][16],
            ],
          ]);
          break;
        }
      }
      return jsonResponse({ ok: true });
    }

    if (body.action === 'deletePedido') {
      deleteRowsByColumn(ensurePedidosSheet(ss), 0, body.id);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'addCliente') {
      const c = body.cliente || {};
      const sheet = ensureClientesSheet(ss);
      const id = c.id || nextSeqId(sheet, 'CLI');
      sheet.appendRow([
        id,
        c.nombre || '',
        c.tipo || 'Cliente',
        c.telefono || '',
        c.direccion || '',
        c.lat || '',
        c.lng || '',
        c.notas || '',
        c.alias || '',
      ]);
      return jsonResponse({ ok: true, id: id });
    }

    if (body.action === 'updateCliente') {
      const c = body.cliente || {};
      const sheet = ensureClientesSheet(ss);
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(c.id)) {
          sheet.getRange(i + 1, 1, 1, 9).setValues([
            [
              c.id,
              c.nombre !== undefined ? c.nombre : data[i][1],
              c.tipo !== undefined ? c.tipo : data[i][2],
              c.telefono !== undefined ? c.telefono : data[i][3],
              c.direccion !== undefined ? c.direccion : data[i][4],
              c.lat !== undefined ? c.lat : data[i][5],
              c.lng !== undefined ? c.lng : data[i][6],
              c.notas !== undefined ? c.notas : data[i][7],
              c.alias !== undefined ? c.alias : data[i][8] || '',
            ],
          ]);
          break;
        }
      }
      return jsonResponse({ ok: true });
    }

    if (body.action === 'deleteCliente') {
      deleteRowsByColumn(ensureClientesSheet(ss), 0, body.id);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'savePushSub') {
      const sub = body.subscription || {};
      const sheet = ensurePushSubsSheet(ss);
      if (!sub.endpoint) return jsonResponse({ ok: false, error: 'Endpoint vacío' });
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][2]) === String(sub.endpoint)) {
          sheet.getRange(i + 1, 2, 1, 5).setValues([
            [sub.usuario || 'Familia', sub.endpoint, sub.p256dh || '', sub.auth || '', sub.fecha || ''],
          ]);
          return jsonResponse({ ok: true, updated: true });
        }
      }
      const id = nextSeqId(sheet, 'SUB');
      sheet.appendRow([
        id,
        sub.usuario || 'Familia',
        sub.endpoint,
        sub.p256dh || '',
        sub.auth || '',
        sub.fecha || '',
      ]);
      return jsonResponse({ ok: true, id: id });
    }

    if (body.action === 'deletePushSub') {
      deleteRowsByColumn(ensurePushSubsSheet(ss), 2, body.endpoint);
      return jsonResponse({ ok: true });
    }

    if (body.action === 'getPushSubs') {
      ensurePushSubsSheet(ss);
      return jsonResponse({ ok: true, subscriptions: readTable(SHEETS.PUSH_SUBS) });
    }

    if (body.action === 'saveCorteInventario') {
      const c = body.corte || {};
      const sheet = ensureCortesSheet(ss);
      const id = c.id || nextSeqId(sheet, 'CORTE');
      sheet.appendRow([
        id,
        c.fecha || '',
        c.responsable || '',
        c.snapshot_json || '[]',
      ]);
      markTxDone(txId);
      return jsonResponse({ ok: true, id: id });
    }

    if (body.action === 'deleteCorteInventario') {
      deleteRowsByColumn(ensureCortesSheet(ss), 0, body.id);
      markTxDone(txId);
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ ok: false, error: 'Acción POST no soportada' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  } finally {
    if (acquired) lock.releaseLock();
  }
}

function readTable(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastCol < 1) return [];
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const requiresId = String(headers[0] || '').trim().indexOf('id') === 0;
  const tz = Session.getScriptTimeZone();

  // Lectura por bloques (deteniéndose tras 10 filas vacías consecutivas)
  const chunkSize = 200;
  const rows = [];
  let emptyStreak = 0;

  for (let start = 2; start <= lastRow; start += chunkSize) {
    const numRows = Math.min(chunkSize, lastRow - start + 1);
    const values = sheet.getRange(start, 1, numRows, lastCol).getValues();
    let stopEarly = false;

    for (let i = 0; i < values.length; i++) {
      const row = values[i];
      const isEmpty = requiresId
        ? String(row[0] || '').trim() === ''
        : row.every((c) => String(c || '').trim() === '');

      if (isEmpty) {
        emptyStreak += 1;
        if (emptyStreak >= 10) {
          stopEarly = true;
          break;
        }
        continue;
      }
      emptyStreak = 0;
      const obj = {};
      headers.forEach((h, idx) => {
        let val = row[idx];
        if (val instanceof Date) {
          val = Utilities.formatDate(val, tz, 'yyyy-MM-dd');
        }
        obj[h] = val;
      });
      rows.push(obj);
    }
    if (stopEarly) break;
  }

  return rows;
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
