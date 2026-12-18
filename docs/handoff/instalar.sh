#!/usr/bin/env bash
# Instala as skills do Aldenor (docs/handoff/skills/) num destino.
# Uso: bash docs/handoff/instalar.sh [destino]
# Padrão: ~/workspace/custom-skills
# Segurança: nunca apaga nem sobrescreve skill existente sem avisar;
# skill que já existe no destino é pulada e reportada.
set -euo pipefail

ORIGEM="$(cd "$(dirname "$0")/skills" && pwd)"
DESTINO="${1:-$HOME/workspace/custom-skills}"

mkdir -p "$DESTINO"
instaladas=0
puladas=0
for dir in "$ORIGEM"/*/; do
  nome="$(basename "$dir")"
  if [ -e "$DESTINO/$nome" ]; then
    echo "PULADA (já existe, nada apagado): $nome"
    puladas=$((puladas + 1))
  else
    cp -R "$dir" "$DESTINO/$nome"
    echo "instalada: $nome"
    instaladas=$((instaladas + 1))
  fi
done
echo "Resumo: $instaladas instalada(s), $puladas pulada(s) -> $DESTINO"
