# SPEC 25 — Entorno local en Docker: Next multistage y Playwright

> **Estado:** Implementado
> **Depende de:** SPEC 06, SPEC 11, SPEC 19, SPEC 24
> **Fecha:** 2026-12-09
> **Objetivo:** Levantar en local, con un comando por pieza, un Arcade Vault de pruebas: Next en una imagen multistage standalone contra el Supabase actual (las claves de `.env`) y un proyecto Playwright en contenedor que comprueba que el sitio responde.

---

## Por qué existe este spec

Hay problemas de rendimiento en Cruce y quizá en los demás juegos. Para medirlos sin tocar el `next dev` de la persona hace falta un entorno propio y repetible.

El trabajo se parte en tres specs:

- **Este (25):** el entorno.
- **Spec 26:** la medición (Playwright para los FPS, k6 para HTTP, InfluxDB + Grafana y el agente `@perf-tester`, que levanta este entorno entero).
- **Spec 27 (futuro):** los arreglos 2D, escritos con `/spec` a partir de la línea base del 26.

**Cambio de alcance del 2026-12-09, decidido por la persona durante la implementación.** La primera versión levantaba un Supabase local con el CLI. Se quitó: el CLI v3 publica sus puertos en todas las interfaces y Docker Desktop no deja limitarlos a `127.0.0.1`. La base local (`postgres` / `postgres`) quedaba accesible desde la red y había que protegerla con ufw. El entorno de pruebas usa ahora el Supabase actual, con la URL y la clave publicable de `.env`. Ver "Decisiones".

---

## Alcance

**Dentro:**

- **Supabase: el actual.** El entorno usa el proyecto Supabase que ya usa la app, con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` de `.env`. No se añade el CLI de Supabase, ni `supabase/config.*`, ni contenedores de Supabase.
- **Imagen multistage de Next** en un `Dockerfile` en la raíz:
  - `deps`: `node:26.13.1-slim` fijado por digest y `npm ci`.
  - `build`: `next build`, con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` como `ARG`, porque se incrustan al construir. Son públicas por diseño: van igualmente en el JavaScript del navegador.
  - `runner`: `node:26.13.1-slim` por digest, usuario `node` (no root), solo `.next/standalone`, `.next/static` y `public/`, y `CMD ["node", "server.js"]`.
  - `e2e`: la imagen oficial `mcr.microsoft.com/playwright:v<x.y.z>-noble` por digest, con la misma versión que `@playwright/test`, más las dependencias de `deps`, `playwright.config.ts` y `e2e/`.
- `next.config.ts`: `output: "standalone"`.
- `.dockerignore`: excluye `node_modules`, `.next`, `.env*`, `references/`, `specs/`, `.agents/`, `.claude/`, `e2e/resultados/` y `.git`.
- **`docker-compose.yml` en la raíz** con tres servicios, una réplica cada uno y sin `replicas` ni `scale`:
  - `web`: target `runner`, `PORT=3000`, `HOSTNAME=0.0.0.0` dentro del contenedor y `ports: ["127.0.0.1:3000:3000"]`: el sitio en `http://localhost:3000`. Con la IP escrita en el propio puerto, Docker Desktop publica solo en localhost (comprobado el 2026-12-09). Ocupa el mismo puerto que `next dev`: los dos son excluyentes (ver Decisiones).
  - `e2e`: target `e2e`, `profiles: ["e2e"]`, `BASE_URL=http://web:3000` (red interna de Compose), `depends_on: web` y `e2e/resultados/` montado como volumen. Ejecuta las pruebas y termina.
  - `informe`: target `e2e`, `profiles: ["e2e"]`, sirve el informe HTML del último humo con `npx playwright show-report e2e/resultados/informe --host 0.0.0.0 --port 3001`, `ports: ["127.0.0.1:3001:3001"]` y `e2e/resultados/` montado en solo lectura: el informe en `http://localhost:3001`.
  - Solo las dos variables `NEXT_PUBLIC_SUPABASE_*` llegan a la imagen, como `build.args` interpolados (`${NEXT_PUBLIC_SUPABASE_URL}`) desde el `.env` de la raíz, que Compose lee solo para interpolar. **Nunca `env_file: .env`**: metería en los contenedores `DB_PASS`, `SONAR_TOKEN` y `RESEND_API_KEY`.
- `.gitignore` añade `/e2e/resultados/`.
- **Proyecto Playwright:**
  - `@playwright/test` como `devDependency` con versión exacta.
  - `playwright.config.ts`: solo Chromium, `baseURL` desde `BASE_URL` y salida en `e2e/resultados/` (informe HTML de Playwright y JSON).
  - `e2e/humo.spec.ts`. Solo lee: nunca guarda una puntuación en `scores`.
    - `/`, `/biblioteca`, `/historia`, `/acerca-de`, `/salon-de-la-fama`, `/juegos/<id>` y `/juegos/<id>/jugar` de los cinco juegos responden 200 y sin errores en consola.
    - Cada `/jugar` muestra su `<canvas>` y el campo no está en blanco.
    - `/juegos/no-existe` y `/juegos/no-existe/jugar` responden 404 (`proxy.ts`).
- `docs/entorno-docker.md`: requisitos (Docker Desktop y un `.env` con las dos variables), cómo construir y levantar `web`, cómo ejecutar el humo y ver el informe de Playwright, cómo pararlo todo y qué no funciona en el contenedor (el envío de contacto, porque no recibe la clave de Resend).
- Actualizar `CLAUDE.md`. "There is no test runner" pasa a decir que hay un proyecto Playwright `e2e/` (humo). El e2e del servicio de contacto sigue siendo un spec futuro.

**Fuera de alcance (para specs futuros):**

- Un Supabase local o un proyecto Supabase aparte para pruebas.
- La medición de rendimiento, InfluxDB, Grafana, k6 y el agente `@perf-tester` (spec 26).
- Arreglos de rendimiento (spec 27).
- Ejecutar el entorno o Playwright en GitHub Actions, y cualquier check de PR nuevo.
- Cobertura de código en Sonar (lcov). Sigue `sonar.coverage.exclusions=**/*`.
- El e2e del servicio de contacto (Resend).
- Pruebas que escriban en `scores`.
- Desplegar esta imagen en producción. Es solo para local.
- Un `next dev` dentro de Docker.

---

## Modelo de datos

No hay tablas, columnas ni migraciones nuevas. Se lee el Supabase actual.

```yaml
# docker-compose.yml — forma, no versiones reales
services:
  web:
    build:
      context: .
      target: runner
      args:
        NEXT_PUBLIC_SUPABASE_URL: ${NEXT_PUBLIC_SUPABASE_URL}
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}
    environment: { PORT: "3000", HOSTNAME: "0.0.0.0" }
    ports: ["127.0.0.1:3000:3000"]
  e2e:
    build: { context: ., target: e2e }
    profiles: ["e2e"]
    depends_on: [web]
    environment: { BASE_URL: "http://web:3000" }
    volumes: ["./e2e/resultados:/app/e2e/resultados"]
  informe:
    build: { context: ., target: e2e }
    profiles: ["e2e"]
    command: ["npx", "playwright", "show-report", "e2e/resultados/informe", "--host", "0.0.0.0", "--port", "3001"]
    ports: ["127.0.0.1:3001:3001"]
    volumes: ["./e2e/resultados:/app/e2e/resultados:ro"]
```

---

## Plan de implementación

1. **Standalone.** `output: "standalone"` en `next.config.ts`, leyendo antes `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/output.md`. Prueba: `next build` (sin `next dev` en marcha) genera `.next/standalone/server.js`, y `npx tsc --noEmit` pasa.
2. **Dockerfile `deps` → `build` → `runner`, `.dockerignore`, `docker-compose.yml` (servicio `web`) y `.gitignore`.** Prueba: `docker compose up -d --build web` sirve `http://localhost:3000` con los juegos del Supabase actual, `ss -ltn` muestra el 3000 solo en `127.0.0.1`, y `docker compose exec web id -u` no es 0.
3. **Playwright.** `@playwright/test`, `playwright.config.ts` y `e2e/humo.spec.ts`. Prueba local: `BASE_URL=http://localhost:3000 npx playwright test` pasa.
4. **Etapa `e2e`, servicio `e2e` y servicio `informe`.** Prueba: `docker compose --profile e2e run --rm e2e` pasa y deja el informe en `e2e/resultados/`, y `docker compose --profile e2e up -d informe` lo sirve en `http://localhost:3001`.
5. **Documentación.** `docs/entorno-docker.md` y `CLAUDE.md`.

---

## Criterios de aceptación

- [x] El repo no tiene `supabase/config.*` ni el paquete `supabase` en `package.json`, y ningún contenedor de Supabase se levanta.
- [x] Ningún archivo versionado contiene la URL ni la clave del proyecto Supabase. Solo están en `.env`.
- [x] `docker-compose.yml` no usa `env_file`, y `docker compose exec web env` no muestra `DB_PASS`, `SONAR_TOKEN` ni `RESEND_API_KEY`.
- [x] El `Dockerfile` tiene las etapas `deps`, `build`, `runner` y `e2e`, y cada `FROM` lleva tag y `@sha256:`.
- [x] La etapa `runner` corre como usuario no root y no contiene `node_modules` completo, solo lo que copia `.next/standalone`.
- [x] La versión de la imagen de Playwright coincide con la de `@playwright/test` en `package.json`.
- [x] `docker compose up -d web` sirve el sitio en `http://localhost:3000`, y `ss -ltn` muestra el 3000 solo en `127.0.0.1`.
- [x] `docker compose --profile e2e up -d informe` sirve el informe del último humo en `http://localhost:3001`, y `ss -ltn` muestra el 3001 solo en `127.0.0.1`.
- [x] `docs/entorno-docker.md` dice que `web` y `next dev` son excluyentes y cómo comprobar que el 3000 está libre antes de levantar `web`.
- [x] `/juegos/cruce` en `http://localhost:3000` muestra su ranking sin "NO SE PUDO CARGAR".
- [x] `docker compose --profile e2e run --rm e2e` pasa todo `e2e/humo.spec.ts` y deja un informe HTML en `e2e/resultados/`.
- [x] Tras el humo, `scores` no tiene filas nuevas.
- [x] `docker-compose.yml` tiene exactamente tres servicios (`web`, `e2e`, `informe`), sin `replicas` ni `scale`.
- [x] `e2e/resultados/` está ignorado por git.
- [ ] `npx tsc --noEmit` pasa, `next dev` sigue funcionando como antes y el PR pasa la quality gate de SonarCloud. _(2026-12-09: `tsc` y `next dev` comprobados; la quality gate queda pendiente hasta abrir el PR.)_
- [x] `docs/entorno-docker.md` permite levantar y parar el entorno desde cero.

---

## Decisiones

- **Sí:** partir en 25 (entorno), 26 (medición) y 27 (arreglos). Cada uno se puede verificar por separado.
- **Sí:** el Supabase actual con las claves de `.env` como entorno de pruebas (decisión de la persona, 2026-12-09). **No:** Supabase local con el CLI. Se implementó y se retiró:
  - El CLI v3 (`3.5.0`) publica sus puertos (54321–54327) en todas las interfaces y no tiene opción para cambiarlo.
  - Docker Desktop ignora `"ip"` y `default-network-opts` del `daemon.json` (referencia: https://docs.docker.com/reference/cli/dockerd/). Se probó con un contenedor de prueba.
  - La base local quedaba con `postgres` / `postgres` abierta a la red, y solo una regla de ufw la protegía.
  - Se borraron sus contenedores, volúmenes e imágenes y se retiró la regla de ufw.
- **Sí:** el humo solo lee. Las pruebas van contra datos reales y no escriben en `scores` (regla de `CLAUDE.md`; si un spec futuro necesita escribir, usará `USUARIO-TEST`).
- **Sí:** pasar a la imagen solo las dos `NEXT_PUBLIC_SUPABASE_*`, como `build.args` interpolados. **No:** `env_file: .env`, que metería `DB_PASS`, `SONAR_TOKEN` y `RESEND_API_KEY` en el contenedor.
- **Sí:** `ports: ["127.0.0.1:3000:3000"]` y `["127.0.0.1:3001:3001"]` con la IP explícita, que Docker Desktop sí respeta. **No:** `network_mode: host`, que en Docker Desktop exige activar "Enable host networking" y ya no hace falta sin un Supabase local.
- **Sí:** `e2e` llega a `web` por la red interna de Compose (`http://web:3000`). El navegador habla con Supabase directamente por su URL pública, igual que en producción.
- **Sí:** multistage `deps` → `build` → `runner` standalone, sin root, más una etapa `e2e` en el mismo `Dockerfile`, para que Playwright reutilice las dependencias.
- **Sí:** `web` en el 3000 (`http://localhost:3000`) y el informe de Playwright en el 3001 (`http://localhost:3001`), a petición de la persona (2026-12-09). `web` y `next dev` son **excluyentes**: antes de levantar `web` se comprueba que el 3000 está libre y, si lo ocupa un `next dev`, se avisa sin pararlo. Dentro del contenedor no aplica la regla de no ejecutar `next build` con `next dev` en marcha, porque construye en su propia copia. **No:** el 3100 de la primera versión. **No:** un puerto configurable (`WEB_PORT`).
- **Sí:** el servicio `informe` sirve con `playwright show-report` el informe HTML que deja `e2e`. **No:** el UI mode de Playwright (`--ui`), pensado para escribir pruebas y no para revisar resultados.
- **Sí:** Playwright como runner del navegador. En el 26 mide también los FPS. **No:** k6 browser, porque habría dos navegadores que mantener.
- **No:** Playwright ni Docker en CI por ahora.

---

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| Las pruebas leen el Supabase real (plan gratuito) | El humo hace unas pocas decenas de peticiones por ejecución. La carga del spec 26 está limitada a ≤ 5 peticiones/s. |
| Una prueba escribe en `scores` por error | El humo nunca abre el formulario de guardar. Hay un criterio de aceptación que lo comprueba. |
| Las claves acaban en el historial de la imagen | Solo pasan las dos `NEXT_PUBLIC_*`, que ya son públicas en el JavaScript del sitio. `.env` está en `.dockerignore`. |
| `output: "standalone"` cambia algo del despliegue actual | Solo añade `.next/standalone`. `next start` y `next dev` siguen igual (criterio de aceptación). |
| La versión de Playwright de la imagen no coincide con la del paquete | Criterio de aceptación explícito. |

---

## Lo que **no** está en este spec

- Supabase local o un proyecto Supabase de pruebas.
- Medición de rendimiento, Grafana, k6 y el agente (spec 26).
- Arreglos de rendimiento (spec 27).
- CI, cobertura en Sonar, e2e de contacto, pruebas que escriban en `scores` y despliegue de la imagen.

Cada uno, si llega, va en su propio spec.
