#!/bin/zsh
# Uso: scripts/ui.sh TASK-026-F1 ... — un encargo cada vez, con el árbol limpio.
# Solo se confirma si claude-local acaba, no se sale de sus archivos y pasan tipos, lint, pruebas y E2E.
# Tres intentos con los fallos devueltos; si no, se guarda el parche y se deja todo como estaba.
# CHECK: server en el encargo → pruebas y tipos del servidor y contratos, sin E2E por encargo. Los documentos, encargos e informes no los puede editar.
cd "$(dirname "$0")/.."; setopt null_glob; export CLAUDE_CODE_MAX_OUTPUT_TOKENS=10000; # reserva menos salida: queda más contexto útil
 L=encargos/logs; R=$L/ui.log; LIMITE=2700; ZONAS=(prototype scripts server contracts)
campo(){ sed -n "s/^$1: *//p" encargos/$2.md | head -1 }
anota(){ echo "$(date +%H:%M) $*" >> $R }
matar(){ local h; for h in $(pgrep -P $1); do matar $h; done; kill $1 2>/dev/null }
for N in "$@"; do
  FILES=(${=~$(campo FILES $N)}); E2E=$(campo E2E $N); CHECK=$(campo CHECK $N); PATCH=$(campo PATCH $N); PRE=$(campo PRE $N); : > $L/fallos-$N.txt
  [[ -n $(git status --porcelain -- $ZONAS) ]] && { anota "$N ÁRBOL SUCIO, paro"; exit 1 }
  anota "$N inicio"
  [[ -n $PATCH ]] && { git apply --3way encargos/parches/$PATCH.patch >> $L/$N.log 2>&1 || anota "$N el parche previo no aplica"; git reset -q }
  if [[ -n $PRE ]]; then
    : > $L/avisos-${N#TASK-026-}.txt
    for v in ${=PRE}; do for c in "movil costa claro" "movil costa oscuro" "mini oliva oscuro" "movil lavanda claro" "pc citrico oscuro"; do
      { echo "## $v $c"; npm --prefix prototype run -s capturas -- $v ${=c} 2>&1 | grep -v CAPTURA | head -12; } >> $L/avisos-${N#TASK-026-}.txt
    done; done
  fi
  OK=0
  for I in 1 2 3; do
    P="Lee encargos/$N.md y haz exactamente lo que pide. No hagas preguntas."
    [[ $I -gt 1 ]] && P="$P Es el intento $I: tu trabajo anterior sigue en el árbol. Lee encargos/logs/fallos-$N.txt y corrige esos fallos en el código, nunca en las pruebas."
    ~/.local/bin/claude-local -p "$P" --max-turns 120 --permission-mode acceptEdits \
      --allowedTools Read Write Edit Glob Grep "Bash(ls:*)" "Bash(grep:*)" "Bash(npm --prefix prototype run capturas:*)" "Bash(npm --prefix prototype run check:*)" "Bash(npm --prefix prototype run -s check:*)" "Bash(npm run capturas:*)" "Bash(npm run check:*)" "Bash(cd prototype:*)" \
      --disallowedTools "Bash(npm run dev:*)" "Bash(git:*)" "Edit(./*.md)" "Edit(./project.json)" "Edit(./encargos/**)" "Edit(./reviews/**)" "Edit(./scripts/**)" "Edit(./.claude/**)" WebSearch WebFetch Agent < /dev/null > $L/$N-$I.log 2>&1 &
    PID=$!; T=0; while kill -0 $PID 2>/dev/null; do sleep 10; T=$((T+10)); [[ $T -ge $LIMITE ]] && { matar $PID; anota "$N intento $I: tiempo agotado"; break } done
    wait $PID 2>/dev/null; X=$?; : > $L/fallos-$N.txt; F=$L/fallos-$N.txt
    [[ $X -ne 0 ]] && echo "claude-local acabó con código $X: $(tail -1 $L/$N-$I.log | cut -c1-160)" >> $F
    grep -q 'ESTADO: HECHO' $L/$N-$I.log || echo "Falta la línea final ESTADO: HECHO" >> $F
    git status --porcelain -z -uall -- $ZONAS | tr '\0' '\n' | cut -c4- | while read -r f; do
      [[ -n $f && -z ${(M)FILES:#$f} ]] || continue
      anota "$N descarto $f"; git ls-files --error-unmatch "$f" >/dev/null 2>&1 && git checkout -q -- "$f" || mv "$f" $L/
    done
    [[ -z $(git status --porcelain -- $FILES) ]] && echo "No has cambiado ningún archivo" >> $F
    if [[ $CHECK = server ]]; then
      { npm --prefix server test && npm --prefix server run typecheck && npm --prefix contracts test } > $L/check-$N.log 2>&1 || { echo "## servidor"; grep -E '^✖|not ok|error TS|AssertionError|Error:|expected|actual' $L/check-$N.log | cut -c1-220 | head -30; } >> $F
    fi
    if ! npm --prefix prototype run -s check > $L/check-$N.log 2>&1; then { echo "## check"; grep -iE "error|FAIL|×|AssertionError" $L/check-$N.log | head -20; } >> $F
    elif [[ $CHECK != server ]]; then
      (cd prototype && npx playwright test --reporter=line -g "$E2E") > $L/e2e-$N.log 2>&1 || { echo "## E2E"; tr '\r' '\n' < $L/e2e-$N.log | sed $'s/\x1b\\[[0-9;]*[A-Za-z]//g' | grep -E '^ +[0-9]+\) \[|Error:|Expected|Received|waiting for|> +[0-9]+ \||failed|passed' | cut -c1-260 | head -50; } >> $F
    fi
    if [[ ! -s $F ]]; then OK=1; break; fi
    anota "$N intento $I no pasa: $(head -1 $F | cut -c1-110)"
  done
  if [[ $OK = 1 ]]; then
    git add -- $FILES && git commit -qm "$(campo COMMIT $N)

Encargo: encargos/$N.md

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" && anota "$N commit $(git rev-parse --short HEAD)"
  else
    git diff -- $FILES > encargos/parches/$N.fallido.patch; for f in $FILES; do git ls-files --error-unmatch "$f" >/dev/null 2>&1 && git checkout -q -- "$f" || { [[ -e $f ]] && mv "$f" $L/ }; done; anota "$N FALLO, árbol restaurado (parche guardado)"
  fi
done
(cd prototype && npx playwright test --reporter=line) > $L/e2e-final.log 2>&1; anota "E2E COMPLETAS: $(tr '\r' '\n' < $L/e2e-final.log | grep -E '^ +[0-9]+ (passed|failed)' | tr -s ' \n' ' ')"
anota "FIN"
