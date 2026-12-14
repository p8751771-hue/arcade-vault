#!/usr/bin/env bash
# Spec 29: baja y sube la rama generada del panel de estado.
#   rama.sh bajar <carpeta> <remoto> <rama>  copia en <carpeta> la última
#                                            publicación (si la rama existe)
#   rama.sh subir <carpeta> <remoto> <rama>  publica <carpeta> como el único
#                                            commit de <rama> (push forzado)
# La rama nunca acumula commits: la historia vive en historia.json.
set -euo pipefail

accion=${1:?bajar|subir}
carpeta=${2:?carpeta}
remoto=${3:?remoto}
rama=${4:?rama}

case "$accion" in
  bajar)
    mkdir -p "$carpeta"
    if git ls-remote --exit-code --heads "$remoto" "$rama" >/dev/null 2>&1; then
      tmp=$(mktemp -d)
      git -C "$tmp" init -q
      git -C "$tmp" fetch -q --depth=1 "$remoto" "$rama"
      git -C "$tmp" --work-tree="$(cd "$carpeta" && pwd)" checkout -q FETCH_HEAD -- .
      rm -rf "$tmp"
      echo "estado: publicación anterior de $rama copiada en $carpeta"
    else
      echo "estado: la rama $rama no existe todavía; se empieza de cero"
    fi
    ;;
  subir)
    cd "$carpeta"
    rm -rf .git
    git init -q -b "$rama"
    git config user.name "github-actions[bot]"
    git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
    git add -A
    git commit -q -m "estado: $(date -u +%Y-%m-%dT%H:%MZ)" \
      -m "Rama generada por .github/workflows/estado.yml (spec 29). No se edita a mano."
    git push -q --force "$remoto" "$rama:$rama"
    rm -rf .git
    echo "estado: $rama publicada con un único commit"
    ;;
  *)
    echo "uso: rama.sh bajar|subir <carpeta> <remoto> <rama>" >&2
    exit 2
    ;;
esac
