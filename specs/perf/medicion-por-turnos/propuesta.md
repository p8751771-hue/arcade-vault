# Propuesta perf: dejar constancia de la carga de la máquina en cada turno de medición

> **Autor:** `@perf-tester` · **Fecha:** 2026-12-14 · **Informe:** [`specs/perf/informes/2026-12-14.html`](../informes/2026-12-14.html)
> **Estado:** propuesta (entorno, spec 30). La persona decide; si sigue adelante, va por `/spec` → `/spec-impl`.

## Problema

Desde el spec 30, cada juego lo mide su `@perf-juego` en su turno de la cola `scripts/perf/turno.sh`. La cola garantiza que nunca haya dos contenedores `e2e` a la vez, pero no que la máquina esté en reposo. Fuera de su turno, los demás subagentes siguen trabajando: preparan la siguiente medición, consultan InfluxDB y escriben sus registros. Ninguna cifra del registro dice cuánta carga había mientras se medía.

## Evidencia (2026-12-14, commit `4fe2aaa`)

- **Turnos, según un registro externo tomado cada segundo:**

  | Juego      | Turno               |
  | ---------- | ------------------- |
  | cruce      | 06:51:42 – 06:56:25 |
  | asteroides | 06:56:25 – 06:57:15 |
  | bloques    | 06:57:17 – 06:58:08 |
  | culebra    | 06:58:08 – 06:59:38 |
  | ladrillos  | 06:59:40 – 07:00:32 |

  Nunca hubo más de un `e2e` a la vez, y nadie rompió un candado.
- **Esperas en la cola:** cruce 27 ms, asteroides 272 s, bloques 333 s, culebra 378 s y ladrillos 474 s.
- **Ladrillos, el último, sale peor que los demás:** 16 cuadros de más de 50 ms y 22 LoAF / 1248 ms. Su línea base del spec 28 tenía 8 cuadros largos, y los otros cuatro juegos se quedan en 4–6. Su subagente lo atribuye, sin poder probarlo, a la carga de los demás.
- **Incidencia de esta ejecución:** `e2e/resultados/artefactos/` era compartido, y la ejecución de otro juego borró el `error-context.md` del fallo de Culebra 3D, así que su causa no se pudo confirmar. Ya está corregido en `.claude/agents/perf-juego.md` (`--output e2e/resultados/artefactos/<id>`).

## Causa sospechosa

`scripts/perf/turno.sh` solo serializa el `docker compose run` del proyecto `rendimiento` y del `pixel`. No hay nada que anote la carga (`/proc/loadavg`, el CPU de Docker Desktop) al empezar y al terminar el turno.

## Arreglo propuesto

1. Al tomar y al soltar el turno, `turno.sh` escribe `/proc/loadavg` en el registro del juego, por ejemplo `turno.carga: { inicio, fin }` en `specs/perf/juegos/<id>/<fecha>.json`. El informe la muestra en «Errores de rendimiento por juego».
2. `@perf-juego` no lanza nada pesado fuera de su turno (ni `docker compose build` ni consultas grandes a InfluxDB). Solo lee y escribe archivos.
3. Si la carga media al empezar pasa de un límite (por ejemplo, `nproc / 2`), se espera hasta 30 s a que baje antes de medir, y se anota.

Nada de esto toca los juegos, `MAX_DT` ni los efectos CRT. Las cifras de píxel no cambian.

## Cómo se verificaría con `/perf`

Dos `/perf medir` seguidos. Los registros deben traer la carga de cada turno. Si la carga se controla, la diferencia de cuadros largos entre el primer juego y el último debe bajar: hoy, 16 en Ladrillos frente a 4 en Cruce. Si Ladrillos sigue con muchos más cuadros largos aunque el turno empiece en reposo, la causa es del juego y su `@perf-juego` debe proponerla.
