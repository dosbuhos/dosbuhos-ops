#!/bin/sh
# Runs the walks of the live screens on the invented model, each one on servers of its own (a walk saves things, and the
# next one must start from the same day). Usage: sh paseos.sh [walk ...]   (all of them when none is named)
cd "$(dirname "$0")" || exit 1
falla=0
for p in ${@:-tareas inicio buzon formas cuentas directorio ventas prospectos plan recursos ajustes admin paseo}; do
  DATOS=modelo SERVIR=1 node app.mjs > /tmp/paseo-dir.txt 2>&1 & d=$!
  DATOS=modelo:rep SERVIR=1 node app.mjs > /tmp/paseo-rep.txt 2>&1 & r=$!
  sleep 2
  printf '%s: ' "$p"; node "$p.mjs" "$(head -1 /tmp/paseo-dir.txt)" "$(head -1 /tmp/paseo-rep.txt)" 2>&1 | tail -3 | cut -c1-1500 || falla=1
  kill $d $r 2>/dev/null; wait $d $r 2>/dev/null
done
exit $falla
