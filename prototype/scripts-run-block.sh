#!/bin/zsh
# Uso: ./scripts-run-block.sh B1 "instrucciones extra opcionales"
cd "$(dirname "$0")"
B=$1; EXTRA=${2:-}
PROMPT="Eres el agente de frontend del prototipo. Lee CLAUDE.md y la sección $B de docs/BLOQUES.md (si existe docs/$B.md, ese archivo manda). Haz SOLO el bloque $B, completo. Lee el código existente que necesites antes de escribir. Trabaja hasta que 'npm run check' pase (en B1 crea tú ese script). Al final añade tu entrada en docs/PROGRESO.md. $EXTRA"
~/.local/bin/claude-local -p "$PROMPT" --max-turns 120 --permission-mode acceptEdits \
  --allowedTools "Read" "Write" "Edit" "Glob" "Grep" "Bash(npm:*)" "Bash(npx:*)" "Bash(node:*)" "Bash(ls:*)" "Bash(cat:*)" "Bash(mkdir:*)" "Bash(rm:*)" "Bash(mv:*)" "Bash(cp:*)" "Bash(head:*)" "Bash(tail:*)" "Bash(grep:*)" \
  > docs/logs/$B.log 2>&1
echo "exit $?" >> docs/logs/$B.log
