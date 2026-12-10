# Propuesta perf: desbloquear las imágenes `web` y `e2e` (y vigilar Grafana)

> **Autor:** `@perf-tester` · **Fecha:** 2026-12-09 · **Informe:** [`specs/perf/informes/2026-12-09.html`](../informes/2026-12-09.html)
> **Estado:** **resuelta** (2026-12-09, `/perf` completo sobre el commit `435744a`, `spec-26-step-12`). Se conserva como registro y para vigilar Grafana/Tempo; no hace falta spec nuevo.

## Resolución (2026-12-09, segunda ejecución de `/perf`)

El paso 12 del spec 26 aplicó los puntos 1–4 de abajo: `runner` y `e2e` con `apt-get upgrade` y sin npm/npx, `cross-spawn` 7.1.2 por `overrides`, Grafana sin `plugins-bundled/tempo`, y los comandos del contenedor `e2e` como `playwright …`. Trivy 0.77.0 sobre las cinco imágenes que se ejecutan:

| Imagen                                        | CRITICAL | HIGH | Antes  |
| --------------------------------------------- | -------: | ---: | ------ |
| `05-arcade-vault-web`                         |        0 |    0 | 0 / 25 |
| `05-arcade-vault-e2e`                         |        0 |    0 | 1 / 33 |
| `arcade-vault-perf/influxdb:1.13.2-parcheada` |        0 |    0 | 0 / 0  |
| `arcade-vault-perf/k6:2.4.0-parcheada`        |        0 |    0 | 0 / 0  |
| `arcade-vault-perf/grafana:13.4.0-parcheada`  |        0 |    0 | 0 / 2  |

Comprobado dentro de las imágenes: `web` sin `npm`/`npx`; `e2e` sin `npm`/`npx`, con `/app/node_modules/.bin/playwright` y `cross-spawn` 7.1.2. El humo sigue en verde (23/23) y los FPS 2D no cambian (59,6–60 FPS, p95 16,7–16,8 ms). Las bases fijadas siguen marcadas (Node 25 HIGH, Playwright 31, InfluxDB 16, k6 10, Grafana 9) y se informan como «base, se corrige en la derivada»: ningún hallazgo sobrevive en su derivada.

**Qué sigue vigilando `/perf versiones`:** que salga una `grafana/grafana` cuyo plugin Tempo no traiga CVE (entonces se puede dejar de borrarlo) y que los `apt-get upgrade` / `apk upgrade` sigan bastando cuando la base de datos de Trivy añada CVE nuevas.

---

_Texto original de la propuesta (línea base del 2026-12-09):_

## Problema

El spec 26 exige que ninguna imagen fijada en `perf/docker-compose.yml` ni en el `Dockerfile` quede BLOQUEADA (CRITICAL/HIGH con arreglo). Hoy quedan BLOQUEADAS 5 de 7. **Ninguna subida de tag lo arregla:** Node 26.15.0 y Playwright v1.65.2-noble ya son la última estable, y sus digest coinciden con los publicados hoy.

## Evidencia (Trivy 0.77.0, 2026-12-09)

| Imagen                                       | CRITICAL | HIGH | Origen                                                                                        |
| -------------------------------------------- | -------: | ---: | --------------------------------------------------------------------------------------------- |
| `node:26.15.0-slim`                          |        0 |   25 | glibc `2.41-12+deb13u5` → `deb13u6` (CVE-2026-136270), `libzstd1` (CVE-2026-124851) y el `tar` 7.5.22 de npm (22 CVE) |
| `mcr.microsoft.com/playwright:v1.65.2-noble` |        0 |   31 | glibc `2.39-0ubuntu8.12` → `.13`, dbus `1.14.10-4ubuntu4.1` → `.2` (CVE-2026-143951, 7 paquetes) y el `tar` 7.5.22 de npm |
| `05-arcade-vault-web`                        |        0 |   25 | lo heredado de Node                                                                           |
| `05-arcade-vault-e2e`                        |        1 |   33 | lo heredado de Playwright + `cross-spawn` 7.0.6 (CVE-2026-137199 CRITICAL, -137197, -137198), que llega por `eslint` 9.39.5 |
| `arcade-vault-perf/grafana:13.4.0-parcheada` |        0 |    2 | binario Go del plugin Tempo (`github.com/grafana/tempo`, CVE-2026-21728, CVE-2026-28377)        |
| `arcade-vault-perf/influxdb:1.13.2-parcheada` |       0 |    0 | —                                                                                             |
| `arcade-vault-perf/k6:2.4.0-parcheada`       |        0 |    0 | —                                                                                             |

## Arreglo propuesto

Seguir el mismo patrón que ya funciona en `perf/imagenes/` (imagen fijada + paquetes al día):

1. **Etapa `runner` del `Dockerfile`:** como `root`, antes de `USER node`, `apt-get update && apt-get -y upgrade && rm -rf /var/lib/apt/lists/*` (arregla glibc y zstd), y **quitar npm y npx** (`rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx`). El `runner` solo ejecuta `node server.js`, así que el `tar` vulnerable desaparece sin tocar la app. Hay que comprobar que el `CMD` no usa npm.
2. **Etapa `e2e`:** `apt-get update && apt-get -y upgrade` como `root` antes de pasar a `pwuser` (glibc y dbus). Y no copiar el `node_modules` completo de `deps`: instalar en una etapa propia solo lo que necesita Playwright (`npm ci --omit=dev` no sirve, porque `@playwright/test` es dev; mejor `npm ci` y después `npm prune` de `eslint*`, o un `package.json` mínimo para e2e). Así sale `cross-spawn`. Alternativa: un `overrides` de `cross-spawn` a ≥ 7.1.1 en `package.json`, que es un cambio de npm y decide la persona.
3. **El `tar` de npm en la etapa `e2e`:** si se sigue necesitando `npx playwright`, queda la vía de esperar a una imagen de Playwright con npm ≥ la que traiga `tar` 7.5.24, o actualizar npm dentro de la etapa (`npm i -g npm@<versión con tar arreglado>`), fijando la versión.
4. **Grafana:** solo lo arregla Grafana. El stack no usa la fuente de datos Tempo. Opciones a decidir: aceptar el riesgo documentado (contenedor solo en 127.0.0.1, lectura anónima), o borrar `plugins-bundled/tempo` en `perf/imagenes/grafana.Dockerfile` si Grafana arranca sin él. Revisar en cada `/perf versiones` si sale una 13.4.x o 13.5 que lo arregle.

## Cómo se verificaría con `/perf`

`/perf versiones`: Trivy debe dar 0 CRITICAL/HIGH con arreglo en `05-arcade-vault-web` y `05-arcade-vault-e2e` (las bases oficiales pueden seguir marcadas: lo que corre son las construidas), y `/perf medir` debe seguir con el humo en verde (23/23) y sin cambios en los FPS.
