#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")" && pwd)"
target="${CODEX_HOME:-$HOME/.codex}/skills"
for name in hii hii-plan hii-review hii-review-pr hii-refinar; do
  if [ ! -f "$root/skills/$name/SKILL.md" ] || [ ! -r "$root/skills/$name/SKILL.md" ]; then
    echo "Skill de origem ausente ou ilegível: $root/skills/$name/SKILL.md; nenhuma alteração feita" >&2
    exit 1
  fi
  if [ -e "$target/$name" ] || [ -L "$target/$name" ]; then
    echo "Skill já existe: $target/$name; nenhuma alteração feita" >&2
    exit 1
  fi
done
# As skills citam estas referências e auxiliares; sem eles a instalação parece
# concluída, mas a primeira execução falha. Valide antes de criar o destino.
for recurso in \
  hii/references.md hii/references/execucao-codex.md \
  hii-plan/references/enxuto.md \
  hii-review-pr/references/criterios-da-arena.md \
  hii-review-pr/references/arquitetura-de-dados.md \
  hii-review-pr/references/verificacao-local.md \
  hii-review-pr/ancoras.mjs hii-review-pr/diff-git.mjs \
  hii-review-pr/pilha.mjs hii-review-pr/triagem.mjs hii-review-pr/ci-pilha.mjs; do
  if [ ! -f "$root/skills/$recurso" ] || [ ! -r "$root/skills/$recurso" ]; then
    echo "Recurso da skill ausente ou ilegível: $root/skills/$recurso; nenhuma alteração feita" >&2
    exit 1
  fi
done
mkdir -p "$target"
lock="$target/.hii-install.lock"
if ! mkdir "$lock" 2>/dev/null; then
  echo "Outra instalação está em andamento ou há trava pendente: $lock" >&2
  exit 1
fi
stage=''
limpar() {
  if [ -n "$stage" ] && [ -d "$stage" ]; then rm -rf -- "$stage"; fi
  rmdir -- "$lock" 2>/dev/null || true
}
trap limpar EXIT
stage="$(mktemp -d "$target/.hii-stage.XXXXXXXX")"
for name in hii hii-plan hii-review hii-review-pr hii-refinar; do
  cp -R "$root/skills/$name" "$stage/$name"
done
for name in hii hii-plan hii-review hii-review-pr hii-refinar; do
  if [ -e "$target/$name" ] || [ -L "$target/$name" ]; then
    echo "Destino criado durante a instalação: $target/$name; nenhuma cópia publicada" >&2
    exit 1
  fi
done
for name in hii hii-plan hii-review hii-review-pr hii-refinar; do
  # -T evita mover o conteúdo para dentro de um diretório criado por outro processo.
  if ! mv -n -T -- "$stage/$name" "$target/$name" || [ -e "$stage/$name" ]; then
    echo "Falha ao publicar $name; verifique as skills já publicadas antes de repetir" >&2
    exit 1
  fi
done
printf 'Skills instaladas. Defina HII_CODEX_HOME=%s no ambiente do Codex e reinicie a sessão.\n' "$root"
