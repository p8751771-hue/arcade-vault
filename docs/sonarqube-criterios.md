# SonarCloud: cuándo aplica un hallazgo y cuándo no

Guía de experiencia de Arcade Vault (proyecto SonarCloud `p8751771-hue_arcade-vault`). La consulta el agente Scan-SonarQube (`/scan-sonarqube`) antes de dar un veredicto, y cualquier persona antes de "arreglar" un aviso de Sonar. Cada regla enlaza los issues de GitHub (etiqueta `sonarqube`) que sirven de ejemplo; esos issues se quedan como registro, incluidos los `wontfix` y los `invalid`.

## Primera pasada (2026-12-07)

81 hallazgos y ningún fix real pendiente:

| Veredicto        | Cuántos |
| ---------------- | ------- |
| Aceptados        | 72      |
| Falsos positivos | 7       |
| Ya arreglados    | 2       |

- 74 están en `references/` (41) y en `specs/` (33), que no son código de la app. Solo 7 tocan la app (`components/` y `lib/`).
- Los dos ya arreglados (PR #39 y #40) introdujeron problemas nuevos (issues #123 a #126). Esto confirma la regla principal: **validar antes de arreglar.**

## Cómo decidir

1. **¿El archivo es código de la app?** (`app/`, `components/`, `lib/`, `proxy.ts`)
   - Si no lo es (`references/`, `specs/`), el veredicto es `aceptado` y la ruta debería estar excluida del análisis.
   - `references/` es el prototipo que nunca se edita.
   - `specs/` es documentación: también las páginas que dibujan las imágenes de propuesta.
2. **¿El problema existe en este código?** Léelo con contexto. Si no existe, es `falso-positivo` y se explica en una frase comprobable.
3. **¿Arreglarlo contradice CLAUDE.md, `.claude/rules/` o un spec?** Entonces es `aceptado`, citando la regla o el spec.
4. **Si es `real`:**
   - Se hace el mínimo cambio en una rama `fix-sonar-<clave>`.
   - Se pasa `prettier`, `eslint` y `tsc`.
   - Se prueban casos válidos además del caso que Sonar señala; la regex de #39 rechazaba correos válidos.

| Veredicto      | En Sonar                                  | En GitHub                                                                   |
| -------------- | ----------------------------------------- | --------------------------------------------------------------------------- |
| real           | se resuelve solo con el fix               | `bug` / `accessibility`, `Fixes #n` en el commit                            |
| falso-positivo | `falsepositive` + comentario con el issue | `invalid`                                                                   |
| aceptado       | `accept`, o exclusión de la ruta          | `wontfix`                                                                   |
| ya-arreglado   | se resuelve solo en el siguiente análisis | comentario `Arreglado en #PR (commit)` + seguimientos si el fix rompió algo |

## Criterios por regla

### `typescript:S6825`: `aria-hidden` en un elemento enfocable

- **Aplica:** `aria-hidden` en algo que recibe foco, por ejemplo:
  - un botón del gamepad táctil (`TOUCH_PADS`);
  - un `<Link>` de una `.card-crt`;
  - un canvas con `tabIndex`.
- **No aplica:** un canvas decorativo sin `tabIndex`, por ejemplo:
  - `HelpSprite`;
  - el halo del imán;
  - el canvas 3D (el spec 16 exige `aria-hidden`).
- **Qué hacer:**
  - **No "arreglarlo" quitando el ocultamiento:** cambiar `aria-hidden` por `aria-label` en #40 duplicó el nombre leído (#125).
  - **En código nuevo:** pon `aria-hidden="true"` en un contenedor no enfocable (el `<span>` que envuelve el canvas), no en el propio `<canvas>`. Sonar trata todo `<canvas>` como enfocable: con `aria-hidden` en el canvas, el hallazgo vuelve como código nuevo y el Quality Gate del PR falla (mantenibilidad B, lo que pasó en #128).
  - **En código ya existente que no se toca:** marcar `falsepositive`.
- **Ejemplos:** #74, #77, #61, PR #128.

### `typescript:S6845`: `tabIndex` en un elemento no interactivo

- **Aplica:** un `tabIndex={0}` en un `<div>` sin rol ni nombre, puesto solo para tener foco (una fila del ranking, una portada).
- **No aplica:** un contenedor con `role` y `aria-label` que recibe teclado porque un spec lo pide, como la cabina de Historia (spec 05).
- **Qué hacer:** `accept`.
- **Ejemplo:** #79.

### `S6848` (TS, JS y Web): manejador interactivo en un elemento no interactivo

- **Aplica:** un `<div onClick>` que hace de botón; hay que usar `<button>` o `<Link>`.
- **No aplica:**
  - la delegación por burbujeo desde hijos enfocables (cabina, spec 05);
  - el prototipo.
- **Qué hacer:**
  - en la app, `falsepositive`;
  - en `references/`, excluir la ruta.
- **Ejemplos:**
  - en la app: #78;
  - en `references/`: #87, #92 a #102 y #106.

### `S8786` (TS y JS): regex con retroceso no lineal

- **Aplica:** una regex sobre entrada del usuario **sin un límite de longitud previo**, como el cuerpo entero de `/api/contact` o una cabecera en `proxy.ts`.
- **No aplica:**
  - una entrada ya acotada, como `EMAIL_RE` en `lib/contact.ts`, que se ejecuta después de comprobar el máximo de 254 caracteres;
  - el prototipo.
- **Qué hacer:**
  - si la entrada está acotada, `falsepositive`;
  - si se arregla, probar antes correos válidos con guion y con números (`ana@mail.mi-empresa.com`, `ana@correo.uni2.edu`).
- **Ejemplos:**
  - el de #39: #103;
  - en la app: #80;
  - en `references/`: #85, #86, #110, #111.

### `javascript:S2757`: `=+` / `=-`

- **Aplica:** `score =+ points` en un motor de `lib/arcade/` cuando se quería sumar.
- **No aplica:** un `+` o `-` unario intencional, como `N=+(q.get("img")||1)`.
- **Qué hacer:** `falsepositive`, o excluir la ruta si está en `specs/`.
- **Ejemplos:** #44, #47, #53.

### `javascript:S3923`: las dos ramas del condicional son iguales

- **Aplica:** `level > 5 ? 3 : 3` en un juego, que deja la dificultad fija.
- **No aplica:** las páginas de propuesta de `specs/`.
- **Qué hacer:** `accept`, o excluir la ruta.
- **Ejemplos:** #48, #49, #54, #55.

### `javascript:S930`: argumentos de más

- **Aplica:** pasar un dato que la función ignora. Por ejemplo, la modalidad a una función de guardado que no la recibe: la puntuación se guardaría sin el `mode_id` del spec 19.
- **No aplica:** las páginas de propuesta.
- **Qué hacer:** `accept`, o excluir la ruta.
- **Ejemplos:** #50, #56.

### `Web:PageWithoutTitleCheck` y `Web:S5254`: página sin `<title>` o sin `lang`

- **Aplica:**
  - una ruta de `app/` sin `metadata.title` ni `generateMetadata`;
  - un `app/layout.tsx` que pierda `lang="es"`.
- **No aplica:** el HTML de prototipos y de propuestas.
- **Qué hacer:** excluir esas rutas.
- **Ejemplos:**
  - `<title>`: #42, #45, #51, #57, #59, #62, #64, #66, #68, #70, #72, #75 y #105;
  - `lang`: #43, #46, #52, #58, #60, #63, #65, #67, #69, #71, #73, #76, #84 y #104.

### `javascript:S6853`: `<label>` sin control asociado

- **Aplica:** un `<label>` sin `htmlFor` ni control dentro, en `contact-form.tsx` o `auth-form.tsx`.
- **No aplica:** `references/`.
- **Ejemplos:** #81 a #83.

### `javascript:S6438`: comentario escrito como texto dentro de JSX

- **Aplica:** un `// comentario` como hijo de JSX en `components/` o `app/`: se pinta en pantalla. Hay que usar `{/* … */}`.
- **No aplica:** `references/`.
- **Ejemplos:** #88 a #91.

### `javascript:S7773` (`Number.parseInt`) y `S7767` (`| 0`)

- **Aplica:**
  - `S7773`, en código nuevo: es de estilo y se arregla trivialmente.
  - `S7767`, si se trunca con `| 0` una puntuación o un tiempo que pueda pasar de 2^31, porque se vuelve negativo.
- **No aplica:** `references/`.
- **Ejemplos:**
  - `S7773`: #107, #108, #112;
  - `S7767`: #113.

### `javascript:S2310`: contador del bucle modificado dentro del bucle

- **Aplica:** un `i--` dentro de un bucle del motor, por ejemplo al borrar líneas en `bloques`.
- **No aplica:** `support.js`.
- **Ejemplos:** #119 a #121.

### Seguridad: `S1523` (`eval`), `S2819` (`postMessage` sin origen) y `jssecurity:S8476` (petición con entrada del usuario)

- **Aplica:**
  - `S1523`, si la app usara `eval` o `new Function`, por ejemplo para cargar la lógica de un juego desde texto;
  - `S2819`, si un juego en `<iframe>` mandara puntuaciones por `postMessage`: hay que fijar `targetOrigin` y comprobar `event.origin`;
  - `S8476`, en un `fetch` que meta en la URL un id sin validarlo contra `ARCADE_GAMES`.

  Hoy la app no hace nada de esto.

- **No aplica:** `references/support.js`, el runtime generado del prototipo, que no se sirve ni se importa.
- **Ejemplos:**
  - `S1523`: #114 a #116;
  - `S2819`: #117, #118, #122;
  - `S8476`: #109.

## Rutas fuera del análisis

`references/**` y `specs/**` no son código de la app:

- no se sirven;
- no se importan;
- ya están en `.prettierignore`.

Generan 74 de los 81 hallazgos (los 71 que seguían abiertos tras la primera pasada y 3 falsos positivos), incluidos todos los HIGH de seguridad. Deben excluirse del análisis de SonarCloud para que el panel muestre solo lo que importa.

Se excluyeron en el PR #129. Desde el spec 24 la exclusión vive en `sonar-project.properties` (`sonar.exclusions=references/**,specs/**`); `.sonarcloud.properties` ya no existe.

## Análisis en CI y quality gate bloqueante (spec 24)

- El análisis automático de SonarCloud está desactivado. Analiza `.github/workflows/sonarcloud.yml` (Action oficial `SonarSource/sonarqube-scan-action`, fijada por SHA) en cada PR a `qa` o a `main` y en cada push a `main` (spec 27; el push a `main` no es una prueba, sino la línea base con la que Sonar calcula el "código nuevo"). El token es el secreto `SONAR_TOKEN` del repositorio de GitHub.
- La quality gate es la "Sonar way" por defecto, sobre el código nuevo. Con `sonar.qualitygate.wait=true`, el job `SonarCloud` falla si no pasa.
- **Cobertura:** la "Sonar way" exige un 80 % de cobertura en el código nuevo, pero ignora esa condición cuando hay menos de 20 líneas nuevas. Como no hay tests, `sonar.coverage.exclusions=**/*` deja todo el código fuera del cálculo; sin esa línea, `main` y cualquier PR grande fallarían con 0 %. Se quita cuando haya tests.
- `SonarCloud` es un check obligatorio de la protección de `qa` y de `main` (spec 27), que también se aplica a los administradores. Un PR con la gate en rojo no se puede mergear. Los PR de specs y de fixes van a `qa`; a `main` solo llega el PR `qa → main`.
- **Si la gate falla por un falso positivo:** se valida con estos criterios, se marca en Sonar con `/scan-sonarqube` (`falsepositive` o `accept`, con su motivo), se vuelve a lanzar el job y la protección no se salta.
- **Si la gate falla por un hallazgo real:** se arregla en la misma rama del PR.
