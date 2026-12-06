# Sereno

El tiempo en la estación de Dos Búhos, guardado en nuestra propia base y dibujado para verse.
En vivo: https://sereno.dos-buhos.workers.dev/ (solo lectura, sin login, fuera del Hub).

## Qué hace

- **Colecta** (cron cada 5 minutos, `src/colecta.js`): la lectura en vivo de la estación en Weather Underground, el
  archivo de cada día (un registro cada 5 minutos, desde el primer día de la estación), el pronóstico
  (`src/pronostico.js`: MET Noruega hora por hora, Weather Underground a cinco días) y el clima de la zona desde 1981
  (`src/clima.js`: NASA POWER, ocho años por vuelta y después una vez por semana).
- **Limpieza** (`src/limpieza.js`): un valor fuera de lo posible se guarda como vacío y se anota; el original queda en `raw`.
- **Resúmenes** (`src/resumen.js`): cada día en una fila (`daily`) y en 24 (`hourly`), con horas de helada, de frío, de sol,
  energía solar y recorrido del viento. Si cambia el resumen se sube `VERSION` y los días viejos se rehacen solos.
- **Aviso de helada** (`src/consultas.js`, `pronostico`): el primer pronóstico de cada día se guarda y se compara con lo
  medido; con cinco noches comparadas, la mínima pronosticada se corrige con ese error antes de avisar.

## Pantalla (`public/`)

Sin paso de build: módulos ES y SVG a mano. Dos temas que siguen al sol de la estación.
`#/ahora` lectura, cielo del día, instrumentos y la línea de tiempo medido + pronóstico · `#/pronostico` ·
`#/satelite` (Leaflet en `vendor/`, GOES de NOAA y NASA, radar de RainViewer) · `#/historial/mes|anio|todo` ·
`#/vinedo` · `#/datos` (estado y descargas CSV).

## Rutas

`GET /api/estado · ahora · serie · pronostico · diario · dias · meses · clima · alfombra · rosa · csv` (ver `src/worker.js`).

## Bindings y secretos

- `DB`: D1 `sereno` (migraciones en `migrations/`, aplicadas a mano y anotadas en `d1_migrations`).
- `WU_API_KEY`: del Secrets Store de la cuenta. Es el único secreto. MET Noruega y NASA POWER no piden llave.
- MET Noruega pide identificarse (`User-Agent: Sereno/1.0 https://dosbuhos.com`), no preguntar antes de que venza la
  respuesta y dar crédito (CC BY 4.0). Eric aceptó sus condiciones el 5 dic 2026.

## Una estación más

Darla de alta en Weather Underground y agregar su fila a `stations` (id, nombre, lat, lon, elev_m, backfill_from) en una migración nueva.

## En local

`npm test` · `npm run check` (dry-run) · `npm run demo` levanta la pantalla con un año y medio de clima inventado
(`node scripts/demo.mjs 2026-12-05T12:40` finge esa hora; la base queda en `/tmp`).
