# UX and UI rules for Dos Búhos apps

Every screen in every app follows these. Check a change against them before pushing; a feature is not done until it
passes the review at the bottom. They come from how well-made mobile apps (HubSpot and Pipedrive mobile, Linear, Apple's
Human Interface Guidelines, Material 3) handle the same problems.

## 1. Mobile first
- Design at 360 px wide first, then widen. Staff use phones, often with large system text and dark mode.
- Nothing may run off the screen or scroll sideways. Tabs, chips and badges wrap or shorten; long text wraps.
- Touch targets are at least 44 × 44 px with 8 px between them. One-handed: primary actions sit low on the screen.
- Respect dark mode with the same care as light. Selected states must be readable in both.

- Readable over compact (Eric, Dec 2026): names, questions and notes get a full row and wrap; never cut a name to
  "mag…". A card can have several rows; no narrow side columns (time, tags, grades) squeezing the text.
- Buttons in a card or sheet are full-width rows (or equal halves of one row), never a mix of stacked and floating.

## 2. Lists show, sheets edit
- A list card is for scanning: who, what they want, the one number that matters, status, last activity. Four to six
  lines, not a form.
- Each card has at most two actions: the main one (Actualizar, Responder) and the most useful shortcut (WhatsApp, Correo).
- Editing happens in a bottom sheet (phone) or side panel (desktop) opened from the card, with a sticky Guardar at the
  bottom. Never put a full form inside every card of a list.
- Tapping the card's title opens the full detail.

## 3. Show real data, never promises
- Never show an empty field with "it will be calculated". If the system estimates something, show the estimate as a
  real value, say who estimated it ("Estimado por Claude") and let the person change it.
- Empty states say what is going on and what to do next, in one line.
- Errors say what happened and how to fix it, next to the thing that failed.

## 4. Choosing things
- Edit forms stay compact: status, type, priority and people are dropdowns (Eric's call, Dec 2026). Order: status,
  what happened, when, value, then the secondary dropdowns two per row. Tappable rows only for a 2 to 3 option choice
  that is the whole point of the screen.
- Only show options that make sense for the current item (stages depend on the type).
- Required input is marked and checked before saving, with the reason in plain words.
- Labels sit above fields. Placeholder text is an example, never the label.
- A short choice (who has it: 7 people) opens as a list right under the field, not the phone's full-screen picker;
  one tap on a name saves it, with Deshacer. "Who has it" sits on every card as its own row (Eric's call, Dec 2026).

## 5. Hierarchy and density
- One primary button per screen or sheet (filled); the rest are outline or text buttons.
- Type scale: title, body, small. Don't invent sizes per screen. Numbers use tabular figures.
- Spacing on a 4 px grid; 12 to 16 px card padding on phone.
- Color carries meaning, not decoration: red = needs attention now, green = money won, muted = done. Never color alone:
  pair it with a word or an icon.
- Progressive disclosure: secondary details go behind "Más detalles", long text behind "Leer más".

## 6. Navigation and filters
- Tabs are for the main states the user moves things through, and they match the status names exactly.
- Filters live behind one Filtrar button that opens a sheet; active filters show as removable chips. No rows of
  toggles hogging the top of the screen.
- Every filtered view has an address that can be shared.

## 7. Words
- Spanish for staff, sentence case, plain verbs. A button says what happens ("Guardar", "Mandar por WhatsApp").
- The same thing has the same name everywhere (tab, status chip, toast, shared link).

## Review before shipping
1. Screenshot at 360 px dark and 390 px light, plus 1366 px desktop. Look at them.
2. No horizontal overflow, no clipped text, no invisible selected states.
3. Each card readable in under 3 seconds; the main action reachable with the thumb.
4. Every new field or number shows real data or a clear empty state.
5. Walk the main task end to end (e.g. update a lead) and count taps; cut any that don't earn their place.
