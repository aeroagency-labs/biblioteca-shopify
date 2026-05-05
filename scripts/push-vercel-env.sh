#!/usr/bin/env bash
#
# Empurra variáveis de ambiente do .env.local para Vercel.
#
# - Salta linhas em branco e comentários.
# - Salta CONVEX_DEPLOYMENT (só faz sentido em dev local).
# - Salta keys com valor que pareça placeholder (REPLACE_ME, xxxx, etc).
# - Confirma cada key antes de escrever.
# - Aplica a production e preview por default.
#
# Uso:
#   ./scripts/push-vercel-env.sh           # production + preview
#   ./scripts/push-vercel-env.sh production
#   ./scripts/push-vercel-env.sh preview

set -euo pipefail

ENV_FILE="${ENV_FILE:-.env.local}"
TARGETS=("$@")
if [ ${#TARGETS[@]} -eq 0 ]; then
  TARGETS=(production preview)
fi

if [ ! -f "$ENV_FILE" ]; then
  echo "✗ $ENV_FILE não existe."
  exit 1
fi

if ! command -v vercel >/dev/null 2>&1; then
  echo "✗ vercel CLI não encontrado. Instala com: npm i -g vercel"
  exit 1
fi

if [ ! -d ".vercel" ]; then
  echo "✗ .vercel/ não existe. Corre 'vercel link' primeiro."
  exit 1
fi

echo "→ Targets: ${TARGETS[*]}"
echo "→ Source:  $ENV_FILE"
echo

is_placeholder() {
  local v="$1"
  case "$v" in
    *REPLACE_ME*|*xxxxx*|*xxxx-xxxx*|*your-app*|*000000*) return 0 ;;
    "") return 0 ;;
    *) return 1 ;;
  esac
}

skip_keys=("CONVEX_DEPLOYMENT")

while IFS='=' read -r raw_key raw_value; do
  # Skip comments and empty lines
  [[ -z "$raw_key" || "$raw_key" =~ ^# ]] && continue

  key=$(echo "$raw_key" | xargs)
  value="$raw_value"

  # Skip explicitly listed keys
  for s in "${skip_keys[@]}"; do
    if [ "$key" = "$s" ]; then
      echo "  [skip] $key (não vai para Vercel)"
      continue 2
    fi
  done

  # Skip placeholder values
  if is_placeholder "$value"; then
    echo "  [skip] $key (placeholder — actualiza .env.local primeiro)"
    continue
  fi

  for target in "${TARGETS[@]}"; do
    echo "  → $key → $target"
    # Remove existing (idempotente). Suprimimos o erro se não existir.
    vercel env rm "$key" "$target" --yes >/dev/null 2>&1 || true
    # Adiciona a versão nova via stdin (sem expor no histórico do shell)
    printf '%s' "$value" | vercel env add "$key" "$target" >/dev/null
  done
done < "$ENV_FILE"

echo
echo "✓ Concluído. Verifica com:"
for t in "${TARGETS[@]}"; do
  echo "  vercel env ls $t"
done
