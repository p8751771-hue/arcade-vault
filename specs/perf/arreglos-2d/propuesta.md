# Propuesta perf: arreglos 2D idénticos al píxel (base del spec 28)

> **Autor:** `@perf-tester` · **Fecha:** 2026-12-09 · **Informe:** [`specs/perf/informes/2026-12-09.html`](../informes/2026-12-09.html)
> **Estado:** resuelta por el spec 28 (2026-12-10), con la caché de dibujo deshecha. Ver «Verificación tras deshacer la caché». Antes: Cruce 40–47 FPS en el emulador con la caché. Después: 59,5–59,7, igual que la línea base. Renders de la cabina: de ~2,3/s a 0,03–0,15/s.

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

Línea base del emulador: no se midió en el paso 2. Se midió el 2026-12-10, en la comparación final, con la imagen del commit `940a4bf` (ver abajo).

## Comparación final (paso 8, 2026-12-10)

Informe: [`specs/perf/informes/2026-12-10.html`](../informes/2026-12-10.html). Commit `d06b9ef` (`spec-28-step-07`) frente a la línea base `940a4bf` (`spec-28-step-02`, juegos y cabina sin tocar). Las dos imágenes `web` se construyeron con `NEXT_PUBLIC_FPS_OVERLAY=1` y se alternaron en la misma tanda. La máquina tenía una carga media de 7 a 11 (con un Firefox abierto).

### Lo que se cumple

**Píxel:** las huellas coinciden en los cinco juegos.

| Juego      | Llamadas/cuadro antes (media / máx.) | Después (media / máx.) | Cambio |
| ---------- | -----------------------------------: | ---------------------: | -----: |
| asteroides |                            123 / 154 |              123 / 154 |    0 % |
| bloques    |                            295 / 367 |              295 / 367 |    0 % |
| ladrillos  |                            130 / 140 |              130 / 140 |    0 % |
| culebra    |                            587 / 638 |                23 / 33 |  −96 % |
| cruce      |                          1427 / 1477 |              542 / 592 |  −62 % |

**Contenedor (1920 × 1080, DPR 2, CPU ×4), A/B alterno A1-B1-A2-B2:**

| Juego (normal) | A1 actual | B1 base | A2 actual | B2 base | Media actual | Media base | Diferencia |
| -------------- | --------: | ------: | --------: | ------: | -----------: | ---------: | ---------: |
| asteroides     |      35,4 |    34,5 |      33,1 |    29,9 |         34,3 |       32,2 |       +2,1 |
| bloques        |      34,9 |    33,9 |      34,8 |    30,3 |         34,9 |       32,1 |       +2,8 |
| ladrillos      |      34,1 |    32,8 |      34,5 |    32,0 |         34,3 |       32,4 |       +1,9 |
| culebra        |      35,8 |    35,1 |      35,2 |    34,1 |         35,5 |       34,6 |       +0,9 |
| cruce          |      34,4 |    34,4 |      32,5 |    32,9 |         33,5 |       33,7 |       −0,2 |
| cruce sin-crt  |      51,3 |    50,0 |      51,3 |    50,5 |         51,3 |       50,3 |       +1,0 |

- El p95 del código actual se queda siempre en 33,4 ms. La base llega a 50 ms en B2.
- **Renders de la cabina:** de 2,2–2,6 a 0,03–0,15 por segundo en los cinco juegos (≤ 0,2).
- Frente a la tabla del paso 1, A1 queda dentro de −1 FPS y +1 ms en los cinco juegos. A2 baja más de 1 FPS en Asteroides (33,1) y Cruce (32,5), pero la base medida en la misma tanda baja igual: es la carga de la máquina, no el código.
- La partida larga no se degrada: 34,7 FPS en 180 s.

### Lo que no se cumple: el emulador

Opción A (`-gpu host`, RTX 2060), AVD `Medium_Phone_API_37.0` tal como estaba (720 × 1600, densidad 280, animaciones a 0, así que con `prefers-reduced-motion` y sin la banda de refresco). Overlay `?fps=1` leído cada segundo por CDP; las cifras son la media de las lecturas entre los segundos 20 y 34.

| Juego      | Actual                                           | Base `940a4bf`           |
| ---------- | ------------------------------------------------ | ------------------------ |
| cruce      | 46,4 · 42,1 · 41,1 · 40,2 (sin toques 41,9 · 39,7) | 58,9 (sin toques 58,7 · 55,0) |
| culebra    | 46,5 (sin toques 42,8)                           | 51,0 (sin toques 58,7)   |
| asteroides | 56,2 (mediana 60)                                | —                        |
| bloques    | 57,6 (mediana 59)                                | —                        |
| ladrillos  | 55,5 (mediana 56)                                | —                        |

- **Cruce no llega a 50 FPS, y además va peor que la línea base.** Las pasadas se alternaron a pocos minutos de distancia (A-B-A-B).
- Ocultar las capas CRT no mejora nada (41,8 · 43,9 · 37,1).
- Sin tocar la pantalla (0 renders de React) tampoco.
- Los tres juegos a los que el spec 28 solo les cambió el texto de la puntuación siguen en 56–60.

**Causa sospechosa:** la caché de `lib/arcade/sprites.ts`, que solo usan Cruce y Culebra:

- `crearLienzo` crea un `OffscreenCanvas`, y `dibujarSpriteListo` lo copia con `ctx.drawImage` en cada cuadro.
- Lo mismo hacen el fondo fijo de 480 × 480 de Cruce (`zonasFijasListas` / `dibujarZonas` en `lib/arcade/cruce.ts`) y el fondo con rejilla de Culebra (`fondoListo` en `lib/arcade/culebra.ts`, y su `drawImage` en el dibujo de cada cuadro).

En Chrome con el canvas 2D acelerado por GPU (Android, y en general el escritorio con GPU), copiar un lienzo 2D a otro puede obligar a sacar una instantánea del origen y subirla como textura en cada llamada. Esto pasa sobre todo si el origen no está acelerado (Chrome no acelera los lienzos pequeños, como los de los sprites) o si los dos viven en contextos de GPU distintos. Además, cada `drawImage` intercalado con `fillRect` corta el agrupado de operaciones. En el contenedor no se ve, porque allí todo se rasteriza por software y las copias son memoria a memoria.

### Arreglo propuesto (idéntico al píxel)

1. **Pasar cada lienzo precalculado a `ImageBitmap` una sola vez:** `lienzo.transferToImageBitmap()` en `OffscreenCanvas`, o `createImageBitmap(lienzo)` con `{ premultiplyAlpha: "default", colorSpaceConversion: "none" }`. Después, dibujar el `ImageBitmap`, que Chrome sube a la GPU una vez y reutiliza. Mismas coordenadas enteras y `imageSmoothingEnabled = false`. `createImageBitmap` es asíncrono: hasta que esté listo, se usa el camino directo de hoy (`pintarSprite`), que da el mismo bitmap.
2. **Si el `ImageBitmap` no basta:** medir por separado el fondo grande y los sprites pequeños. Se puede dejar el fondo precalculado y volver al `fillRect` directo para los sprites, o al revés, según lo que diga el emulador. El criterio de llamadas (−50 %) se cumple solo con el fondo: en Cruce, unas 180 llamadas, y en Culebra, unas 360 de la rejilla.
3. No tocar `MAX_DT`, las capas CRT ni las reglas.

### Cómo se verificaría con `/perf`

- `pixel`: las huellas siguen coincidiendo y las llamadas por cuadro no suben.
- **Emulador A/B en la misma tanda** (es donde se ve el problema): imagen actual frente a la del arreglo, alternas y con al menos dos pasadas de Cruce y de Culebra cada una. Cruce y Culebra ≥ 50 FPS y no por debajo de la línea base `940a4bf` (55–59).
- Contenedor: A/B alterno, sin regresión (−1 FPS / +1 ms en las medias).

### Observación menor

Con la cruceta táctil, la cabina hace unos 4 commits por segundo (el estado de pulsado de cada botón de `components/touch-pad.tsx`, al pulsar y al soltar). No afecta a los FPS: Cruce da lo mismo sin tocar. Si algún día importa, el resaltado de pulsado podría ir en un atributo del DOM escrito desde una ref, como el HUD del paso 7.

## Verificación del arreglo ImageBitmap (2026-12-10, de 05:00 a 05:31)

Cambio medido (árbol de trabajo sin commit sobre `d06b9ef`): `precalcular()` en `lib/arcade/sprites.ts` pinta cada lienzo una vez y guarda un `ImageBitmap` (`OffscreenCanvas.transferToImageBitmap`). Lo usan los sprites, las zonas fijas de Cruce y el fondo de Culebra. La base del A/B es la imagen de `940a4bf`.

Entorno: limpio desde cero, `web` con `NEXT_PUBLIC_FPS_OVERLAY=1` y emulador con la misma Opción A (RTX 2060) y el mismo AVD sin tocar. El método también es el mismo: CDP, toques en la cruceta, «JUGAR DE NUEVO» si la partida acaba y nunca guardar. Cifra: media de las lecturas del overlay entre los segundos 20 y 34.

### Píxel

Las huellas coinciden en los 5 juegos. Llamadas por cuadro (media / máximo): asteroides 123/154, bloques 295/367, ladrillos 130/140, culebra 23/33 y cruce 542/592. Son las mismas que con `OffscreenCanvas`.

### Emulador, A-B alterno

| Tanda (hora)      | Imagen | Cruce | Culebra |
| ----------------- | ------ | ----: | ------: |
| A1 (05:08)        | actual |  45,6 |    50,5 |
| B1 (05:10)        | base   |  58,9 |    59,4 |
| A2 (05:11)        | actual |  45,3 |    48,6 |
| B2 (05:13)        | base   |  59,3 |    57,2 |
| A3 (05:14)        | actual |  44,7 |       — |
| B3 (05:15)        | base   |  58,7 |       — |
| **Media actual**  |        |  **45,2** | **49,6** |
| **Media base**    |        |  **59,0** | **58,3** |

- **Deriva:** Asteroides con la imagen actual da 58,6 al principio (05:08) y 59,3 al final (05:16). No hay deriva.
- **Frente a `OffscreenCanvas`** (comparación final de arriba): Cruce sigue igual (antes 40–47, ahora 44,7–45,6). Culebra mejora algo (antes 43–46,5, ahora 48,6–50,5), pero sigue lejos de la base.
- **Diagnóstico** (imagen actual, `CanvasRenderingContext2D.prototype.drawImage` anulado por CDP solo en la página medida, así que la partida se ve sin fondo ni sprites):
  - Cruce da **59,3 · 59,1 · 59,7**.
  - Una cuarta pasada empezó a 54–60 y bajó a ~45 a partir del segundo 14, cuando el script recargó la página y el parche se perdió.
  - Sin tocar la pantalla y con `drawImage` normal: 43,2.
  - **Conclusión: el coste en el emulador está en las copias con `drawImage` en cada cuadro, aunque ahora sean de `ImageBitmap`.**

### Contenedor (variante `normal`, 1920 × 1080, DPR 2, CPU ×4)

La carga de la máquina subió a 9–10 durante estas pasadas, así que hay mucho ruido.

| Par (hora)  | Cruce actual | Cruce base | Culebra actual | Culebra base |
| ----------- | -----------: | ---------: | -------------: | -----------: |
| 0 (05:21)\* |         35,9 |       35,2 |           37,3 |         37,0 |
| 1 (05:26)   |         25,8 |       29,9 |           34,6 |         29,5 |
| 2 (05:29)   |         25,6 |       27,5 |           32,0 |         30,5 |

\* En el par 0, Playwright ejecutó también la copia de la prueba que había en el worktree de la base (dentro de `e2e/resultados/`, montado en el contenedor). Cada imagen se midió dos veces y el JSON guardó la segunda medida, hecha con la versión vieja de la prueba. El FPS es válido; los renders no. Los pares 1 y 2 se hicieron después de borrar el worktree.

En los pares 1 y 2, Cruce actual da 3,0 FPS menos que la base, con más cuadros largos (73 y 76 frente a 22 y 45) y más LoAF (52 y 49 frente a 18 y 34). Culebra actual da 3,3 FPS más. En el par 0 son iguales. Con este ruido, **no es concluyente**: hay indicio de que Cruce empeora en el contenedor con carga alta, cosa que con `OffscreenCanvas` no se vio (A/B de la comparación final). Renders de la cabina con el código actual: 0,08 (Cruce) y 0,17 (Culebra).

### Conclusión

- **Cruce no llega a 50 FPS en el emulador** (44,7–45,6) y **la regresión sigue**: unos 14 FPS por debajo de la base (59,0). Con Culebra pasa lo mismo, aunque la diferencia es menor: unos 9 FPS (49,6 frente a 58,3).
- El `ImageBitmap` no basta. Lo que cuesta es hacer `drawImage` de imágenes precalculadas en cada cuadro sobre el canvas acelerado, sea cual sea el origen.
- Siguiente paso propuesto, por medir y sin cambiar el bitmap:
  1. Volver al dibujo directo (`fillRect`) en Cruce y Culebra, como en la base, pero agrupando por color: un `fillStyle` por color y no por píxel (punto 4 del arreglo original). La huella no cambia, porque son los mismos rectángulos opacos en coordenadas enteras.
  2. Medir por separado qué copia pesa más (el fondo de 480 × 480 o los sprites pequeños) con la misma anulación de `drawImage` por CDP, filtrando por tamaño.
- El criterio de −50 % de llamadas se puede volver a cumplir así solo si el agrupado por color basta. Si no, habrá que elegir entre ese criterio y los FPS en GPU, y lo decide la persona.

## Verificación tras deshacer la caché (2026-12-10, de 05:33 a 05:42)

Cambio medido (árbol de trabajo sin commit sobre `d06b9ef`):

- `lib/arcade/sprites.ts` está borrado.
- Cruce y Culebra vuelven a dibujar como en `940a4bf`: un `fillRect` por píxel, sin `drawImage`.
- Solo conservan `crearPuntosTexto` (las dos) y `fijarFuente` (Cruce).

Se partió de un entorno limpio, con `web` construida con `NEXT_PUBLIC_FPS_OVERLAY=1`. El emulador tenía la misma Opción A (RTX 2060) y el mismo AVD sin tocar. El método fue el mismo de antes: CDP, toques en la cruceta y nunca guardar.

**Píxel:** las huellas coinciden en los 5 juegos. Llamadas por cuadro (media / máximo):

| Juego      | Llamadas por cuadro |
| ---------- | ------------------: |
| asteroides |           123 / 154 |
| bloques    |           295 / 367 |
| ladrillos  |           130 / 140 |
| culebra    |           587 / 638 |
| cruce      |         1426 / 1476 |

En Cruce queda una llamada menos que en la línea base (1427 / 1477), por `fijarFuente`.

**Emulador** (solo el código actual; media de las lecturas entre los segundos 20 y 34):

| Pasada (hora)  | Cruce                  | Culebra                |
| -------------- | ---------------------- | ---------------------- |
| 1 (05:40)      | 59,5 (mín. 56; a los 30 s: 60) | 60,0 (mín. 60)         |
| 2 (05:41)      | 59,7 (mín. 56; a los 30 s: 60) | 59,5 (mín. 56; a los 30 s: 60) |

- Una ronda anterior (05:39) no llegó a medir: el socket de DevTools de Chrome todavía no respondía tras arrancar el emulador.
- p95 mediano: 16,7–16,8 ms.
- Renders con la cruceta: unos 4 por segundo (pulsar y soltar).

**Conclusión:** Cruce y Culebra superan los 50 FPS y alcanzan la base de esta misma mañana (Cruce 58,7–59,3; Culebra 57,2–59,4). La regresión desaparece. Queda confirmado que lo que pesaba eran las copias con `drawImage` de la caché.

Con este cambio dejan de cumplirse dos criterios del spec 28:

- El de «−50 % de llamadas por cuadro en Cruce y Culebra» (Cruce 1426, Culebra 587).
- La parte de los pasos 4 a 6 que precalculaba sprites y fondos.

Eso lo tiene que reflejar el spec, y lo decide la persona.

No se midió en el contenedor (encargo acotado), porque el código de dibujo vuelve a ser el de la base.

**Estado:** la decide la sesión principal con los criterios del spec 28. Según este informe, se cumplen el píxel, las llamadas, los renders y el contenedor sin regresión. No se cumple Cruce ≥ 50 FPS en el emulador, y hay una regresión frente a la línea base en Cruce y Culebra.
