#!/bin/zsh
# Uso: scripts/claude-local-repaso.sh <nombre> <archivo-de-encargo>
# Repaso de solo lectura: sin acceptEdits; solo puede escribir su informe en reviews/auto/.
# (18-11-2026: un repaso con acceptEdits reescribió código del servidor que no debía tocar.)
cd "$(dirname "$0")/.."
N=$1; BRIEF=$2
PROMPT="Lee $BRIEF y haz exactamente lo que pide. Lee solo los archivos que cita; si uno es largo, léelo por partes con offset/limit. No modifiques ningún archivo salvo tu informe en reviews/auto/."
~/.local/bin/claude-local -p "$PROMPT" --max-turns 60 --permission-mode default \
  --allowedTools "Read" "Glob" "Grep" "Write(reviews/auto/**)" "Edit(reviews/auto/**)" \
  > encargos/logs/$N.log 2>&1
echo "exit $?" >> encargos/logs/$N.log
