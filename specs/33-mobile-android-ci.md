# SPEC 33 — Partidas Android semanales en GitHub Actions

> **Estado:** Implementado
> **Depende de:** SPEC 11, SPEC 18, SPEC 19, SPEC 20, SPEC 22, SPEC 25, SPEC 27
> **Fecha:** 2026-12-19
> **Objetivo:** Que un workflow semanal de GitHub Actions juegue los cinco juegos hasta el fin de partida en Chrome de emuladores Android acelerados por KVM (4 perfiles × 2 orientaciones), guarde cada puntuación como `BOT.AND`, publique un vídeo por emulador y comente las puntuaciones en un issue fijo.

---

## Por qué existe este spec

Hoy la revisión en Android (`/mobile-port`, `docs/pruebas-mobile-android.md`) necesita el PC de la persona encendido, con el emulador abierto y `next dev`. La persona quiere que se haga sola, con el PC apagado y aunque ella no tenga internet.

Se descartaron otras vías (conversación del 2026-12-19):

- **El sandbox de Claude en la nube y el Free Tier de EC2** no exponen `/dev/kvm`. Sin KVM, el emulador va por software y Chrome tarda minutos en abrir.
- **EC2 `.metal`, Genymotion y Device Farm** sí funcionan, pero cuestan dinero.
- **GitHub Actions** sí funciona y no cuesta nada: el repo es público, los runners Linux estándar no consumen minutos, tienen 4 vCPU y 16 GB y permiten activar KVM.

Este spec **rompe una regla de datos a propósito.** Hoy las filas que no son de personas solo pueden llamarse `USUARIO-TEST`, salvo `CLAUDE` (spec 19) y `CLAUDE-<modelo>` (spec 31). Aquí un script de Playwright guarda partidas reales como `BOT.AND`, y la regla se cambia en `CLAUDE.md`, donde está escrita.

---

## Alcance

**Dentro:**

- **Workflow** `.github/workflows/mobile-android.yml`:
  - Se dispara con `schedule` semanal y con `workflow_dispatch`, nunca en PR, y no es check obligatorio.
  - **Solo mientras se implementa**, también con `push` a la rama `spec-33-mobile-android-ci`, y solo a esa rama, para verlo en vivo en Actions. El paso 7 quita ese disparador antes del PR a `qa`.
  - Matriz de **8 jobs**: 4 perfiles × 2 orientaciones.
  - Cada job es un emulador visible por separado en la página del run, con un paso por escenario.
- **Emulador:** el SDK de Android que ya trae el runner (`sdkmanager`, `avdmanager`, `emulator`), imagen `system-images;android-34;google_apis;x86_64` con Chrome y `-no-window`, acelerado con KVM gracias a una regla `udev` del propio job. Arranca en segundo plano en un paso propio y sigue vivo durante los pasos de escenario.
- **Web:** se levanta con el compose del spec 25 (`docker compose up -d --build web`), en `127.0.0.1:3000` del runner.
- **Red:** `adb reverse tcp:3000 tcp:3000`, para que Chrome del emulador abra `http://localhost:3000`.
- **Proyecto nuevo de Playwright, `android`** (`e2e/mobile-android.spec.ts`, con ayudas en `e2e/android/`):
  - Maneja Chrome real del emulador con el API `_android` de Playwright.
  - Corre en el propio runner, no en el contenedor `e2e`, porque necesita el `adb` del anfitrión.
- **Escenarios por job:**
  - **Páginas:** `/`, `/biblioteca`, una ficha `/juegos/<id>`, `/acerca-de`, `/salon-de-la-fama` y la 404. (`/juegos` no tiene página índice y da 404: se cambió por `/biblioteca` al implementar.)
  - **Los cinco juegos de `ARCADE_GAMES` en 2D:** `asteroides`, `bloques`, `ladrillos`, `culebra` y `cruce`.
  - **CULEBRA en 3D:** cámara general, modalidad `3d-general`.
- **Cada partida de juego llega al fin.** La prueba juega para perder y comprueba la pantalla de fin (spec 22). Después guarda la puntuación como `BOT.AND` en la modalidad de la partida.
- **Vídeo:** `screenrecord` por escenario, encadenando tramos de 180 s hasta el fin de la partida, con un tope de 10 min por escenario.
- **Vídeos públicos y sin cifrar:** un artefacto por job, `mobile-android-<perfil>-<orientación>`, que guarda 90 días.
- **Comentario en un issue fijo,** «Partidas Android (spec 33)» con la etiqueta `mobile-android`: una línea por partida, con el enlace al run.
- **Documentación:** una sección nueva en `docs/pruebas-mobile-android.md`, con el aislamiento que ya existe y cómo leer los resultados. Además, el cambio de la regla de datos y una línea del workflow en `CLAUDE.md`.

**Fuera (para specs futuros):**

- Ver el emulador en vivo (noVNC o un túnel). Exigiría abrir un acceso público, y la persona pidió que no lo haya.
- Cifrar los vídeos con `age`. Se consideró, y la persona eligió vídeos públicos.
- Las cámaras TERCERA y PRIMERA de CULEBRA, MODO LIBRE (que es «NO TÁCTIL») y el imán (que no existe en táctil).
- Medir FPS en el emulador. Eso es de `/perf` (specs 26, 30 y 31).
- Arreglar lo que las partidas descubran. Cada fallo va a su propuesta en `specs/mobile/`.
- Teléfonos reales (Device Farm) y Safari de iPhone.
- Cambiar la tarea en la nube `revisor-android-semanal`. Vive fuera del repo y se ajusta con `/schedule` cuando este spec esté implementado (ver Decisiones).

---

## Modelo de datos

**Archivos nuevos o tocados:**

| Archivo                                 | Qué contiene                                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `.github/workflows/mobile-android.yml`  | `schedule` + `workflow_dispatch`, job `android` (matriz de 8) y job `comentar`                                                 |
| `playwright.config.ts`                  | proyecto `android` (`testMatch: "mobile-android.spec.ts"`), que no entra en `humo`, `rendimiento` ni `pixel`                   |
| `e2e/mobile-android.spec.ts`            | escenarios `paginas`, `<id> 2d` (cinco) y `culebra 3d`                                                                         |
| `e2e/android/dispositivo.ts`            | conexión con `_android`, giro de la pantalla y lectura de `window.innerWidth`                                                  |
| `e2e/android/grabacion.ts`              | `screenrecord` encadenado por tramos de 180 s, con tope de 10 min, y `adb pull` de los `.mp4`                                  |
| `e2e/android/perder.ts`                 | una estrategia corta por juego para terminar la partida tocando el gamepad (`TOUCH_PADS`)                                      |
| `scripts/mobile/comentario.mjs`         | Node sin dependencias: junta los `puntuaciones.json` de los 8 jobs y escribe el Markdown del comentario                        |
| `docs/pruebas-mobile-android.md`        | sección «Partidas semanales en GitHub Actions (spec 33)»                                                                       |
| `CLAUDE.md`                             | excepción `BOT.AND` en las reglas de datos y una línea en Commands                                                             |

**Matriz del job `android`:**

```yaml
perfil: [small_phone, medium_phone, pixel_fold, medium_tablet] # ids de avdmanager
orientacion: [vertical, horizontal]
# nombre del job: "<Perfil legible> · <orientación>", p. ej. "Small Phone · vertical"
```

**Resultado por job** (`e2e/resultados/android/puntuaciones.json`, se sube junto a los vídeos):

```ts
interface PartidaAndroid {
  perfil: string; // "small_phone"
  orientacion: "vertical" | "horizontal";
  juego: GameId; // "culebra"
  modalidad: "2d" | "3d-general";
  puntos: number; // la puntuación final leída de la pantalla de fin
  guardada: boolean; // true si el insert devolvió OK
  video: string[]; // tramos .mp4 del escenario, en orden
}
```

**Comentario** (uno por run, en el issue fijo):

```md
### Run 2026-12-21 · [ver run](<url>)

- CULEBRA 2D · Small Phone vertical: ¡logré 100 puntos!
- CULEBRA 3D · Small Phone vertical: ¡logré 40 puntos!
- …
```

**Filas en Supabase:** `scores` con `player_name = 'BOT.AND'` y `mode_id` `2d` o `3d-general`. Son 8 jobs × 6 partidas, o sea **48 filas por semana**.

---

## Plan de implementación

1. **Esqueleto que arranca un emulador.**
   - `mobile-android.yml` con `workflow_dispatch`, el `push` temporal a `spec-33-mobile-android-ci` y un job `medium_phone · vertical`.
   - Al terminar cada paso se hace push **solo** de la rama `spec-33-mobile-android-ci`, y el run aparece en Actions.
   - El job hace la regla `udev` de KVM, `docker compose up -d --build web` (con la espera de `.github/workflows/e2e.yml`), arranca el emulador y hace `adb reverse`.
   - Después abre `http://localhost:3000` con `am start` en Chrome, graba 10 s y sube el `.mp4`.
   - Este paso confirma que la imagen elegida trae Chrome y que el log muestra `/dev/kvm` accesible.
2. **Proyecto `android` con el escenario de páginas.**
   - Se añade el proyecto a `playwright.config.ts` y se crean `e2e/android/dispositivo.ts` y `grabacion.ts`.
   - El escenario `paginas` comprueba en cada página que `scrollWidth <= innerWidth`, y en `/` el header sin desbordes.
   - Se llama desde un paso propio del workflow (`--grep "paginas"`).
3. **Los cinco juegos en 2D hasta el fin.** Lo implementan `e2e/android/perder.ts` y los escenarios `<id> 2d`. En cada uno:
   - Comprueba que aparece la consola táctil con los botones de `TOUCH_PADS`, cada uno de al menos 48 px.
   - Juega para perder. Con la pantalla de fin abierta, comprueba que el campo «TU NOMBRE» **no** tiene el foco (spec 22).
   - Toca el campo, escribe `BOT.AND`, pulsa «GUARDAR PUNTUACIÓN» y espera el estado `done`.
   - Anota la partida en `puntuaciones.json`.
   - Se graba en tramos encadenados. Cada juego es un paso del workflow.
4. **CULEBRA en 3D.**
   - El escenario `culebra 3d` toca VISTA 3D antes del primer punto, juega hasta el fin y guarda en `3d-general`.
   - Si el canvas 3D no aparece, o la cabina cae a «3D NO DISPONIBLE», el escenario falla con el mensaje `infraestructura: WebGL no disponible en el emulador`.
5. **Matriz completa y artefactos.**
   - Se pasa a la matriz de 8 jobs con nombre legible.
   - En `horizontal`, antes de los escenarios: `settings put system accelerometer_rotation 0` y `user_rotation 1`.
   - Se sube `mobile-android-<perfil>-<orientación>` (los vídeos y `puntuaciones.json`), con `retention-days: 90` e `if: always()`.
   - `docker compose down` en `if: always()`.
6. **Job `comentar`.**
   - Usa `needs: [hora, android]` e `if: always() && needs.hora.outputs.seguir == 'true'`, y es el único job con `permissions: issues: write`.
   - Descarga solo los `puntuaciones.json`, ejecuta `scripts/mobile/comentario.mjs` y publica con `gh issue comment` en el issue abierto con la etiqueta `mobile-android`. Si no existe, lo crea con `gh issue create`.
   - Las partidas que no llegaron a guardarse se listan como «sin puntuación (falló)».
7. **Disparo semanal y documentación.**
   - Se añaden dos crons, `"10 9 * * 6"` y `"10 10 * * 6"` (sábado 09:10 y 10:10 UTC).
   - Un primer job, `hora`, solo deja seguir el disparo que cae a las 06:10 en Santiago (`TZ=America/Santiago date +%H` = `06`). El otro termina en verde sin hacer nada.
   - El resultado: **sábado a las 06:10 en Santiago todo el año**, con horario de verano (UTC−3) y de invierno (UTC−4).
   - Con `workflow_dispatch` (y con el `push` temporal), `hora` siempre deja seguir.
   - Se **quita el disparador `push`** temporal. El workflow queda solo con `schedule` y `workflow_dispatch`.
   - Se escribe la sección de `docs/pruebas-mobile-android.md`:
     - qué hace el workflow y cómo lanzarlo a mano;
     - dónde están los vídeos y el issue;
     - el aislamiento que ya existe;
     - el riesgo de los 60 días sin actividad.
   - Se añaden la excepción `BOT.AND` y la línea del workflow en `CLAUDE.md`.

---

## Criterios de aceptación

- [x] Al terminar el paso 7, `mobile-android.yml` solo tiene los disparadores `schedule` y `workflow_dispatch`, sin `push` ni `pull_request`.
- [x] Los crons son `10 9 * * 6` y `10 10 * * 6`. En cada sábado, solo el disparo que cae a las 06:10 en Santiago llega al job `android`, y el otro termina en el job `hora`.
- [x] El workflow tiene `permissions: contents: read`, y solo el job `comentar` añade `issues: write`.
- [x] Toda acción `uses:` del workflow está fijada por SHA con su versión en un comentario, como en `e2e.yml`.
- [x] El workflow solo usa los secrets `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- [x] (run 52455798290, 8/8 en 31 min 36 s) Un run por `push` a la rama `spec-33-mobile-android-ci` (antes del paso 7) muestra 8 jobs con nombre legible («Small Phone · vertical», …) y un paso por escenario (7 por job).
- [x] El log de cada job muestra `/dev/kvm` accesible y el emulador arrancado en menos de 5 min.
- [x] Cada job sube el artefacto `mobile-android-<perfil>-<orientación>`, con un `.mp4` o más por escenario y `puntuaciones.json`. Ningún tramo dura más de 180 s y ningún escenario pasa de 10 min.
- [ ] *(revisión visual de la persona)* En el vídeo de cada juego se ve la consola táctil, la partida y la pantalla de fin con `BOT.AND` guardado.
- [ ] *(sin medir: el escenario de páginas no anota el ancho)* En los jobs `horizontal`, `window.innerWidth` es mayor que en el `vertical` del mismo perfil.
- [x] Tras un run completo, `scores` tiene 48 filas nuevas con `player_name = 'BOT.AND'`: 40 en `2d` y 8 de `culebra` en `3d-general`.
- [x] Tras ese run, no hay ninguna fila nueva con otro nombre.
- [x] En el escenario de cada juego, el campo «TU NOMBRE» no tiene el foco al abrirse la pantalla de fin.
- [x] El issue «Partidas Android (spec 33)», con la etiqueta `mobile-android`, recibe un comentario por run con una línea por partida («¡logré N puntos!») y el enlace al run.
- [x] El comentario se publica aunque alguno de los 8 jobs falle.
- [x] Ningún puerto se publica fuera de `127.0.0.1`: `docker-compose.yml` no cambia.
- [ ] *(se comprueba en el PR a `qa`; `tsc` pasa)* `e2e`, `SonarCloud` y `npx tsc --noEmit` siguen pasando.
- [x] El proyecto `humo` no ejecuta `mobile-android.spec.ts`.
- [x] `CLAUDE.md` recoge la excepción `BOT.AND`, y `docs/pruebas-mobile-android.md` tiene la sección del spec 33.

---

## Decisiones

- **Sí:** GitHub Actions en el runner estándar con KVM. Es gratis (repo público), funciona con el PC apagado y sin internet de la persona, y encaja con `e2e.yml`.
- **No:** el sandbox de Claude en la nube ni el Free Tier de EC2, porque no tienen KVM. Tampoco EC2 `.metal`, Genymotion ni Device Farm, porque cuestan dinero.
- **Sí:** disparador `push` temporal, solo a `spec-33-mobile-android-ci`, mientras se implementa (lo añadió la persona el 2026-12-19).
  - GitHub solo deja lanzar a mano (`workflow_dispatch`) un workflow que ya está en `main`, así que sin `push` no se podría ver un run hasta el merge.
  - Esos runs de desarrollo también guardan filas `BOT.AND` y, desde el paso 6, comentan en el issue: son partidas reales.
  - El paso 7 quita el disparador.
- **Sí:** arrancar el emulador a mano con el SDK del runner (decidido por la persona el 2026-12-19, en el paso 2).
  - El emulador arranca en segundo plano y cada escenario es un paso propio del workflow, que se ve avanzar en Actions y que el revisor lee por la API.
- **No:** `reactivecircus/android-emulator-runner`, aunque se usó en el paso 1 y demostró que KVM y Chrome funcionan. Apaga el emulador al terminar su único paso, así que todos los escenarios quedarían dentro de un solo paso.
- **Sí:** `adb root` antes de `adb reverse`, porque reiniciar adbd borra los reverse. Además, `pm grant com.android.chrome android.permission.POST_NOTIFICATIONS` antes de abrir Chrome, porque en Android 14 el aviso de notificaciones tapa la página (run 1 del paso 1).
- **Sí:** `adb reverse tcp:3000 tcp:3000` y `http://localhost:3000`. Es el mismo origen que el humo, el FPS y las pruebas manuales, Chrome lo trata como contexto seguro y no abre ningún puerto.
- **No:** `http://10.0.2.2:3000`. No es contexto seguro y daría un origen distinto al resto de pruebas.
- **Sí:** el API `_android` de Playwright. Comprueba de verdad (desbordes, gamepad, foco del campo) con la herramienta que el proyecto ya usa.
- **No:** un script `adb` (`scripts/mobile/recorrido.sh`). Solo sabría si la página abrió, no si se ve bien.
- **Sí:** Playwright en el runner, con Node 26.15.0 de `.nvmrc`, en lugar de en el contenedor `e2e`, porque `_android` necesita el `adb` del anfitrión.
- **Sí:** 4 perfiles del doc (los de los breakpoints 521, 760, 840, 901 y 981) × 2 orientaciones, **un job por orientación** (8 emuladores visibles por separado), como eligió la persona.
- **No:** girar dentro del mismo job. Se ahorran arranques, pero la persona quiere ver cada emulador por separado.
- **Sí:** CULEBRA también en 3D (`3d-general`), aunque en CI el emulador renderiza por software. Si falla, el mensaje dice que es infraestructura.
- **Sí:** `launchBrowser({ hasTouch: true })`. El multitáctil virtual del emulador se anuncia como `TOUCHSCREEN | STYLUS` y Chrome responde `pointer: fine`, así que sin la emulación táctil el gamepad (spec 20) no aparece. En un teléfono real Chrome sí responde `pointer: coarse`.
- **Sí:** un reintento por escenario (`retries: 1` en el proyecto `android`), porque Chrome del emulador a veces cierra la pestaña a mitad de partida. Cada paso del job tiene además `timeout-minutes` (25 por juego, 10 las páginas) y `adb` / `screenrecord` tienen tope, porque un `adb` colgado dejó un paso esperando 78 min.
- **Sí:** el nombre se envía con Enter. Tras escribirlo, el teclado de Android sigue abierto y el diálogo de fin tapa el botón GUARDAR PUNTUACIÓN, así que el toque nunca llega.
- **Sí:** las estrategias para perder se ajustaron con los runs reales. CRUCE salta solo al empezar cada vida, porque saltando siempre la partida pasaba de 10 min. ASTEROIDES deja de disparar pasados 150 turnos, porque en Pixel Fold pasaba de 9 min.
- **Sí:** para la vista 3D, esperar a que desaparezca «CARGANDO...» y aceptar «CAMBIAR Y REINICIAR». Pasados 3 s de partida la cabina pide confirmar el cambio de modalidad (spec 19).
- **Sí:** jugar hasta el fin de partida y **guardar como `BOT.AND`**, como pidió la persona.
  - El nombre propuesto, `BOT-SIA-ANDROID`, tenía 15 caracteres y `scores.player_name` admite 14, así que la persona eligió `BOT.AND`.
  - El nombre deja claro que es un script, no una persona ni Claude.
- **Sí:** vídeos **públicos y sin cifrar**, como eligió la persona. Es una app pública sin datos sensibles, y así se ahorran `age` y `AGE_RECIPIENT`.
- **No:** `age`. Se planteó al principio para que solo la persona viera los vídeos, y la persona lo cambió.
- **Sí:** `screenrecord` encadenado por tramos de 180 s, porque Android corta cada grabación a los 3 min. El tope es de 10 min por escenario para que un juego atascado no bloquee el job.
- **Sí:** el comentario va en un issue fijo con la etiqueta `mobile-android`, porque GitHub no permite comentar un run de Actions.
- **No:** comentar en el commit, porque pediría `contents: write`.
- **Sí:** **sábado a las 06:10 en Santiago todo el año**, como pidió la persona (primero eran las 06:00, y el 2026-12-19 lo movió a las 06:10).
  - `schedule` de Actions solo admite UTC, así que hay dos crons (09:10 y 10:10 UTC) y el job `hora` descarta el que no cae a las 06:10 locales.
  - Así la hora no se mueve con el cambio de horario de Chile.
- **No:** un solo cron en UTC, porque se movería a las 05:10 o a las 07:10 durante medio año.
- **Sí:** la tarea en la nube `revisor-android-semanal` (creada el 2026-12-19 desactivada; la persona la activó antes de terminar este spec) es la fase 2 y queda fuera del repo.
  - Su prompt todavía habla de vídeos cifrados. Al implementar este spec hay que actualizarlo con `/schedule`, y después activarla.
  - El revisor lee los estados de los jobs y pasos por la API pública sin token. Por eso cada escenario es un paso con nombre propio.

---

## Riesgos

| Riesgo                                                                                       | Mitigación                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub desactiva los `schedule` de repos públicos tras 60 días sin actividad                 | El paso 7 comprueba si los commits horarios de `estado.yml` a la rama `estado` cuentan como actividad y lo deja escrito en el doc. Si no cuentan, se reactiva a mano desde la pestaña Actions          |
| El API `_android` de Playwright es experimental y puede cambiar entre versiones              | Se fija con `@playwright/test` (hoy 1.65.2). El paso 1 confirma que funciona antes de escribir escenarios                                                                                             |
| La imagen `google_apis` elegida no trae Chrome                                               | El paso 1 lo comprueba. Si falta, se usa la variante `google_apis_playstore`                                                                                                                          |
| Una estrategia de «perder» no termina la partida, por ejemplo si un juego no tiene peligro inmediato | El tope de 10 min hace fallar ese escenario con «partida demasiado larga», sin bloquear el resto                                                                                                      |
| WebGL por software deja la escena 3D vacía o lentísima                                       | El escenario `culebra 3d` falla con el prefijo `infraestructura:` y no marca la 2D                                                                                                                    |
| 48 filas `BOT.AND` por semana en los rankings públicos                                       | Es la decisión de la persona. Las puntuaciones de «perder rápido» son bajas y no desplazan a las personas del top                                                                                     |
| Los 8 jobs a la vez superan el límite de concurrencia                                        | El plan gratuito permite 20 jobs en paralelo, y si hiciera falta se usa `max-parallel`                                                                                                                |

---

## Lo que **no** entra en este spec

- Ver el emulador en vivo o abrir cualquier acceso público al runner.
- Cifrar los vídeos.
- Las cámaras TERCERA y PRIMERA, MODO LIBRE e imán en el emulador.
- Medir FPS en Android.
- Arreglar lo que salga en las partidas.
- Teléfonos reales y Safari de iPhone.
- Cambiar la tarea en la nube `revisor-android-semanal` (se hace con `/schedule`, fuera del repo).

Cada una de esas cosas, si llega, va en su propio spec.
