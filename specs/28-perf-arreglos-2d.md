# SPEC 28 — Rendimiento 2D: medición que reproduce los tirones y arreglos idénticos al píxel

> **Estado:** Implementado
> **Depende de:** SPEC 04, SPEC 14, SPEC 23, SPEC 26
> **Fecha:** 2026-12-10
> **Objetivo:** Que la medición del spec 26 se parezca a la pantalla real de la persona y que Cruce y Culebra dibujen cada cuadro con muchas menos llamadas de canvas, dando exactamente el mismo bitmap que hoy, sin que la cabina vuelva a renderizarse mientras se juega.

---

## Por qué existe este spec

La persona ve tirones, lentitud, retraso al pulsar y calentamiento en Cruce, en Chrome de escritorio y en el emulador. Las dos ejecuciones de `/perf` del 2026-12-09 dan entre 59,6 y 60 FPS en los cinco juegos, así que el contenedor no reproduce el problema. La propuesta `specs/perf/arreglos-2d/propuesta.md` explica por qué:

- CPU ×4 solo frena el hilo principal, no la rasterización ni el compositor.
- La ventana es de 1280 × 720 con DPR 1.
- 30 s no calientan la máquina.
- `requestAnimationFrame` no ve los cuadros que descarta el compositor.

En el código señala varios puntos caros que se ejecutan en cada cuadro:

- un `fillRect` con su `fillStyle` por cada píxel de los sprites de Cruce (`dibujarSprite`) y de Culebra (`drawSprite`);
- `strokeText` con contorno redondeado en los textos de Cruce;
- `toLocaleString("de-DE")` de la puntuación en los cinco juegos.

Sin una medición que muestre el problema, ningún arreglo se puede validar. Por eso este spec primero ajusta la medición y graba una línea base, luego arregla, y al final compara.

## Alcance

**Entra:**

- **Medición más realista** (proyecto Playwright `rendimiento`, spec 26):
  - Ventana de 1920 × 1080 con `deviceScaleFactor: 2` para todos los juegos.
  - Una partida larga de Cruce de 3 min (`cruce 2d larga`) para ver el calentamiento y la degradación con el tiempo.
  - Una pasada de Cruce sin las capas CRT (`cruce 2d sin-crt`), que se ocultan con `addStyleTag` **solo durante esa medición**. Sirve para separar el coste del juego del de la página. El spec 04 no cambia.
  - `PerformanceObserver` con `long-animation-frame`: número de LoAF y la suma de su duración por juego. Si el navegador no lo soporta, se informa como "no disponible" y no hace fallar la prueba.
  - Etiqueta `variante` (`normal`, `larga`, `sin-crt`) en los puntos de InfluxDB y en `rendimiento.json`. Un panel de LoAF en el dashboard de Grafana.
- **Prueba de píxel** (proyecto Playwright nuevo, `pixel`, en `e2e/pixel.spec.ts`):
  - Se aplica a los cinco juegos en 2D y se ejecuta contra la imagen `web`.
  - **Reloj y azar fijos:** `page.clock` controla `requestAnimationFrame` y el tiempo, y `addInitScript` cambia `Math.random` por un generador con semilla fija.
  - **Partida guionizada:** una secuencia fija de teclas en cuadros fijos.
  - **Huellas:** cada cuadro de control se resume con el SHA-256 de `getImageData` del canvas.
  - **Llamadas de canvas:** un contador envuelve los métodos de `CanvasRenderingContext2D` y da las llamadas por cuadro de cada juego (media y máximo).
  - **Huellas doradas:** están en `e2e/pixel/huellas.json`, grabadas en el paso 1 con el código actual. Las pruebas comparan contra ellas byte a byte.
  - **Regrabar:** `ACTUALIZAR_HUELLAS=1` escribe `e2e/resultados/huellas-nuevas.json` en vez de comparar. Solo se usa en el paso 1, o cuando un spec cambia el aspecto a propósito.
- **Arreglos idénticos al píxel:**
  - **Cruce (`lib/arcade/cruce.ts`):**
    - Sprites precalculados: cada sprite de `SPR`, a cada escala usada, se pinta una sola vez con el `dibujarSprite` actual en un canvas aparte (`OffscreenCanvas`, o un `<canvas>` sin montar si no existe). En cada cuadro se dibuja con un único `drawImage` en coordenadas enteras (`Math.round`, como hoy) y con `imageSmoothingEnabled = false`.
    - Texto con contorno en caché por `(cadena, tamaño, contorno, alineación)`, **solo donde la huella sigue idéntica**. Si un texto en caché cambia algún byte (por ejemplo, por posiciones fraccionarias), ese texto vuelve a dibujarse directamente.
    - `ctx.font` solo se fija cuando cambia.
  - **Culebra (`lib/arcade/culebra.ts`):** sprites de las comidas precalculados, con el mismo método.
  - **Los cinco juegos:** el texto de la puntuación se recalcula con `toLocaleString("de-DE")` solo cuando cambia `score`.
- **Pantalla de juego sin renders de más** (`components/play-screen.tsx`, `components/fps-overlay.tsx`). Regla para quien implemente: `useState` al mínimo y `useRef` siempre que se pueda.
  - **Estado de React (`useState`):** solo lo que cambia el árbol, es decir, las fases (`phase`), los modales, el menú radial y el guardado.
  - **Fuera del estado de React:** lo que cambia mientras se juega y solo actualiza un texto (las cifras del HUD y la lectura del contador `?fps=1`). Va en un `useRef` y se escribe directamente en el `textContent` de su nodo. Así un cambio de puntuación o la lectura del contador cada 500 ms no vuelven a renderizar la cabina.
  - **Lo que no se mueve a ref:** un estado que se lee al renderizar otra cosa (por ejemplo, `finalScore` en el modal), y nada que rompa la accesibilidad. El texto del HUD sigue siendo texto real del DOM, con los mismos nodos y atributos.
  - **Cómo se mide:** con `?fps=1` (la misma condición que el contador), un `<Profiler>` de React alrededor de la cabina cuenta los commits, y el contador muestra también los renders por segundo. El proyecto `rendimiento` lo lee y lo guarda como `renders` en cada muestra.
- **Agente y documentación:**
  - `@perf-tester` ejecuta el proyecto `pixel` después del humo. Informa de si las huellas coinciden y de las llamadas de canvas por cuadro.
  - En el informe HTML, la sección de FPS muestra las variantes y los LoAF.
  - Se actualizan `docs/pruebas-performance.md` y `CLAUDE.md` (proyecto `pixel`).

**Fuera de alcance (para specs futuros):**

- Cambiar `MAX_DT` en `lib/arcade/engine.ts`, el bucle del motor o cualquier regla, velocidad o puntuación de un juego.
- Tocar las capas CRT, el ruido SVG o la banda de refresco del spec 04 (decisión cerrada: solo se mide lo que pesan). Que cuesten menos sin cambiar su aspecto va en un spec propio, porque la línea base del paso 1 las señala como la causa principal.
- Un panel de estado del proyecto en el README, con issues, quality gate, cobertura y rendimiento en gráficos que se actualicen solos. Lo pidió la persona durante este spec y va en uno propio.
- Optimizar Asteroides, Bloques y Ladrillos más allá del texto de la puntuación.
- La vista 3D (`specs/perf/vista-3d/propuesta.md`) y el arranque en frío HTTP (`specs/perf/http-calentamiento/propuesta.md`).
- El trazado de CDP (`Tracing.start`) para separar script, raster y compositor: LoAF ya da el dato principal.
- Ejecutar el proyecto `pixel` en el CI: el CI sigue ejecutando solo el humo.

## Modelo de datos

No hay datos nuevos en Supabase. Los archivos nuevos o ampliados son:

```jsonc
// e2e/pixel/huellas.json — huellas doradas, versionadas
{
  "semilla": 26028,
  "juegos": {
    "cruce": {
      "cuadros": { "0": "sha256…", "60": "sha256…", "300": "sha256…" /* … */ },
    },
    // asteroides, bloques, ladrillos, culebra
  },
}
```

```jsonc
// e2e/resultados/pixel.json — resultado de cada ejecución (ignorado por git)
{
  "cruce": {
    "coinciden": true,
    "distintos": [], // cuadros cuya huella no coincide
    "llamadasPorCuadro": { "media": 0, "max": 0 },
  },
}
```

```jsonc
// e2e/resultados/rendimiento.json — cada muestra gana dos campos
{
  "juego": "cruce", "vista": "2d", "variante": "larga", // normal | larga | sin-crt
  "fps": 0, "p95": 0, "largos": 0, "lcp": 0, "cls": 0,
  "loaf": { "cuenta": 0, "msTotal": 0 }, // o null si no hay soporte
  "renders": { "porSegundo": 0, "total": 0 }, // commits de React en la cabina
}
```

En InfluxDB (base `arcade`), los puntos `frame`, `vitals` y `resumen` ganan la etiqueta `variante`, y aparece una medida nueva, `loaf` (campos `cuenta`, `ms`).

Convenciones de la prueba de píxel:

- **Cuadros de control:** se fijan en el spec del test (por ejemplo, 0, 60, 300, 900 y 1800) y son los mismos para el código viejo y el nuevo.
- **Entorno:** las huellas solo valen dentro de la imagen `e2e` (mismas fuentes y mismo Chromium). Fuera de Docker la prueba se salta con un aviso.

## Plan de implementación

1. **Medición más realista, prueba de píxel y línea base.**
   - En `playwright.config.ts`:
     - el proyecto `rendimiento` pasa a 1920 × 1080 con DPR 2;
     - nuevo proyecto `pixel` (`testMatch: "pixel.spec.ts"`, un worker, sin vídeo ni traza).
   - `e2e/rendimiento.spec.ts`: tests `cruce 2d larga` (3 min, con su propio `test.setTimeout`) y `cruce 2d sin-crt`, observador LoAF, etiqueta `variante` en Influx y en el JSON.
   - Grafana: panel de LoAF y de renders por segundo.
   - `<Profiler>` de React alrededor de la cabina, solo con `?fps=1`; el contador muestra los renders por segundo. Es el único cambio de React en este paso: mide sin cambiar nada más.
   - `e2e/pixel.spec.ts` con el reloj, la semilla, el guion de teclas, las huellas y el contador de llamadas.
   - Con el código de juegos **sin tocar**:
     - graba `e2e/pixel/huellas.json` con `ACTUALIZAR_HUELLAS=1` dentro de la imagen `e2e`;
     - comprueba que una segunda ejecución sin la variable coincide en los cinco juegos;
     - deja las llamadas por cuadro de hoy en `specs/perf/arreglos-2d/propuesta.md`.
   - Prueba: los dos proyectos terminan, `pixel` da `coinciden: true` en los cinco juegos, y Grafana muestra las tres variantes de Cruce.
2. **Agente y documentación de la medición.**
   - `.claude/agents/perf-tester.md` y `.claude/skills/perf/SKILL.md`: el proyecto `pixel` va después del humo. El informe muestra las variantes, los LoAF, las huellas y las llamadas por cuadro.
   - Documentación: `docs/pruebas-performance.md` y `CLAUDE.md`.
   - La persona lanza **`/perf medir` con emulador**. Ese informe es la **línea base** del spec y debe ir antes de tocar `lib/arcade/`. Su resultado se anota en la propuesta: si el emulador ya da ≥ 50 FPS en Cruce, el spec se para y se revisa (ver Riesgos).
3. **Puntuación formateada solo al cambiar** en los cinco juegos. Prueba: `pixel` coincide en los cinco.
4. **Sprites precalculados en Cruce.** Erizo del jugador, refugios, muerte y vidas del HUD. Prueba: `pixel` coincide y las llamadas por cuadro de Cruce bajan.
5. **Texto con contorno en caché y `ctx.font` solo al cambiar en Cruce,** solo donde la huella sigue idéntica. Prueba: `pixel` coincide. Si algún texto no puede ir en caché, queda directo y se anota en Decisiones.
6. **Sprites precalculados en Culebra.** Prueba: `pixel` coincide y las llamadas por cuadro de Culebra bajan.
7. **Cabina sin renders de más.**
   - Revisa cada `useState` de `play-screen.tsx` y `fps-overlay.tsx` con la regla del Alcance. Pasa a `useRef` con escritura en `textContent` las cifras del HUD y la lectura del contador. Lo que siga en `useState` se anota con una línea de por qué en Decisiones.
   - Prueba: el humo pasa, el HUD y el modal de fin de partida muestran las mismas cifras que antes, y los renders por segundo de la cabina bajan frente a la línea base.
8. **Comparación final.**
   - La persona lanza `/perf` completo y `/perf medir` con emulador. Hay que ver: los cinco juegos sin regresiones, Cruce ≥ 50 FPS en el emulador, y las llamadas por cuadro de Cruce y Culebra frente a la línea base.
   - La propuesta `arreglos-2d` se marca como resuelta, con la tabla antes/después.

## Criterios de aceptación

- [x] El proyecto `rendimiento` mide a 1920 × 1080 con `deviceScaleFactor: 2`. Incluye `cruce 2d larga` (≥ 180 s de partida) y `cruce 2d sin-crt`, y cada muestra lleva `variante` y `loaf` en `rendimiento.json` y en InfluxDB.
- [x] La pasada `sin-crt` oculta las capas solo en su propia página de prueba. `app/globals.css` y el spec 04 no cambian en este spec.
- [x] `e2e/pixel/huellas.json` se grabó con los juegos sin modificar, en un commit anterior a cualquier cambio en `lib/arcade/`.
- [x] `docker compose --profile e2e run --rm e2e playwright test --project=pixel` pasa con `coinciden: true` en los cinco juegos al final del spec.
- [x] En el emulador del paso 8, Cruce y Culebra no van más lentos que con el código de la línea base (`940a4bf`). Sustituye al criterio «llamadas de canvas por cuadro de Cruce y Culebra −50 %» (ver Decisiones, resultado del paso 8).
- [x] Ningún juego llama a `toLocaleString` en un cuadro en el que `score` no cambió.
- [x] Con la partida en marcha y sin abrir modales ni menús, la cabina no hace commits de React cuando cambian la puntuación, las vidas, el nivel o la lectura del contador. Se comprueba con `renders.porSegundo` ≤ 0,2 en la variante `normal` de los cinco juegos.
- [x] Las cifras del HUD siguen siendo texto real del DOM y el humo pasa sin cambios en sus aserciones.
- [x] `MAX_DT`, `lib/arcade/engine.ts`, las reglas, las velocidades y las puntuaciones de los cinco juegos no cambian.
- [x] En el informe de `/perf` del paso 8, ningún juego 2D empeora frente a la línea base del paso 1 en la variante `normal`: el FPS medio no baja más de 1 FPS y el p95 no sube más de 1 ms. (Criterio cambiado tras el paso 2, ver Decisiones.)
- [x] En `/perf medir` con emulador del paso 8, Cruce da ≥ 50 FPS en el overlay `?fps=1`.
- [x] El informe HTML muestra las variantes de Cruce, los LoAF, el resultado de `pixel`, las llamadas por cuadro y los renders por segundo, y su sección de comparación las enfrenta a la línea base del paso 2.
- [x] El CI sigue ejecutando solo el humo (`e2e.yml` sin cambios de proyecto).
- [ ] `npx tsc --noEmit` pasa, el humo pasa y el PR pasa la quality gate de SonarCloud.

## Decisiones

- **Sí:** medición, prueba de píxel y arreglos en un solo spec, con la línea base antes de tocar los juegos. **No:** dos specs. Sin la medición previa no se puede validar el arreglo, y separar los specs alargaría el ciclo sin ganar nada.
- **Sí:** arreglos en Cruce y Culebra (donde están los bucles por píxel), y la puntuación en los cinco juegos. **No:** revisar a fondo los cinco: más riesgo de cambiar el aspecto sin evidencia de que haga falta.
- **Sí:** huellas doradas con `page.clock`, semilla y SHA-256 de `getImageData`, grabadas antes del cambio. **No:**
  - `toHaveScreenshot`: necesita tolerancia y capta las capas CRT animadas.
  - Revisión a mano: no garantiza que el resultado sea idéntico al píxel.
- **Sí (corregido en el paso 1):** la propia prueba sustituye `requestAnimationFrame` y `performance.now` desde que el motor pide el contexto 2D del canvas del juego, y avanza cada cuadro 16 ms ella misma. En ese mismo momento vuelve a sembrar `Math.random`. **No:**
  - `page.clock` de Playwright: con el reloj en marcha el tiempo real se colaba, y parado la página no se hidrataba. Además, el efecto que arranca el motor podía caer a mitad de un paso. Asteroides y Cruce daban huellas distintas en cada ejecución.
  - Un gancho en el motor solo para pruebas: no hay código nuevo en `engine.ts` ni nada que se cuele en producción.

  Con el método nuevo, tres grabaciones seguidas dieron las mismas huellas.
- **Sí (paso 1):** en el guion de Cruce no entra `↑`. Subiendo al azar, la partida acaba antes del cuadro 600 y el resto de huellas eran la misma; sin `↑` el erizo salta por la acera, pierde vidas por tiempo y salen sus carteles, así que los 8 cuadros de control son distintos.
- **Sí (paso 1):** `reactProductionProfiling` en `next.config.ts` solo cuando `NEXT_PUBLIC_FPS_OVERLAY=1`. Sin la build de perfilado, `<Profiler>` no llama a `onRender` en producción. La imagen `web` normal y Vercel no cambian.
- **Sí:** la identidad al píxel manda sobre la optimización. Un texto en caché que no da la misma huella vuelve a dibujarse directamente.
- **Resultado del paso 5:** el texto con contorno en caché (canvas aparte + `drawImage`) cambió los cuadros 1 y 60 de Cruce, los del cartel «NIVEL 1»: los bordes suavizados no salen iguales al componerlos en dos tiempos. Todo el texto de Cruce sigue directo y solo queda `ctx.font` fijado cuando cambia. **En su lugar**, el fondo fijo de `dibujarZonas` (bandas del HUD, hierba y rayas de la carretera, unas 180 llamadas por cuadro) se precalcula como los sprites, porque son rectángulos opacos en coordenadas enteras. Con eso Cruce pasa de 1427 a 542 llamadas por cuadro (−62 %), con las huellas idénticas.
- **Resultado del paso 6:** con los sprites de las comidas precalculados, Culebra solo bajaba de 587 a 386 llamadas (−34 %). La rejilla (un `fillRect` por cruce interior, unas 360 llamadas por cuadro) y el fondo no cambian nunca, así que se precalculan también, como el fondo fijo de Cruce: Culebra queda en 23 llamadas por cuadro (−96 %), con las huellas idénticas. La caché de sprites se comparte entre los dos juegos en `lib/arcade/sprites.ts`.
- **Sí (cambio aprobado por la persona tras el paso 2):** en el contenedor, el criterio de FPS pasa de «≥ 58 FPS y p95 ≤ 20 ms» a «sin regresión frente a la línea base del paso 1». A 1920 × 1080 con DPR 2 los cinco juegos dan unos 35 FPS con un p95 de 33,4 ms. Cruce sin capas CRT da 51,8 FPS, y los juegos caen igual con 123 o con 1427 llamadas de canvas por cuadro. Con las capas CRT fuera de alcance, el umbral absoluto no se puede cumplir. Los pasos 3 a 7 siguen, porque reducen el trabajo del juego y los renders.
- **Sí:** el umbral de cierre combina el contenedor sin regresiones con Cruce ≥ 50 FPS en el emulador. **No:**
  - Solo el contenedor: hoy no reproduce el problema.
  - Una mejora relativa: no dice si el juego va bien.
- **Sí:** las capas CRT se ocultan solo en la pasada `sin-crt`, para medirlas. **No:** tocarlas (decisión cerrada del spec 04).
- **Sí (lo pidió la persona):** `useState` al mínimo y `useRef` siempre que se pueda, para evitar renders mientras se juega. Lo que cambia sin parar y solo es texto se escribe en el DOM desde una ref. **No:** pasar a ref el estado que decide qué se muestra (fases, modales, menús), porque entonces la pantalla no se actualizaría.
- **Resultado del paso 7:**
  - **Pasan a ref:** los marcadores (`hud`: puntuación, vidas y nivel), que se escriben en el `textContent` de sus cuatro nodos: las tres cajas del HUD y la línea de la consola. Al montarse un nodo, por ejemplo al salir de pantalla completa, se rellena con el valor actual. También pasa a ref la lectura del contador `?fps=1`.
  - **Se quedan en `useState`**, porque cambian lo que se muestra:
    - `field`: el tamaño del contenedor en pantalla completa.
    - `phase`.
    - `saveState`, `typed` y `nameInput`: el modal de guardar.
    - `running` y `runGen`: la vista 3D se crea para cada partida.
    - `saved`: el monumento.
    - `finalScore`: el modal.
    - `runMode` y `graceOver`: la placa de modalidad y los sectores con borde discontinuo.
    - `magnet`, `usesPointer`, `helpOpen`, `modeChange` y `radial`: diálogos, capas y menús.
  - **Resultado:** los renders por segundo bajan de unos 2,3 a entre 0,04 y 0,15.
  - **En la medición** se descartan el segundo en que se detecta un fin de partida y los 5 s siguientes: la carga, el arranque y el cierre de la modalidad a los 3 s (spec 19) son cambios del árbol, no marcadores.
- **Comparación A/B del paso 7:** el FPS absoluto del contenedor varía mucho entre ejecuciones según la carga de la máquina (la línea base dio unos 35 FPS por la mañana y unos 28 por la tarde). Por eso el criterio de no regresión se mide con el código de la línea base y el nuevo uno detrás de otro, en las mismas condiciones. Así medidos, el código de los pasos 3 a 6 dio de 33,7 a 35,7 FPS y la línea base de 27 a 32,8.
- **Resultado del paso 8 (criterio cambiado con la aprobación de la persona):**
  - **La caché de dibujo se deshace.** En el emulador, con la GPU real, copiar en cada cuadro los sprites y fondos precalculados con `drawImage` bajó Cruce de 59,0 a 45,2 FPS y Culebra de 58,3 a 49,6, medidos alternando con la línea base en la misma tanda. Pasaba igual copiando `OffscreenCanvas` que `ImageBitmap`. Con `drawImage` anulado, Cruce volvió a ~59.
  - **En el contenedor no se veía:** rasteriza por software, y allí la caché no mejoraba ni empeoraba.
  - **Los pasos 4 a 6 quedan revertidos:** `lib/arcade/sprites.ts` se borra, y Cruce y Culebra vuelven a pintar como en la línea base (unas 1427 y 587 llamadas por cuadro). Se mantienen la puntuación formateada solo al cambiar (paso 3), `ctx.font` fijado solo al cambiar en Cruce (paso 5) y la cabina sin renders (paso 7).
  - **Verificación tras deshacerla:** `pixel` coincide en los 5 juegos. Cruce queda en 1426 llamadas por cuadro, una menos que la línea base gracias a `fijarFuente`. En el emulador, Cruce da 59,5 y 59,7 FPS, y Culebra 60,0 y 59,5, con un p95 de 16,7 ms.
  - **Criterio sustituido:** «llamadas de canvas −50 %» pasa a ser «Cruce y Culebra no más lentos que la línea base en el emulador». El número de llamadas no predice el coste en GPU.
  - **Se cumplió el primer riesgo:** la línea base ya da ≥ 50 FPS en el emulador (55–59). Cruce también da 51 FPS en el contenedor sin las capas CRT. Lo que queda por mejorar son esas capas (`specs/perf/capas-crt/propuesta.md`).
  - **Queda para otro spec:** agrupar los `fillRect` por color, sin `drawImage`, medido en el emulador.
- **Sí:** medir los renders con `<Profiler>` solo con `?fps=1`. **No:** React DevTools: no sirve dentro del contenedor ni con la build de producción.
- **No:** el trazado de CDP. LoAF da script frente a renderizado con mucho menos código; queda para un spec futuro si hace falta.
- **No:** `pixel` en el CI. Cada cambio de aspecto intencionado obligaría a regrabar las huellas en el mismo PR. Se ejecuta en `/perf` y en local.

## Riesgos

- **El emulador ya da ≥ 50 FPS en la línea base.** Entonces el problema está en la máquina de la persona y no se reproduce. El spec se para tras el paso 2 y se revisa con la persona antes de tocar `lib/arcade/`.
- **Cambiar `Math.random` con `addInitScript`** rompe React en `next dev` (`.claude/rules/juegos.md`). La prueba de píxel corre contra la imagen `web` de producción y solo lee el canvas, que es el uso que la regla permite. Si aun así falla, la semilla se aplica solo después de cargar React.
- **Las huellas dependen del entorno** (fuentes, Chromium, antialiasing). Solo valen dentro de la imagen `e2e`. Una subida de Playwright obliga a regrabarlas en un PR propio, comprobando antes con el código sin cambios.
- **Texto en posiciones fraccionarias:** el texto en caché puede no ser idéntico al píxel. Lo resuelve la decisión de dejarlo directo.
- **La partida larga alarga `/perf`** unos 4 min. Se acepta: es la que mide el calentamiento.
