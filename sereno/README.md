# Sereno (sereno/)

The winery's weather stations, kept in our own database. Named Sereno on 5 Dec 2026: the night watchman who called out
the hour and the weather. Worker `sereno`, D1 `sereno`, no build step. Spanish UI, phone first.
Live at https://sereno.dos-buhos.workers.dev/ (outside the Hub, no sign-in: it only reads, and the station is already
public on Weather Underground).

The stations upload to Weather Underground (the console's own setting); Sereno reads them back through Weather
Underground's API for station owners and stores everything in D1, so the data is ours to chart and download.
Weathercloud, where the stations also upload, has no API to read data back.

## What it keeps

| Table | What | Kept fresh by |
|---|---|---|
| `stations` | The stations to read (`ISANMI180`, Estación Dos Búhos, archive since 26 May 2025) | by hand (a migration) |
| `readings` | The live reading | the cron, every 5 minutes |
| `history` | The archive Weather Underground keeps: a record about every 5 minutes (about 280 a day) with the high, low and average of its interval, plus `rain_mm`, the rain of that interval | the cron: today once an hour, past days once |
| `daily` | Each day in one row (min/max/avg temperature, humidity, wind, gust, pressure, rain, UV, solar) | rebuilt whenever a day's archive is read |
| `history_days` | How the read of each day went: pending, partial, done, empty, error | the cron |
| `fetch_log` | Every call to the source, 14 days | the cron |

Units are metric: °C, km/h, hPa, mm, mm/h, W/m². Days are San Miguel's (UTC-6 all year).

`history` and `readings` are ordinary (rowid) tables on purpose: a row is about 1.1 KB with its `raw`, and as WITHOUT
ROWID tables every row spilled to an overflow page of its own, 4.7 KB a row (migration 0002). The whole archive since
May 2025 is about 190 MB.

## What is checked

The station sends spikes (20 Nov 2026: 1,250 mm of rain and a UV index of 191; 23 and 24 Nov: 240 km/h wind).
`src/limpieza.js` has a plausible range per measurement: a value outside it is stored as NULL and its column is named in
the row's `flags`, so no sum or maximum includes it. The observation exactly as it arrived stays in `raw`.

Rain is the hard one. The station counts rain since local midnight; a spike stays in that counter until the next
midnight. So the rain of a record (`history.rain_mm`) is the counter's increase since the record before, and a jump of
more than 60 mm between two records is thrown out while the count goes on from the new level. A day's rain
(`daily.rain_mm`) is the sum of those increases, not the counter's last value.

## The cron

Every 5 minutes (`src/colecta.js`), per active station:

1. `observations/current` into `readings`.
2. `history/all` for today when its last read is 55 minutes old.
3. Past days still to read, newest first, ten per run. The first runs fill the archive back to `backfill_from`
   (559 days, about five hours). Yesterday is read again until two hours after midnight, then marked done. A day
   that fails is retried hourly, five times.

A refused key (401/403) or a reached limit (429) stops the run and leaves the days as they were. Calls a day once the
archive is full: 288 live plus about 26 of archive, against Weather Underground's limit of 1,500 a day and 30 a minute.

## Routes

All GET, all read-only, no sign-in (weather data; the station is already public on Weather Underground).

| Route | What |
|---|---|
| `GET /api/estado` | Per station: the last reading, calls today, the last error still standing, how far the archive got, values thrown out |
| `GET /api/ahora?e=ID` | The last reading, today so far (archive and live readings together) and yesterday |
| `GET /api/serie?e=ID&dias=1..14` | Points for charts: the archive (every record up to 3 days, one point per 15 minutes on a week, per 30 on two), then the live readings after its last record |
| `GET /api/dias?e=ID&desde=YYYY-MM-DD&hasta=YYYY-MM-DD` | Day summaries (default: the last 30 days; 1,100 days at most) |
| `GET /api/meses?e=ID` | Month summaries: rain, rainy days, frost days, extremes |
| `GET /api/csv?e=ID&t=dias\|historial\|lecturas&desde=...&hasta=...` | Download as CSV (never the `raw` column) |
| anything else | Static files in `public/` |

`e` defaults to the first active station.

## The screen

One page (`public/`), no framework, no build. Top to bottom:

- **The call.** The band on top is the sky at the station (day, dusk or night, read from the station's own sun sensor,
  the clock as fallback) and on it the sereno's call: the hour of the last reading and how it is ("Las 5:44 de la
  tarde / y sereno"; "y lloviendo" when rain is falling, "y helando" at 0° or below, "y con viento" from 40 km/h gusts).
  When the station has not reported for 25 minutes it says so instead. Then the temperature and today's range.
- **Now.** Humidity and dew point, wind (the arrow points where it blows to, the word says where it comes from) and
  gusts, today's rain, pressure and its three-hour trend, UV, solar radiation.
- **Hora por hora.** One measure at a time (temperature with dew point, humidity, wind with gusts, rain by the hour,
  pressure, sun) over 24 hours, 3 days or 7. The pointer or the arrow keys pick a time; a gap in the data is a gap in
  the line. Each chart has its table.
- **Día por día.** A month at a time (‹ ›): each day's low-to-high bar with the zero line marked, and the rain per day.
- **Mes por mes.** Rain (a bar), extremes, rainy days and frost days.
- **Los datos.** Whether the station is reporting, how far the archive got, how many records had an impossible value,
  calls used today, and the CSV downloads.

Colour: each measure has one colour wherever it is drawn (temperature orange, dew point aqua, rain blue, wind violet,
gusts magenta, pressure green, sun yellow), stepped for the light and the dark surface; the pairs that share a chart
were checked for colour-blind separation. Text is never in a measure's colour. Never two scales on one plot.
Archivo (self-hosted, OFL). Installable (`manifest.webmanifest`, icons: the lantern).

## Bindings

- `DB`: D1 `sereno` (migrations in `migrations/`; apply to the remote database and record in `d1_migrations`).
- `WU_API_KEY`: account Secrets Store. Weather Underground → Member Settings → API Keys, signed in as
  cabosari@dosbuhos.com. Only the cron uses it; the key travels in the URL of each call, so no URL is ever logged and
  error texts are stripped of anything shaped like a key.
- Cron: `*/5 * * * *`.
- Secrets on the Worker itself: none.

## Adding a station

Turn on Weather Underground on the station's console (http://192.168.1.1 from the console's own Wi-Fi: station ID and
key from wunderground.com → My Devices), then add a row to `stations` in a new migration with its Weather Underground
id and the first day it has data. The cron fills its archive from there.

## Local

```
npm install
printf 'WU_API_KEY=...\n' > .dev.vars     # never commit it
npx wrangler d1 migrations apply sereno --local
npm run dev                                # then open /__scheduled?cron=*/5+*+*+*+* to run the collector once
npm test                                   # node --test, D1 stood in by node:sqlite, the source by made-up answers
```

To work on the screen without a key or a Cloudflare login: `node scripts/demo.mjs` (then http://localhost:8788/) runs
the real collector and Worker against 75 days of made-up weather in memory, spikes and a station outage included.
`node scripts/demo.mjs 2026-12-05T22:40` pretends it is that local time (night band); `VACIA=1` starts with no
readings; `A_MEDIAS=1` leaves the archive half read.
