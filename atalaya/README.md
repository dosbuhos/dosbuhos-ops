# Atalaya

One screen across the business units: what is coming in, what is being sold, and where the numbers cannot be
trusted yet. Served behind the Hub at `/atalaya/`.

**Atalaya has no database.** It binds the other apps' D1 databases and only SELECTs, so every lead, order and
initiative keeps exactly one home and there is nothing to sync. Clicking a unit sends you to the app that owns it.

## Views

- **Pipeline** — one row per unit, leads broken down by Pulso's real states (Sin estado · Contactado · Pendiente ·
  Resuelto), with the unit's estimated lead value and its real income beside it. Opening a row shows the leads.
- **KPIs** — the same rows with KPI columns, by unit or by person. Opening a unit shows its people.
- **Salud de los datos** — the gaps that make the numbers above wrong, each with the action and a link to fix it.

## Units

The four Eric chose (Dec 2026), the ones with real money, in `src/data/unidades.json`. Pulso's other areas
(`proveedor`, `prensa`, `operador`, `otro`) are deliberately off the board. `mayoreo` rides with `vino`.

| Unit | Leads from | Income from |
|---|---|---|
| Eventos y bodas | Pulso `area='eventos'` | cotizador `quotes` (confirmadas) |
| Enoturismo y visitas | Pulso `area='enoturismo'` | Growth `ot_reservations.pos_total_minor` (a floor: only where OpenTable matched a check) |
| Restaurante | Pulso `area='restaurante'` | Growth `pos_orders` where `status='FINISHED'`, plus `prepaid_daily` (online prepayments no check holds, as Pulso counts them) |
| Vino y mayoreo | Pulso `area IN ('vino','mayoreo')` | Spark `orders` (Zoho), excluding sample orders under `MIN_VENTA_MXN` |

## Routes

| Route | What it answers |
|---|---|
| `GET /api/tablero` | units with leads by state, income, the summary strip and data health |
| `GET /api/kpis` | the same units with KPI columns, plus one row per person |
| `GET /api/unidad/:slug` | that unit's leads, newest first |
| `GET /api/salud` | the data-health notices on their own |

Only GET exists. A POST gets 405: there is nothing here to write.

## Bindings

`PULSO` reservaciones · `SPARK` spark-equipo · `GROWTH` growth · `CLUB` wineclub-production · `RUMBO` rumbo ·
`COTIZADOR` cotizador — all read-only. `HUB_SESSION_SECRET` from the account Secrets Store.

## Secrets

None. `HUB_SECRET` comes from `HUB_SESSION_SECRET` in the Secrets Store.

## Who can open it

Hub admins plus `ADMIN_EMAILS`. It shows every unit's money and every person's numbers, so it is a short list on
purpose; the reps see their own leads through Pulso's own links, not here.

## Scope: the period filters leads and income, never the stale count

The period filters leads by arrival and income by sale date. "Sin mover 7 d" deliberately ignores it and counts
every open lead nobody has touched in a week, whenever it came in — those are exactly the ones worth seeing, and
with a month filter a period-scoped version would show almost none. Every label that carries the number says so,
because a row reading "3 leads · 14 sin mover" looks broken otherwise.

## Two things to know about the data

- `orders.vendedor` is empty on a large share of Zoho orders, so per-person revenue under-reports. The figure is
  shown in Salud de los datos rather than hidden.
- Pulso's short handles (`diana`, `luis`) and Zoho's full names are joined only in `src/data/personas.json`. Add a
  row there when someone new starts appearing in either.

## Restaurant sales without private events (24 Dec 2026)

`ventasRestaurante` leaves out the event money of event checks (a check with an "Eventos" item, less anything else rung
on it), the same rule as Pulso and Growth Terminal; Eventos is its own unit.
