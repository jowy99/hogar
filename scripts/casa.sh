#!/bin/zsh
# Arranca la app con el servidor real en local: registro, hogares, códigos, solicitudes y sincronización de verdad.
#   scripts/casa.sh            App en http://localhost:5174 · Correos de prueba en http://localhost:8787/test/mailbox
#   scripts/casa.sh limpio     Igual, borrando antes los datos guardados (server/.data)
# Los datos se guardan en server/.data entre arranques. Solo escucha en este equipo. Ctrl+C lo para todo.
cd "$(dirname "$0")/.."
DATA="$PWD/server/.data/pg"
[[ "$1" == "limpio" ]] && rm -rf "$PWD/server/.data"
mkdir -p "$PWD/server/.data"
trap 'kill 0' INT TERM EXIT
( cd server && PORT=8787 DATA_DIR="$DATA" SEED=0 CORS_ORIGINS=http://localhost:5174 APP_URL=http://localhost:5174 npm run start --silent ) &
( cd prototype && VITE_SYNC_URL=http://localhost:8787 npx vite --port 5174 --strictPort ) &
wait
