# Propuesta perf: arreglos 2D idénticos al píxel (base del spec 28)

> **Autor:** `@perf-tester` · **Fecha:** 2026-12-09 · **Informe:** [`specs/perf/informes/2026-12-09.html`](../informes/2026-12-09.html)
> **Estado:** propuesta. La persona decide; si sigue adelante, va por `/spec` → `/spec-impl` como spec 28.

## Problema

La persona ve tirones, lentitud continua, retraso al pulsar y calentamiento en **Cruce**, en Chrome de escritorio, en el emulador Android y en la vista 3D. El motor acota `dt` a `MAX_DT = 0,05 s` (`lib/arcade/engine.ts`), así que cada cuadro lento se ve como cámara lenta y el retraso al pulsar es otro síntoma de lo mismo: la lógica ya guarda la pulsación durante el salto (`pendiente` en `lib/arcade/cruce.ts`).

## Evidencia (informe del 2026-12-09)

Chromium headless del contenedor `e2e`, CPU ×4 por CDP, 30 s de partida:

| Juego      | FPS medio | p95 (ms) | Cuadros > 50 ms | Peor segundo (FPS) |
| ---------- | --------: | -------: | --------------: | -----------------: |
| asteroides |      60,0 |     16,7 |               0 |               60,0 |
| bloques    |      60,0 |     16,7 |               0 |               60,0 |
| ladrillos  |      59,8 |     16,8 |               1 |               57,5 |
| culebra    |      59,7 |     16,7 |               1 |               57,6 |
| cruce      |      59,9 |     16,7 |               0 |               58,1 |

Segunda ejecución del mismo día (commit `435744a`, tras el paso 12 del spec 26, sin cambios en los juegos):

| Juego      | FPS medio | p95 (ms) | Cuadros > 50 ms | Peor segundo (FPS) |
| ---------- | --------: | -------: | --------------: | -----------------: |
| asteroides |      60,0 |     16,7 |               0 |               60,0 |
| bloques    |      59,9 |     16,7 |               0 |               58,4 |
| ladrillos  |      59,9 |     16,8 |               0 |               59,1 |
| culebra    |      59,6 |     16,8 |               0 |               58,3 |
| cruce      |      59,9 |     16,7 |               0 |               59,0 |

Los cinco cumplen el umbral (≥ 58 FPS, p95 ≤ 20 ms) en las dos ejecuciones, con diferencias de ±0,1 FPS: el contenedor da una medida muy repetible, pero no la del problema. En pruebas previas con este mismo entorno ya salieron 58–60 FPS y un p95 de unos 16,8 ms. **El entorno no reproduce los tirones**, y eso también es un dato: lo que falta está en fases que este entorno no mide.

## Por qué el contenedor no lo reproduce

1. **`Emulation.setCPUThrottlingRate` solo frena el hilo principal de JavaScript.** La rasterización del canvas 2D, el compositor (GPU process) y el decodificado no se frenan. Los sospechosos de abajo cuestan sobre todo en esas fases.
2. **Headless y sin GPU:** el canvas 2D se rasteriza por software con un compositor sin pantalla real, sin vsync de monitor y sin la composición de capas del escritorio. El Chrome de la persona compone el canvas con las capas CRT encima a la resolución real de su pantalla (con `devicePixelRatio` 1,25–2), y el emulador lo hace en una GPU emulada.
3. **Ventana de 1280 × 720 y DPR 1:** las capas CRT de pantalla completa (`html::before/after`, `body::before/after` en `app/globals.css`) se componen sobre muchos menos píxeles que en un monitor 1440p/4K o que en un móvil con DPR 2,75.
4. **El muestreador `requestAnimationFrame` mide la cadencia del hilo principal**, no los cuadros que llegan de verdad a la pantalla: si el compositor descarta cuadros, `rAF` puede seguir a 60.
5. **Ritmo térmico:** 30 s por juego no calientan la máquina. El calentamiento que nota la persona sale tras minutos de partida.

## Causa sospechosa (código)

- **`dibujarSprite` en `lib/arcade/cruce.ts` (l. 114–131):** un `fillStyle` + `fillRect` por píxel no transparente. El erizo es de 12 × 11 a escala 2, y se dibuja el del jugador, hasta 5 en los refugios (`dibujarMuro`, l. 224), el que parpadea al morir (`dibujarMuerte`, l. 367) y las vidas del HUD (l. 733): cerca de mil llamadas de canvas por cuadro, con cambio de `fillStyle` en cada una.
- **`drawSprite` en `lib/arcade/culebra.ts` (l. 138–150):** el mismo patrón, 10 × 10 a ×2, para la comida principal y la extra en cada cuadro.
- **`texto` en `lib/arcade/cruce.ts` (l. 145–167):** fija `ctx.font` (análisis de la cadena de fuente) y hace `strokeText` + `fillText` en cada cuadro para los textos flotantes y el cartel. `strokeText` con `lineJoin = "round"` y un contorno de 4–6 px es de lo más caro del canvas 2D.
- **`score.toLocaleString("de-DE")` en cada cuadro** (`cruce.ts`, l. 730; `culebra.ts`, l. 356): asigna una cadena y pasa por ICU sesenta veces por segundo aunque la puntuación no cambie.
- **Capas CRT encima del canvas** (spec 04, `app/globals.css`): cuatro pseudoelementos `position: fixed` a pantalla completa, uno con ruido SVG `feTurbulence` y otro con la banda de refresco animada (`--animate-crt-roll`). Obligan a recomponer toda la pantalla en cada cuadro. **No se tocan** (decisión cerrada): solo se mide cuánto pesan, para saber qué parte del problema es del juego.

## Arreglo propuesto (idéntico al píxel)

Todo debe dar **el mismo bitmap** que hoy, cuadro a cuadro. No se toca `MAX_DT` ni los efectos CRT del spec 04.

1. **Sprites precalculados:** al crear el juego, cada sprite (`SPR.erizo1`, `SPR.erizo2`, los de Culebra) se pinta una vez, con el mismo `dibujarSprite` de hoy, en un `OffscreenCanvas` (o en un `<canvas>` sin montar si no existe) a su escala, y en cada cuadro se dibuja con un único `ctx.drawImage(sprite, Math.round(px), Math.round(py))`. Hay que mantener las coordenadas enteras (los `Math.round` actuales) y `imageSmoothingEnabled = false`, para que no haya interpolación y el resultado sea idéntico al píxel.
2. **Texto en caché:** cachear en un canvas aparte cada texto con contorno (`textos` flotantes, `cartel`) por `(cadena, tamaño, contorno)` y dibujarlo con `drawImage`. Fijar `ctx.font` solo cuando cambie. Los textos sin contorno del HUD se pueden dejar con `fillText`.
3. **Puntuación formateada solo al cambiar:** guardar `scoreTexto` y recalcular `toLocaleString("de-DE")` solo cuando cambia `score` (Cruce y Culebra; revisar también los otros tres juegos).
4. **Agrupar por color** donde quede algún bucle de `fillRect`: un `fillStyle` por color, no por píxel.
5. **Verificación de píxel:** una prueba que pinte N cuadros con el código viejo y con el nuevo, con la misma semilla, y compare los `getImageData` byte a byte.

## Cómo se verificaría con `/perf`

- **Primero, reproducir.** Sin un entorno que muestre el problema, el arreglo no se puede validar. Siguiente paso recomendado: **`/perf medir` con emulador** (`docs/pruebas-mobile-android.md`), Opción A `-gpu host` si hay NVIDIA, u Opción B `-gpu swiftshader_indirect -cores 4`, con `adb reverse tcp:3000 tcp:3000`, `http://localhost:3000/juegos/cruce/jugar?fps=1` y la lectura del overlay tras 30 s. Umbral: ≥ 50 FPS. Medir también los otros cuatro juegos para tener la referencia.
- **En el contenedor, hacerlo más parecido a la persona** (cambios del proyecto `rendimiento`, para el spec 28): ventana de 1920 × 1080 con `deviceScaleFactor: 2`; partida de 3 min en Cruce (el calentamiento); y una segunda pasada con un `addStyleTag` que oculte las capas CRT **solo para medir**, para separar el coste del juego del de la página sin tocar el spec 04. Además, leer `PerformanceObserver` con `long-animation-frame` y el trazado de CDP (`Tracing.start`, categorías `disabled-by-default-devtools.timeline`), que separan script, raster y compositor.
- **Después del arreglo:** en el emulador, Cruce ≥ 50 FPS en el overlay; en el contenedor, sin regresiones (≥ 58 FPS y p95 ≤ 20 ms en los cinco juegos); y el número de llamadas de canvas por cuadro (por ejemplo, con un contador en un test) muy por debajo del de hoy. La comparación sale en la sección 10 del informe siguiente.

## Línea base del spec 28 (paso 1, 2026-12-10)

Medido con el código de los juegos **sin tocar**, en el contenedor `e2e` contra la imagen `web` construida con `NEXT_PUBLIC_FPS_OVERLAY=1`.

### Llamadas de canvas por cuadro (proyecto `pixel`)

Partida guionizada de 1800 cuadros, con reloj y azar fijos. Las huellas doradas de `e2e/pixel/huellas.json` se grabaron dos veces y coincidieron byte a byte.

| Juego      | Media | Máximo |
| ---------- | ----: | -----: |
| asteroides |   123 |    154 |
| bloques    |   295 |    367 |
| ladrillos  |   130 |    140 |
| culebra    |   587 |    638 |
| cruce      |  1427 |   1477 |

### FPS a 1920 × 1080 con DPR 2 (proyecto `rendimiento`, CPU ×4)

| Juego      | Vista | Variante | FPS medio | p95 (ms) | Cuadros > 50 ms | LoAF (cuenta / ms) | Renders/s |
| ---------- | ----- | -------- | --------: | -------: | --------------: | -----------------: | --------: |
| asteroides | 2d    | normal   |      35,2 |     33,4 |               4 |            7 / 431 |      2,20 |
| bloques    | 2d    | normal   |      34,8 |     33,4 |               4 |          20 / 1139 |      2,32 |
| ladrillos  | 2d    | normal   |      34,7 |     33,4 |               8 |           17 / 960 |      2,64 |
| culebra    | 2d    | normal   |      35,9 |     33,4 |               5 |           16 / 914 |      2,63 |
| cruce      | 2d    | normal   |      34,8 |     33,4 |               8 |          19 / 1058 |      2,32 |
| cruce      | 2d    | larga    |      34,6 |     33,4 |              36 |          94 / 5246 |      2,35 |
| cruce      | 2d    | sin-crt  |  **51,8** |     33,4 |               2 |            2 / 106 |      2,40 |
| culebra    | 3d    | normal   |       8,2 |    300,0 |             208 |        203 / 28563 |      1,79 |

**El contenedor ya reproduce los tirones.** A 1080p con DPR 2, los cinco juegos caen de unos 60 a unos 35 FPS, con un p95 de 33,4 ms (dos cuadros de vsync). Al ocultar las capas CRT, Cruce sube a 51,8 FPS y los LoAF bajan de 19 a 2.

Así que la mayor parte del coste está en recomponer las capas CRT de pantalla completa (spec 04, a 3840 × 2160 píxeles físicos), no en el dibujo del canvas. Los cinco juegos caen igual aunque sus llamadas de canvas van de 123 a 1427 por cuadro.

Los renders de la cabina rondan los 2,3 por segundo. Casi todos vienen del contador `?fps=1`, que se refresca cada 500 ms (paso 7 del spec 28).

Línea base del emulador: pendiente de `/perf medir` con emulador (paso 2).
