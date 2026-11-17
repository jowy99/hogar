#!/bin/zsh
# Uso: scripts/cola.sh TASK-007-P2 TASK-008-M1 ...
# Ejecuta encargos de claude-local en orden. Espera a que acabe cualquier ejecución previa.
# Tras cada uno anota en encargos/logs/cola.log el resultado de tsc y de sus pruebas.
cd "$(dirname "$0")/.."
LOG=encargos/logs/cola.log
while pgrep -f "scripts/claude-local.sh" >/dev/null; do sleep 20; done
for N in "$@"; do
  echo "== $N · $(date '+%H:%M') inicio" >> $LOG
  scripts/claude-local.sh "$N" "encargos/$N.md"
  TSC=$(cd prototype && npx tsc -b 2>&1 | tail -5)
  TESTS=$(grep -o 'src/core/[A-Za-z]*\.test\.ts' "encargos/$N.md" | head -1)
  if [[ -n $TESTS ]]; then
    RES=$(cd prototype && npx vitest run "$TESTS" 2>&1 | grep -E 'Tests|FAIL|✗|×' | head -15)
  else
    RES="(sin pruebas unitarias)"
  fi
  { echo "-- tsc: ${TSC:-ok}"; echo "-- pruebas: $RES"; echo "== $N · $(date '+%H:%M') fin"; } >> $LOG
done
echo "== COLA TERMINADA $(date '+%H:%M')" >> $LOG
