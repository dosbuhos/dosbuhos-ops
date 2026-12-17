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

- [ ] **Segmento 01 sin clasificar.** 436 artículos, $631k, clave `01010101` ("no
  existe en el catálogo"). Caen todos en `sin_clasificar` y por tanto fuera del
  listado. Revisar los 30 más grandes por gasto y escribir reglas de descripción,
  o asignarlos a mano.
- [ ] **Build watch paths.** Cada push reconstruye los ~15 workers del repo y se
  encolan, así que un deploy tarda 6+ minutos. Poner el watch path de cada worker a
  su carpeta en el dashboard (Settings → Build). Esto acelera todo lo demás.
- [ ] **Precios en móvil.** Verificar a 390 de ancho que la tira de áreas no empuja
  la lista fuera de pantalla y que el select de orden es tocable (44 px).
- [ ] **Reasignar área desde la ficha.** El endpoint `PUT /api/items/:id/categoria`
  ya existe y aguanta que se vuelvan a correr las reglas, pero la ficha del artículo
  todavía no lo ofrece.

## Después

- [ ] **Referencias de mercado para los 25 insumos más grandes.** Hoy hay 4. Sin
  referencia el semáforo no enciende, que es la razón por la que existe la página.
- [ ] **Regla de IVA en claves genéricas.** Las 14 banderas que quedan son falsos
  positivos, todas en 84111506, un cajón de sastre de servicios.
- [ ] **Passkey para aprobar.** La tabla `credencial` y las columnas de auditoría
  existen; falta el handshake.
- [ ] **Cero requisiciones levantadas en toda la vida del app.** La mitad de
  "solicitar" nunca se ha usado mientras la mitad de "gasto" tiene cinco años de
  datos. Entender por qué antes de rediseñarla.

## Rediseño (mock-ups primero, no se construye hasta que Eric apruebe)

- [ ] Capturar el estado actual a 390 y 1366 de ancho, pantalla por pantalla.
- [ ] Auditar contra las diez preguntas, ordenado por lo que le cuesta a quien usa
  el app.
- [ ] Investigar 3 a 5 apps de compras profesionales, teléfono y computadora.
- [ ] Cinco pasadas de diseño, entregadas en un Design canvas: antes a la izquierda,
  propuesta al lado.

---

## Log

- **17 dic 2026, 12:20** — Clasificación de artículos. Precios mostraba servicios,
  donativos, anticipos, estimaciones de obra, fletes, cuotas del IMSS y la compra de
  uva: el 41% del gasto, nada de ello comparable contra el mercado. Nuevo
  `src/categoria.js` (segmento SAT + reglas de descripción + asignación manual),
  migración 0004, Precios filtrado por área y ordenable por gasto, alza, recencia,
  número de compras o nombre. Lo que no es insumo vive en "Fuera del listado".
- **17 dic 2026, 12:35** — El endpoint `/api/clasificar` no llevaba cursor y
  reclasificaba las mismas primeras 4,000 filas en cada llamada; el resto del
  catálogo se quedaba sin tocar. Agregado el cursor por id.
