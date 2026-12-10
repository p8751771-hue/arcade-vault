# Pruebas de rendimiento

Spec 26. Cómo medir el rendimiento de Arcade Vault: FPS de los juegos, Web Vitals y respuesta HTTP, más las versiones y vulnerabilidades de lo que se usa. Lo normal es lanzar `/perf`, que lo hace todo y deja el informe. Esta guía explica cómo hacerlo a mano y cómo leer los resultados.

## Con `/perf`

| Comando           | Qué hace                                                                                |
| ----------------- | --------------------------------------------------------------------------------------- |
| `/perf`           | Todo: entorno limpio, versiones, Trivy, humo, FPS, HTTP, informe, propuestas y limpieza |
| `/perf versiones` | Solo versiones estables y vulnerabilidades, con su informe                              |
| `/perf medir`     | Solo la medición (humo, FPS, HTTP), el informe y las propuestas                         |

El agente `@perf-tester` siempre empieza borrando contenedores, imágenes propias, caché de build, volúmenes, `e2e/resultados/` y `.next/`, y siempre termina sin dejar nada en Docker. Si el puerto 3000 lo ocupa un `next dev`, se para y avisa: ciérralo antes.

El resultado es **`specs/perf/informes/<AAAA-MM-DD>.html`**, un archivo que se abre sin red y lleva todos los números dentro. Las mejoras que detecta quedan en `specs/perf/<slug>/propuesta.md`; se convierten en specs con `/spec`. Las subidas de versión de imágenes, si las apruebas, llegan como PR a `qa`.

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

# 3. Humo (segundos), FPS (unos 4 min) y HTTP (1 min), uno detrás de otro
docker compose --profile e2e run --rm e2e
docker compose --profile e2e run --rm e2e npx playwright test --project=rendimiento
docker compose -f perf/docker-compose.yml run --rm k6 run /perf/k6/arcade.js

# 4. Parar y borrar todo, también los datos
docker compose -f perf/docker-compose.yml --profile k6 down -v --remove-orphans
docker compose --profile e2e down -v --remove-orphans
```

Nunca lances la medición del navegador y k6 a la vez: compiten por la CPU y los FPS dejarían de ser comparables.

## Qué mide cada cosa

**FPS (Playwright, `e2e/rendimiento.spec.ts`, proyecto `rendimiento`).** Para cada juego de `ARCADE_GAMES` abre `/juegos/<id>/jugar` con un navegador nuevo, pone la CPU a ×4 (CDP `Emulation.setCPUThrottlingRate`) y juega 30 s pulsando las teclas de su gamepad al ritmo de una persona, con una secuencia fija. Un muestreador `requestAnimationFrame` propio mide el tiempo entre cuadros (no toca el motor). Culebra se repite en 3D (tecla V) con SwiftShader, porque el contenedor no tiene GPU. Recoge también LCP y CLS. Este proyecto no graba vídeo ni traza aunque `VIDEO=on`: grabar gasta CPU y falsearía los FPS.

Salida: una muestra por segundo en InfluxDB (base `arcade`, medidas `frame`, `vitals` y `resumen`, etiquetas `juego` y `vista`) y el resumen en `e2e/resultados/rendimiento.json`.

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

`http://127.0.0.1:3002` abre directamente el dashboard **Arcade Vault — rendimiento**, sin login (solo lectura). Paneles: FPS y p95 de `frame_ms` por juego y vista, cuadros largos, LCP y CLS por juego, p95 HTTP por página y errores HTTP. Se refresca cada 5 s, así que se ve la medición en curso.

Grafana no guarda histórico: sus volúmenes se borran al empezar y al terminar cada `/perf`. El histórico son los informes HTML de `specs/perf/informes/`, en git.

## El contador `?fps=1`

`/juegos/<id>/jugar?fps=1` muestra arriba a la izquierda los FPS de la última ventana de 1 s y el p95 del tiempo entre cuadros. Aparece:

- con `next dev` (fuera de producción), o
- en la imagen `web` construida con `NEXT_PUBLIC_FPS_OVERLAY=1`.

Sin el parámetro, o en un build sin el arg, no está en el DOM. Sirve para leer los FPS a ojo en el Chrome del emulador Android contra el build de producción (`adb reverse tcp:3000 tcp:3000`, ver `docs/pruebas-mobile-android.md`).
