#!/bin/zsh
# Vigila la cola de claude-local: al acabar cada encargo comprueba tipos, lint y pruebas y, si pasan, hace su commit.
# Si algo falla no hay commit y queda anotado en encargos/logs/commits.log. Uso: scripts/commits.sh <último encargo>
cd "$(dirname "$0")/.."
LAST=$1; LOG=encargos/logs/commits.log; DONE=encargos/logs/commits.hechos; touch $DONE
typeset -A MSG=(
  TASK-026-V1 "style(añadir): barra de añadir rápido anclada y con una acción clara"
  TASK-026-V2 "style(popups): cabecera, campos y acción principal de todas las hojas"
  TASK-026-V3 "feat(tareas): popup de añadir con atajos de día, duración y persona"
  TASK-026-V4 "style(menú): plantillas y propuesta de semana con sus platos"
  TASK-026-V5 "feat(hoy): vista de semana con tira de días y días compactos"
  TASK-026-V6 "style(compra): resumen, filas y comprado con mejor jerarquía"
  TASK-026-V7 "style(recetas): portada, acciones y contenido de la receta"
  TASK-026-V8 "style(acceso): acceso y registro en móvil"
  TASK-026-V9 "fix(temas): contraste y colores fijos en claro y oscuro"
  TASK-026-V10 "style(ui): espaciados según la escala"
  TASK-026-V11 "style(hoy): menú de la semana con aire y jerarquía"
)
while true; do
  for N in $(grep -oE "TASK-[0-9]+-[A-Z0-9]+ · [0-9:]+ fin" encargos/logs/cola.log | awk '{print $1}' | grep TASK-026); do
    grep -qx "$N" $DONE && continue
    echo "$N" >> $DONE
    FILES=$(git status --porcelain -- prototype/src prototype/scripts | wc -l)
    [[ $FILES -eq 0 ]] && { echo "$N · sin cambios" >> $LOG; continue }
    if npm --prefix prototype run -s check > encargos/logs/check-$N.log 2>&1; then
      git add -A prototype/src prototype/scripts
      git commit -qm "${MSG[$N]:-style(ui): $N}

Encargo: encargos/$N.md

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" && echo "$N · commit $(git rev-parse --short HEAD)" >> $LOG
    else
      echo "$N · NO PASA la comprobación, sin commit (check-$N.log)" >> $LOG
    fi
  done
  grep -qx "$LAST" $DONE && break
  sleep 8
done
