# Panel de estado del README (spec 29)

El README muestra al principio el estado del proyecto: insignias en vivo de SonarCloud y seis gráficos SVG que dibuja `.github/workflows/estado.yml`.

## Cómo funciona

1. **Cuándo corre:** cada hora (`17 * * * *`), en cada push a `main` y `qa`, al terminar los workflows `e2e` y `SonarCloud`, y a mano (`gh workflow run estado.yml`).
2. **Qué lee:** saca `main`. Los specs y los informes de `/perf` son siempre los publicados.
3. **Qué hace:** `scripts/estado/main.mjs` recoge los datos (`recoger.mjs`), añade el punto del día a la historia (`historia.mjs`) y dibuja los SVG (`dibujar.mjs`). Es Node sin dependencias: usa `fetch` nativo y `unzip` del sistema.
4. **Dónde publica:** `scripts/estado/rama.sh subir` publica el resultado en la rama **`estado`** como **un único commit**, con push forzado. El README enlaza los SVG por `raw.githubusercontent.com`.

`main` y `qa` están protegidas (spec 27), así que el bot no puede commitear en ellas. Por eso todo lo generado vive en `estado`.

> **`estado` es una rama generada:** no la protejas ni commitees en ella. El siguiente workflow la sobrescribe, y si está protegida el workflow falla.

## Los seis bloques

| SVG               | Datos                                                                                                                                                                        | Fuente                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `issues.svg`      | Issues abiertos por tipo y evolución de 180 días                                                                                                                             | API de GitHub (los PR no cuentan)                                   |
| `sonar.svg`       | Quality gate de `main`, bugs, vulnerabilidades, code smells, hotspots, % de duplicación y evolución                                                                          | API pública de SonarCloud, sin token                                |
| `pruebas.svg`     | Cobertura del humo (líneas, funciones, ramas) de `main` y `qa`, escenarios del humo, juegos en `pixel` y checks del último PR a `qa` y a `main`                              | Artefacto `e2e-cobertura`, `playwright test --list` y checks del PR |
| `specs.svg`       | Specs por estado y lista de los no implementados                                                                                                                             | Línea `> **Estado:**` de `specs/NN-*.md` en `main`                  |
| `rendimiento.svg` | FPS 2D por juego en el contenedor, FPS en el emulador y HTTP p95 de cada `/perf`                                                                                             | `specs/perf/informes/<fecha>.json`                                  |
| `errores.svg`     | Spec 30: por juego, del último `/perf`, cuadros largos y LoAF (suma de sus variantes), peor segundo (solo 2D) y número de errores; evolución de los cuadros largos por fecha | `specs/perf/juegos/<id>/<fecha>.json`                               |

**Tipo de cada issue:** cuenta una sola vez, por este orden de precedencia:

- `sonarqube` → Sonar;
- `bug` → defecto;
- `enhancement` → mejora;
- cualquier otro → otros.

**Cobertura:**

- **Solo es la del JavaScript del navegador durante el humo**, no la de unos tests: el humo solo navega y dibuja, así que la cifra es baja a propósito.
- **Cómo se mide:** `e2e.yml` construye `web` con `E2E_COBERTURA=1` (source maps solo en esa imagen), y el fixture `e2e/cobertura.ts` la recoge con `monocart-coverage-reports`.
- **Qué cuenta:** solo `app/`, `components/` y `lib/`.
- **Dónde queda:** se sube como artefacto `e2e-cobertura`, que dura 90 días.
- **No va a SonarCloud:** la quality gate «Sonar way» exige un 80 % sobre el código nuevo.
- **Si el artefacto caduca:** el panel conserva el último valor con su fecha.

## Historia y datos

La rama `estado` guarda tres cosas:

- `datos.json`: la última lectura de cada bloque, con su hora (`leido`) y su `error`.
- `historia.json`: un punto por día (UTC), los últimos 180 días. Cada ejecución sobrescribe el de su día.
- Los seis SVG.

El rendimiento no entra en `historia.json`: su historia son los JSON versionados en `specs/perf/informes/`, que escribe `@perf-tester` en cada `/perf`.

**Si una fuente falla** (por ejemplo, SonarCloud no responde), su bloque conserva la lectura anterior y el SVG muestra el sello «SIN CONEXIÓN · DATO DEL <fecha>». Si nunca hubo lectura, pone «SIN DATOS». El workflow solo falla si no puede publicar la rama.

## Ejecutarlo en local

```bash
source ~/.nvm/nvm.sh && nvm use >/dev/null
GITHUB_TOKEN=$(gh auth token) node scripts/estado/main.mjs
```

- **Salida:** deja `datos.json`, `historia.json` y los SVG en `estado-salida/`, que git ignora.
- **Carpetas fijas:** se ejecuta desde la raíz del repo y no acepta rutas como argumento (SonarCloud, spec 29). Si existe `estado-anterior/` (también ignorada), parte de esa publicación; se baja con `scripts/estado/rama.sh bajar estado-anterior origin estado`.
- **`ESTADO_SIN_SONAR=1`:** simula que SonarCloud no responde.
- **Fuentes fijas:** el repositorio, la API de GitHub y SonarCloud están escritos en el script. Solo acepta URLs de `https://api.github.com`, y llama a Playwright y a `unzip` por su ruta absoluta.

Nunca ejecutes `rama.sh subir` contra `origin` a mano: esa rama solo la escribe el workflow.

## Límites del cron de GitHub

- GitHub solo ejecuta `schedule` y `workflow_dispatch` desde la rama por defecto (`main`).
- En horas de mucha carga las ejecuciones programadas se retrasan, a veces varios minutos.
- **En un repo público, GitHub desactiva el cron tras 60 días sin actividad.** Para reactivarlo: _Actions → estado → Enable workflow_, o `gh workflow enable estado.yml`. Mientras esté desactivado, el README muestra el último dato, y la fecha del pie de cada gráfico lo delata.
- GitHub sirve las imágenes del README a través de su proxy, y `raw.githubusercontent.com` las cachea 5 minutos (`max-age=300`). Un cambio puede tardar unos minutos en verse.
