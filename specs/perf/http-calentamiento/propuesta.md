# Propuesta perf: separar el arranque en frío del p95 HTTP

> **Autor:** `@perf-tester` · **Fecha:** 2026-12-09 · **Informe:** [`specs/perf/informes/2026-12-09.html`](../informes/2026-12-09.html)
> **Estado:** propuesta. Toca `perf/k6/arcade.js` (spec 26), así que va por `/spec` → `/spec-impl`.

## Problema

El umbral `http_req_duration p(95) < 800` se cumple con solo 11 ms de margen, y `/` y `/biblioteca` lo superan por separado. Pero casi todo ese p95 sale del primer cuarto de minuto: con el servidor recién arrancado, la medición mezcla el arranque en frío con el régimen normal y puede dar un falso fallo en cualquier ejecución.

## Evidencia (k6 2.4.0, 2026-12-09, 5 peticiones/s durante 1 min, 298 peticiones, 0 errores)

| Página              | p95 (ms) | Mediana (ms) | Máx. (ms) | TTFB mediana (ms) |
| ------------------- | -------: | -----------: | --------: | ----------------: |
| `/`                 |    866,3 |        231,5 |    1725,9 |               4,8 |
| `/biblioteca`       |    828,4 |        431,1 |    1087,7 |               4,7 |
| `/juegos/cruce`     |    440,7 |        386,1 |     543,0 |               6,8 |
| `/salon-de-la-fama` |    586,0 |        438,0 |     861,9 |               5,1 |
| Global              |    788,8 |        396,5 |    1725,9 |                 — |

p95 global en ventanas de 15 s: **1468,4 → 813,5 → 479,7 → 455,8 → 451,4 ms**. Las seis peticiones más lentas a `/` llegaron en el mismo medio segundo, al principio.

### Segunda ejecución (2026-12-09, commit `435744a`, 299 peticiones, 0 errores)

| Página              | p95 (ms) | Mediana (ms) | Máx. (ms) | TTFB mediana (ms) |
| ------------------- | -------: | -----------: | --------: | ----------------: |
| `/`                 |    672,0 |        186,5 |    1449,5 |               4,6 |
| `/biblioteca`       |    640,7 |        387,8 |    1187,1 |               4,5 |
| `/juegos/cruce`     |    597,2 |        357,5 |    1008,5 |               6,6 |
| `/salon-de-la-fama` |    732,8 |        407,4 |    1136,7 |               4,7 |
| Global              |    710,5 |        375,3 |    1449,5 |                 — |

p95 global en ventanas de 15 s: **1187,1 → 444,3 → 440,8 → 452,4 → 442,3 ms**. Sin cambios en la app, el p95 global baja 78 ms y cambia qué páginas salen peor (`/juegos/cruce` +156 ms, `/salon-de-la-fama` +147 ms; `/` −194 ms, `/biblioteca` −188 ms). Eso confirma el diagnóstico: el régimen es estable (≈ 445 ms en las dos ejecuciones) y lo que se mueve es dónde cae el arranque en frío. Hoy el umbral pasa con 90 ms de margen, pero con otra ejecución podría volver a rozarlo.

## Causa sospechosa

- **Arranque en frío del servidor standalone** (`node server.js` en `web`): primera compilación JIT de las rutas, primeras conexiones TLS al Supabase actual y el caché de `use cache` vacío. El paso 0 reconstruye todo sin caché, así que cada `/perf` empieza en frío.
- **Ráfaga inicial de `constant-arrival-rate`**: con `preAllocatedVUs` todavía calentando, varias peticiones caen a la vez.
- **El tiempo total lo marca el streaming, no el servidor:** con un TTFB de ~5 ms, lo que tarda es la parte dinámica dentro de `<Suspense>` (lecturas de Supabase de `/biblioteca` y del Salón de la Fama, que no se cachean a propósito). `/` pesa 134,6 kB, 3,5 veces más que las demás.

## Arreglo propuesto

1. **Calentamiento en `perf/k6/arcade.js`:** una función `setup()` que pida cada página 2–3 veces antes del escenario, o un escenario `calentamiento` previo (con `startTime`) cuyas métricas se excluyan con una etiqueta (`tags: { fase: "calentamiento" }`) y umbrales sobre `http_req_duration{fase:medicion}`. Sigue siendo ≤ 5 peticiones/s y un único escenario de medición.
2. **Informar las dos cifras:** el p95 en frío (las primeras peticiones) y el p95 en régimen, cada uno con su línea en el informe, sin cambiar el umbral de 800 ms.
3. **Vigilar `/`:** si en régimen sigue siendo la página más pesada, una propuesta aparte para revisar su peso (134,6 kB de HTML) sin tocar la maqueta de la referencia.

## Cómo se verificaría con `/perf`

`/perf medir`: el p95 en régimen debe quedar estable entre ejecuciones (hoy, ~440–480 ms en las dos del 2026-12-09) y el p95 en frío aparte. Los umbrales de k6 deben evaluarse sobre la fase de medición, con un margen real frente a 800 ms.

## Evidencia nueva (2026-12-10, [`informe`](../informes/2026-12-10.html))

301 peticiones, 0 errores y p95 global de 438,8 ms. En ventanas de 15 s: 1041,9 → 603,4 → 388,4 → 383,9 → 407,7 ms. Esta vez el frío cayó casi todo en `/biblioteca`, con un p95 de 791,2 ms y un máximo de 1124 ms, a 9 ms del umbral, mientras las otras tres páginas quedaron entre 254 y 427 ms. Confirma que el arranque en frío decide qué página sale peor, y que puede llegar a romper el umbral sin que cambie nada en régimen (384–408 ms).

## Evidencia nueva (2026-12-14, [`informe`](../informes/2026-12-14.html))

299 peticiones, 0 errores y p95 global de 709,1 ms (frente a 438,8 el 2026-12-10). En ventanas de 15 s: 1690,3 (solo 7 peticiones) → 896,9 → 448,7 → 441,5 → 443,6 ms. Por página: `/` 672,4 ms (máx. 1690,3), `/biblioteca` 447,3, `/juegos/cruce` 454,2 y `/salon-de-la-fama` 896,9 ms (máx. 1653,7), por encima de 800 aunque el umbral es global. k6 descartó 2 iteraciones (`dropped_iterations`) al arrancar. En régimen el p95 se queda en 442–449 ms, como siempre. Es la tercera ejecución en la que el frío decide la peor página (`/` y `/salon-de-la-fama` hoy, `/biblioteca` el 10) y la primera en que lleva el p95 global a 709 ms: el umbral de 800 ms se está evaluando, de hecho, sobre el arranque en frío.
