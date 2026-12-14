#!/usr/bin/env bash
# Spec 30: cola de medición de /perf con un solo turno.
#
# Los subagentes @perf-juego trabajan en paralelo, pero todo lo que mide
# (píxel, rendimiento, emulador) se hace con el turno tomado, para que los FPS
# sigan siendo comparables: comparten la CPU y el único contenedor `web`.
#
#   scripts/perf/turno.sh tomar <id>    espera su turno (cada 5 s, máx. 30 min)
#   scripts/perf/turno.sh soltar <id>   lo suelta (solo si lo tiene <id>)
#   scripts/perf/turno.sh estado        quién lo tiene y desde cuándo
#
# El candado es una carpeta (mkdir es atómico) con `quien` y `desde` (ISO UTC).
# Uno de más de 20 min se da por abandonado y se rompe. `tomar` escribe en la
# salida una línea JSON con la espera, para el registro del juego:
#   {"esperaMs":41000,"candadoRoto":false}
# y sale con 2 si se rinde («sin turno»).
#
# Variables para probarlo sin esperar minutos: TURNO_DIR, TURNO_ESPERA_S,
# TURNO_MAX_S y TURNO_ABANDONO_S.
set -euo pipefail

CANDADO="${TURNO_DIR:-e2e/resultados/turno.lock}"
ESPERA_S="${TURNO_ESPERA_S:-5}"
MAX_S="${TURNO_MAX_S:-1800}"
ABANDONO_S="${TURNO_ABANDONO_S:-1200}"

ahora_ms() {
  date +%s%3N
  return 0
}

# Segundos que lleva tomado el candado; vacío si no hay o no se puede leer.
edad_candado() {
  local desde
  desde="$(cat "$CANDADO/desde" 2>/dev/null || true)"
  if [[ -z "$desde" ]]; then
    return 0
  fi
  echo $(($(date +%s) - $(date -d "$desde" +%s)))
  return 0
}

# Rompe un candado abandonado. `mv` es atómico: si dos esperan a la vez, solo
# uno lo rompe y el otro vuelve a intentarlo.
romper() {
  local aparte="$CANDADO.roto.$$"
  if mv "$CANDADO" "$aparte" 2>/dev/null; then
    echo "turno: candado de $(cat "$aparte/quien" 2>/dev/null || echo '?') abandonado, roto" >&2
    rm -rf "$aparte"
    return 0
  fi
  return 1
}

tomar() {
  local id="$1"
  local inicio roto=false edad
  inicio="$(ahora_ms)"
  mkdir -p "$(dirname "$CANDADO")"
  while ! mkdir "$CANDADO" 2>/dev/null; do
    edad="$(edad_candado)"
    if [[ -n "$edad" && "$edad" -gt "$ABANDONO_S" ]] && romper; then
      roto=true
      continue
    fi
    if [[ $(($(ahora_ms) - inicio)) -ge $((MAX_S * 1000)) ]]; then
      echo "turno: $id sin turno tras ${MAX_S} s (lo tiene $(cat "$CANDADO/quien" 2>/dev/null || echo '?'))" >&2
      return 2
    fi
    sleep "$ESPERA_S"
  done
  echo "$id" >"$CANDADO/quien"
  date -u +%FT%TZ >"$CANDADO/desde"
  # Reloj de pared: si NTP lo ajusta hacia atrás, la espera no baja de 0.
  local espera=$(($(ahora_ms) - inicio))
  echo "{\"esperaMs\":$((espera < 0 ? 0 : espera)),\"candadoRoto\":$roto}"
  return 0
}

soltar() {
  local id="$1"
  local quien
  quien="$(cat "$CANDADO/quien" 2>/dev/null || true)"
  if [[ "$quien" != "$id" ]]; then
    echo "turno: $id no tiene el turno (lo tiene '${quien:-nadie}')" >&2
    return 1
  fi
  rm -rf "$CANDADO"
  return 0
}

estado() {
  if [[ -d "$CANDADO" ]]; then
    echo "$(cat "$CANDADO/quien" 2>/dev/null) desde $(cat "$CANDADO/desde" 2>/dev/null)"
  else
    echo libre
  fi
  return 0
}

accion="${1:-}"
case "$accion" in
tomar | soltar)
  if [[ -z "${2:-}" ]]; then
    echo "uso: $0 $accion <id>" >&2
    exit 64
  fi
  "$accion" "$2"
  ;;
estado) estado ;;
*)
  echo "uso: $0 tomar <id> | soltar <id> | estado" >&2
  exit 64
  ;;
esac
