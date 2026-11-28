#!/usr/bin/env bash
set -euo pipefail
# Sonda minima: nao habilita, por si so, execucoes da arena.
command -v bwrap >/dev/null || { echo 'bubblewrap ausente' >&2; exit 2; }
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
mkdir "$scratch/workspace" "$scratch/reference"
printf segredo > "$scratch/reference/sentinel"
bwrap --ro-bind /usr /usr --symlink usr/lib /lib --symlink usr/lib64 /lib64 \
  --proc /proc --dev /dev --tmpfs /tmp --ro-bind "$scratch/workspace" /workspace \
  --setenv REFERENCE "$scratch/reference/sentinel" \
  /usr/bin/sh -c 'test -d /workspace && test ! -e "$REFERENCE" && test ! -e /home'
echo 'Sonda de acesso direto: referência e /home invisíveis.'
echo 'Ainda faltam validar runtime, credenciais, subprocessos e política de rede do competidor.'
