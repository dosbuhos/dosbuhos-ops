# Timbre

Facturas y reembolsos. Alguien toma la foto de un ticket; Timbre lo lee, abre el portal del comercio, pide la factura (CFDI) y guarda
el XML y el PDF con un folio (`T-0001`) y una categoría. Lo que no puede, lo pasa a una persona.

## Pestañas
- **Tickets**: compras físicas. En rojo, arriba, lo que necesita a una persona.
- **En línea**: vuelos y compras por internet. Las filas `estado='nuevo', canal='linea'` que deja la revisión semanal del correo arrancan solas
  (`origen_ref = 'gmail:<id>'` evita repetirlas).
- **Reembolsos**: recibos de Estados Unidos (no llevan factura) y cualquier compra que alguien pagó de su bolsa. Se agrupan por persona;
  contabilidad registra la transferencia, el cheque o el efectivo, con fecha y referencia.
- **Gastos**: por mes y categoría, con CSV para Excel. De ahí sale **Revisar una tarjeta** (solo administradores): se sube el estado de cuenta en PDF
  o CSV, Claude lista las compras y cada una se busca en Timbre, en el correo de facturación y en la base de CFDI de Requisa. Lo que no tiene
  factura pasa a pendientes con un botón. El archivo se borra al leerlo; de la tarjeta solo quedan los últimos 4 dígitos.

## Cómo corre
`src/flujo.js` (Workflow, uno por ticket): leer → buscar el portal → intentar → esperar 20 min, 5 h, 20 h → una persona.
`src/robot.js` abre el portal en Browser Run y Claude elige cada paso. **Ante un CAPTCHA, un inicio de sesión o un pago se detiene**; no trata de
pasarlos ni se disfraza. Los portales que siempre lo piden (`CONOCIDOS` con `captcha: true`) van directo a una persona.

Cada 30 minutos `src/correo.js` ve los XML y zip que llegan a facturacion@dosbuhos.com (por `FacturasCorreo` de `cellar/`, solo lectura y solo ese
buzón) y los guarda en la compra que los esperaba. Si no está claro de cuál es, no hace nada. Lo pedido a mano que no llega en 5 días vuelve a rojo.

El resumen sale a las 9:00 cada 1, 2, 3 o 7 días (Ajustes) por `GmailSend` de `cellar/`, solo a correos @dosbuhos.com. Trae una liga firmada,
buena por 21 días, que abre sin el Hub: `/b/<token>`. Quien la tenga puede ver y marcar los pendientes, así que no se reenvía fuera.

## Rutas
`/api/*` firmadas por el Hub: `estado`, `tickets`, `linea`, `tickets/:id[/foto|xml|pdf|pantalla|reintentar|archivo|marca]`, `reembolsos`, `gastos.csv`, `ajustes`, `resumen`, `tarjetas[/:id[/pedir]]`, `cargos/:id`.
`/b/<token>[/datos|foto/:id|marca/:id|archivo/:id|paga]`: la página del resumen.

## Enlaces y secretos
D1 `timbre`, R2 `timbre-archivo`, Browser Run, Workflow `timbre-factura`, servicio `cellar` (`GmailSend`, `FacturasCorreo`), D1 `requisa` (solo SELECT). Secretos: ninguno por pegar; usa
`HUB_SESSION_SECRET` y `ANTHROPIC_API_KEY` del Secrets Store. Los datos fiscales viven en D1 (`ajustes`), no en este repo, que es público.

## Pruebas
`npm test`. Para ver las pantallas con datos de muestra: `node test/entorno.mjs` y abrir http://localhost:8799.
