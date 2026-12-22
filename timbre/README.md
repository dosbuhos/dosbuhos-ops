# Timbre

Facturas y reembolsos. Alguien toma la foto de un ticket; Timbre lo lee, abre el portal del comercio, pide la factura (CFDI) y guarda
el XML y el PDF con un folio (`T-0001`) y una categoría. Lo que no puede, lo pasa a una persona.

## Pantallas
Abre en timbre.dosbuhos.com o apps.dosbuhos.com/timbre/. El botón amarillo abre la cámara; + agrega varias fotos, PDF o una compra en línea.
- **Gastos**: una sola lista. Se busca, se filtra (quién lo subió, categoría, factura, negocio o personal, quién pagó, monto, fechas), se ordena y se
  agrupa por fecha, monto, comercio, categoría o persona. **Seleccionar** cambia, descarga o borra varios. Arriba: Todos, Tickets, En línea, EE. UU.
- **Por resolver**: lo que necesita a una persona, por fecha límite, y lo que va en camino.
- **Reembolsos**: *Por pagar* (la empresa le debe a alguien), *Por devolver* (un gasto personal pagado con dinero de la empresa) y *Listos*.
- **Resumen**: el mes contra el anterior, facturas que faltan, por categoría y por persona. Descarga el ZIP para contabilidad (XML, PDF y foto de
  cada uno) y la lista para Excel. **Revisar una tarjeta** (administradores): sube el estado de cuenta y dice qué compras no tienen factura; el
  archivo se borra al leerlo y de la tarjeta solo quedan los últimos 4 dígitos.

## Reglas
- `personal` (todo) o `parte` (cuánto) y `pago` (empresa o persona) deciden quién le debe a quién: `reembolsoDe` y `montoReembolso` en `src/comun.js`.
- Lo personal no cuenta en los totales ni en las descargas, nadie persigue su factura, y solo lo ven quien lo subió y los administradores.
- Hace personal o borra solo quien lo subió o un administrador.
- La categoría que pone una persona se usa la próxima vez con el mismo comercio (`cat_manual`).
- Un recibo de Estados Unidos se reconoce solo: no lleva factura y queda por pagar a quien lo subió.
- Una foto sin señal se guarda en el teléfono (`public/fotos.js`) y sube sola; cada una lleva su clave, así que no se duplica.

- **Comercios sin portal** (tickets sin QR): se piden a mano por WhatsApp, correo o teléfono, con el mensaje ya escrito. Se marca al tomar la foto (+ → Ticket que se pide a mano) o en el gasto (No hay portal, se pide a mano), y se recuerda junto con el contacto para los siguientes tickets del mismo comercio. Un QR en el ticket nuevo manda sobre lo recordado. `tickets.a_mano`, `tickets.whatsapp`.

- **Vigencia en el SAT** (`src/sat.js`): cada factura se consulta en el servicio público del SAT, diario hasta que aparece, semanal por tres meses y luego mensual. Si el comercio la cancela, el gasto vuelve a Por resolver.
- **Ticket largo**: hasta 7 fotos por gasto (`tickets.fotos`), leídas juntas. **Constancia fiscal**: PDF en R2 (`empresa/constancia.pdf`), se sube en Ajustes.
- **Charola** (`pregunta`): lo recién tomado espera en el teléfono como borrador; ahí se agregan más fotos del mismo ticket (+), se quitan, y al contestar con qué se pagó se manda (`suelta`). Si la app se cierra antes, se manda solo al volver a abrirla. Si se cierra sin contestar, cuenta como dinero de la empresa y se cambia en el gasto.
- **Constancia**: se toma sola del buzón facturacion@ (archivo del SAT con nuestro RFC en el nombre, mandado por alguien de la empresa o contabilidad) y se cambia cuando llega una más nueva (`revisaConstancia`). También se puede subir en Ajustes.
- **Pedirla por correo** (`src/pide.js`): sale de facturacion@dosbuhos.com (cellar, `FacturasPide`) con el ticket y la constancia adjuntos; la respuesta la recoge `src/correo.js`. Sale solo, una vez, cuando no hay portal o el portal pide captcha o usuario y se sabe el correo; si no, con un toque. Si el comercio contesta sin la factura o el correo rebota, regresa a Por resolver con lo que dijo (`contestaron`). Tope de 40 al día.
- **QR que no factura**: si la página es una encuesta o un menú, su host queda con `no_sirve` en `portales`, se busca el portal correcto y los siguientes tickets ya no pasan por ahí.
- **Foto de cerca**: si el comercio, la fecha, el total o un código no se leen con seguridad, el ticket queda en motivo `foto` y la app pide un acercamiento (hasta tres fotos; con QR solo importan los tres primeros). Se leen todas juntas; lo nuevo corrige lo borroso, y lo que escribió una persona (`escrito`) no cambia. A Brenda le llega también.
- **Reintento diario**: si el portal todavía no tiene el ticket (`todavia`) o está caído (`error`), Timbre lo intenta otra vez cada día (`revisar`), hasta el límite para facturar o 10 veces si no hay. Un captcha, un usuario o un dato que falta no se reintentan. A Brenda le llega desde el primer día; si marca Ya la pedí, se deja de intentar.
- **Urgentes** (`plazo`, `vence`): comercios que solo dan horas (casi siempre 48). Se marca al tomar la foto (+ → Ticket urgente), en el gasto o en la página de Brenda; también si el ticket lo dice, y se recuerda por comercio. Se cuenta desde la hora del ticket. En cuanto Timbre no puede, sale un correo aparte a Brenda (`avisaUrgentes`), otro cuando faltan 12 horas (también a quien lo subió), y el robot reintenta cada 3 horas.
- **Correo de pendientes**: lo nuevo sale a la mañana siguiente; los recordatorios, cada `resumen_dias`.
- **Sin señal**: `public/sw.js` guarda la app, la lista, el detalle de los últimos 500 gastos (`/api/respaldo`) y sus fotos. Los cambios esperan en el teléfono (`public/cambios.js`) y se mandan en orden al volver la señal; las fotos nuevas, en `public/fotos.js`. Las reglas que comparten servidor y teléfono están en `public/reglas.js`. Al cerrar sesión se borra lo guardado. `timbre.dosbuhos.com` también abre sin señal (Hub, `cortaSinSenal`).
- **Pagado con dinero personal**: la factura se pide igual, a nombre de la empresa, y el gasto queda en Reembolsos. La tarjeta (últimos 4) se recuerda para los siguientes tickets.

- **Amazon y Mercado Libre**: una revisión semanal del Gmail de Eric los agrega (fuera de esta app). Se piden en la cuenta donde se compró, así que no van en el correo de Brenda. Lo que ya tiene contabilidad (base de Requisa, solo lectura) cierra el gasto solo, una vez al día (`src/contabilidad.js`).

## Cómo corre
`src/flujo.js` (Workflow, uno por ticket): leer → buscar el portal → intentar → esperar 20 min, 5 h, 20 h → una persona.
`src/robot.js` abre el portal en Browser Run y Claude elige cada paso. **Ante un CAPTCHA, un inicio de sesión o un pago se detiene**; no trata de
pasarlos ni se disfraza. Los portales que siempre lo piden (`CONOCIDOS` con `captcha: true`) van directo a una persona.

Cada 30 minutos `src/correo.js` ve los XML y zip que llegan a facturacion@dosbuhos.com (por `FacturasCorreo` de `cellar/`, solo lectura y solo ese
buzón) y los guarda en la compra que los esperaba. Si no está claro de cuál es, no hace nada. Lo pedido a mano que no llega en 5 días vuelve a rojo.

El resumen sale a las 9:00 cada 1, 2, 3 o 7 días (Ajustes) por `GmailSend` de `cellar/`, solo a correos @dosbuhos.com. Trae una liga firmada,
buena por 21 días, que abre sin el Hub: `/b/<token>`. Quien la tenga puede ver y marcar los pendientes, así que no se reenvía fuera.

## Rutas
`/api/*` firmadas por el Hub: `estado`, `tickets`, `tickets/lote`, `linea`, `tickets/:id[/foto|mini|xml|pdf|pantalla|reintentar|archivo|marca]`, `reembolsos`, `gastos.csv`, `paquete.zip` (`?mes=` o `?ids=`), `ajustes`, `resumen`, `tarjetas[/:id[/pedir]]`, `cargos/:id`.
`/b/<token>[/datos|foto/:id|marca/:id|archivo/:id|paga]`: la página del resumen.

## Enlaces y secretos
D1 `timbre`, R2 `timbre-archivo`, Browser Run, Workflow `timbre-factura`, servicio `cellar` (`GmailSend`, `FacturasCorreo`), D1 `requisa` (solo SELECT). Secretos: ninguno por pegar; usa
`HUB_SESSION_SECRET` y `ANTHROPIC_API_KEY` del Secrets Store. Los datos fiscales viven en D1 (`ajustes`), no en este repo, que es público.

## Pruebas
`npm test`. Para ver las pantallas con datos de muestra: `node test/entorno.mjs` y abrir http://localhost:8799.
