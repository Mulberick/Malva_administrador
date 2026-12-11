# MALVA — Control de Pérdidas, Ganancias e Inventario

Aplicación web para administrar las finanzas, recetas, inventario, pedidos y entregas de **MALVA**, conectada a **Google Sheets** y **Google Drive** mediante Google Apps Script (y con soporte de **Modo Local** en el navegador).

Diseñada con botones táctiles claros, texto legible y navegación pensada para que cualquier integrante de la familia —incluidas personas mayores— pueda usarla con facilidad desde celular, tablet o computadora.

---

## Qué incluye este proyecto

- **Frontend estático** ([index.html](index.html), [styles.css](styles.css), [app.js](app.js)) sin dependencias de compilación.
- **Backend en Google Apps Script** ([google-apps-script/Code.gs](google-apps-script/Code.gs)) que crea y administra automáticamente las hojas en Google Sheets (`Movimientos`, `Pagos_Meses`, `Catalogos`, `Productos`, `Ingredientes`, `Recetas`, `Costeo_Productos`, `Graficas`, `Registro_Rapido`, `Entregas`, `Pedidos`, `Clientes`).
- **Almacenamiento de tickets en Google Drive**: guarda fotos comprimidas de los tickets de compra organizadas por año y mes, con limpieza automática de archivos de más de 1 año.
- **Lectura OCR de tickets**: reconocimiento de texto en el navegador (`tesseract.js`) para detectar tienda, ingredientes conocidos y precios desde las fotos del ticket.
- **Mapa interactivo de rutas** (Leaflet + OpenStreetMap + OSRM) para calcular distancia real por calle y costo de gasolina en entregas.

---

## Apartados de la aplicación

1. **➕ Registrar**
   - **Venta**: captura rápida desde el catálogo de productos (tarifas Individual/Mayoreo para Cliente o Empresa), modo **Pedido grande / con entrega** con cálculo de ruta y gasolina en mapa, y opción de ticket de venta.
   - **Gasto**: registro simple o **Ticket con varios artículos**, toma directa de foto con cámara o galería, lectura OCR opcional, y suma automática al inventario cuando se compra un ingrediente, empaque o producto.
   - **Muestra / Merma**: registro de producto regalado como muestra (asociado a tienda/restaurante) o merma calculada automáticamente con el costo de su receta.
   - **Pagos a meses**: calendario automático de cuotas mensuales para compras o ventas a plazos.

2. **📦 Pedidos**
   - Agenda de pedidos pendientes por entregar con fecha, hora, cliente, dirección, productos, **Total / Anticipo / Falta por cobrar**.
   - Cálculo de envío desde el mapa (guardando el destino en el cliente) o cálculo rápido automático por GPS al elegir un cliente guardado.
   - Botón **✅ Entregado y cobrado** para convertir el pedido en venta registrada y **💬 WhatsApp** para enviar la confirmación al cliente.

3. **🧂 Inventario**
   - Control ágil de existencias para **Productos disponibles** e **Ingredientes y empaques** con botones grandes `－` / `＋` o captura directa.
   - Semáforo de estado (`✅ Bien`, `⚠️ Poco`, `🔴 Agotado`) y filtro **⚠️ Solo por acabarse**.

4. **🍰 Productos**
   - Catálogo con precios por tipo de cliente/tarifa, calculadora de recetas (incluyendo **subrecetas** como betún o mermelada), costo de producción y margen de ganancia.

5. **📋 Historial**
   - Resumen superior de **💰 Cuentas por cobrar y reembolsos** con botones rápidos para liquidar.
   - Vista **Por movimiento** (con filtros por tipo, responsable, estado y búsqueda) y vista **Por ticket** (diseño tipo recibo con fotos adjuntas, edición completa, eliminación y envío por **💬 WhatsApp**).

6. **💳 A Meses**
   - Seguimiento de cuotas mensuales pendientes y pagadas, con proyección mensual.

7. **👥 Clientes**
   - Directorio de clientes y puntos de muestra (tiendas, cafeterías, restaurantes) con teléfono, notas y ubicación exacta en mapa lista para usar en entregas.

8. **📊 Resumen**
   - Gráficas de ventas vs. gastos por año/mes, distribución de gastos por categoría y por tienda, ventas por producto (cantidad o ganancia) y desglose de muestras/mermas.
