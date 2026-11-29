#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")" && pwd)"
target="${CODEX_HOME:-$HOME/.codex}/skills"
for name in hii hii-plan hii-review hii-review-pr hii-refinar; do
  if [ -e "$target/$name" ] || [ -L "$target/$name" ]; then
    echo "Skill já existe: $target/$name; nenhuma alteração feita" >&2
    exit 1
  fi
done
mkdir -p "$target"
for name in hii hii-plan hii-review hii-review-pr hii-refinar; do cp -R "$root/skills/$name" "$target/$name"; done
printf 'Skills instaladas. Defina HII_CODEX_HOME=%s no ambiente do Codex e reinicie a sessão.\n' "$root"
