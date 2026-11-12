#!/bin/zsh
# Uso: scripts/claude-local.sh <nombre> <archivo-de-encargo>
# Lanza claude-local (modelo local de LM Studio) en la raíz del proyecto con herramientas acotadas.
cd "$(dirname "$0")/.."
N=$1; BRIEF=$2
PROMPT="Lee $BRIEF y haz exactamente lo que pide. Lee solo los archivos que cita; si uno es largo, léelo por partes con offset/limit. Al terminar, resume en 5 líneas qué has escrito."
~/.local/bin/claude-local -p "$PROMPT" --max-turns 120 --permission-mode acceptEdits \
  --allowedTools "Read" "Write" "Edit" "Glob" "Grep" "Bash(ls:*)" "Bash(cat:*)" "Bash(head:*)" "Bash(wc:*)" "Bash(npm:*)" "Bash(node:*)" "Bash(mkdir:*)" \
  > encargos/logs/$N.log 2>&1
echo "exit $?" >> encargos/logs/$N.log
