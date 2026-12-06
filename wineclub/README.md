# Puntual · the Dos Búhos wine club boxes

Mobile staff app at https://wineclub.dos-buhos.workers.dev. Stripe identifies subscriptions; each Stripe product's club and the fulfillment anchor generate every expected shipment. A payment never proves delivery.

## Staff workflow

- Cajas (`/`, the home screen): one number, then the list. A box is **atrasada** when its date passed, Stripe shows it paid (green "Pagada" tag with the charge date) and it has neither left nor been put on hold. Every late box needs an answer from staff, given in one sheet opened by its Actualizar button (`POST /envio/:sub/:k/actualizar`): it left (picked up or shipped, with the real date), it is held at the winery for the member, or it has not gone out and why. The header is red while boxes are late, amber when only today's are pending, green when everything paid has left. A passed date without a delivery record still is not proof of a missed physical delivery: "it left on its date" is one of the answers.
- Boxes whose date passed with no payment in Stripe, or whose membership is stopped for payment, are listed apart ("Sin pago en Stripe", a red tag with a cross: the counterpart of the green check) and take a note instead of a delivery. Yellow is kept for boxes held at the winery.
- Which club a Stripe product means. The app decides by itself only when there is nothing to ask: the product's name points to exactly one club (the club's `keywords`) **and** every subscription on it bills at that club's rhythm (`clubByRule` in `src/stripe.js`; Círculo Oro ships monthly, so a product named Oro and billed monthly is Oro). It does so in the hourly sync, before reading invoices, and when the home is opened; the assignment is audited as `auto` and shown as "Asignado por la app" on Conciliar Stripe. Anything else (a name that says nothing, like "La Mesa", or a name the billing contradicts) is a question at the top of Cajas, "Fuera de la lista": it names the members, the Stripe product, the price and why the app is asking, and anyone on the team picks the club from the list in one tap, with Deshacer (`POST /conciliar/:product` with `back=/`). Staff see the billing rhythm, not the amount. Like every notice it can be hidden until tomorrow on that device, and a hidden one stays as one line that says how many members are still outside the list. The payments Stripe already has for those members are attached to their boxes in the same request (`attachProductInvoices`). Changing an existing answer, "No es del club" and "Volver a revisar" stay with administrators; a product sent back to review (`relevance = 'review'`) is never decided by the app again.
- Notes: any box takes a short note (`fulfillments.note`, with `note_by` / `note_at`), shown on its row with who wrote it and when.
- Three tabs: Cajas, Socios, Más. Más holds what only an administrator can resolve (the old bell), the calendar, the full shipment search, clubs, settings, and Equipo.
- Equipo (`/equipo`): per person, the last visit, the last record and a five-week grid of days with records or visits. Visits are one row per person per day in `visits`, written on every signed-in page view. Display names come from the `STAFF_NAMES` variable; two accounts with the same name are shown as one person.
- Member names are cleaned for display only (`displayName` in `src/ui.js`): Stripe sends them as the customer typed them.
- Socios: first known club-subscription start date is visible in the directory and profile. Adjusting a shipment anchor never changes that enrollment date. Billing frequency and shipment frequency have separate labels.
- Member calendars compare theoretical dates, rescheduled dates, and actual fulfillment dates chronologically, with years shown. Contact and benefits panels are expandable so schedule information stays prominent.
- Clubes: each club card lists its standing discounts and access (`club_benefits.kind = 'fijo'`, with `detail`) and its counted benefits, above the case recipes. The member profile shows the same standing list on top of the counted benefits, where uses are logged. Managers edit both kinds in Ajustes → Beneficios.
- `/revision`: compare each passed theoretical date with the last recorded fulfillment and the legacy member counter, with direct links back to source history.
- Envíos: search by member, club, email, PO, or tracking; filter pending, prepared, ready, dispatched, delivered, or exceptions.
- Open a shipment to define/substitute packing contents, then choose handover or dispatch. Review packing, record the actual date, and optionally include PO, tracking, notes, and a photo. Status, details, audit, and photo save together. Stale submissions are rejected.
- Reopen a mistaken fulfillment with a reason. Its original packing snapshot remains available. Calculated dates are never bulk-converted into deliveries.
- Ajustes → Migración: preview legacy history; repeated imports do not duplicate shipments or overwrite staff work. Monthly recipes belong to calendar months; quarterly recipes follow shipment sequence.

## Development and verification

Use Node.js and `npm ci`, then `npm test` and `npm run test:integration`.

The integration runner creates a temporary local configuration, fictional Stripe server, and isolated D1 database. It requires no Stripe or Google credentials and cleans up its processes on Windows and Unix. Its clock is fixed to October 14, 2026. Production always uses America/Mexico_City.

For a local preview use a separate configuration with no Google/Access settings, `DEV_USER` and `ADMIN_EMAILS` set to a local test email, and an isolated local database. Never deploy a development-auth configuration.

## Cloudflare

- Production Worker: `wineclub`; D1: `wineclub-production`. Configuration: `wrangler.toml`.
- Production migrations: `npx wrangler d1 migrations apply DB --remote --env ""`.
- Production deployment: `npx wrangler deploy --env ""`.
- Both commands modify production. Back up data before migrations/imports. Main is also connected to Workers Builds; do not push an older source state over manually deployed fixes.
- Staging: `wineclub-staging` Worker and D1. It requires its own migrations and valid authentication configuration before use; checked-in staging authentication is deliberately locked.
- Google sign-in takes precedence when `GOOGLE_CLIENT_ID` is set. Required secret: `GOOGLE_CLIENT_SECRET`. A separate `SESSION_SECRET` is recommended for cookie signing. `ALLOWED_EMAILS` controls staff access; `ADMIN_EMAILS` controls managers. Cloudflare Access is the alternative when Google is not configured.
- `STRIPE_SECRET_KEY` is a restricted read-only key. This app reads customers, subscriptions, invoices, products and prices with it; the `StripeRead` entrypoint below reads charges and refunds. Store secrets in Cloudflare, never Git.
- `StripeRead` (service-binding entrypoint, `src/payments.js`): other Workers in the account read card payments through it instead of holding a Stripe key of their own (`{ "binding": "STRIPE", "service": "wineclub", "entrypoint": "StripeRead" }`). `charges({ createdGte, createdLt, startingAfter, limit })` returns one page of charges, newest first; `refundedCharges({ createdGte, startingAfter, limit })` returns the charges refunded in a window, in their current state. Every OpenTable prepayment is a charge in this same Stripe account, so this covers the club, prepaid experiences, the web store, invoices paid online, payment links and the old Rezdy tours. No personal data leaves: a charge is reduced to amounts, dates, where it came from (`opentable`, `rezdy`, `invoice` for an invoice paid online through Zoho, `web_store`, `wine_club`, `payment_link`, `other`), the OpenTable experience id, platform and reservation time, the Rezdy order code or invoice number, and the card's country. A charge with nothing on it is looked up once to see whether it came from a Payment Link (at most ten lookups a page). Not reachable from the internet. Used by `growth/`.
- Hourly Stripe sync is configured. Optional webhook requires `STRIPE_WEBHOOK_SECRET` and access to `/stripe/webhook` through any hostname-level Access policy.
- Photos currently use D1 BLOB storage. Optional Workers AI powers the read-only question assistant; it is not part of shipment calculation or fulfillment.

## Known business decisions

Missing wine recipes remain visibly unresolved; do not invent selections or copy a different club's box without approval. Keep Stripe prices and cancellation/payment states intact when they conflict with legacy records. Repeated or nonstandard PO references are preserved for staff review.

Shipment dates remain anchored to the first expected shipment plus the club cadence. Actual late fulfillment does not automatically restart the cycle. If the business instead intends three months after the last actual delivery, confirm that policy before changing schedules. The comparison screen exposes that discrepancy without fabricating history.

