# Entorno local de pruebas en Docker

Guía del entorno del spec 25: Arcade Vault en una imagen Docker contra el **Supabase actual**, más un proyecto Playwright que comprueba que el sitio responde. Es solo para local: esta imagen no se despliega.

| Qué                         | Dónde                   | Servicio  |
| --------------------------- | ----------------------- | --------- |
| El sitio (build producción) | `http://localhost:3000` | `web`     |
| Informe del último humo     | `http://localhost:3001` | `informe` |
| Pruebas de humo             | se ejecutan y terminan  | `e2e`     |

## Requisitos

- **Docker Desktop** abierto, con el contexto `desktop-linux` (`docker context ls`). Si Docker Desktop se cierra, el contexto puede volver a `default`: `docker context use desktop-linux`.
- Un **`.env`** en la raíz con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (las mismas que usa `next dev`). Si falta alguna, `docker compose` se para con `falta en .env`.
- El **puerto 3000 libre**. `web` y `next dev` usan el mismo puerto y son **excluyentes**: antes de levantar `web`, para tu `next dev`. Para comprobarlo:

  ```bash
  ss -ltn | grep ':3000 ' || echo "3000 libre"
  ```

  Si está ocupado, `web` no arranca porque Docker no puede publicar el puerto. Para tu `next dev` y vuelve a intentarlo.

## Qué datos usa

- Lee el **Supabase actual**: los rankings que ves son los reales.
- Las pruebas **solo leen**. El humo nunca abre el formulario de guardar puntuación, así que no escribe en `scores`.
- A la imagen solo llegan las dos `NEXT_PUBLIC_SUPABASE_*`, como argumentos de build. Son públicas por diseño, porque van en el JavaScript del navegador. El resto de `.env` (`DB_PASS`, `SONAR_TOKEN`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL`) nunca entra: `.env*` está en `.dockerignore` y el compose no usa `env_file`.
- Los puertos se publican solo en `127.0.0.1`: desde otra máquina de la red no se llega.

## Levantar el sitio

```bash
docker compose up -d --build web
```

Abre `http://localhost:3000`. Tras cambiar el código, o el `.env` (las `NEXT_PUBLIC_*` se incrustan al construir), vuelve a ejecutar el mismo comando con `--build`.

## Pruebas de humo

```bash
docker compose --profile e2e run --rm e2e
```

Construye la imagen de Playwright (la primera vez descarga unos 2 GB), ejecuta el proyecto `humo` (`e2e/humo.spec.ts`) contra `web` y termina. Comprueba que:

- las páginas y los cinco juegos responden 200, sin errores en consola y sin "NO SE PUDO CARGAR";
- cada `/jugar` dibuja su campo;
- las rutas de juego desconocidas dan 404.

Los resultados quedan en `e2e/resultados/` (ignorado por git): el informe HTML en `informe/`, `resultados.json`, y en `artefactos/` los vídeos y las trazas de los fallos.

**Vídeo de cada escenario** (spec 27). `VIDEO` elige qué se graba en `.webm`:

| `VIDEO`             | Qué graba                            |
| ------------------- | ------------------------------------ |
| `on` (por defecto)  | Todos los escenarios, pasen o fallen |
| `retain-on-failure` | Solo los que fallan                  |
| `off`               | Nada (más rápido)                    |

```bash
VIDEO=off docker compose --profile e2e run --rm e2e
```

Cada vídeo se ve dentro de su escenario en el informe HTML. Un valor que no esté en la tabla hace fallar Playwright con un mensaje antes de empezar.

Para verlos en el navegador:

```bash
docker compose --profile e2e up -d informe
```

Abre `http://localhost:3001`. El informe se lee al abrir la página: tras otra ejecución del humo basta con recargarla.

También se pueden ejecutar desde la máquina, sin contenedor (con Node de `.nvmrc`):

```bash
npx playwright install chromium          # solo la primera vez
npx playwright test --project=humo       # contra http://localhost:3000
```

`BASE_URL` cambia el destino, por ejemplo `BASE_URL=http://localhost:3000 npx playwright test --project=humo`. `VIDEO` funciona igual fuera del contenedor. Sin `--project`, Playwright ejecuta también la medición de rendimiento, que dura minutos.

**Proyectos de Playwright** (spec 26): `humo` (`e2e/humo.spec.ts`, con el vídeo de `VIDEO`) es el que ejecuta por defecto la imagen `e2e` y el CI. `rendimiento` (`e2e/rendimiento.spec.ts`, siempre sin vídeo) mide los FPS y se lanza aparte; ver `docs/pruebas-performance.md`.

**Contador de FPS** (spec 26): `NEXT_PUBLIC_FPS_OVERLAY=1 docker compose up -d --build web` construye `web` con el contador `?fps=1` activado. Sin la variable, el build arg queda vacío y el contador no existe.

## El humo en CI (spec 27)

`.github/workflows/e2e.yml` ejecuta este mismo humo en GitHub Actions, en cada PR a `qa` y en el PR `qa → main`; nunca en un push a `main`. Construye `web` con las dos `NEXT_PUBLIC_SUPABASE_*`, que salen de los Actions secrets del repositorio (enmascaradas en los logs), y su job `e2e` es un check obligatorio de `qa` y de `main`.

Los resultados se suben siempre, también cuando falla, como artefacto `e2e-resultados` (14 días), con el informe HTML y un vídeo por escenario. Para verlo en local:

```bash
gh run download <id-del-run> -n e2e-resultados -D /tmp/e2e-ci
npx playwright show-report /tmp/e2e-ci/informe
```

El `<id-del-run>` sale de `gh run list --workflow e2e`, o se descarga el zip desde la página del run en GitHub.

## Parar y limpiar

```bash
docker compose --profile e2e down            # para web, informe y la red arcade-vault-red
docker compose --profile e2e down --rmi local # además borra las imágenes construidas
rm -rf e2e/resultados                        # borra los resultados
```

## Qué no funciona en el contenedor

- **El formulario de contacto.** No recibe `RESEND_API_KEY` ni `CONTACT_TO_EMAIL`, así que el envío falla. Su e2e es un spec futuro.
- **`next dev`.** La imagen es el build de producción (`output: "standalone"`): no hay recarga en caliente.

## Detalles de la imagen

- `Dockerfile` multistage:
  - `deps`: `npm ci --ignore-scripts`.
  - `build`: `next build`.
  - `runner`: solo `.next/standalone`, `.next/static` y `public/`, como usuario `node`.
  - `e2e`: la imagen oficial de Playwright, como usuario `pwuser`.
- Cada `FROM` va fijado por tag y digest. Node es el de `.nvmrc` (`26.15.0`, LTS desde el spec 26). La imagen de Playwright trae su propio Node (`26.14.0`), que solo ejecuta las pruebas.
- La versión de la imagen de Playwright tiene que ser la de `@playwright/test` en `package.json`. Si subes una, sube la otra.
- La red por defecto se llama `arcade-vault-red` (spec 26): el stack de medición de `perf/docker-compose.yml` se une a ella como red externa. Si `perf/` está levantado, para primero ese compose y después este.

## Por qué no hay Supabase local

Se probó el CLI de Supabase en Docker y se retiró: publica sus puertos en todas las interfaces, y Docker Desktop ignora el ajuste que lo evitaría (`"ip"` y `default-network-opts` del `daemon.json`, ver https://docs.docker.com/reference/cli/dockerd/). La base local quedaba con `postgres` / `postgres` abierta a la red. El detalle está en `specs/25-entorno-docker.md`, "Decisiones".
