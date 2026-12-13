# Requisa

Purchase requests for Dos Búhos, and the supplier and price database they produce.

The paper `ORDEN DE COMPRA` pad it replaces documented almost nothing: no name, no unit, no unit price,
amounts written in after the money was already spent. Requisa separates the two things that pad confused —
the **request** (someone asks, someone with authority approves, *before* the purchase) and the **factura**
(the CFDI that proves what was bought and at what price) — and joins them on the CFDI's UUID.

The second half is the point: once a few years of CFDI XMLs are loaded, every line item carries a SAT product
code, a quantity and a unit price, so the catalog, the supplier list and the price history build themselves.

## Routes

| | |
|---|---|
| `GET /api/estado` | who I am, thresholds, counts |
| `PUT /api/ingesta/archivo` | park a .zip of XMLs in R2 |
| `POST /api/ingesta/procesar` | read a slice of that zip (`key`, `desde`, `limite`) |
| `POST /api/ingesta/xml` | one factura, from a file or a QR scan |
| `POST /api/ingesta/repaso` | re-run the ledger-wide rules (also nightly by cron) |
| `GET/POST /api/requisiciones` | list and raise |
| `GET /api/requisiciones/:id` | lines, facturas and the full audit trail |
| `POST /api/requisiciones/:id/{aprueba,rechaza,recibe,cierra,cancela}` | |
| `GET /api/items`, `GET /api/items/:id` | catalog and one item's price history |
| `PUT /api/items/:id` | fix a name, category or pack size |
| `GET /api/proveedores` | suppliers by spend |
| `GET/POST /api/banderas` | what looks wrong, and closing it out |
| `GET /api/gasto` | spend by month and category |
| `PUT /api/ajustes` | thresholds |

## Bindings

- `DB` — D1 `requisa` (`9ffee56f-be1e-459a-8f81-856bd3abdae4`)
- `DUMPS` — R2 `requisa-dumps`, where a multi-year XML dump sits while it is processed in slices
- `HUB_SESSION_SECRET` — from the account Secrets Store
- cron `40 9 * * *` — 3:40 am San Miguel, the nightly pass over the ledger

Vars: `RFC_EMPRESA` (only CFDIs issued to it are filed), `DUENO_EMAILS`, `JEFE_EMAILS`, `COMPRAS_EMAILS`.

## Secrets

None. The Hub secret comes from the Secrets Store.

## Approval ladder

`umbral_auto` (500) and `umbral_direccion` (5,000), both editable in Ajustes. Under the first, a requisición
approves itself and nobody is interrupted. Between them, a jefe de área. Above, dirección. Nobody approves their
own request, and whoever buys is not whoever confirms that it arrived.

## Banderas

Every rule writes a question for a person; nothing is ever blocked or corrected automatically.

- `iva_mal` — the stamped IVA does not match what the SAT product code implies (croquetas at 0% instead of 16%)
- `ppd_sin_pago` — a PPD invoice with no complemento de pago behind it: it does not prove payment
- `sin_requisicion` — a factura nobody authorised. SAT's list against ours is the real audit
- `precio_alza` — unit price above its own trailing average, compared per kg / litre / piece
- `cadencia` — bought much sooner than its own median gap
- `fraccionamiento` — several requests just under a threshold from one person inside a short window
- `duplicado`, `sin_cfdi`, `proveedor_nuevo`, `cancelado`

## The unit trap

A CFDI says `Cantidad 1, Unidad H87 (Pieza), ValorUnitario 1100`. That it was a **20 kg sack** lives only in the
free-text description. `normalizaUnidad()` reads the size out of the words so the comparable price ($55/kg) exists;
`factor_fuente` records whether that was read automatically or set by hand, and the item sheet says so when it was
automatic. Without this, a 20 kg sack and a 4 kg bag look like two unrelated prices.

## Tests

`npm test` — the parser against a real factura, the zip reader, the fingerprint, and each flag rule.
