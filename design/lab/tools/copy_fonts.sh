#!/usr/bin/env bash
# Copia as fontes do laboratório (todas OFL-1.1, pacotes @fontsource-variable 5.3.0)
# para design/lab/site/fonts. Figtree, JetBrains Mono e Source Serif 4 já são
# dependências do projeto (FONTSOURCE_DIR aponta outra pasta de pacotes). Archivo ainda não é: o porte para o Angular a adiciona;
# até lá, instale-a fora do lockfile com:
#   npm install --no-save @fontsource-variable/archivo@5.3.0
set -euo pipefail
repo="$(cd "$(dirname "$0")/../../.." && pwd)"
modules="${FONTSOURCE_DIR:-$repo/node_modules/@fontsource-variable}"
out="$repo/design/lab/site/fonts"
mkdir -p "$out"

copy() {
  if [ ! -f "$modules/$1" ]; then
    echo "falta $modules/$1" >&2
    exit 1
  fi
  cp "$modules/$1" "$out/$2"
}

copy figtree/files/figtree-latin-wght-normal.woff2 figtree.woff2
copy jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2 jetbrains-mono.woff2
copy source-serif-4/files/source-serif-4-latin-opsz-normal.woff2 source-serif.woff2
copy source-serif-4/files/source-serif-4-latin-opsz-italic.woff2 source-serif-italic.woff2
# Eixos de largura e peso: o título usa font-stretch 62%.
copy archivo/files/archivo-latin-wdth-normal.woff2 archivo.woff2
ls -la "$out"
