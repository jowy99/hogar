#!/bin/zsh
# Motor continuo de claude-local. No termina nunca por sí mismo.
# 1. Si encargos/cola.txt tiene líneas, ejecuta la primera (nombre de encargo sin .md) y la quita.
# 2. Si la cola está vacía, genera y ejecuta un repaso del siguiente archivo de la lista (round robin),
#    saltando los que no han cambiado desde su último informe.
# Parar: touch encargos/PARAR
cd "$(dirname "$0")/.."
LOG=encargos/logs/motor.log
QUEUE=encargos/cola.txt
touch $QUEUE
mkdir -p reviews/auto encargos/repasos
while pgrep -f "scripts/cola.sh" >/dev/null; do sleep 30; done

repaso_brief() {  # $1 archivo  $2 salida-brief  $3 informe
  local f=$1 kind
  case $f in
    prototype/src/screens/*|prototype/src/ui/*|prototype/src/styles/*) kind=front ;;
    server/*) kind=back ;;
    *) kind=core ;;
  esac
  {
    echo "# Repaso automático · \`$f\`"
    echo
    echo "Actúas como **revisor**. Lee SOLO \`$f\` (por partes con offset/limit si es largo) y, si lo necesitas, como mucho otro archivo que importe. **No cambies ningún archivo de código.** Escribe tu informe en \`$3\` (sobrescríbelo)."
    echo
    echo "Formato del informe: una línea de título y una lista de hallazgos. Cada hallazgo: \`[gravedad alta|media|baja] línea N · qué falla · escenario concreto que lo provoca · arreglo propuesto en una frase\`. Si no encuentras nada sólido, escribe «Sin hallazgos». **No inventes**: cada hallazgo debe citar la línea y el código real. Máximo 10 hallazgos, los más graves primero."
    echo
    echo "Busca:"
    case $kind in
      front) cat <<'EOF'
- Accesibilidad: botones sin nombre accesible, objetivos menores de 44 px, foco no visible, `role` o `aria-*` incorrectos, texto que depende solo del color.
- Espaciado: márgenes, padding o gap con valores sueltos incoherentes con el resto del archivo, espacios dobles entre bloques, huecos que aparecen si un elemento opcional no se pinta.
- Responsive: anchos fijos en px que puedan desbordar a 320 px, textos largos sin `min-width:0`, `overflow-wrap` o recorte, rejillas sin versión móvil, `100vh` en vez de `100dvh`, falta de `env(safe-area-inset-*)` en elementos fijos.
- Colores sueltos (`#...`, `rgb(...)`) en vez de variables de `tokens.css`.
- Estados: vacío, cargando, error y sin conexión que falten o no se distingan.
- Lógica de React: claves inestables, efectos sin limpiar, estado derivado duplicado.
EOF
      ;;
      back) cat <<'EOF'
- Seguridad: comprobación de rol, hogar, cuenta y audiencia en cada acción; entrada sin validar; inyección SQL; rutas de archivo construidas con datos del usuario; tamaños o tipos MIME sin límite; secretos en el código; mensajes de error que filtran datos.
- Autorización: un usuario que pueda leer o modificar datos de otro hogar o de una audiencia que lo excluye.
- Concurrencia y idempotencia: reintentos que duplican, versiones que no se comprueban.
- Errores: excepciones sin capturar, promesas sin `await`, respuestas sin código de estado correcto.
EOF
      ;;
      core) cat <<'EOF'
- Errores de lógica con un caso concreto: fechas y zonas horarias, límites (vacío, uno, iguales), orden no determinista, mutación de argumentos.
- Seguridad de datos: información de una audiencia que se filtra a quien no debe verla; datos de otra persona copiados donde no toca.
- Simplificación: código duplicado o bucles innecesarios (solo si el cambio es claro y seguro).
EOF
      ;;
    esac
  } > $2
}

ls prototype/src/core/*.ts prototype/src/core/*/*.ts prototype/src/state/*.ts prototype/src/screens/*.tsx prototype/src/ui/*/*.tsx prototype/src/ui/*/*.css prototype/src/styles/*.css server/src/*.ts server/src/*/*.ts 2>/dev/null | grep -v '[.]test[.]ts$' > encargos/repasos/archivos.txt
FILES=( $(cat encargos/repasos/archivos.txt) )
TOTAL=${#FILES}
i=0
while [[ ! -f encargos/PARAR ]]; do
  N=$(head -1 $QUEUE)
  if [[ -n $N ]]; then
    sed -i '' 1d $QUEUE
    echo "== $N · $(date '+%d %H:%M') inicio" >> $LOG
    scripts/claude-local.sh "$N" "encargos/$N.md"
    TSC=$(cd prototype && npx tsc -b 2>&1 | tail -5)
    TESTS=$(grep -o 'src/core/[A-Za-z]*\.test\.ts' "encargos/$N.md" | head -1)
    RES="(sin pruebas unitarias)"
    [[ -n $TESTS ]] && RES=$(cd prototype && npx vitest run "$TESTS" 2>&1 | grep -E 'Tests|FAIL|✗|×' | head -15)
    { echo "-- tsc: ${TSC:-ok}"; echo "-- pruebas: $RES"; echo "== $N · $(date '+%H:%M') fin"; } >> $LOG
    continue
  fi
  idx=$(( i % TOTAL + 1 )); i=$(( i + 1 ))
  f=$FILES[$idx]
  slug=$(echo $f | tr / _ | sed 's/[.][a-z]*$//')
  rep=reviews/auto/$slug.md
  if [[ -f $rep && $rep -nt $f ]]; then
    (( i % TOTAL == 0 )) && sleep 300   # vuelta completa sin cambios: espera antes de repetir
    continue
  fi
  brief=encargos/repasos/$slug.md
  repaso_brief $f $brief $rep
  echo "== repaso $f · $(date '+%d %H:%M')" >> $LOG
  scripts/claude-local-repaso.sh "repaso-$slug" $brief
done
echo "== MOTOR PARADO $(date '+%d %H:%M')" >> $LOG
