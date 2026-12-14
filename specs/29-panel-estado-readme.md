# SPEC 29 — Panel de estado del proyecto en el README

> **Estado:** Implementado
> **Depende de:** SPEC 04, SPEC 24, SPEC 25, SPEC 26, SPEC 27
> **Fecha:** 2026-12-10
> **Objetivo:** Que el README muestre el estado actual del proyecto (issues de defectos y mejoras, SonarCloud, pruebas y cobertura, specs y rendimiento) en gráficos SVG que un workflow de GitHub Actions regenera solo cada hora y en cada merge.

---

## Por qué existe este spec

La persona lo pidió durante el spec 28: «que desde el README se vea el estado actual del proyecto, incluyendo issues abiertos, defectos, mejoras, los quality gate de SonarQube, cobertura de pruebas automatizadas, estado actual del proyecto, performance, en gráficos que se actualicen constantemente».

Hoy el README no tiene ni una insignia. Los datos existen, pero cada uno en un sitio distinto:

- **GitHub Issues:** etiquetas `bug`, `enhancement` y `sonarqube` (spec 24).
- **SonarCloud:** proyecto público `p8751771-hue_arcade-vault`.
- **Resultados de e2e:** solo en los artefactos de los PR (spec 27).
- **Estado de cada spec:** en la cabecera de `specs/NN-*.md`.
- **Informes de `/perf`:** HTML en `specs/perf/informes/`.

Ninguno se ve desde la portada del repo. Dos condiciones marcan la solución:

- **No se puede commitear en `main` ni en `qa`:** están protegidas, sin push directo, ni siquiera de un bot (spec 27). Lo generado vive en una rama aparte, `estado`, y el README enlaza sus SVG.
- **No hay cobertura de código:** no hay tests unitarios, y Sonar excluye todo de la cobertura (`sonar.coverage.exclusions=**/*`, spec 24). Este spec mide la del humo en el navegador, solo para el panel.

---

## Alcance

**Dentro:**

- **Workflow `.github/workflows/estado.yml`** en GitHub Actions:
  - **Disparadores:**
    - `schedule` cada hora (`17 * * * *`);
    - `push` a `main` y a `qa`;
    - `workflow_run` de `e2e` y de `SonarCloud` al completarse;
    - `workflow_dispatch`.
  - **Permisos:** `contents: write` (solo para la rama `estado`), `issues: read`, `actions: read` y `pull-requests: read`.
  - **Concurrencia:** `concurrency: estado` con `cancel-in-progress: false`, para que dos ejecuciones no escriban la rama a la vez.
  - **Qué hace:** saca `main`, ejecuta `node scripts/estado/main.mjs` y publica el resultado en la rama `estado`.
- **Script `scripts/estado/`** en Node 26 ESM, sin dependencias. Usa `fetch` nativo y `GITHUB_TOKEN` del entorno; SonarCloud no necesita token porque el proyecto es público.
  - `recoger.mjs` lee los cinco bloques de datos.
  - `historia.mjs` añade el punto del día a `historia.json`.
  - `dibujar.mjs` escribe los SVG.
  - `main.mjs` los une.
- **Rama `estado`:**
  - Es huérfana y no está protegida.
  - Siempre tiene **un solo commit**: cada ejecución lo reescribe con `--force`, así la rama no crece.
  - Guarda `datos.json` (la última lectura), `historia.json` (un punto por día, 180 días) y los SVG.
  - La crea la primera ejecución del workflow.
- **Los cinco bloques del panel**, cada uno con su SVG:
  1. **`issues.svg`, issues abiertos por tipo** y evolución de 180 días.
     - Cada issue cuenta una sola vez, por este orden de precedencia: `sonarqube` → Sonar; si no, `bug` → defecto; si no, `enhancement` → mejora; si no → otros.
     - Los PR no cuentan.
  2. **`sonar.svg`, SonarCloud de `main`:**
     - quality gate (`api/qualitygates/project_status`);
     - bugs, vulnerabilidades, code smells, hotspots de seguridad y % de duplicación (`api/measures/component`);
     - evolución de los hallazgos abiertos.
     - Además, en el README, las insignias en vivo de SonarCloud (`api/project_badges/measure`): quality gate, bugs, vulnerabilidades, code smells y duplicación.
  3. **`pruebas.svg`, pruebas y CI:**
     - cobertura del humo en el navegador (líneas, funciones y ramas), con su evolución;
     - número de escenarios del humo y de juegos en `pixel`;
     - última conclusión de `e2e` y de `SonarCloud` en el último PR a `qa` y en el último PR a `main`, con fecha.
  4. **`specs.svg`, specs por estado:** se lee la línea `> **Estado:**` de `specs/NN-*.md` en `main`. Hay barras para Implementado, Aprobado, Borrador y otros, y la lista de los que no están implementados.
  5. **`rendimiento.svg`, evolución por fecha de cada `/perf`:**
     - FPS 2D por juego en el contenedor, en la variante `normal`;
     - FPS de Cruce y Culebra en el emulador, cuando se midió;
     - p95 HTTP global.
     - Los datos salen de `specs/perf/informes/<fecha>.json`.
- **Cobertura del humo** (solo para el panel, no se envía a Sonar):
  - **Source maps solo en la imagen de CI:** `next.config.ts` activa `productionBrowserSourceMaps` solo con `E2E_COBERTURA=1`. Es un argumento de build nuevo de `web`, vacío por defecto (Dockerfile, `docker-compose.yml`), así que la imagen normal y producción no cambian.
  - **Recogida:** `e2e/cobertura.ts` es un fixture de Playwright para el humo. Con `E2E_COBERTURA=1`, envuelve cada prueba con `page.coverage.startJSCoverage({ resetOnNavigation: false })` / `stopJSCoverage()` y añade lo recogido a `monocart-coverage-reports`. Sin esa variable no hace nada.
  - **Informe:** el `globalTeardown` genera el informe. Solo cuenta `app/`, `components/` y `lib/` (sin `lib/supabase/database.types.ts`), y escribe `e2e/resultados/cobertura/resumen.json` (líneas, funciones, ramas y sentencias, con totales y cubiertos) más un `lcov.info`.
  - **CI:** `e2e.yml` construye con `E2E_COBERTURA=1` y sube `e2e/resultados/cobertura/` como artefacto `e2e-cobertura`, con `retention-days: 90`, aparte de `e2e-resultados`.
  - **Panel:** toma el `resumen.json` del último `e2e` correcto de un PR a `main`, y como segunda serie el de un PR a `qa`. Si el artefacto ya caducó, usa el último valor de `historia.json` con su fecha.
- **Nueva devDependency `monocart-coverage-reports`**, con versión exacta. `/perf` la revisa junto a las demás.
- **Resumen JSON de `/perf`:** `@perf-tester` escribe también `specs/perf/informes/<fecha>.json` junto al HTML (formato en Modelo de datos). Este spec rellena a mano los de 2026-12-09 y 2026-12-10 a partir de sus informes.
- **README:** una sección nueva, «Estado del proyecto», al principio, con:
  - las insignias en vivo de SonarCloud;
  - los cinco SVG de la rama `estado`;
  - una línea con la fecha de la última actualización, dibujada dentro de `issues.svg`;
  - un enlace a la ejecución más reciente del workflow.
- **Aspecto de los SVG** (spec 04):
  - fondo opaco `#748c7d` (crt-bg) y paneles `#8aa293` (crt-surface), así se ven igual con el tema claro y el oscuro de GitHub;
  - texto negro (`#000000` / `#0e1511`), fuente `"Courier Prime", "Courier New", monospace` y bordes de 2 px `#2f3b34`;
  - series diferenciadas solo con tonos de la paleta y con relleno o trazo distintos (liso, rayado, punteado), nunca con colores neón;
  - sin `text-shadow` ni brillos, y con un `<title>` y una `<desc>` en cada SVG que resumen las cifras para lectores de pantalla.
- **Estados degradados:** si una fuente falla, su bloque se dibuja con la última lectura y el sello «SIN CONEXIÓN · DATO DEL <fecha>». Si nunca hubo lectura, pone «SIN DATOS». El workflow solo falla si no puede escribir la rama `estado`.
- **Documentación:** `docs/panel-estado.md` explica los datos, la precedencia de etiquetas, cómo ejecutar el script en local (`GITHUB_TOKEN=$(gh auth token) node scripts/estado/main.mjs`) y los límites del cron. También se actualizan `CLAUDE.md`, `.claude/agents/perf-tester.md`, `.claude/skills/perf/SKILL.md` y `docs/pruebas-performance.md`, por el JSON de `/perf`.

**Fuera:**

- **Enviar la cobertura a SonarCloud o cambiar la quality gate:** la condición «cobertura del código nuevo ≥ 80 %» de «Sonar way» bloquearía casi todos los PR. `sonar.coverage.exclusions` no cambia.
- **Tests unitarios y cobertura del servidor** (componentes de servidor y `proxy.ts`): van en su propio spec. El panel indica que la cobertura es «solo del navegador, durante el humo».
- **Ejecutar e2e, `rendimiento` o k6 en el workflow del panel:** el e2e sigue corriendo solo en los PR (spec 27), y el rendimiento sigue en local (`/perf`, spec 26).
- **GitHub Pages, servicios de gráficos externos** (QuickChart, shields.io dinámico con JSON propio) **y un panel en la app** (`/estado`).
- **Datos de Supabase** (partidas, jugadores): el panel es del proyecto, no del juego.
- **Avisos o notificaciones** cuando cambie algún dato.

---

## Modelo de datos

**`specs/perf/informes/<fecha>.json`** (lo escribe `@perf-tester`; las cifras son las del informe HTML del mismo nombre):

```json
{
  "fecha": "2026-12-10",
  "medicion": { "viewport": "1920x1080", "dpr": 2, "cpu": 4 },
  "contenedor": {
    "asteroides": { "fps": 35.4, "p95": 33.4 },
    "bloques": { "fps": 34.9, "p95": 33.4 },
    "ladrillos": { "fps": 34.1, "p95": 33.4 },
    "culebra": { "fps": 35.8, "p95": 33.4 },
    "cruce": { "fps": 34.4, "p95": 33.4 },
    "cruce-sin-crt": { "fps": 51.3, "p95": 33.4 },
    "culebra-3d": { "fps": 8.4, "p95": 266.7 }
  },
  "emulador": { "cruce": 59.6, "culebra": 59.8 },
  "http": { "p95": 438.8, "errores": 0 },
  "trivy": { "critical": 0, "high": 0 },
  "pixel": { "coinciden": true }
}
```

- `emulador` es `null` si no se midió.
- Cuando cambia `medicion`, el gráfico lo marca con una línea vertical y la etiqueta «CAMBIO DE MEDICIÓN», como entre el 2026-12-09 (1280 × 720) y el 2026-12-10.
- En el JSON del 2026-12-10 va la medición final del spec 28, después de deshacer la caché.

**Rama `estado`: `datos.json`** (última lectura; cada bloque lleva `leido` y `error`):

```json
{
  "generado": "2026-12-10T10:17:00Z",
  "issues": { "leido": "…", "error": null, "defectos": 0, "mejoras": 0, "sonar": 0, "otros": 0 },
  "sonar": { "leido": "…", "error": null, "gate": "OK", "bugs": 0, "vulnerabilidades": 0, "codeSmells": 0, "hotspots": 0, "duplicacion": 0.0 },
  "pruebas": {
    "leido": "…", "error": null,
    "cobertura": { "main": { "pr": 142, "fecha": "…", "lineas": 0.0, "funciones": 0.0, "ramas": 0.0 }, "qa": { "pr": 141, "fecha": "…", "lineas": 0.0, "funciones": 0.0, "ramas": 0.0 } },
    "escenariosHumo": 23, "juegosPixel": 5,
    "ci": { "qa": { "pr": 141, "e2e": "success", "sonar": "success", "fecha": "…" }, "main": { "pr": 142, "e2e": "success", "sonar": "success", "fecha": "…" } }
  },
  "specs": { "leido": "…", "error": null, "Implementado": 27, "Aprobado": 0, "Borrador": 2, "otros": 0, "pendientes": ["15-juego-pasillos", "29-panel-estado-readme"] },
  "rendimiento": { "leido": "…", "error": null, "informes": ["2026-12-09", "2026-12-10"] }
}
```

**Rama `estado`: `historia.json`:** `{ "version": 1, "dias": [ { "dia": "2026-12-10", "issues": {…}, "sonar": {…}, "cobertura": {…} } ] }`.

- Cada ejecución sobrescribe el punto de su día (UTC).
- Se guardan los últimos 180 días.
- El rendimiento no entra aquí: su historia son los JSON versionados en `specs/perf/informes/`.

**`e2e/resultados/cobertura/resumen.json`:** `{ "lineas": { "total": 0, "cubiertas": 0, "pct": 0.0 }, "funciones": {…}, "ramas": {…}, "sentencias": {…} }`.

**Recuento de escenarios:** `escenariosHumo` y `juegosPixel` salen de `npx playwright test --list --project=humo` y `--project=pixel` en el workflow, sin ejecutar nada. Así no hay que mantenerlos a mano.

---

## Plan de implementación

1. **Resumen JSON de `/perf`.**
   - Los dos JSON de 2026-12-09 y 2026-12-10, rellenados con las cifras de sus informes.
   - `.claude/agents/perf-tester.md`, `.claude/skills/perf/SKILL.md` y `docs/pruebas-performance.md`: el agente escribe el JSON junto al HTML, en el mismo formato.
   - **Prueba:** los dos JSON se leen con `node -e 'JSON.parse(…)'` y sus cifras coinciden con las de las tablas de su HTML.
2. **Cobertura del humo.**
   - `monocart-coverage-reports` con versión exacta.
   - `E2E_COBERTURA` en `next.config.ts`, en el Dockerfile y en `docker-compose.yml`.
   - El fixture `e2e/cobertura.ts`, que `e2e/humo.spec.ts` usa sin cambiar sus aserciones.
   - El `globalTeardown` del informe.
   - **Prueba en local:** `E2E_COBERTURA=1 docker compose --profile e2e build web e2e` y el humo dejan `e2e/resultados/cobertura/resumen.json`, con archivos de `components/` y `lib/` mapeados a su fuente. Sin la variable, el humo pasa igual y no deja cobertura.
3. **Cobertura en CI.** `e2e.yml` construye con `E2E_COBERTURA=1` y sube el artefacto `e2e-cobertura` (90 días). **Prueba:** el PR de este spec a `qa` muestra el artefacto con `resumen.json`, y el humo sigue verde.
4. **Script del panel: recogida e historia.**
   - `scripts/estado/recoger.mjs`, `historia.mjs` y `main.mjs` con carpetas fijas, `estado-salida/` y `estado-anterior/`, que se añaden a `.gitignore` (sin argumentos de ruta, por SonarCloud: ver Decisiones).
   - **Prueba en local con `gh auth token`:** `datos.json` tiene los cinco bloques. Con la red cortada a SonarCloud (URL falsa por variable de entorno), el bloque `sonar` lleva `error` y conserva la lectura anterior.
5. **Script del panel: dibujo.**
   - `scripts/estado/dibujar.mjs` con los cinco SVG, la paleta del spec 04, `<title>`/`<desc>`, los sellos «SIN CONEXIÓN» / «SIN DATOS» y la marca «CAMBIO DE MEDICIÓN».
   - **Prueba:** se abren en Chrome y se revisan con una captura en tema claro y oscuro. `grep` no encuentra en los SVG ningún color fuera de la paleta.
6. **Workflow y rama `estado`.**
   - `.github/workflows/estado.yml` con sus disparadores, permisos, concurrencia y la publicación forzada de un único commit en `estado`.
   - **Prueba:** tras el merge en `main`, un `workflow_dispatch` crea la rama `estado` con los SVG y los JSON, y una segunda ejecución deja la rama con un solo commit.
7. **README y documentación.**
   - La sección «Estado del proyecto», `docs/panel-estado.md` y `CLAUDE.md`.
   - **Prueba:** la portada del repo en GitHub muestra las insignias y los cinco gráficos.

> El cron solo se activa cuando `estado.yml` llega a `main` (GitHub lee `schedule` solo de la rama por defecto), y `workflow_dispatch` tampoco se puede lanzar desde una rama si el workflow no está ya en `main`. **Cambio tras empezar (aprobado por la persona):** antes del merge, los pasos del workflow se ensayan en local con `scripts/estado/rama.sh` contra un repo git desnudo de prueba (dos ejecuciones seguidas: un único commit). Tras el merge `qa → main`, se lanza el workflow de verdad (`gh workflow run estado.yml`) y los criterios de la rama `estado` y del README se marcan en un commit final.

---

## Criterios de aceptación

- [x] `specs/perf/informes/2026-12-09.json` y `2026-12-10.json` existen, son JSON válidos y sus cifras coinciden con las de sus informes HTML. `@perf-tester` documenta el JSON como salida obligatoria de cada `/perf`.
- [x] Sin `E2E_COBERTURA`, la imagen `web` no sirve ningún `.map`: `curl` a un chunk `.js.map` da 404, y el humo pasa igual.
- [x] Con `E2E_COBERTURA=1`, el humo deja `e2e/resultados/cobertura/resumen.json`, con porcentajes de líneas, funciones y ramas calculados solo sobre `app/`, `components/` y `lib/`.
- [x] En un PR a `qa`, el job `e2e` sube el artefacto `e2e-cobertura`, y `sonar-project.properties` no cambia.
- [x] `.github/workflows/estado.yml` tiene `schedule` horario, `push` a `main` y `qa`, `workflow_run` de `e2e` y `SonarCloud`, y `workflow_dispatch`. Ningún disparador lanza el e2e.
- [x] La rama `estado` tiene un único commit tras dos ejecuciones seguidas, con `datos.json`, `historia.json`, `issues.svg`, `sonar.svg`, `pruebas.svg`, `specs.svg` y `rendimiento.svg`.
- [x] Los recuentos de `datos.json` coinciden con `gh issue list --state open` (aplicando la precedencia de etiquetas), con `api/measures/component` de SonarCloud y con las cabeceras `Estado` de `specs/` en `main`.
- [x] Con una fuente caída, su SVG muestra «SIN CONEXIÓN · DATO DEL <fecha>» con la lectura anterior, y el workflow termina en verde.
- [x] Los SVG solo usan colores de la paleta del spec 04 (ninguno de los prohibidos en `CLAUDE.md`), tienen fondo opaco y llevan `<title>` y `<desc>`.
- [x] El README de `main` muestra al principio las insignias en vivo de SonarCloud y los cinco SVG de la rama `estado`. Lo verifica una captura de la portada del repo.
- [x] `scripts/estado/` no añade dependencias a `package.json`. La única dependencia nueva del spec es `monocart-coverage-reports` (devDependency, versión exacta).
- [x] `npx tsc --noEmit` pasa, el humo pasa y el PR pasa la quality gate de SonarCloud.

---

## Decisiones

- **Sí (lo eligió la persona): workflow + rama `estado` con SVG propios.**
  - **No GitHub Pages:** los gráficos quedarían fuera del README.
  - **No solo insignias:** sin evolución ni rendimiento.
  - **No servicios externos de gráficos:** dependencia de terceros y estética ajena al spec 04.
- **Sí: la rama `estado` sin proteger y siempre con un solo commit.** `main` y `qa` no admiten push directo (spec 27). Forzar un solo commit evita que la rama crezca con un commit por hora. La historia vive en `historia.json`.
- **Sí (lo eligió la persona): cada hora y al mergear.** Los issues y Sonar cambian fuera del repo, así que el push no basta. El cron corre en GitHub Actions. GitHub lee `schedule` solo de `main`, puede retrasar las ejecuciones programadas en horas de carga y desactiva el cron de un repo público tras 60 días sin actividad. `docs/panel-estado.md` explica cómo reactivarlo.
- **Sí (lo eligió la persona): cobertura del humo en el navegador, solo para el panel.**
  - **No enviarla a Sonar:** la condición de cobertura de «Sonar way» bloquearía casi todos los PR.
  - **No medir el servidor:** unir `NODE_V8_COVERAGE` de la build standalone es mucho más complejo; queda para el spec que añada tests.
  - La cifra será baja, porque el humo solo navega y dibuja. El panel lo dice, para que nadie lo lea como una cobertura de tests.
- **Sí (lo eligió la persona): la cobertura sale del artefacto del último e2e.** Así no se añade ninguna ejecución de e2e y se respeta el spec 27. **No** ejecutar el humo cada hora: rompería esa regla y gastaría ~5 min de Actions por hora.
- **Sí (lo eligió la persona): `monocart-coverage-reports`.** Une la cobertura V8 con los source maps de Next y da el resumen y el lcov. **No** `v8-to-istanbul`: obliga a escribir más código propio.
- **Sí: source maps solo con `E2E_COBERTURA=1`.** La imagen normal y la de producción no publican source maps.
- **Sí (lo eligió la persona): resumen JSON de cada `/perf`, rellenado a mano para los dos informes que ya existen.** **No** medir en CI: los runners no tienen GPU, así que las cifras no serían comparables.
- **Sí (lo eligió la persona): un punto por día durante 180 días.**
- **Sí (lo eligió la persona): los cinco bloques** (issues, Sonar, pruebas y CI, specs, rendimiento).
- **Sí: una precedencia de etiquetas para que cada issue cuente una sola vez.** Un hallazgo de Sonar puede llevar también `bug`; cuenta como Sonar, porque tiene su propio flujo (`/scan-sonarqube`).
- **Sí: SonarCloud sin token.** El proyecto es público y sus APIs de medidas y de insignias responden sin autenticación. Así `SONAR_TOKEN` no entra en este workflow.
- **Sí: identidad por trama, trazo y marcador, no solo por tono.** El validador de paletas (skill `dataviz`) da, para los tonos del spec 04 (`#000000`, `#2f3b34`, `#6e8677`), FALLA de croma y de banda de luminosidad: son grises verdosos sin color, a propósito. Pasa la separación con y sin daltonismo (ΔE 25,8). Por eso cada serie lleva además trama (liso, rayado, punteado), trazo (liso, discontinuo, punteado), forma de marcador y leyenda. La tabla de datos es `datos.json`. Las imágenes del README no tienen interacción, así que no hay tooltips: las cifras van escritas en cada gráfico y en el `<desc>`.
- **Sí (tras la quality gate del PR #143): el script no acepta rutas ni URLs de fuera.** SonarCloud marcó como riesgo de seguridad:
  - las rutas que llegaban por argumentos (`--salida`, `--anterior`, `--raiz`);
  - las URL del repositorio y de las API tomadas del entorno;
  - `npx` y `unzip` buscados en el `PATH`;
  - un mensaje de error escrito en el registro tal cual.

  Ahora las carpetas son fijas (`estado-salida/`, `estado-anterior/`) y el repositorio y los servicios están escritos en el código. `github()` rechaza cualquier URL que no sea de `https://api.github.com`, Playwright y `unzip` se llaman por ruta absoluta, y el error se escribe en una sola línea. La prueba de «SIN CONEXIÓN» pasa a `ESTADO_SIN_SONAR=1`.
- **Sí: fondo opaco en los SVG.** El README se ve con el tema claro y el oscuro de GitHub; con fondo propio, la paleta del spec 04 y el contraste del texto negro no dependen del tema.

---
- **Sí (tras el primer workflow en `main`): la rama destino de cada e2e se deduce si GitHub ya no la da.** GitHub vacía `pull_requests` de una ejecución cuando su PR se mergea, y la primera publicación salió con la cobertura vacía. Ahora, si falta, se usa la regla del spec 27: desde `qa` solo hay PR a `main` y el resto va a `qa`. El número del PR se busca por rama y commit (`pulls?head=…&base=…`).
- **Verificación tras el merge (2026-12-14):**
  - el push a `main` (ejecución 49218924744) y un `workflow_dispatch` (49219143200) terminaron en verde, y la rama `estado` quedó con un solo commit y sus siete archivos;
  - los cinco SVG responden 200 como `image/svg+xml`, y la portada del repo muestra las insignias y los gráficos;
  - el sello «SIN CONEXIÓN» se comprobó en local con `ESTADO_SIN_SONAR=1`: el script termina con código 0.
- **Nota del primer push a `qa`:** el workflow ya estaba en `qa` pero saca `main`, que aún no tenía `scripts/estado/`, así que esa ejecución falló una vez (`rama.sh: No such file or directory`). No es un check obligatorio y no se repite.

## Pendiente

Lo pidió la persona tras revisar los artefactos del e2e del PR #145. Va en specs futuros:

1. **Cobertura subida dos veces:** el artefacto `e2e-resultados` incluye también la carpeta `cobertura/`. Excluirla en `.github/workflows/e2e.yml`.
2. **Dos cifras de líneas:** el panel usa la métrica de líneas de V8 de `resumen.json` (54 %, 8205 líneas), y `lcov.info` solo cuenta las líneas ejecutables (50,5 %, 1123). Decidir cuál se muestra y documentarlo.
3. **Pruebas que jueguen una partida,** para cubrir lo que el humo no toca: `use-view-3d.ts` 23 %, `engine.ts` 48 %, `play-screen.tsx` 51 % y `cruce.ts` 55 %. Es un spec propio.

## Riesgos

- **Caché de imágenes de GitHub (camo):** el README sirve los SVG a través del proxy de GitHub, y `raw.githubusercontent.com` manda `max-age=300`. Un cambio puede tardar unos minutos en verse. Se acepta, porque la frecuencia es horaria.
- **Source maps de Next con `monocart`:** si algún chunk no se mapea a su fuente (código de Turbopack, chunks compartidos), ese código queda fuera del total. El paso 2 lo comprueba listando los archivos mapeados. Si `components/` o `lib/` no aparecen, se para y se revisa con la persona antes de seguir.
- **Artefactos caducados:** si no hay un PR a `main` en 90 días, la cobertura se queda con la última de `historia.json` y su fecha. El sello «DATO DEL <fecha>» lo deja claro.
- **Límites de la API de GitHub:** con `GITHUB_TOKEN` el límite es de 1000 peticiones por hora y repositorio. El script hace menos de 20 por ejecución (issues paginados, ejecuciones y artefactos).
- **Push forzado a `estado`:** si alguien protege esa rama o commitea en ella, el workflow falla. `docs/panel-estado.md` avisa de que es una rama generada.
- **Cron desactivado por inactividad:** el README seguiría mostrando el último dato. La fecha de actualización dentro de `issues.svg` lo hace visible.
