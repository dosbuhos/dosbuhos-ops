# Sereno (sereno/)

The winery's weather stations, kept in our own database. Named Sereno on 5 Dec 2026: the night watchman who called out
the hour and the weather. Worker `sereno`, D1 `sereno`, no build step. Spanish UI, phone first.

The stations upload to Weather Underground (the console's own setting); Sereno reads them back through Weather
Underground's API for station owners and stores everything in D1, so the data is ours to chart and download.
Weathercloud, where the stations also upload, has no API to read data back.

## What it keeps

| Table | What | Kept fresh by |
|---|---|---|
| `stations` | The stations to read (`ISANMI180`, Estación Dos Búhos, archive since 26 May 2025) | by hand (a migration) |
| `readings` | The live reading | the cron, every 5 minutes |
| `history` | The archive Weather Underground keeps: a record about every 15 minutes with the high, low and average of its interval, plus `rain_mm`, the rain of that interval | the cron: today once an hour, past days once |
| `daily` | Each day in one row (min/max/avg temperature, humidity, wind, gust, pressure, rain, UV, solar) | rebuilt whenever a day's archive is read |
| `history_days` | How the read of each day went: pending, partial, done, empty, error | the cron |
| `fetch_log` | Every call to the source, 14 days | the cron |

Units are metric: °C, km/h, hPa, mm, mm/h, W/m². Days are San Miguel's (UTC-6 all year).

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
   (559 days took about five hours). Yesterday is read again until two hours after midnight, then marked done. A day
   that fails is retried hourly, five times.

A refused key (401/403) or a reached limit (429) stops the run and leaves the days as they were. Calls a day once the
archive is full: 288 live plus about 26 of archive, against Weather Underground's limit of 1,500 a day and 30 a minute.

## Routes

All GET, all read-only, no sign-in (weather data; the station is already public on Weather Underground).

| Route | What |
|---|---|
| `GET /api/estado` | Per station: the last reading, calls today, the last error still standing, how far the archive got, values thrown out |
| `GET /api/ahora?e=ID` | The last reading, today so far (archive and live readings together) and yesterday |
| `GET /api/serie?e=ID&dias=1..14` | Points for charts: the 15-minute archive, then the live readings after its last record |
| `GET /api/dias?e=ID&desde=YYYY-MM-DD&hasta=YYYY-MM-DD` | Day summaries (default: the last 30 days; 1,100 days at most) |
| `GET /api/meses?e=ID` | Month summaries: rain, rainy days, frost days, extremes |
| `GET /api/csv?e=ID&t=dias\|historial\|lecturas&desde=...&hasta=...` | Download as CSV (never the `raw` column) |
| anything else | Static files in `public/` |

`e` defaults to the first active station.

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
