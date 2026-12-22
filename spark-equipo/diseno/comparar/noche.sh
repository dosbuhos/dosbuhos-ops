#!/bin/sh
# The night simulation (Eric, 22 Dec 2026): the walks, a rep's day on purpose (dia.mjs) and the monkey (mono.mjs) for
# Dirección, a rep and an admin who also sells (Carlos), on the phone and on the computer, each on servers of its own.
# Usage: sh noche.sh [first seed] [last seed] [taps]     Results and pictures of each failure: $OUT (/tmp/spark-noche).
cd "$(dirname "$0")" || exit 1
OUT=${OUT:-/tmp/spark-noche}; export OUT; mkdir -p "$OUT"
for rol in modelo modelo:rep modelo:carlos; do
  n=$(echo "$rol" | sed 's/modelo:\{0,1\}//'); n=${n:-dir}
  for ancho in 390 1366; do
    DATOS=$rol SERVIR=1 node app.mjs > "$OUT/srv.txt" 2>&1 & s=$!; sleep 2; u=$(head -1 "$OUT/srv.txt")
    node dia.mjs "$u" $ancho > "$OUT/dia-$n-$ancho.json" 2>&1
    kill $s 2>/dev/null; wait $s 2>/dev/null
    for semilla in $(seq ${1:-1} ${2:-3}); do
      DATOS=$rol SERVIR=1 node app.mjs > "$OUT/srv.txt" 2>&1 & s=$!; sleep 2; u=$(head -1 "$OUT/srv.txt")
      ROL=$n node mono.mjs "$u" $ancho ${3:-250} $semilla > "$OUT/mono-$n-$ancho-$semilla.json" 2>&1
      kill $s 2>/dev/null; wait $s 2>/dev/null
    done
  done
done
# one line per thing that broke, with how many runs saw it
node -e "
const fs = require('fs'), out = process.env.OUT, n = new Map();
for (const f of fs.readdirSync(out).filter((f) => f.endsWith('.json'))) { const t = fs.readFileSync(out + '/' + f, 'utf8'); let d; try { d = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch { n.set('no terminó: ' + f, 1); continue; }
  for (const x of d.fallas || []) { const k = x.replace(/\d+ ms/, 'N ms'); n.set(k, (n.get(k) || 0) + 1); } }
const L = [...n].sort((a, b) => b[1] - a[1]); console.log(L.length ? L.map(([k, v]) => v + ' × ' + k).join('\n') : 'Nada se rompió.');
" | tee "$OUT/resumen.txt"
