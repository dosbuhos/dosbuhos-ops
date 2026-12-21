# Requisa — backlog

Eric's verdict, 17 dic 2026: the app feels like garbage and Precios is a mess. This
file is the running list of what to fix, worst first, and a log of what each pass did.

**How a pass works.** Take the top unchecked item. Do it. Run `node --test test/`,
run `npx wrangler deploy --dry-run`, commit, push to `main`. Add a line to the log at
the bottom saying what changed. Never start a second item before the first is pushed.

**What a pass must not do.** Redesign a screen's look. Eric wants the visual redesign
as before-and-after mock-ups on a Design canvas first, screen by screen, and nothing
built live until he approves it. Data, filtering, correctness and wording are fair
game and ship directly.

---

## Ahora

- [x] **Segmento 01 sin clasificar.** 436 artículos, $631k, clave `01010101` ("no
  existe en el catálogo"). Caen todos en `sin_clasificar` y por tanto fuera del
  listado. Revisar los 30 más grandes por gasto y escribir reglas de descripción,
  o asignarlos a mano.
- [x] **Build watch paths.** Cada push reconstruye los ~15 workers del repo y se
  encolan, así que un deploy tarda 6+ minutos. Poner el watch path de cada worker a
  su carpeta en el dashboard (Settings → Build). Esto acelera todo lo demás.
- [x] **Solo caben 3 chips de área a 390 de ancho.** Nadie descubre que existen
  Bodega, Jardín o Limpieza sin arrastrar la tira. Probar: tira de dos renglones que
  envuelve, o un select de área como el de orden.
- [x] **Los nombres vienen en MAYÚSCULAS del CFDI** y ocupan dos renglones en el
  teléfono. Mostrarlos en capitalización normal sin tocar el dato guardado.
- [x] **El subtítulo del encabezado dice siempre "10,405 facturas desde 1 ene 22"**,
  sin importar la pantalla. En Precios debería decir algo de precios.
- [x] **Reasignar área desde la ficha.** El endpoint `PUT /api/items/:id/categoria`
  ya existe y aguanta que se vuelvan a correr las reglas, pero la ficha del artículo
  todavía no lo ofrece.

- [x] **Máquina de estados y folio** (venían en el brief, no estaban aquí).
  recibe/cierra/cancela no revisaban el estado: se podía recibir una requisición
  rechazada. Y dos requisiciones al mismo tiempo leían el mismo folio.

## Después

- [ ] **Subir el corte de autorización automática de $500 a $2,000.** Hoy $500 sólo
  libera el 21% de las facturas. Con $2,000 se libera el 55% de las facturas y
  siguen pasando por firma el 93% del dinero: unas 3 al día. Está en `ajustes`.
- [ ] **Armar el pedido desde la cadencia, no desde el catálogo.** Una requisición que
  hay que levantar ANTES de comprar compite con nada más comprar y siempre pierde:
  por eso lleva cinco años en cero. Los datos muestran una canasta semanal clara
  (limón cada 7 días, leche cada 9, champiñón cada 8). El endpoint tendría que
  proponer "lo que pides los jueves" y que la persona sólo quite lo que no haga
  falta. Maquetado en el canvas.

- [ ] **Referencias de mercado para los 25 insumos más grandes.** Hoy hay 4. Sin
  referencia el semáforo no enciende, que es la razón por la que existe la página.
- [x] **Regla de IVA en claves genéricas.** Las 14 banderas que quedan son falsos
  positivos, todas en 84111506, un cajón de sastre de servicios.
- [ ] **Passkey para aprobar.** La tabla `credencial` y las columnas de auditoría
  existen; falta el handshake.
- [ ] **Cero requisiciones levantadas en toda la vida del app.** La mitad de
  "solicitar" nunca se ha usado mientras la mitad de "gasto" tiene cinco años de
  datos. Entender por qué antes de rediseñarla.

## Rediseño (mock-ups primero, no se construye hasta que Eric apruebe)

El canvas vive aquí: https://claude.ai/artifact/Qd3sBACqXENRVsd6buHfb5
El sistema de diseño de apps: https://claude.ai/artifact/D7cbrJyvbUHSC37hwoVfsy
Quien construya pantallas lee el README del sistema antes de elegir un color.
Ocho artboards: la auditoría, tres pantallas de teléfono con su "hoy" al lado,
la vista de computadora y la de reportes. NADA de esto está construido.

- [x] Capturar el estado actual, pantalla por pantalla.
- [x] Auditar, ordenado por lo que le cuesta a quien usa el app.
- [x] Investigar cómo resuelven estas pantallas las apps de compras del mercado.
- [x] Primera pasada de diseño en el canvas.
- [ ] Que Eric apruebe pantalla por pantalla antes de construir nada.
- [x] Pantalla de pedir y pantalla de autorizar, en el canvas.
- [ ] Faltan en el canvas: el detalle de un artículo, los estados vacíos, los de
  error y el de carga.

---

## Log

- **19 dic 2026, madrugada** — Las notas de crédito contaban como gasto. Todo lo
  que sumaba dinero ignoraba el tipo de CFDI, así que una nota de crédito (tipo E)
  sumaba en vez de restar: una compra cancelada aparecía al doble. $1.6M en 70
  artículos. Ahora hay un solo CTE, ESTADISTICA_ITEM, del que sale todo lo que
  cuenta dinero; el historial de precio es sólo tipo I. Si tocas algo que cuenta
  dinero, usa ese CTE, no escribas otro SUM sobre cfdi_item.
- **19 dic 2026, madrugada** — /api/gasto bajaba 40,000 renglones a memoria para
  sacar nueve números. Ahora agrega en SQL y además devuelve gasto por mes neto,
  por área, los 15 proveedores más grandes, qué porcentaje del gasto tuvo
  requisición detrás, cuánto está en PPD sin complemento, y los 12 artículos que
  más se movieron de precio. La pantalla que lo muestre todavía no existe: está
  maquetada en el canvas.
- **19 dic 2026, madrugada** — Hallazgo para el reporte: $2.44M del gasto 2026
  (19%) es de partes relacionadas, Bodega Dos Búhos e Higinio Maycotte. Es
  legítimo, pero el reporte debe poder separarlo del gasto con terceros.

- **17 dic 2026, 12:20** — Clasificación de artículos. Precios mostraba servicios,
  donativos, anticipos, estimaciones de obra, fletes, cuotas del IMSS y la compra de
  uva: el 41% del gasto, nada de ello comparable contra el mercado. Nuevo
  `src/categoria.js` (segmento SAT + reglas de descripción + asignación manual),
  migración 0004, Precios filtrado por área y ordenable por gasto, alza, recencia,
  número de compras o nombre. Lo que no es insumo vive en "Fuera del listado".
- **17 dic 2026, 12:35** — El endpoint `/api/clasificar` no llevaba cursor y
  reclasificaba las mismas primeras 4,000 filas en cada llamada; el resto del
  catálogo se quedaba sin tocar. Agregado el cursor por id.
- **17 dic 2026, 13:05** — Un listado de precios necesita historial. Precios ahora
  pide dos compras o más; lo comprado una sola vez vive en "Compradas una vez". Eso
  solo bajó el listado de 8,952 a 3,294 artículos y sacó la prensa neumática
  ($513k), la despalilladora ($233k) y los pagos de obra que se habían colado.
  Reglas nuevas: maquinaria de bodega a capex, trabajos sobre el inmueble a obra,
  productos enológicos a bodega (llegaban con clave de seguridad, 46151900).
  Clasificados los 11,980 artículos. Resultado: $42.3M de $61.9M nunca fue un
  listado de precios. Quedan 3,294 artículos y $13.4M de insumos de verdad.
- **18 dic 2026, 23:40** — Clave 01010101. Nueva capa 4 en `categoria.js`,
  `SIN_CATALOGO`: reglas de descripción que solo corren cuando ninguna clave
  clasificó, así que palabras amplias ("pan", "res", "pasta") no pueden mover un
  artículo que sí trae clave. De 397 artículos con compras, 322 reclasificados
  ($601k de $631k): 198 cocina (pato, quesos, milanesa, fruta), 14 obra
  (impermeabilización $30k, pintura con mano de obra), 12 bodega (tiras de SO2 y
  acético, tapón DIAM, botella bordalesa), 26 mantenimiento, 12 uniformes, 13
  servicios, 5 capex (equipo de purificación $46k, minirefri). "Aportación
  s/Crédito" a impuestos. Aplicado directo en D1 con la misma salida que
  `/api/clasificar` (solo filas que estaban en sin_clasificar, nada manual).
  Quedan 75 artículos, ~$30k, que no dicen nada ("No existe en el catálogo",
  "OTROS", folios de Mercado Libre, medicamentos): esos necesitan a alguien que
  conozca la compra. Verificado en vivo: Fuera del listado → Sin clasificar muestra 75
  artículos y $29.6k; PATO MEDIANO ya aparece en Cocina.
- **19 dic 2026, 00:20** — Build watch paths. Los 24 workers conectados a este
  repo ahora tienen include path `<carpeta>/*` (requisa, hub, cellar, etc.;
  horizonte y horizonte-melanie comparten `horizonte/*`; dosbuhos-ops es
  `zoho-inventory/*`; dosbuhos-mantenimiento es `mantenimiento/*`). Un push a
  requisa/ ya solo construye requisa. Revisado antes que ninguna app importe
  archivos de otra carpeta. Sin tocar: `arcade`, cuyo root `/arcade` no existe en
  este repo (sigue en `*`). Ojo para apps nuevas: al crear el worker hay que
  poner también su watch path, o vuelve a construir con cada push.
- **19 dic 2026, 00:50** — Áreas en Precios. La tira de chips se cambió por un
  solo select "Mostrar", a lo ancho, con su encabezado arriba: las 8 áreas con su
  cuenta, las cuatro vistas especiales ("Contra el mercado", "Revisar tamaño",
  "Compradas una vez", "Fuera del listado") y, dentro de una vista, sus propias
  áreas. Probé primero la tira que envuelve en dos renglones; cabía todo pero los
  filtros se comían media pantalla antes del primer artículo, así que quedó el
  select. Chips a 44px donde quedan. Verificado a 390 en vivo: sin scroll
  horizontal. Arreglado de paso: la línea de cuenta decía el total de la vista
  aunque hubiera un área escogida (Bodega decía 3,401; ahora 68).
- **19 dic 2026, 01:00** — Nombres en tipo oración. `public/texto.js`, `legible()`:
  sólo para mostrar, el dato guardado no cambia (la búsqueda y el datalist siguen
  con el original). No toca lo que ya viene en minúsculas, ni palabras con
  números (750ML, 7M3, T-MD) ni siglas (DIAM, USA, PVC). Aplicado a la lista de
  Precios, al título de la ficha y a los proveedores dentro de la ficha. Queda:
  "ROSADOPET750" sigue en mayúsculas porque trae números pegados.
- **19 dic 2026, 01:05** — Subtítulo de Precios: "3,401 insumos · 4 con precio de
  mercado". `/api/items` devuelve `referencias`. Las otras pantallas ya tenían
  su propio subtítulo; Inicio sigue sumando `cfdi.total` tipo I (bruto, sin
  notas de crédito): no lo toqué porque es de la otra sesión del CTE.
- **19 dic 2026, 01:15** — Reasignar área desde la ficha. Select "Área" en la
  ficha (sólo jefes), con "Volver a la regla" cuando fue a mano. El endpoint
  ahora valida el área contra `categoria.js`, decide `es_insumo` él mismo (antes
  lo mandaba el cliente) y pide ser jefe (antes cualquiera). Probado en vivo con
  el artículo 6433: a Empaque y de regreso a la regla; quedó como estaba.
  Arreglado de paso: el encabezado de las fichas no tenía margen y el título
  tocaba el borde del teléfono.

### Para Eric (decisiones y pendientes de esta pasada)
- Hay un worker `dosbuhos-ops` en la OTRA cuenta de Cloudflare (la de
  cabosari@, 07778dc6…) conectado a este repo. Falla en cada push y deja una
  palomita roja en GitHub. No afecta los deploys reales. Desconectarlo o
  borrarlo es decisión tuya; no lo toqué.
- `arcade` en la cuenta Dos Búhos apunta a `/arcade`, que no existe en este repo.
  Sigue construyendo con cada push y fallando en silencio o no; no lo toqué.
- **19 dic 2026, 01:40** — Máquina de estados. `src/estados.js` tiene la tabla de
  qué acción procede desde qué estado (aprobar/rechazar desde pendiente, recibir
  desde comprada, cerrar desde recibida, cancelar desde pendiente o aprobada);
  el servidor rechaza todo lo demás con 409 y un mensaje en español. El UPDATE
  repite los estados de origen en el WHERE: si dos personas actúan a la vez, sólo
  la primera entra y la segunda recibe "Alguien más la movió". El folio se
  calcula dentro del INSERT (`MAX(id)+1`), así que no se repite. Probado con
  `wrangler dev` y una D1 local: 10 requisiciones simultáneas dieron R-0001 a
  R-0010 sin choque; recibir una cancelada, cancelar dos veces y recibir una
  pendiente devuelven error. (La columna `folio` ya era UNIQUE, así que antes
  no había datos malos: el segundo pedido simplemente tronaba con un 500.)
- **19 dic 2026, 02:00** — IVA en 84111506. El backlog decía que las 14 banderas
  de IVA eran falsos positivos en 84111506; los datos dicen otra cosa: 5 sí lo
  eran (Google Ads, anticipos, la mensualidad de facturación), 9 no. La causa:
  84111506 es la clave que el SAT exige en los complementos de pago, y sus 1,505
  renglones "Pago" de $0 al 0% le enseñaron al ledger que la clave va al 0%.
  Arreglo de raíz: la norma de cada clave se aprende sólo de facturas tipo I con
  importe > 0. Comprobado antes contra D1: cambia exactamente una norma, 84111506
  de 0% a 16% (80 de 80 renglones); ninguna otra clave se mueve. Las 5 banderas
  quedaron como `ignorada` con nota de por qué (reabrir = estado abierta).
  **Las otras 9 son para que alguien las vea:** alimento para mascota al 0% (2,
  la ley dice 16%), agua tónica al 0% (4, la clave va al 16% el 97% de las
  veces) y servilletas/toallas al 0% (3). Pueden ser facturas mal timbradas y
  no deducibles.

## 21 dic 2026 — Precios se vuelve un catálogo

- El listado ya no es "comprado dos veces alguna vez" (3,401 artículos) sino "dos compras o más
  en los últimos doce meses" (641). Lo demás vive en **Histórico**, con su historial de precio
  completo; nada se borró.
- Orden alfabético por defecto, saltando el SKU del proveedor pegado al inicio del nombre
  (`*48-89-2718`, `/45032`, `[ROSS-JIT01]`), que si no se amontonan al principio.
- Botón por artículo: **Mantener en el listado** / **Quitar del listado** / **Volver al cálculo**
  (columnas `fijado` y `oculto`). Para el empaque de embotellado, que se compra una vez al año.
- Por área: cocina 406, mantenimiento 76, jardín 49, empaque 48, bodega 21, limpieza 21,
  uniformes 14, oficina 6.

### Pendiente de decidir con Eric
- El umbral. 2 compras/12 meses da 641; 3/12 meses da 395; 2/6 meses da 332.
- Precios de mercado: solo 4 de 641 tienen con qué compararse, así que el semáforo está apagado
  en el resto. Es lo siguiente que hace útil la página.
