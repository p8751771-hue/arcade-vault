# Pruebas de rendimiento

Spec 26. Cómo medir el rendimiento de Arcade Vault: FPS de los juegos, Web Vitals y respuesta HTTP, más las versiones y vulnerabilidades de lo que se usa. Lo normal es lanzar `/perf`, que lo hace todo y deja el informe. Esta guía explica cómo hacerlo a mano y cómo leer los resultados.

## Con `/perf`

| Comando           | Qué hace                                                                                |
| ----------------- | --------------------------------------------------------------------------------------- |
| `/perf`           | Todo: entorno limpio, versiones, Trivy, humo, FPS, HTTP, informe, propuestas y limpieza |
| `/perf versiones` | Solo versiones estables y vulnerabilidades, con su informe                              |
| `/perf medir`     | Solo la medición (humo, FPS, HTTP), el informe y las propuestas                         |

Desde el spec 30, `/perf` reparte el trabajo en los modos `completo` y `medir`:

1. **`@perf-tester`, fase `preparar`:** limpieza, entorno, versiones, Trivy y humo (y el emulador, si lo pediste).
2. **Un `@perf-juego` por juego de `ARCADE_GAMES`, todos a la vez:** cada uno pasa el píxel, los FPS (con su vista 3D, si la tiene) y el emulador de **su** juego, y escribe su registro.
3. **El mismo `@perf-tester`, fase `cerrar`:** k6, el informe con los registros, las propuestas generales y la limpieza.

Los `@perf-juego` trabajan en paralelo, pero **miden de uno en uno**: todo lo que mide pasa por la cola `scripts/perf/turno.sh`, con un solo turno. Si midieran a la vez compartirían la CPU y el contenedor `web`, y los FPS no se podrían comparar con la línea base. El modo `versiones` no lanza subagentes.

El agente `@perf-tester` siempre empieza borrando contenedores, imágenes propias, caché de build, volúmenes, `e2e/resultados/` y `.next/`, y siempre termina sin dejar nada en Docker. Si el puerto 3000 lo ocupa un `next dev`, se para y avisa: ciérralo antes.

El resultado es **`specs/perf/informes/<AAAA-MM-DD>.html`**, un archivo que se abre sin red y lleva todos los números dentro, y su resumen **`<AAAA-MM-DD>.json`** (spec 29), que el panel de estado del README dibuja como evolución por fecha (formato en `.claude/agents/perf-tester.md`). Cada juego deja además su registro **`specs/perf/juegos/<id>/<AAAA-MM-DD>.json`** (spec 30), con sus cifras por variante y sus **errores de rendimiento** con el momento en que pasaron; el informe los reúne en la sección «Errores de rendimiento por juego» y el panel del README en `errores.svg`. Las mejoras que detecta quedan en `specs/perf/<slug>/propuesta.md` (las de un juego las escribe su `@perf-juego`, las generales `@perf-tester`); se convierten en specs con `/spec`. Las subidas de versión de imágenes, si las apruebas, llegan como PR a `qa`.

## La cola de medición

```bash
scripts/perf/turno.sh tomar <id>    # espera su turno cada 5 s, como mucho 30 min
scripts/perf/turno.sh soltar <id>   # solo lo suelta quien lo tiene
scripts/perf/turno.sh estado        # «libre» o quién lo tiene y desde cuándo
```

El turno es la carpeta `e2e/resultados/turno.lock/` (`mkdir` es atómico), con `quien` y `desde`. `tomar` escribe `{"esperaMs":…,"candadoRoto":…}`, que va al registro del juego, y sale con 2 si se rinde. Un candado de más de 20 min se da por abandonado y se rompe. El paso 0 de `@perf-tester` lo borra con `e2e/resultados/`.

Cada `@perf-juego` filtra las pruebas de su juego con `--grep`. Playwright compara el patrón con «proyecto, archivo y título», así que empieza con un espacio, no con `^`:

```bash
docker compose --profile e2e run --rm e2e playwright test --project=pixel --grep " cruce: "
docker compose --profile e2e run --rm e2e playwright test --project=rendimiento --grep " cruce (2d|3d)"
```

`rendimiento.json` y `pixel.json` se acumulan: cada prueba solo reescribe la entrada de su juego.

## Registro por juego

`specs/perf/juegos/<id>/<AAAA-MM-DD>.json`, formato completo en `.claude/agents/perf-juego.md`: commit y medición; píxel; por variante FPS, p95, cuadros largos, peor segundo (de InfluxDB), LoAF y renders; Web Vitals; emulador; `errores` (`cuadro-largo`, `loaf`, `umbral`, `consola`, `pixel`, `prueba`, `sin-turno`, `emulador`, cada uno con `momento` y `detalle`) y `turno` (espera y si rompió un candado). Se versiona como los informes.

## Piezas

| Pieza      | Dónde                                    | Puerto                  |
| ---------- | ---------------------------------------- | ----------------------- |
| `web`      | `docker-compose.yml` (spec 25)           | `http://localhost:3000` |
| `e2e`      | `docker-compose.yml`, perfil `e2e`       | —                       |
| `informe`  | `docker-compose.yml`, perfil `e2e`       | `http://localhost:3001` |
| `influxdb` | `perf/docker-compose.yml` (InfluxDB 1.x) | `http://127.0.0.1:8086` |
| `grafana`  | `perf/docker-compose.yml` (Grafana OSS)  | `http://127.0.0.1:3002` |
| `k6`       | `perf/docker-compose.yml`, perfil `k6`   | —                       |

Las tres piezas de `perf/` se construyen desde `perf/imagenes/<pieza>.Dockerfile`: la última estable fijada por tag y digest (InfluxDB 1.13.2, k6 2.4.0 y Grafana OSS 13.4.0, de `grafana/grafana`), más los paquetes del sistema al día, porque las imágenes oficiales traían vulnerabilidades CRITICAL/HIGH ya arregladas en Debian y Alpine.

Los dos compose comparten la red `arcade-vault-red` (la crea el del spec 25), así k6 llega a `http://web:3000` y el contenedor `e2e` a `http://influxdb:8086`. Todos los puertos se publican solo en `127.0.0.1` y ninguno usa `network_mode: host`. Cada compose tiene tres servicios, sin réplicas: no se escalan.

## A mano, en orden

```bash
# 1. El sitio, con el contador ?fps=1 activado en el build de producción
NEXT_PUBLIC_FPS_OVERLAY=1 docker compose build web
docker compose up -d web

# 2. InfluxDB y Grafana
docker compose -f perf/docker-compose.yml up -d influxdb grafana

# 3. Humo (segundos), píxel (1 min), FPS (unos 8 min) y HTTP (1 min), uno detrás de otro
docker compose --profile e2e run --rm e2e
docker compose --profile e2e run --rm e2e playwright test --project=pixel
docker compose --profile e2e run --rm e2e playwright test --project=rendimiento
docker compose -f perf/docker-compose.yml run --rm k6 run /perf/k6/arcade.js

# 4. Parar y borrar todo, también los datos
docker compose -f perf/docker-compose.yml --profile k6 down -v --remove-orphans
docker compose --profile e2e down -v --remove-orphans
```

Nunca lances la medición del navegador y k6 a la vez: compiten por la CPU y los FPS dejarían de ser comparables.

## Qué mide cada cosa

**FPS (Playwright, `e2e/rendimiento.spec.ts`, proyecto `rendimiento`).** Para cada juego de `ARCADE_GAMES` abre `/juegos/<id>/jugar` con un navegador nuevo, pone la CPU a ×4 (CDP `Emulation.setCPUThrottlingRate`) y juega 30 s pulsando las teclas de su gamepad al ritmo de una persona, con una secuencia fija. Un muestreador `requestAnimationFrame` propio mide el tiempo entre cuadros (no toca el motor). Culebra se repite en 3D (tecla V) con SwiftShader, porque el contenedor no tiene GPU. Recoge también LCP y CLS. Este proyecto no graba vídeo ni traza aunque `VIDEO=on`: grabar gasta CPU y falsearía los FPS.

Desde el spec 28 mide a 1920 × 1080 con `deviceScaleFactor: 2` (`e2e/pantalla.ts`), como un monitor 1080p con escalado al 200 %: a 1280 × 720 con DPR 1 las capas CRT cuestan mucho menos y el problema no se veía. Abre el juego con `?fps=1` y añade:

- **Variantes de Cruce:** `larga` (3 min de partida, para el calentamiento) y `sin-crt` (las capas CRT de `app/globals.css` se ocultan con `addStyleTag` solo en esa página; el spec 04 no cambia). La diferencia con la `normal` es lo que cuestan las capas.
- **LoAF:** `PerformanceObserver` con `long-animation-frame` (cuenta y ms). `null` si el navegador no lo da.
- **Renders de la cabina:** un `<Profiler>` de React en `components/play-screen.tsx` cuenta sus commits con `?fps=1`. Se descartan el segundo del fin de partida y los 5 s siguientes (carga, arranque y cierre de la modalidad a los 3 s, spec 19). En producción solo funciona en la imagen construida con `NEXT_PUBLIC_FPS_OVERLAY=1`, que activa `reactProductionProfiling`.

Salida: una muestra por segundo en InfluxDB (base `arcade`, medidas `frame`, `loaf`, `vitals` y `resumen`, etiquetas `juego`, `vista` y `variante`) y el resumen en `e2e/resultados/rendimiento.json`.

**Píxel (Playwright, `e2e/pixel.spec.ts`, proyecto `pixel`, spec 28).** Cada juego juega una partida guionizada de 1800 cuadros con azar con semilla, y la prueba avanza ella misma `requestAnimationFrame` y `performance.now` de 16 en 16 ms. Resume 8 cuadros de control con el SHA-256 de su `getImageData` y los compara con las huellas doradas de `e2e/pixel/huellas.json`. También cuenta las llamadas de canvas por cuadro. Salida en `e2e/resultados/pixel.json`. Solo vale dentro de la imagen `e2e`: fuera de Docker se salta. Para regrabar las huellas, solo con el código sin cambios o en un spec que cambie el aspecto a propósito:

```bash
docker compose --profile e2e run --rm -e ACTUALIZAR_HUELLAS=1 e2e playwright test --project=pixel
cp e2e/resultados/huellas-nuevas.json e2e/pixel/huellas.json
docker compose --profile e2e build e2e   # las huellas viajan dentro de la imagen
```

`PIXEL_PNG=1` guarda además cada cuadro de control en `e2e/resultados/pixel/`.

**HTTP (k6, `perf/k6/arcade.js`).** Un escenario `paginas`: 5 peticiones/s durante 1 min sobre `/`, `/biblioteca`, `/juegos/cruce` y `/salon-de-la-fama`, comprobando 200 y que no aparezca "NO SE PUDO CARGAR". Salida a InfluxDB (base `k6`). k6 marca la salida a InfluxDB 1.x como obsoleta para k6 v3: cuando llegue, habrá que cambiarla en un spec.

Ninguna prueba guarda puntuaciones: `scores` no recibe filas.

## Umbrales

Se evalúan en el informe y no cortan la ejecución.

| Medida           | Umbral                                             |
| ---------------- | -------------------------------------------------- |
| 2D con CPU ×4    | FPS medio ≥ 58 y p95 ≤ 20 ms                       |
| Emulador Android | ≥ 50 FPS en el contador `?fps=1`                   |
| Web Vitals       | LCP p75 < 2500 ms y CLS p75 < 0,1                  |
| HTTP             | p95 < 800 ms y errores < 1 %                       |
| 3D               | Sin umbral (SwiftShader): se compara consigo mismo |

Un cuadro largo es uno de más de 50 ms: es el tirón que se nota.

## Grafana

`http://127.0.0.1:3002` abre directamente el dashboard **Arcade Vault — rendimiento**, sin login (solo lectura). Paneles: FPS y p95 de `frame_ms` por juego, vista y variante, cuadros largos, LCP y CLS por juego, LoAF y renders de la cabina por segundo, p95 HTTP por página y errores HTTP. Se refresca cada 5 s, así que se ve la medición en curso.

Grafana no guarda histórico: sus volúmenes se borran al empezar y al terminar cada `/perf`. El histórico son los informes HTML de `specs/perf/informes/` y sus resúmenes JSON, en git.

## El contador `?fps=1`

`/juegos/<id>/jugar?fps=1` muestra arriba a la izquierda los FPS de la última ventana de 1 s y el p95 del tiempo entre cuadros. Aparece:

- con `next dev` (fuera de producción), o
- en la imagen `web` construida con `NEXT_PUBLIC_FPS_OVERLAY=1`.

Sin el parámetro, o en un build sin el arg, no está en el DOM. Sirve para leer los FPS a ojo en el Chrome del emulador Android contra el build de producción (`adb reverse tcp:3000 tcp:3000`, ver `docs/pruebas-mobile-android.md`).
