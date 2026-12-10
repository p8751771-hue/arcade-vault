# SPEC 26 — Rendimiento: medición, Grafana, informe HTML y el agente @perf-tester

> **Estado:** Implementado
> **Depende de:** SPEC 16, SPEC 20, SPEC 23, SPEC 24, SPEC 25
> **Fecha:** 2026-12-09
> **Objetivo:** Que un agente `@perf-tester` levante el entorno local completo del spec 25, mida los FPS de los cinco juegos y la respuesta de las páginas, compruebe que cada versión usada es estable y sin vulnerabilidades graves, y deje un informe HTML completo de la situación actual del sitio.

---

## Por qué existe este spec

Cruce tiene problemas de rendimiento, y puede que los demás juegos también. Se ven en Chrome de escritorio, en el emulador Android y en la vista 3D: tirones, lentitud continua, retraso al pulsar y calentamiento. El retraso al pulsar no es de la lógica, porque Cruce ya guarda la pulsación durante el salto (`pendiente` en `lib/arcade/cruce.ts`). Es un síntoma de los cuadros lentos. Además el motor acota `dt` a 0,05 s, así que un cuadro lento se ve como cámara lenta.

Hay sospechosos en el código, pero no hay números:

- Los sprites se pintan con un `fillRect` por píxel (`dibujarSprite` en Cruce y `drawSprite` en Culebra).
- Cruce usa `strokeText` y llama a `toLocaleString` en cada cuadro.
- Encima del canvas están las capas CRT de la página.

Este spec construye la medición y saca la línea base. Los arreglos 2D van al spec 28 (el 27 es la rama `qa` protegida), que se escribe con `/spec` a partir de la propuesta del agente. Las mejoras 3D también quedan como propuesta del agente.

La persona trajo un ejemplo de k6 escrito para otro producto: QuickPizza, con login en `/admin`, escenarios spike, híbrido y estrés, y Tempo y Pyroscope de Grafana Cloud. **Este spec lo sustituye entero** por un script propio de Arcade Vault, solo de carga HTTP. La medición del navegador la hace Playwright (spec 25). Lo que se descarta, y por qué, está en "Decisiones".

---

## Alcance

**Dentro:**

- **Overlay `?fps=1`** en la pantalla de juego (`components/fps-overlay.tsx`, montado desde `components/play-screen.tsx`).
  - Muestra los FPS de la última ventana de 1 s y el p95 en ms.
  - Lleva su propio bucle `requestAnimationFrame` y no toca el motor ni los juegos.
  - Aparece con `?fps=1` en dos casos: fuera de producción (la misma puerta que `?skin3d=prueba`), o en un build con `NEXT_PUBLIC_FPS_OVERLAY=1`. Ese build arg solo lo pasa la imagen `web` del spec 25 cuando se construye para medir, para que el emulador Android pueda leerlo contra el build de producción.
- **Medición de FPS con Playwright:** `e2e/rendimiento.spec.ts`, en su propio proyecto de Playwright `rendimiento`, separado del humo (ver "Cambios en archivos del spec 25").
  - Para cada juego de `ARCADE_GAMES` abre `/juegos/<id>/jugar` y aplica CPU ×4 por CDP (`Emulation.setCPUThrottlingRate`).
  - Juega 30 s con pulsaciones simuladas al ritmo de una persona y mide la cadencia de cuadros con un muestreador `requestAnimationFrame` inyectado.
  - Repite Culebra con la vista 3D (tecla V).
  - Recoge LCP y CLS de cada página de juego.
  - Escribe cada muestra en InfluxDB (line protocol por HTTP, a `INFLUX_URL`, por defecto `http://influxdb:8086`) y un JSON en `e2e/resultados/rendimiento.json`.
  - No abre el formulario de guardar puntuación.
- **Carga HTTP con k6:** `perf/k6/arcade.js` sustituye al ejemplo, con un solo escenario `paginas`:
  - ≤ 5 peticiones/s durante 1 min sobre `/`, `/biblioteca`, `/juegos/cruce` y `/salon-de-la-fama` en `http://web:3000` (red `arcade-vault-red`; `BASE_URL` lo cambia).
  - Salida `--out influxdb=http://influxdb:8086/k6`.
  - Umbrales: `http_req_duration` p95 < 800 y `http_req_failed` < 0,01, sin `abortOnFail`.
- **Stack de medición** en `perf/docker-compose.yml`, con tres servicios, una réplica cada uno y sin `replicas` ni `scale`:
  - `k6`: la imagen oficial, sin browser y sin puertos publicados.
  - `influxdb`: InfluxDB 1.x, en `127.0.0.1:8086`.
  - `grafana`: Grafana OSS, en `127.0.0.1:3002` (el 3000 es `web` y el 3001 el informe de Playwright, spec 25).

  Los tres se unen a la red `arcade-vault-red`, declarada `external` (la crea el compose del spec 25). Ninguno usa `network_mode: host`, que en Docker Desktop exige activar "Enable host networking" (corrección del 2026-12-09). Cada imagen va por tag estable y digest. Trivy se ejecuta solo con `docker run --rm`, imagen fijada y un volumen de caché.
- **Cambios en archivos del spec 25** (corrección del 2026-12-09):
  - `docker-compose.yml`: la red por defecto pasa a llamarse `arcade-vault-red` (`networks: default: name: arcade-vault-red`), para que el stack de medición se una a ella. `web` recibe además el build arg `NEXT_PUBLIC_FPS_OVERLAY: ${NEXT_PUBLIC_FPS_OVERLAY:-}`, porque Compose solo pasa los `args` declarados.
  - `Dockerfile`: `ARG NEXT_PUBLIC_FPS_OVERLAY` opcional en la etapa `build`. La etapa `e2e` copia también `e2e/rendimiento.spec.ts` (ya lo hace con `COPY e2e`) y su `CMD` pasa a `npx playwright test --project=humo`.
  - `playwright.config.ts`: dos proyectos, `humo` (`testMatch: humo.spec.ts`) y `rendimiento` (`testMatch: rendimiento.spec.ts`). Así `docker compose --profile e2e run --rm e2e` sigue ejecutando solo el humo, que dura segundos, y la medición, que dura minutos, se lanza aparte.
  - **Vídeo** (decisión de la persona, 2026-12-09, tras el spec 27): `humo` conserva el parámetro `VIDEO` del spec 27 (por defecto `on`), y `rendimiento` va siempre con `video: "off"`, sea cual sea `VIDEO`. Un jugador real no graba su pantalla, y grabar el `.webm` gasta CPU y bajaría los FPS medidos, sobre todo con CPU ×4.
- **Versiones LTS/estables e imágenes parcheadas** (petición de la persona durante la implementación, 2026-12-09):
  - **Node 26.15.0 LTS** («Lithium») en lugar de 26.13.1: `.nvmrc`, `engines` de `package.json`, las tres etapas Node del `Dockerfile` (tag y digest), `CLAUDE.md` y `docs/entorno-docker.md`.
  - **Grafana:** `grafana/grafana:13.4.0` en lugar de `grafana/grafana-oss:13.0.2`. `grafana-oss` no pasa de la 13.0.2, y la documentación oficial da `grafana/grafana` como la imagen de la edición Open Source.
  - **Imágenes derivadas parcheadas:** la última estable de InfluxDB 1.x, k6 y Grafana trae CRITICAL/HIGH con arreglo en sus paquetes del sistema. Cada una se construye desde `perf/imagenes/<pieza>.Dockerfile`: `FROM` la imagen fijada por tag y digest, más la actualización de paquetes del sistema (`apt-get upgrade` o `apk upgrade`). Siguen siendo tres servicios. Lo que solo arregla el proveedor (los binarios Go de Grafana) queda en el informe.
- **Grafana por provisioning** (`perf/grafana/provisioning/` y `perf/grafana/dashboards/arcade-vault.json`), dashboard `Arcade Vault — rendimiento`. Paneles:
  - FPS medio y p95 de `frame_ms` por juego y vista.
  - Cuadros largos (> 50 ms).
  - LCP y CLS por juego.
  - p95 HTTP por página.
  - Errores HTTP.
- **Umbrales de rendimiento.** Se evalúan en el informe y no hacen fallar la ejecución:
  - 2D con CPU ×4: FPS medio ≥ 58 y p95 ≤ 20 ms.
  - Emulador Android: ≥ 50 FPS leídos en el overlay.
  - LCP p75 < 2500 y CLS p75 < 0,1.
  - El 3D se registra sin umbral.
- **Agente `@perf-tester`** (`.claude/agents/perf-tester.md`) y **skill `/perf`** (`.claude/skills/perf/SKILL.md`), con el patrón de `/scan-sonarqube`. Un encargo hace este ciclo:
  0. **Entorno limpio, siempre** (petición de la persona, 2026-12-09). Antes de cualquier otro paso, y en todos los modos de `/perf`, el agente parte de cero:
     - **Procesos y RAM:** comprueba que el 3000 está libre. Si lo ocupa un `next dev` de la persona, se para y avisa sin tocarlo (spec 25: son excluyentes). Para y borra los contenedores de los dos compose con `docker compose down -v --remove-orphans` (el del spec 25 con `--profile e2e`, y `perf/docker-compose.yml`), y comprueba con `docker ps -a` que no queda ninguno del proyecto.
     - **Cachés:** borra las imágenes propias de los dos compose (`--rmi local`), la caché de build (`docker builder prune -f`), los volúmenes (InfluxDB, Grafana y la caché de Trivy), `e2e/resultados/` y `.next/`. Las imágenes base fijadas por digest se vuelven a descargar con `--pull`.
     - **Memoria del agente:** no tiene memoria persistente (sin `memory:` en su frontmatter) y no reutiliza nada de una ejecución anterior. Lo único que lee del pasado es el último informe HTML versionado, para comparar.
     - **Navegador:** cada prueba de Playwright usa un perfil nuevo, sin caché HTTP ni service workers de ejecuciones anteriores.
  1. **Levantar el entorno completo, en orden.** Comprueba que `.env` tiene las dos `NEXT_PUBLIC_SUPABASE_*` (el Supabase actual, spec 25), y levanta en este orden, esperando a que cada pieza responda antes de la siguiente:
     1. `NEXT_PUBLIC_FPS_OVERLAY=1 docker compose build --no-cache --pull web` y `docker compose up -d web`, hasta que `http://localhost:3000` responde 200. Esto crea también la red `arcade-vault-red`.
     2. `docker compose -f perf/docker-compose.yml up -d influxdb grafana`, hasta que InfluxDB responde a `/ping` y Grafana a `/api/health`.
     3. La imagen `e2e`, construida con `--no-cache --pull`.
  2. **Versiones estables.** Para cada pieza compara la versión fijada con la última estable publicada y marca si lo fijado es estable. Una versión con `latest`, `rc`, `beta`, `alpha`, `canary`, `nightly` o `next` no es estable. Las piezas son:
     - imágenes: Node, Playwright, k6, InfluxDB, Grafana y Trivy;
     - las `dependencies` y `devDependencies` de `package.json`.
  3. **Vulnerabilidades.** Trivy sobre cada imagen, con `--severity CRITICAL,HIGH --ignore-unfixed`. Una imagen con un hallazgo de esos queda BLOQUEADA en el informe.
  4. **Pruebas y medición**, una detrás de otra y nunca a la vez:
     1. El humo: `docker compose --profile e2e run --rm e2e`.
     2. La medición del navegador: `docker compose --profile e2e run --rm e2e npx playwright test --project=rendimiento`.
     3. La carga HTTP: `docker compose -f perf/docker-compose.yml run --rm k6 run /perf/k6/arcade.js`.
     Antes de medir en el emulador Android pregunta a la persona (regla de cambios mobile de `CLAUDE.md`) y sigue `docs/pruebas-mobile-android.md` leyendo el overlay contra `http://localhost:3000` (`adb reverse tcp:3000 tcp:3000`).
  5. **Informe HTML** en `specs/perf/informes/<AAAA-MM-DD>.html`: un único archivo autocontenido (CSS en línea, sin recursos externos ni JavaScript remoto), con estas secciones:
     - Resumen (semáforo por área).
     - Entorno: commit, fecha, máquina y versiones.
     - Versiones: fijada, última estable, ¿estable?, ¿al día?
     - Vulnerabilidades por imagen.
     - Humo de Playwright: aprobados y fallados, con el nombre y el error de cada fallo copiados en el propio HTML.
     - FPS por juego y vista, con el umbral cumplido o no.
     - Web Vitals.
     - HTTP por página.
     - Emulador, si se midió.
     - Comparación con el informe anterior, si existe.
     - Propuestas abiertas.
     - Los enlaces a Grafana (`http://127.0.0.1:3002`) y al informe de Playwright (`http://localhost:3001`) solo como referencia, marcados "solo durante la ejecución": el paso 7 los borra. Todos los números del informe van dentro del HTML, nunca solo en Grafana o en `e2e/resultados/`.
  6. **Propuestas.** Cada mejora detectada va en `specs/perf/<slug>/propuesta.md`, con la evidencia del informe. En la primera pasada, como mínimo una para los arreglos 2D (base del spec 28) y otra para la vista 3D. Las subidas de versión o digest de imágenes las propone y, solo con la aprobación de la persona, las prepara en una rama `perf-versiones-<AAAA-MM-DD>` y abre un PR **a `qa`**, nunca a `main` (a `main` solo se llega desde `qa`, spec 27), sin mergear. Las subidas de dependencias npm solo las informa.
  7. **Limpieza.** `docker compose down -v --remove-orphans` del entorno y del stack, y comprobación con `docker ps -a` de que no queda nada del proyecto. Los datos de la medición ya están en el informe HTML. Nunca toca un `next dev` de la persona.

  Límites del agente: no escala ni replica contenedores, no añade servicios a ningún compose sin un spec, no escribe en el Supabase actual (solo lee), no aprueba specs, no implementa propuestas y no mergea.
- `/perf` sin argumento hace el ciclo entero. `/perf versiones` hace los pasos 0 a 3, 5 y 7. `/perf medir` hace los pasos 0, 1, 4, 5, 6 y 7. El paso 0 va siempre.
- `docs/pruebas-performance.md`: cómo lanzar todo a mano, leer el informe y el dashboard, y usar `?fps=1`.
- La primera ejecución de `/perf` como línea base: el primer informe HTML y las propuestas.
- Actualizar `CLAUDE.md`: `/perf`, `perf/`, `specs/perf/`, `?fps=1` y la regla de no escalar contenedores.

**Fuera de alcance (para specs futuros):**

- Arreglos de rendimiento del motor, los juegos o la cabina (spec 28) y de la vista 3D (su propio spec, desde la propuesta del agente).
- Tocar `MAX_DT` del motor. Decisión cerrada: se ataca la causa.
- Tocar los efectos CRT de la página (ruido SVG, scanlines, banda de refresco). Decisión cerrada: spec 04 intacto.
- Cobertura de código en Sonar y ejecución en CI.
- Escenarios spike, híbrido y estrés, y carga HTTP por encima de 5 peticiones/s.
- Grafana Cloud, Tempo, Pyroscope y k6 browser.
- Actualizar dependencias npm. El agente solo las informa.
- Guardar puntuaciones desde las pruebas.

---

## Modelo de datos

No hay cambios en Supabase ni en el modelo de la app. Las estructuras nuevas son de la medición.

```ts
// Muestra que e2e/rendimiento.spec.ts escribe en InfluxDB (medida "frame")
// y en e2e/resultados/rendimiento.json
interface MuestraFps {
  juego: "asteroides" | "bloques" | "ladrillos" | "culebra" | "cruce"; // etiqueta
  vista: "2d" | "3d"; // etiqueta
  fpsMedio: number;
  frameP95Ms: number;
  cuadrosLargos: number; // cuadros > 50 ms
  lcpMs: number;
  cls: number;
}
```

```yaml
# perf/docker-compose.yml — forma, no versiones reales
services:
  k6: { image: "grafana/k6:<x.y.z>@sha256:<digest>" }
  influxdb: { image: "influxdb:<1.x.y>@sha256:<digest>", ports: ["127.0.0.1:8086:8086"] }
  grafana: { image: "grafana/grafana-oss:<x.y.z>@sha256:<digest>", ports: ["127.0.0.1:3002:3000"] }
networks: { default: { name: arcade-vault-red, external: true } }
volumes: { perf-influxdb: {}, perf-grafana: {}, perf-trivy-cache: {} }
```

Documentos del agente, en `specs/perf/`:

- `informes/<AAAA-MM-DD>.html`: el informe completo, uno por día de ejecución. Si se repite en el mismo día, se sobrescribe.
- `<slug>/propuesta.md`: el problema, la evidencia (números del informe), la causa sospechosa con su archivo y el arreglo propuesto, siempre idéntico al píxel.

---

## Plan de implementación

1. **Overlay `?fps=1`.** `components/fps-overlay.tsx` y su puerta en `components/play-screen.tsx` (fuera de producción, o `NEXT_PUBLIC_FPS_OVERLAY=1`). Prueba: `/juegos/cruce/jugar?fps=1` en `next dev` lo muestra, y sin el parámetro no está en el DOM.
2. **Build arg en la imagen `web`.** `NEXT_PUBLIC_FPS_OVERLAY` como `ARG` opcional en la etapa `build` del `Dockerfile` y como `args` de `web` en `docker-compose.yml` (spec 25). Prueba: sin el arg, `localhost:3000/juegos/cruce/jugar?fps=1` no muestra el overlay, y con el arg sí.
3. **Red y proyectos de Playwright.** Red `arcade-vault-red` en `docker-compose.yml`, proyectos `humo` (con `VIDEO`) y `rendimiento` (siempre `video: "off"`) en `playwright.config.ts` y `CMD` de la etapa `e2e` con `--project=humo`. Prueba: `docker compose --profile e2e run --rm e2e` sigue pasando las 23 pruebas del humo, con sus vídeos, y `docker network ls` muestra `arcade-vault-red`.
4. **Stack de medición.** `perf/docker-compose.yml`, unido a `arcade-vault-red` como red externa, con k6, InfluxDB 1.x y Grafana por tag estable y digest, más el provisioning y el dashboard. Prueba: tras `up -d influxdb grafana`, `127.0.0.1:3002` muestra el dashboard vacío sin configurar nada a mano.
5. **k6 HTTP.** `perf/k6/arcade.js` con el escenario `paginas`, contra `http://web:3000`. Prueba: con `web` en marcha, `docker compose -f perf/docker-compose.yml run --rm k6 run /perf/k6/arcade.js` termina y Grafana muestra el p95 por página.
6. **Playwright `rendimiento` 2D.** `e2e/rendimiento.spec.ts`, con el muestreador, CPU ×4, los cinco juegos, la escritura en InfluxDB y `rendimiento.json`. `e2e/humo.spec.ts` no cambia. Prueba: `docker compose --profile e2e run --rm e2e npx playwright test --project=rendimiento` termina y Grafana muestra FPS y `frame_ms` de los cinco juegos.
7. **Culebra 3D.** Se añade al spec de Playwright con `vista: "3d"`. Prueba: aparece la serie `culebra / 3d`.
8. **Agente y skill.** `.claude/agents/perf-tester.md` con el ciclo de ocho pasos (0 a 7), sus límites, la definición de versión estable y la plantilla del informe HTML, y `.claude/skills/perf/SKILL.md` con los tres modos.
9. **Documentación.** `docs/pruebas-performance.md`, `docs/entorno-docker.md` (red, proyectos y build arg) y `CLAUDE.md`.
10. **Versiones LTS/estables e imágenes parcheadas.** Node 26.15.0 LTS, `grafana/grafana:13.4.0` y `perf/imagenes/{influxdb,k6,grafana}.Dockerfile`. Prueba: `tsc`, el build de `web` y el humo pasan con Node 26.15.0, y Trivy sobre las tres imágenes derivadas no da CRITICAL/HIGH de paquetes del sistema.
11. **Línea base.** Ejecutar `/perf` una vez: deja `specs/perf/informes/2026-12-…html` y las propuestas 2D y 3D. Las subidas de versión que proponga se presentan a la persona y no se aplican sin aprobación.
12. **Imágenes sin bloqueos** (persona, 2026-12-09, tras la línea base, que dejó BLOQUEADAS cinco imágenes que ninguna versión nueva arregla; propuesta `specs/perf/imagenes-sin-bloqueos/`):
    - `runner`: `apt-get upgrade` y sin npm, npx ni corepack (solo ejecuta `node server.js`).
    - `e2e`: `apt-get upgrade` y sin npm ni npx (el npm de la base, y también el último, 12.2.3, traen un `tar` con CVE). Playwright se ejecuta desde `node_modules/.bin`, que entra en el `PATH`: los comandos dentro del contenedor pasan de `npx playwright …` a `playwright …` (imagen `e2e`, servicio `informe`, agente y documentación).
    - `package.json`: `overrides` de `cross-spawn` a una versión con arreglo (llega por `eslint`), con el lockfile regenerado.
    - Grafana: la imagen derivada borra el plugin incluido Tempo, que el stack no usa.
    - Prueba: `/perf versiones` sin ninguna imagen BLOQUEADA, y el humo y la medición siguen pasando.

---

## Criterios de aceptación

- [x] `/juegos/cruce/jugar?fps=1` muestra FPS y p95 en `next dev` y en la imagen `web` construida con `NEXT_PUBLIC_FPS_OVERLAY=1`. En la imagen sin el arg y sin `?fps=1`, el overlay no está en el DOM.
- [x] Ningún archivo de `lib/arcade/` cambia en este spec.
- [x] `perf/docker-compose.yml` tiene exactamente tres servicios (`k6`, `influxdb`, `grafana`), sin `replicas` ni `scale`. Cada imagen base (el `FROM` de `perf/imagenes/*.Dockerfile`, paso 10) lleva un tag sin `latest`, `rc`, `beta`, `alpha`, `canary`, `nightly` ni `next`, y un `@sha256:`.
- [x] Ningún puerto del stack se publica fuera de `127.0.0.1`, y ningún servicio de los dos compose usa `network_mode: host`.
- [x] Los dos compose comparten la red `arcade-vault-red`: k6 llega a `http://web:3000` y el contenedor `e2e` a `http://influxdb:8086`.
- [x] `docker compose --profile e2e run --rm e2e` ejecuta solo el proyecto `humo`, sin lanzar la medición.
- [x] El proyecto `rendimiento` no graba vídeo aunque `VIDEO=on`; el humo sí lo graba.
- [x] `perf/k6/arcade.js` no contiene `quickpizza`, `/admin`, `tempo`, `pyroscope`, `k6/browser` ni credenciales.
- [x] Con el entorno del spec 25 en marcha, el proyecto `rendimiento` y k6 terminan, y el dashboard muestra datos de los cinco juegos en `2d`, de `culebra` en `3d` y de las cuatro páginas.
- [x] Tras las pruebas, `scores` en el Supabase actual no tiene filas nuevas.
- [x] `/perf` deja `specs/perf/informes/<fecha>.html`, que se abre sin red y contiene todas las secciones de "Alcance", paso 5, con todos los números dentro del HTML (legible con Grafana y el informe de Playwright ya parados).
- [x] Un PR de subida de versiones del agente va a `qa`, nunca a `main`.
- [x] Node es la 26.15.0 LTS en `.nvmrc`, `engines` y el `Dockerfile`; Grafana es `grafana/grafana:13.4.0`; y las imágenes derivadas de InfluxDB, k6 y Grafana no tienen CRITICAL/HIGH con arreglo en paquetes del sistema.
- [x] La sección de versiones del informe cubre las imágenes y todas las dependencias de `package.json`, y marca cada una como estable o no y al día o no.
- [x] La sección de vulnerabilidades muestra el resultado de Trivy (CRITICAL/HIGH con arreglo) para cada imagen, y ninguna imagen que se ejecuta (`web`, `e2e` y las tres de `perf/`, paso 12) queda BLOQUEADA. Las bases fijadas se informan aparte.
- [x] Existen `specs/perf/<slug>/propuesta.md` para los arreglos 2D y para la vista 3D, con números del informe.
- [x] Al empezar `/perf`, en cualquier modo, el agente borra contenedores, imágenes propias, caché de build, volúmenes, `e2e/resultados/` y `.next/`, y reconstruye con `--no-cache --pull`. Su archivo no tiene `memory:`.
- [x] Si el 3000 está ocupado por un `next dev`, `/perf` se para con un aviso y no lo cierra.
- [x] Al terminar `/perf`, `docker ps -a` no muestra contenedores ni `docker volume ls` volúmenes del proyecto.
- [x] `.claude/agents/perf-tester.md` dice que el agente no escala contenedores, no escribe en el Supabase actual (solo lee), no aprueba specs, no implementa propuestas y no mergea.
- [ ] `npx tsc --noEmit` pasa, y el PR pasa la quality gate de SonarCloud.

---

## Decisiones

- **Sí:** sustituir el ejemplo de k6 por uno propio y solo HTTP. **No** se conservan:
  - el login en `/admin`, porque aquí no hay admin y la autenticación es simulada;
  - Tempo y Pyroscope, porque son de Grafana Cloud;
  - spike, híbrido y estrés, porque no miden los tirones y comparten máquina con la medición del navegador;
  - `BASE_URL` a QuickPizza;
  - el escenario browser, porque lo hace Playwright.
- **Sí:** Playwright para los FPS, con CDP para la CPU ×4. Es el mismo navegador que el humo del spec 25. **No:** k6 browser, porque habría dos navegadores.
- **Sí:** muestreador `requestAnimationFrame` propio en la página. Mide lo que ve la persona sin acoplar las pruebas al motor.
- **Sí:** overlay con su propio bucle y una puerta doble (fuera de producción, o build arg). El emulador necesita leerlo contra el build de producción. **No:** medir desde el `tick` del motor.
- **Sí:** umbrales que se informan y no cortan la ejecución. La línea base de Cruce probablemente no los cumple.
- **Sí:** Grafana + InfluxDB 1.x en Docker para ver en vivo la ejecución en curso. Sus volúmenes se borran al empezar y al terminar (entorno limpio): Grafana no guarda histórico. **No:** el dashboard integrado de k6, por coherencia con el resto del stack. **No:** InfluxDB 2.x, porque k6 solo lo soporta con una extensión xk6.
- **Sí:** stacks fijos (tres servicios en el spec 25: `web`, `e2e` e `informe`; y tres aquí), sin réplicas, y Trivy solo con `docker run --rm`. Así se evita el escalado transversal de contenedores que pidió la persona.
- **Sí:** "estable" quiere decir sin `latest`, `rc`, `beta`, `alpha`, `canary`, `nightly` ni `next` en el tag o la versión. Las imágenes van por tag + digest.
- **Sí:** bloquear CRITICAL/HIGH con arreglo. **No:** MEDIUM, que da demasiado ruido.
- **Sí:** el agente prepara subidas de imágenes por PR solo con aprobación. Las dependencias npm solo se informan, porque actualizar Next o React es un spec propio.
- **Sí:** un informe HTML autocontenido por día en `specs/perf/informes/`, versionado. Es el **único** histórico: queda en git y se puede abrir sin red. **No:** histórico en InfluxDB, porque el agente borra sus volúmenes en cada ejecución.
- **Sí:** entorno limpio y orquestado en cada ejecución (paso 0): sin contenedores, imágenes propias, caché de build, volúmenes, `e2e/resultados/` ni `.next/` previos; sin memoria persistente del agente; navegador con perfil nuevo; y el arranque en orden, esperando a cada pieza. Así una medición no hereda nada de la anterior (petición de la persona, 2026-12-09). **No:** reutilizar caché de build para ir más rápido.
- **Sí:** nombres `@perf-tester` y `/perf`. El agente propone y no implementa, a diferencia de `@mobile-porter`, porque los arreglos van por `/spec` → `/spec-impl`.
- **No:** cobertura en Sonar desde estas pruebas ni ejecución en CI. Cada una va a su propio spec.
- **No:** tocar `MAX_DT` ni los efectos CRT del spec 04 (decisiones cerradas por la persona).
- **Sí:** una red con nombre, `arcade-vault-red`, compartida por los dos compose (corrección del 2026-12-09). **No:** `network_mode: host`, que en Docker Desktop no funciona sin "Enable host networking"; el spec 25 ya lo había descartado para `web`. **No:** meter k6, InfluxDB y Grafana en el compose del spec 25, que mezclaría el entorno de pruebas con el de medición.
- **Sí:** proyectos `humo` y `rendimiento` en Playwright, y el humo por defecto en la imagen `e2e`. **No:** etiquetas `@rendimiento` con `--grep`, que dejarían que un `npx playwright test` sin filtro lanzara la medición.
- **Sí:** Node 26.15.0 LTS y la última estable de cada imagen, y para lo que la última estable no arregla, imágenes derivadas que actualizan los paquetes del sistema (persona, 2026-12-09). **No:** la variante Alpine de InfluxDB, que tiene más hallazgos (25 contra 16). **No:** aceptar sin más las imágenes BLOQUEADAS. **No:** cambiar de stack. **No:** el tag `latest`; se fija la versión numerada a la que apunta.
- **Sí:** arreglar dentro de este spec las imágenes que la línea base dejó BLOQUEADAS (persona, 2026-12-09): paquetes del sistema al día, sin npm en `runner`, npm al día en `e2e`, `overrides` de `cross-spawn` y sin el plugin Tempo en Grafana. **No:** cerrar el spec con el criterio sin cumplir y llevarlo a otro spec.
- **Sí:** la medición sin vídeo y el humo con vídeo (persona, 2026-12-09). La medición tiene que ser realista, como la partida de un jugador, que no graba su pantalla. **No:** grabar también la medición, porque el coste del `.webm` falsearía los FPS.
- **Sí:** el PR de subida de versiones va a `qa` (spec 27: a `main` solo se llega desde `qa`).

---

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| El Chromium del contenedor, sin GPU, da FPS peores que un Chrome real, sobre todo en 3D | La línea base es relativa: se compara antes y después con el mismo entorno. El 3D no tiene umbral, y el emulador se mide con el overlay. |
| El stack de medición compite por CPU con la medición del navegador | La carga HTTP va después de la medición del navegador (proyecto `rendimiento`) y nunca a la vez. El informe anota la máquina. |
| La comprobación de "última estable" depende de registros externos (Docker Hub, MCR, npm) | Si un registro no responde, el informe marca esa pieza como "sin comprobar" en vez de darla por buena. |
| El overlay se cuela en un build de producción real | Solo aparece con el build arg, que únicamente pasa la imagen local `web`. Hay un criterio de aceptación para el build sin el arg. |
| El agente se usa para "escalar" el stack | Su archivo lo prohíbe y los criterios comprueban el número de servicios sin réplicas. |

---

## Lo que **no** está en este spec

- Arreglos de rendimiento 2D (spec 28) y 3D (propuesta del agente → su propio spec).
- Cambios en `MAX_DT`, en el motor, en los juegos o en los efectos CRT.
- Cobertura en Sonar, CI, estrés HTTP y Grafana Cloud.
- Actualizar dependencias npm y guardar puntuaciones desde las pruebas.

Cada uno, si llega, va en su propio spec.
