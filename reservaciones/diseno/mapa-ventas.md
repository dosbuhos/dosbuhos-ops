# Ventas, the week's summary and Productos y vino: what each thing is made of

Frames: `Hibrido-ventas` (computer) and `Hibrido-tel-ventas` (phone). Data: `GET /api/ventas?p=semana&d=<date>`
(`src/ventas.js`), asked twice: the week on screen (`r`) and the week before it (`antes`). `app/adaptar.js`
`adaptarVentas(r, antes)` makes the page's input (`VENTAS`, described in `kit/ventas-muestra.mjs`); the kit's rules are
in `kit/u/v-dice.mjs`. Live since 16 Dec 2026. Money in the answer is in centavos; the page shows whole pesos.

## Field by field

| On the page | From |
|---|---|
| "Parrot, leído hace 7 min" | `r.fresco` (the last time an order was fetched) against now |
| The line over the title: "Semana soleada, de 18° a 23°. Cinco días de servicio, sin días festivos." | The days with sales (`serie[]` with `cuentas` or `neto`), each one's `clima.max` and `clima.servicio`: the sky during service hours (11:00 to 18:00), not `clima.codigo`, which is the worst weather of the day's 24 hours and called clear days fog and drizzle. Holidays are the official ones that fall in the week. No weather for weeks older than a month (the forecast service keeps 31 days): the line is then only the days and the holidays |
| Title "7 al 13 de diciembre" | `r.desde`, `r.hasta` |
| The figure, "Sin IVA. Con IVA, …" | `total.neto`, `total.conIva` |
| "▼5% contra la semana anterior, $223,463" | `vs.anterior.antes` (null unless every day of both weeks was recorded) |
| "▼20% contra la misma semana de 2025, $264,468" | `vs.anio.antes`: the same weekdays 364 days back, without private events on either side; when the week has events (`total.eventos`), the percent is on `neto - eventos` and the line says "sin eventos privados" |
| Twelve weeks | `tendencia[]`: `neto` this year (with events) and `anio` (a year back, which never had events: the legend says "sin eventos"). Left out when any of the weeks was not recorded |
| Comensales, and its change | `total.comensales` (dine-in checks only, counted since 4 Nov 2026), `vs.comensales.antes` |
| Gasto por comensal | `total.ticketComensal` (dine-in sales over dine-in guests); the week before's from `antes.total` |
| Cuentas, "por cuenta" | `total.cuentas`, `total.ticketCuenta` |
| Vino | The categories "Vinos por Botella", "Vinos por Copa" and "Vino Para Llevar" of `lineas[].categorias`, over the sum of the lines |
| Propinas | `total.propinas` over `neto` |
| Descuentos y cortesías | `total.descuentos` over `neto + descuentos` |
| Los días (table and bars) | `serie[]` with sales: `neto`, `anio` (the tick and "Contra 2025"), `comensales`, `cuentas`, the day's weather |
| "Sábado y domingo hicieron el 55% …" | Rule on those days; the best day against the same weekday a year before (in times when it is more than three times it) |
| Por qué cambió | Each line this week (`lineas[].neto`) less the same line in `antes`; discounts of both; "Cobros sin producto": `neto + descuentos` less the sum of the lines, each week (what checks charged beyond their products: $6,500 the week of 30 Nov, $407 the next). Only for a whole week with a week before that has Parrot |
| Qué se vendió | `lineas[]` and their three largest categories, written as a sentence writes them ("Platos fuertes") |
| Vino (labels) | `productos[]` of the three wine categories, grouped by name without "Botella", "Copa" or "Tienda": bottles at the table, glasses, bottles to go. The answer lists the 80 products that sold the most, so a label that sold very little may be missing from the list; the total is exact |
| Lo más vendido | `productos[]`; the change is against the same product in `antes.productos` (its first 80: no change is shown for a product not among them) |
| Cuándo se vende | `horas[]` by the hour the check was opened, 10:00 to 18:00; an hour outside is counted at the edge |
| Quién vino | `serie[].vinieron` added up (restaurant guests and tour visitors, as Reservas counts them; the page says so), and `reservas[]` by state |
| Quienes más consumieron | `vip[]`: the last 90 days from today, whatever the week on screen (the heading says so) |

## What the live page says that the frame does not

- **The weather is the sky during service.** `clima.servicio` was added to the answer for this page.
- **"sin eventos privados" / "sin eventos".** A year back is the old point of sale's total, which never had the events.
- **"Cobros sin producto"** in the bridge: real checks charge things no product accounts for.
- **"Comensales y visitantes de tours, como los cuenta Reservas."** under who came, because that count is not the
  Comensales of the indicators (dine-in checks).
- **"…, últimos 90 días"** on the best guests.
- **"Comparar con" and "Descargar" are not on the page**: they are not connected (the answer has a year back only for
  totals, not by line or product).
- **A week with no closed check** is one sentence instead of a sheet of zeros.

## A week in course

`r.enCurso`: the figure goes through today ("venta neta en lo que va de la semana", "Va hasta hoy, viernes 11", and
"Hay 3 cuentas abiertas por $4,125 más" from `abiertas`). It is compared through yesterday, day for day: "hasta ayer:
$47,550 contra $27,588 en los mismos días de la semana anterior", from `serie[]` (`neto`, `comparable`, `anterior`,
`anio` of the days before today; `comparable` was added to the answer for this). Today's row is marked "hoy, en
curso" and is not set against a whole day. The weeks drawn are the complete ones ("once semanas completas"). Nothing
is compared by line, product or indicator, and there is no "Por qué cambió": the answer does not split those by day.

## Productos y vino (16 Dec 2026)

Frame `Hibrido-ventas-productos` on the computer; on the phone `Hibrido-tel-ventas-productos`, which has no frame
(the README says how it is put together). The same two answers as the summary: the week and the week before it.

| On the page | From |
|---|---|
| Por línea: the sentence, the bar, each line with its share and its change | `lineas[]` of both answers. "El restaurante es la línea más grande: 46% de la venta. La tienda fue la línea que más creció: 35%." (`diceLineas`); "Ninguna línea creció contra la semana anterior." when none did; no second sentence in a week in course or when the two weeks are equal |
| Por categoría: the eight heaviest, coloured by their line | `lineas[].categorias[]` |
| Productos: #, name and line, pieces, mean price, sales, share, change | `productos[]`: `cantidad`, `neto / cantidad`, `neto`, `neto` over the lines' sum, and `neto` against the same product (name and category) in the week before |
| "14 de 139 productos vendidos esta semana. Cambio contra la semana anterior." | `productosTotal`; "Los 139 productos…" when all are on screen; no second sentence, and no Cambio column, where nothing can be compared (a week in course, no week before with Parrot) |
| "Por venta", "Por piezas" | the same list in another order (`VENTAS.orden`) |
| "Ver los 139 productos", "Ver solo los primeros 14" | `VENTAS.todos`; "Ver los 80 que más vendieron" if an answer ever lists fewer than `productosTotal` |
| Vino por etiqueta: label, bottles at the table, glasses, to take away, sales | `productos[]` of the categories "Vinos por Botella", "Vinos por Copa" and "Vino Para Llevar", one row per wine |
| "$93,746 en vino: el 41% de la venta. Las cinco primeras etiquetas hacen el 47%." | the three categories in `lineas[].categorias[]` plus what is counted from outside them; the share is of the lines' sum |
| Suben, Bajan | among the thirty products that weigh the most in either week, the four that rose the most and the three that fell the most; said in times ("×4") from four times up |

What the real weeks asked of it:

- **The answer had to list every product.** It stopped at the 80 that sold the most. In the week of 7 Dec 2026 the
  fourth product by pieces (21 postcards, $272) was not among them, so "Por piezas" would have been wrong near the
  top, and the wine by label, which is put together from the list, lacked half its labels. `src/ventas.js` now lists
  them all (up to 500; a year has 350).
- **One wine, several names.** Parrot has a product per way of selling a wine and they are not named alike. Rules,
  in `adaptarVentas`: the prefix "Botella", "Copa" or "Tienda" is not part of the label; the same words in another
  order are the same wine ("Moscato Giallo Pet-Nat 2023", "Pet-Nat Moscato Giallo 2023"); the row takes the name
  that sold the most. Names that differ in a word stay apart, because only Parrot knows whether they are one wine:
  that week "1524 Espumoso Moscato Giallo 2022" (shop), "1524 Espumoso Moscato 2022" (bottle, glass) and "1524
  Moscato Giallo 2022"; "Syrah Joven 2024" and "Syrah 2024"; "1524 Tempranillo 2024" and "Tempranillo 1524";
  "Mosaico Tinto 2022" and "Mosaico Tinto 2022 Picnic". One name per wine in Parrot would make them one row.
- **Wine outside the wine categories.** "Copa Montepulciano 2023 OP" and "Copa Vin d'Orange Amer 2023" are under
  "Postres y Fortificados". A "Copa …" or "Botella …" in another category counts on its label when that label is
  one of the week's wines, and the page says so under the table: "Incluye $517 de vino que Parrot tiene en Postres y
  fortificados." (`VENTAS.vinoAparte`). A fortified wine sold only by the glass in a week has no row.
- **Eight labels, then the rest.** The frame's table had five labels; a real week has about thirty. The page shows
  eight and "Ver las 31" (`/vinos` in the address, `VENTAS.todosVinos`; apart from the products' `/todos`, so that on
  the phone the labels open where they are instead of under 125 more products).
- **Not on the page until they work:** "Buscar producto" and "Filtrar".

## Horas and Huéspedes (16 Dec 2026)

Frames `Hibrido-ventas-horas` and `Hibrido-ventas-huespedes` on the computer (`kit/src/mz-ven.mjs`, now from rules);
on the phone `Hibrido-tel-ventas-horas` and `Hibrido-tel-ventas-huespedes`, which have no frame.

| On the page | From |
|---|---|
| Cuándo se vende: the heat map and its sentence | `horas[]` (each day's hours, 10:00 to 18:00; a check opened earlier or later counts at the edge) |
| Por franja: before 13:00, 13:00 to 15:59, from 16:00 | the same hours added; "Tres horas hacen ocho de cada diez pesos." from their share |
| Hora por hora: sales, checks, share, the day that sold the most | `horas[].neto`, `horas[].cuentas`; "Cada cuenta va en la hora en que se abrió, no en la que se pagó." |
| Dónde hay lugar y dónde falta | the slack hours before the strongest three (what weekdays and the weekend left in them, and how many checks), the strongest hour of a day (and another day whose best hour is the same one and sold at least 80% of it), what is left after the last strong hour |
| Quién vino | `serie[].vinieron` (people as Reservas counts them: guests and tour visitors) |
| Día por día | `serie[].vinieron` per day; "El jueves es el día en que más se reserva." is the day with the highest share booked |
| Quienes más consumieron, últimos 90 días | `vip[]` |
| Las que no llegaron | `reservas[]`; "No llegó el 12% de las que no cancelaron: 11 lugares que se quedaron vacíos." |

What the mock-up said that the data does not: "Es la franja con más mesas libres." and "Aquí es donde falta mesa, no
gente." Sales by the hour cannot prove either, so the live pages do not say them (only the sample, `notas`, has them).

## Still to connect

The periods Día, Mes and Año; "Comparar con"; "Descargar"; on Productos y vino, "Buscar producto" and "Filtrar".
Until then each report or period opens today's Ventas screen on the same dates.

Pagos is a question for Eric before it is work: on 6 Dec 2026 he had "Formas de pago" (and "Personas que no
coinciden") taken off Ventas (commit 65e96e0), and the mock-up drawn a week later has a Pagos page (how they paid,
tips, discounts, card against cash). Until he says, the tab and the phone's row are not on the page: the previous
screen has nothing to open for them. One thing the frame says that the data does not: "Lo cobrado lleva IVA y
propina". Parrot's payment amounts carry IVA and not the tip (they add up to the checks' total with IVA; tips are
their own field).
