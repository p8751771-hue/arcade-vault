# Propuesta perf: vista 3D de Culebra

> **Autor:** `@perf-tester` · **Fecha:** 2026-12-09 · **Informe:** [`specs/perf/informes/2026-12-09.html`](../informes/2026-12-09.html)
> **Estado:** propuesta. Si sigue adelante, va a su propio spec por `/spec` → `/spec-impl`.

## Problema

La persona ve tirones en la vista 3D (spec 16 y spec 18). En el contenedor, la vista 3D de Culebra es con diferencia lo más lento que se ha medido.

## Evidencia (informe del 2026-12-09)

Chromium del contenedor con `--use-angle=swiftshader` (WebGL por software, sin GPU), CPU ×4, 30 s:

| Medida                  |      Culebra 3D | Culebra 2D (misma pasada) |
| ----------------------- | --------------: | ------------------------: |
| FPS medio               |            20,8 |                      59,7 |
| p95 por cuadro          |          100 ms |                   16,7 ms |
| Cuadros > 50 ms         | 189 (de ~625)   |                         1 |
| Peor segundo            |  11,7 FPS · p95 de 300 ms |              57,6 FPS |
| LCP                     |         2592 ms |                   2264 ms |

**Segunda ejecución del mismo día** (commit `435744a`, sin cambios en la vista 3D ni en el kit): 26,8 FPS de media, p95 de 83,4 ms, 128 cuadros largos, peor segundo de 15,6 FPS con un p95 de 116,7 ms, LCP de 1636 ms y CLS de 0,015. Es un 29 % más de FPS sin tocar código: con SwiftShader en una CPU compartida, la medida 3D tiene mucho ruido (la RAM disponible y la carga de la máquina cambian entre ejecuciones, y el monitor de rebajas puede llegar a un escalón u otro). Para comparar un arreglo hará falta repetir la prueba 3D varias veces (por ejemplo, 3 pasadas y la mediana) y registrar el escalón final, punto 4 del arreglo.

**El 3D no tiene umbral** (spec 26): SwiftShader pinta todo en la CPU, y encima con la CPU ×4, así que estos números no dicen cuánto va en una GPU real. Sirven para comparar consigo mismos tras un cambio. Lo que sí indican es que el monitor de rebajas del kit (`lib/arcade/3d/kit/perf.ts`: baja un escalón si la media de 2 s cae de 30 FPS, hasta 4) habrá llegado a su último escalón en esta pasada. Aun así, seguimos lejos de 30.

## Qué vigilar y por qué el entorno puede no reproducir el problema

- Con GPU real el cuello de botella cambia (relleno de píxeles, `drawCalls`, sincronización con la GPU); con SwiftShader todo se ve como coste de CPU. Un arreglo puede mejorar mucho en el contenedor y poco en el escritorio, o al revés.
- La persona juega con DPR > 1 y con el tope `MAX_PIXEL_RATIO = 2` (`lib/arcade/3d/kit/renderer.ts`); el contenedor va con DPR 1.

## Causa sospechosa (código)

- **`preserveDrawingBuffer: true`** en `createRenderer` (`lib/arcade/3d/kit/renderer.ts`, l. 15), puesto para que el halo del imán (spec 10) copie el canvas visible. Impide que el navegador intercambie los búferes y le obliga a copiarlos en cada cuadro; en móviles y GPU integradas cuesta caro. Además, el imán ya está apagado en 3D (spec 17), así que esa copia puede no ser necesaria mientras la vista 3D está activa.
- **`antialias: true`** (MSAA) en el mismo renderizador: multiplica el coste de relleno, y con SwiftShader de forma brutal.
- **Aristas `LineSegments2` + `LineMaterial`** (`lib/arcade/3d/kit/edges.ts`): cada figura lleva aristas anchas (triángulos por segmento, en su propio shader) y además aristas finas `LineSegments`. Son muchas llamadas de dibujo y mucha geometría para una escena pequeña.
- Capas CRT de la página encima del canvas WebGL: lo mismo que en la propuesta 2D (no se tocan, solo se miden).

## Arreglo propuesto (sin cambiar la marca del spec 04 ni las reglas)

Mismo aspecto y mismas reglas y puntuaciones que hoy:

1. **`preserveDrawingBuffer` solo cuando haga falta:** comprobar si con el imán apagado en 3D sigue haciendo falta; si no, crear el renderizador sin él, o copiar el cuadro bajo demanda (dibujar y leer en el mismo tick) en vez de conservarlo siempre. Hay que verificar que el halo del imán sigue igual en 2D.
2. **Antialias según el escalón de rebaja:** igual que el escalón 1 baja el `pixelRatio`, ver si se puede empezar sin MSAA cuando `devicePixelRatio ≥ 2` (donde apenas se nota), comparando con capturas que el aspecto se mantiene.
3. **Menos llamadas de aristas:** fusionar las aristas estáticas del recinto en un único `LineSegments2` (una geometría para todo el decorado), y comprobar si las aristas finas duplicadas siguen haciendo falta a partir del escalón 2.
4. **Instrumentar:** registrar en el JSON de rendimiento `renderer.info.render.calls` / `triangles` y el escalón final de `createPerfMonitor`, para saber a qué rebaja llegó cada pasada.

## Cómo se verificaría con `/perf`

- La misma prueba `culebra 3d` del proyecto `rendimiento`, comparada con esta línea base (20,8 FPS, p95 de 100 ms, 189 cuadros largos): tiene que mejorar sin bajar ningún 2D.
- **Con GPU real**, que es donde se ve el problema de la persona: `/perf medir` con emulador, Opción A (`-gpu host`) de `docs/pruebas-mobile-android.md`, en `http://localhost:3000/juegos/culebra/jugar?fps=1`, cambiando a 3D con la tecla V o con su botón y leyendo el overlay tras 30 s.
- Cuando haya más juegos con escena 3D (`ARCADE_SKINS_3D`), añadirlos al proyecto `rendimiento` con `vista: "3d"`.

## Evidencia nueva (2026-12-10, [`informe`](../informes/2026-12-10.html))

Desde el spec 28 se mide a 1920 × 1080 con DPR 2, así que no se compara con los números del 2026-12-09.

| Pasada              | FPS | p95 (ms) | Cuadros > 50 ms | LoAF (cuenta / ms) | LCP (ms) |
| ------------------- | --: | -------: | --------------: | -----------------: | -------: |
| paso 1 del spec 28  | 8,2 |    300,0 |             208 |        203 / 28563 |        — |
| B1 (`940a4bf`)      | 8,9 |    266,6 |             217 |        222 / 29055 |     2164 |
| A2 (`d06b9ef`)      | 8,4 |    266,7 |             206 |        213 / 28170 |     3456 |

**Prueba intermitente.** En la primera pasada del día (A1), `culebra 3d` falló sin medir. Al pulsar V salió el diálogo «CAMBIAR A 3D TERCERA», así que el botón `VISTA 3D` nunca quedó pulsado y la espera agotó sus 20 s:

- **Causa:** con 1080p, DPR 2 y CPU ×4, la página tarda tanto en dibujar el campo que la gracia de 3 s de la modalidad (spec 19, `MODE_GRACE_MS` en `components/play-screen.tsx`) ya ha terminado. La prueba asume que no («antes del primer punto, así que no pide reiniciar»).
- **No es un cambio de la app:** la lógica de la gracia es la misma en `940a4bf` y en `d06b9ef`, y las otras dos pasadas pasaron.
- **Arreglo propuesto para `e2e/rendimiento.spec.ts`**, sin tocar la app: tras pulsar V, si aparece el diálogo «CAMBIAR A 3D …», pulsar «CAMBIAR Y REINICIAR» (la partida se reinicia sin guardar nada) y seguir esperando a `VISTA 3D` pulsado. Así la prueba deja de depender del tiempo de carga.

## Evidencia nueva (2026-12-14, `@perf-juego` de Culebra, registro [`juegos/culebra/2026-12-14.json`](../juegos/culebra/2026-12-14.json))

Commit `4fe2aaa`. `culebra 3d` **volvió a fallar sin medir**, con el mismo síntoma: tras pulsar V, el botón `VISTA 3D` pulsado no apareció en 20 s (`e2e/rendimiento.spec.ts:313`). Esta vez no hay cifras 3D. Los cinco juegos medían en la misma cola y otra ejecución borró el `error-context.md` antes de que se pudiera leer, así que no se ha podido confirmar que fuera el diálogo «CAMBIAR A 3D …». Si es la misma causa, deja de ser un fallo esporádico: el arreglo de la prueba descrito arriba se vuelve necesario para tener una línea base 3D. La 2D de la misma pasada sí midió: 40,3 FPS, p95 de 33,4 ms, 6 cuadros largos, LCP de 2208 ms.
