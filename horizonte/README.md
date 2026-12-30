# Horizonte

Eric's personal planner (a Timestripe replacement). Not part of the Hub. Scope doc: https://claude.ai/artifact/VHUh7KTVdjGVcsLvYGQZWc · mockups: https://claude.ai/artifact/4zTphj8jvWM5wUiVjzwQf5

- Worker `horizonte`, D1 `horizonte`, live at horizonte.dos-buhos.workers.dev
- Local-first: the app keeps every task in the device's IndexedDB and works offline; changes queue in an outbox and sync through `POST /api/sync` (field-by-field, latest edit wins — `src/merge.js`)
- Sign-in: the Sign in with Google button (Google Identity Services), only `OWNER_EMAIL`. Uses its own OAuth client ("Horizonte"), no secret for sign-in: the Worker checks the ID token against Google's public keys and keeps a random session id in D1. Needs `https://horizonte.dos-buhos.workers.dev` as an Authorized JavaScript origin on the client. Without sign-in the app still works on one device
- Front end: plain JS, no build step (`public/app.js`, `public/app.css`), Geist self-hosted, service worker for offline start
- Desktop ≥900 px: list panel + timeline (Hours / Days / Weeks / Months / Quarters / Years), drag and drop. Phone: Today / Plan / Capture / Boards / Inbox, schedule sheet, swipe right = done, swipe left = delete (Undo), hold + drag to a day or hour

## Phases (from the scope doc)
1. Core planner — **this version**
2. Google Calendar two-way sync, appointments — **done**. (Reflow, which slid today's timed tasks as you finished early or ran over, was removed in v65: nothing on the calendar moves on its own.)
3. Google Tasks inbox
4. Timestripe import
5. Daily score — **done as “In review”** (day/week: time by meetings/done/open, by board and tag, targets, pushed, one suggested move; `r` on desktop, Review link on the phone's Today)
6. Voice + assistant — **MCP endpoint done** (see below)

## Assistants (MCP)
`POST /mcp/<token>` (or `POST /mcp` with `Authorization: Bearer <token>`) is a stateless MCP server over Streamable HTTP (JSON-RPC; no SSE, no sessions). Tokens are minted in Settings → Assistants (`/api/tokens`, session auth) and stored as SHA-256 in `api_tokens`; the link is shown once. Tools: `get_day`, `list_tasks`, `list_boards`, `add_task`, `update_task`, `complete_task`, `delete_task`, `day_summary`. Writes go through `applyOps` with device clock `mcp`, so devices converge and meetings push to Google Calendar. Code: `src/mcp.js`.
- Claude.ai: Settings → Connectors → Add custom connector → paste the link.
- ChatGPT: Settings → Connectors → Create (developer mode) → MCP server URL, no authentication.

## Reminders (web push)
Settings → Reminders turns push on per device (Chrome/Android/desktop; iPhone only once added to the Home Screen). Two kinds, from the 5-minute cron (`src/push.js`): a nudge 10 minutes before a timed task (meetings are left to Google Calendar) with a Done action, and a morning digest at 9:00 in the planner's time zone. VAPID keys are generated once into `meta`; subscriptions in `push_subs`; `push_sent` dedupes. Library: `@block65/webcrypto-web-push` (RFC 8291/8292 on WebCrypto). No secrets to configure. Add `--test-scheduled` to `wrangler dev` and request `/__scheduled` to run the cron locally.

## Resizing a block on the phone (v66)
Every timed block on the phone grid has a small grip at the bottom. Put a finger on it and drag (no long press): the block grows or shrinks in 15-minute steps with a tick of haptics, the time range updates live, and letting go saves it (Undo in the toast). Meetings sync the new end to Google Calendar. Desktop keeps its bottom-edge drag.

## Finished no-time tasks (v68)
A task with no time that you check off stays in the No set time list (desktop) or the unscheduled fold (phone), struck through under the open ones, so the day shows what got done without a time. The phone fold reads "3 unscheduled · 2 done". Nothing is placed on the grid.

## Overdue (v71)
Overdue means open tasks whose day or period has passed; meetings that passed are never counted (counts, week-strip dots, Late tab, desktop Overdue, past-day pills). The desktop Overdue panel groups like the phone Late tab: one head per day it was planned for, newest first ("Mon, Nov 23 · 3 days ago · 6 tasks").

## Desktop No set time fold (v73)
In desktop Hours, "No set time" folds for every day at once (folded by default, remembered per device), like the phone's unscheduled row: the row reads "No set time · 3 + 1 done ▸", a + adds to that day without opening it, and drops still land on the day.

## Pinned tasks and subtask styling (v77)
- Pin any open task (right-click → Pin to top of Inbox, or the Pin row in the task sheet). Pinned tasks (`pinned: true`) show in a Pinned group at the top of every list (Inbox, Overdue/Late, This week, This month, each board), on desktop and phone, wherever they are scheduled, until unpinned; the list below leaves them out (v79). Cards show a small pin.
- Subtasks take a colour and an emoji (`subs[i].color`, `subs[i].emoji`): right-click a subtask row on desktop, or hold it for half a second on the phone (tapping its emoji also opens the menu). No marker shows on plain subtasks (v78). Tall grid blocks show the emoji and a coloured dot.
- MCP: `pinned` on add/update and in task output; subtasks accept and return `icon` and `highlight`.

## Subtasks (v74)
A task can hold a checklist (`subs: [{ id, t, done }]`, one synced field). In the task sheet the Subtasks section sits under the Task/Meeting switch: type and Enter to add (focus stays for the next), tick, edit in place (empty removes), ✕ to remove. Cards show "2/6"; tall blocks on the hour grid list the items. The assistant tools read and write them as `subtasks`. Checking every subtask does not close the task.

## Releases
The server refuses `/api/sync` from builds older than `MIN_CLIENT` in src/worker.js (65: the last builds with reflow), answering 426; current builds send `v: BUILD` and reload on 426. Raise both when an old build must stop writing.
Every change bumps the version in three places (plus `BUILD` in app.js): `?v=` in index.html, `V` and the `SHELL` URLs in sw.js. The app re-checks the worker whenever it comes to the front and reloads itself when a new one takes control (v64), so a phone left on an old build catches up on its own.

## Dev
```
npm test                                   # merge rules
npx wrangler d1 migrations apply horizonte --local
npx wrangler dev --port 8799 --var DEV_USER:emaycotte@gmail.com --var SESSION_SECRET:x
node test/seed.mjs && node test/shots.mjs http://localhost:8799 /tmp/shots
```

## Timestripe import (done Nov 9 2026)
Read from the Timestripe web app in Eric's Chrome (read-only) and posted to `POST /api/import` with a one-time token from `import_tokens` (deleted after). Mapping: own boards → boards (buckets → sections); open board tasks → same board; past-dated open day/week/month/quarter goals with no board → **Backlog**, original date in notes; future goals keep their placement; Life horizon → Someday; recurring tasks collapsed to one; completed and untitled tasks skipped. Imported ids are `ts_<timestripe id>`, so a re-run updates instead of duplicating. Not imported: "Feature Requests" (a public board he follows) and "⭐️ Garden Project" (owned by another account).

## Phone layout (v41)
Timestripe-style: a scrolling bar at the bottom (Inbox · Hours · Days · Weeks · Months · Quarters · Years · Horizons), Hours as the default view
with a week strip (tap a day, swipe the strip for the next week, swipe the screen for the next day), an inline "Add…" row, and a floating +.
Hours shows the day as an agenda (v44): "Anytime" tasks on deck, then the scheduled items on a time rail with the now line and free gaps named; the clock button in the header switches to the hour grid.
Boards, In review and Settings live under the grid icon top-left. Tapping an empty slot in the grid opens Capture at that time.
Past days list what did not get done; dropping an Inbox task on a day stays in Hours on that day.

## Phone Hours (v48)
The phone's Hours screen is the hour grid, full height, opened at the now line. Nothing sits above it but fold rows (one 36px line each):
"N unscheduled ▸" (expands to the quick-add row and the day's untimed tasks; tap
the row when empty to add), and on past days "N not done" (open by default; drag a task forward, or open it and Remove date).
Done tasks fold under the unscheduled row. Untimed work is meant to be dragged in from Inbox or a board, so there is no on-deck list.
Bottom bar: one sideways-scrolling ribbon with every view (Inbox · Late · Hours · Days · Weeks · Months · Quarters · Years · Horizons); the current tab is kept in view.

## Phone Late tab (v50)
Open tasks whose day or period has passed (meetings excluded) get their own tab between Inbox and Hours, with the count on the bar.
They are grouped under the day they were planned for, newest first ("Yesterday", "Thursday, Nov 19 · 2 days ago", or the week/month label),
with "All to today" in the header. Rows are plain cards (no per-row button): tap to reschedule in the sheet, hold to drag onto a day or hour, swipe left to delete (Undo in the toast).
Hours and Inbox no longer carry an overdue line. Phone sheets have an × in the handle row, and dragging the handle no longer triggers the
browser's pull-to-refresh.

## Months (v62)
Months is a real calendar on both layouts: a Mon–Sun grid where meetings are colour bars (titles on desktop, bars on the phone),
each day's task load is a thin bar (desktop also prints "3 tasks · 2h", or "2 not done" in amber on a past day), today is ringed.
Tap a day to open it in Hours; drop a task on a day to schedule it. Under the grid: a roll-up line ("5 meetings · 2 done · 20 open · 13h 30m")
and the tasks placed on the month itself. Desktop shows the month's list in a column on the right; ‹ › and swipe move one month.
Weeks, Quarters and Years are still the stacked task lists.

## Phone drag: the day slides (v63)
Holding a task opens the full-screen day (`renderDayDrop`). Resting the finger on the left or right edge lights that edge and,
after the dwell, the day turns like a page: the title and the blocks of the day on screen slide out and the next day's slide in
under the task being held (`ddSwap`, 340 ms; no slide with reduced motion). The frame is drawn once and stays still: the arrows,
the two slots and the hour labels. The header keeps one height whether or not the day has a Today/Tomorrow pill, and the grid that
is leaving stops being a drop target. Same behaviour as Pulso (`mantenimiento/`), added from that app's chat at Eric's request.

## Phone density spec
One set of numbers for every phone screen (CSS under `.m`), so nothing is sized per screen:
- Grid 4px. Screen gutters 14px. List gap 0 (rows touch, hairline dividers). Section gap 12px.
- Type: screen title 17/700 (secondary 17/500 muted); row text 15/500; meta 12; micro 11; bottom bar 16/500, active 700. Line height 1.25.
- Rows (v47): flat, not boxed — 40px min, padding 5/2/5/4, hairline bottom border, no radius or shadow; title clamped to 2 lines; tags inline at the right of the title (10px chips, max 2 + "+N"); meta 11px; the default 30m duration is not shown. Meetings stay solid colour blocks (radius 8). Checkbox box 20px inside a 44px hit area.
- Controls: icon buttons 40×40 (44 hit area), text buttons 36px, segmented 36px; sheet buttons/fields 44px.
- Hours: week strip letters 11 / numbers 15 in a 32px circle; quick-add row 40px; grid 56px per hour, 36px gutter with 11px labels; fold rows 36px.
- Floating + 52px; bottom bar 44px rows + safe area.
Audit = screenshot every screen at 360/390/430, light and dark, and check: nothing overflows, no text spills its card, every tap target ≥36px visual / 44px hit, and the numbers above are the only ones in use.

## Day lists: timed first, then No set time (v80)
Every day list (desktop Days columns, past and future; phone Days and Horizons) shows what has a clock time first, meetings and timed tasks merged in time order, then the untimed tasks under a small "No set time" label (or under Targets / If there's time when the day has targets). Week, month and longer columns stay plain lists: they have no hours.

## One address, one database per person (Dec 2026)
Everyone uses https://horizonte.dosbuhos.com and signs in with Google; the account decides whose planner opens.
- One Worker (`horizonte`), one database per person. `OWNER_EMAIL` accounts use `DB` (Eric). `USERS` (JSON, Google email -> D1 binding) lists everyone else; Melanie (galeriaatelier@gmail.com) is `DB_MELANIE` (database `horizonte-melanie`).
- At sign-in the session is opened in that person's database and the cookie `hz_db` remembers which one. A session only counts in the database it was opened in, for an email mapped to that database. Sign-out or an expired session clears `hz_db`.
- The 5-minute cron (Google Calendar pull, reminders) runs once per database. One `GOOGLE_CLIENT_SECRET` serves everyone.
- Every migration must be applied to every database (`wrangler d1 migrations apply horizonte --remote`, then `horizonte-melanie`).
- To add a person: create a D1 database, apply the migrations, add a `d1_databases` entry with a new binding and a line in `USERS`. (Bindings are fixed at deploy time, so a brand-new sign-up can't get a database on its own; open sign-up would need one shared database keyed by user.)
- The domain sits on the Hub Worker, which passes every request for that host straight through (service binding `HORIZONTE`). The workers.dev address keeps working.
- The separate `horizonte-melanie` Worker is retired (no crons, nobody can sign in); `env.melanie` stays only until it is deleted in the dashboard.

## Tablets (v81)
On a touch screen wide enough for the desktop layout (iPad), pressing the Hours grid scrolls it, so a tap on empty space opens the 30-minute quick-create popover a mouse click makes.

## Full screen (v82)
A full-screen button (corner arrows, top right, next to Day in review) hides the browser address bar and tabs on iPad and desktop. Tap it again (or Esc) to exit. Hidden where the browser cannot do it (iPhone) and when running as a home-screen app, which is already full screen.

## Google Calendar first import (Dec 2026)
The first pull after linking a calendar covers 30 days back to 18 months ahead (repeating events would otherwise expand for decades) and takes at most 150 events per 5-minute run, saving its place in `meta` (`gcal_resume`) so a big calendar finishes over a few runs. Once it reaches the end, Google's sync token takes over and later pulls only fetch changes.

## Hour grid span (v83)
Hour grids (desktop Hours, phone day) run 5 AM to 11 PM and stretch earlier or later to fit anything on the days shown; a block that runs past midnight is cut at the bottom of the grid.

## v84: banded sun logo, readable finished tasks
- New mark: a half sun with bands cut out (amber on ink). `icon.svg` and the header use the one-band cut; the PNG app icons use three bands. Wordmark is lowercase "horizonte" in Geist 600; the Fraunces wordmark font is gone.
- Finished tasks no longer fade out: the card keeps its border and time block, the title turns grey with a strike-through, and the check box goes grey. Finished meetings keep their colour at slightly reduced strength with a white title.

## v85: coloured tasks on the phone hour grid
- A plain-card rule on the phone hour grid outranked the task colour, so a red task showed only a red checkbox. It now keeps the colour bar and tint there too; the tint is a little stronger everywhere (10%, 12% on the phone grid).

## v86: habits
- New record kind `habit` (server `KINDS` includes it). Fields: name, emoji, color, freq (`day` | `days` | `week`), days (Mon = 0), per (times a week), goal (`once` | `count` | `min`), target, remind (HH:MM), archived, del. Each day's progress is its own field `d<YYYY-MM-DD>`, so logs merge per day.
- Phone: a row of rings under the week strip on today (Hours). Tap logs (yes/no toggles, minutes fill to the goal, counts add one); hold for an exact amount or undo. When everything due is done it shrinks to one line. The + sheet has a "Log a habit" row.
- Habits page: grid menu → Habits (phone screen; a sheet on the computer). Streaks and the last two weeks; tap a habit to edit, archive or delete.
- Computer: "Habits today" at the top of the lists panel; right-click a habit to adjust.
- Reminders: the 5-minute cron sends a push at a habit's reminder time when it is due and not done (devices with alerts on).
- Habits never count toward Inbox or Late.

## v87: limits
- Habit goal `limit`: "no more than" caps `limDay`, `limWeek` (ISO week, Mon–Sun) and `limMonth` (calendar month); 0 = no cap. Tap adds one. Ring fills toward the tightest cap, amber at a cap, red when over. A day is a success when every cap held as of that day (streaks and the two-week grid use that).
- Limits are always shown and never count toward "all done"; on the collapsed line they stay as small tappable chips. A reminder on a limit is an evening check-in with the day's total.

## v88: monthly goals
- Habit `freq: 'month'` with `per` (1–31): "N times a month", calendar month. Shown on today until the month's N are done; the streak counts months in a row that hit N.

## v90: habits fold away
- Phone: habits moved out of the header. Today's "unscheduled" line has "Habits · n of m" on its right end (a red dot when a limit is over); tapping it opens the rings below the line (`ui.open.mhab`), tapping the left side opens the unscheduled tasks as before.
- Computer: "Habits today" in the lists panel folds with its header (`ui.dhfold`).
