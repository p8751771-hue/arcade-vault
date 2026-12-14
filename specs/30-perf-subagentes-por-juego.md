# SPEC 30 — `/perf` reparte el trabajo en un subagente por juego

> **Estado:** Aprobado
> **Depende de:** SPEC 25, SPEC 26, SPEC 28, SPEC 29
> **Fecha:** 2026-12-14
> **Objetivo:** Que `/perf` lance un subagente `@perf-juego` por cada juego de `ARCADE_GAMES`, que trabajan en paralelo pero miden en una cola de uno en uno. Cada subagente deja los registros de FPS y de errores de rendimiento de su juego, y esos registros los recogen el informe de `/perf` y el panel del README.

---

## Por qué existe este spec

La persona lo pidió así: «que el agente levante un subagente con las mismas tareas por cada uno de los juegos existentes. De este modo la sobrecarga no se la lleva un solo agente». La petición completa incluía además una partida real con aprendizaje. Se acordó separarla en dos specs:

- **Este spec (A):** el reparto de `/perf` por juego, la cola de medición y los registros por juego.
- **Un spec posterior (B):** el agente que juega una partida real, aprende de las anteriores y guarda su puntuación como `CLAUDE-<modelo>`. Se apoya en la estructura de este spec.

Hoy `@perf-tester` hace todo en un único contexto:

- versiones, Trivy y humo;
- píxel, FPS y Web Vitals de los cinco juegos, más las variantes de Cruce y Culebra 3D;
- k6 y el emulador;
- el informe y las propuestas.

Con cada juego nuevo, ese contexto crece y el análisis de cada juego queda más superficial.

**Dos condiciones que marcan el diseño:**

- **Un subagente no puede lanzar otros subagentes:** es una limitación de Claude Code. Por eso los subagentes por juego no los lanza `@perf-tester`, sino la skill `/perf`, que corre en la sesión principal.
- **Los FPS solo son comparables si se mide un juego cada vez:** todos comparten la CPU y el único contenedor `web`, que no se escala (specs 25 y 26). Los subagentes preparan, leen y escriben en paralelo, pero todo lo que mide o usa el emulador pasa por una cola con un solo turno.

---

## Alcance

**Dentro:**

- **Agente nuevo `.claude/agents/perf-juego.md` (`@perf-juego`).**
  - **Herramientas:** `Read, Grep, Glob, Edit, Write, Bash`, con `model: inherit`.
  - **Encargo:** recibe el id de un juego, la fecha y las opciones del emulador, y se ocupa solo de ese juego:
    1. **Píxel** de su juego: `playwright test --project=pixel --grep " <id>: "`.
    2. **Rendimiento** de su juego:
       - todas las de su juego con `--grep " <id> (2d|3d)"`: la variante `normal`;
       - en Cruce, además `larga` y `sin-crt`;
       - si el juego tiene vista 3D en `ARCADE_SKINS_3D`, su prueba `3d`.
    3. **Emulador**, solo si `/perf` lo pidió (ya arrancado por `preparar`): el overlay `?fps=1` de su juego, con el método de `docs/pruebas-mobile-android.md`.
    4. **Registro de su juego:** `specs/perf/juegos/<id>/<fecha>.json`, con el formato de Modelo de datos.
    5. **Propuestas de su juego:** crea o actualiza `specs/perf/<slug>/propuesta.md` solo cuando la causa está en el código de su juego, por ejemplo `lib/arcade/<id>.ts`.
  - **Límites:**
    - nunca construye, levanta, para ni borra contenedores, imágenes o volúmenes, porque eso es de `@perf-tester`;
    - nunca toca otro juego;
    - nunca escribe en Supabase;
    - nunca mergea ni hace push.
- **Cola de medición, con un solo turno a la vez:** `scripts/perf/turno.sh tomar|soltar <id>`.
  - Es un candado atómico con `mkdir e2e/resultados/turno.lock`, que guarda dentro quién lo tiene y desde cuándo.
  - Todo `docker compose … run e2e` de píxel o rendimiento y todo uso del emulador se hacen con el turno tomado.
  - Quien espera reintenta cada 5 s. Tras 30 min de espera, el subagente registra el error «sin turno» y termina sin medir.
  - Un candado de más de 20 min se da por abandonado y se puede romper; queda anotado en el registro.
- **`@perf-tester` en dos fases**, cuando hay medición:
  - **`preparar`:** paso 0 (limpieza), paso 1 (levantar el entorno), paso 2 (versiones), paso 3 (Trivy), humo y, si se pidió, el emulador arrancado con `adb reverse`. Devuelve la lista de juegos (las claves de `ARCADE_GAMES`) y qué juegos tienen 3D.
  - **`cerrar`:** k6, el informe HTML y `specs/perf/informes/<fecha>.json`, con lo que dejaron los registros por juego, las propuestas generales que no son de un juego (CRT, HTTP, imágenes) y el paso 7 (limpieza, que cierra el emulador si lo arrancó `preparar`).
  - Para pasar de una fase a otra, `/perf` continúa **el mismo** agente con SendMessage.
- **La skill `/perf`** hace la orquestación:
  - en `completo` y `medir`, lanza `@perf-tester` (`preparar`), después un `@perf-juego` por juego, todos a la vez (Agent, uno por juego en el mismo mensaje), y por último continúa `@perf-tester` (`cerrar`) cuando han terminado todos;
  - el modo `versiones` no lanza subagentes por juego.
  - Si un `@perf-juego` falla o no devuelve su registro, el informe pone FALLA en ese juego y el resto sigue.
- **El informe HTML:** las secciones 5, 6 y 9 (píxel, FPS y emulador) salen de los registros por juego. Se añade una sección nueva, «Errores de rendimiento por juego», con los errores de cada registro y su momento. `specs/perf/informes/<fecha>.json` (spec 29) no cambia de formato.
- **El panel del README** (spec 29):
  - un SVG nuevo, `errores.svg` («Errores de rendimiento por juego»), con los datos del último `/perf`:
    - por juego, cuadros largos (> 50 ms), LoAF (cuenta y ms), peor segundo (FPS) y número de errores;
    - la evolución de los cuadros largos por fecha;
  - `scripts/estado/` lee `specs/perf/juegos/*/*.json` de `main`, y `docs/panel-estado.md` lo documenta.
- **Documentación:** `docs/pruebas-performance.md` (orquestación, cola y registros), `.claude/agents/perf-tester.md` (las dos fases) y `CLAUDE.md`.

**Fuera:**

- **El agente que juega una partida real**, aprende y guarda su puntuación: es el spec B, que vendrá después.
- **Medir en paralelo:** se descartó porque falsea los FPS.
- **Escalar `web` o añadir servicios a los compose:** decisiones cerradas de los specs 25 y 26.
- **Cambiar las pruebas de `e2e/rendimiento.spec.ts` y `e2e/pixel.spec.ts`:** solo se filtran por juego con `--grep`.
- **Cambiar el formato de `specs/perf/informes/<fecha>.json`.**

---

## Modelo de datos

**`specs/perf/juegos/<id>/<fecha>.json`** (lo escribe `@perf-juego`; se versiona como los informes):

```json
{
  "juego": "cruce",
  "fecha": "2026-12-14",
  "commit": "abc1234",
  "medicion": { "viewport": "1920x1080", "dpr": 2, "cpu": 4 },
  "pixel": { "coinciden": true, "distintos": [], "llamadasPorCuadro": { "media": 1426, "max": 1476 } },
  "variantes": {
    "normal": { "fps": 34.4, "p95": 33.4, "cuadrosLargos": 9, "peorSegundo": 28.1, "loaf": { "cuenta": 16, "ms": 892 }, "renders": 0.04 },
    "larga": { "fps": 34.7, "p95": 33.4, "cuadrosLargos": 28, "peorSegundo": 26.0, "loaf": { "cuenta": 109, "ms": 6014 }, "renders": 0.03 },
    "sin-crt": { "fps": 51.3, "p95": 33.4, "cuadrosLargos": 3, "peorSegundo": 47.9, "loaf": { "cuenta": 2, "ms": 131 }, "renders": 0.04 }
  },
  "vitals": { "lcp": 2172, "cls": 0.028 },
  "emulador": { "fps": 59.6, "lecturas": 15 },
  "errores": [
    { "momento": "2026-12-14T05:10:48Z", "tipo": "cuadro-largo", "detalle": "3 cuadros > 50 ms en el segundo 17 (normal)" },
    { "momento": "2026-12-14T05:11:02Z", "tipo": "consola", "detalle": "…" }
  ],
  "turno": { "esperaMs": 41000, "candadoRoto": false }
}
```

- Cifras con un decimal, salvo `renders` y `cls`, con tres: en la prueba del paso 2, un decimal dejaba `0.04` y `0.011` en `0.0`.
- **Tipos de error:**
  - `cuadro-largo`;
  - `loaf`;
  - `umbral` (FPS o p95 fuera del umbral de spec 26);
  - `consola` (error en la consola del navegador);
  - `pixel` (huella distinta);
  - `sin-turno`;
  - `prueba` (Playwright falló);
  - `emulador`.
- Las claves que no se midieron se omiten: `emulador` sin emulador, o la variante `3d` en un juego sin vista 3D.

**Candado:** `e2e/resultados/turno.lock/` es una carpeta con `quien` (el id del juego) y `desde` (hora ISO). Lo borra el paso 0 de `@perf-tester`.

**`scripts/estado/`:** `datos.json` gana el bloque `errores: { leido, error, juegos: { <id>: { fecha, cuadrosLargos, loafMs, peorSegundo, errores } } }`. La evolución sale de los JSON versionados, como la del rendimiento.

---

## Plan de implementación

1. **Cola de medición.**
   - `scripts/perf/turno.sh`: tomar, soltar, esperar con tope y romper un candado abandonado.
   - **Prueba:** dos `tomar` lanzados a la vez desde dos shells se turnan, uno espera al otro. Un candado de más de 20 min se rompe y lo anota.
2. **Agente `@perf-juego`.**
   - `.claude/agents/perf-juego.md` con su encargo, sus límites, el uso del turno y el formato del registro.
   - **Prueba:** lanzado a mano para `bloques` con el entorno ya levantado, deja `specs/perf/juegos/bloques/<fecha>.json` válido y no toca nada de Docker.
3. **`@perf-tester` en dos fases.**
   - Las fases `preparar` y `cerrar`, con un informe que se arma a partir de los registros por juego, la sección «Errores de rendimiento por juego» y el paso 0 que borra el candado.
   - **Prueba:** `cerrar` con los registros del paso 2 da un HTML y un `<fecha>.json` válidos.
4. **Orquestación en `/perf`.**
   - `.claude/skills/perf/SKILL.md` lanza `preparar`, después los `@perf-juego` en paralelo y por último `cerrar`.
   - **Prueba:** un `/perf medir` completo deja cinco registros, y el informe tiene las mismas secciones que antes más la nueva. Los tiempos de espera del turno muestran que no hubo dos mediciones a la vez.
5. **Panel del README.**
   - `scripts/estado/` lee los registros y dibuja `errores.svg` con la paleta del spec 04, y el README lo muestra.
   - **Prueba:** en local, `datos.json` tiene el bloque `errores` y el SVG pasa las mismas comprobaciones que los del spec 29.
6. **Documentación:** `docs/pruebas-performance.md`, `docs/panel-estado.md` y `CLAUDE.md`.
7. **Comparación:** un `/perf` completo con el reparto, frente al informe del 2026-12-10. Las cifras por juego de la variante `normal` no deben empeorar más de 1 FPS ni más de 1 ms de p95. Si hay ruido de máquina, se resuelve con A/B como en el spec 28.

---

## Criterios de aceptación

- [ ] `/perf` en los modos `completo` y `medir` lanza un `@perf-juego` por cada clave de `ARCADE_GAMES`, todos a la vez, entre las fases `preparar` y `cerrar` de un mismo `@perf-tester`. El modo `versiones` no lanza ninguno.
- [ ] Ninguna medición de píxel, rendimiento o emulador se solapa con otra: los registros de `turno` y las horas del candado lo muestran.
- [ ] Cada juego deja `specs/perf/juegos/<id>/<fecha>.json` con el formato de Modelo de datos, que se lee con `JSON.parse`.
- [ ] Si un `@perf-juego` falla, el informe marca FALLA en ese juego y el resto del informe sale igual.
- [ ] `@perf-juego` no ejecuta `docker compose build`, `up`, `down`, `rm` ni `prune`, no escribe en Supabase y no hace push. El recuento de `scores` no cambia.
- [ ] El informe HTML tiene la sección «Errores de rendimiento por juego». `specs/perf/informes/<fecha>.json` sigue con el formato del spec 29.
- [ ] El panel del README muestra `errores.svg` con los datos del último `/perf`, solo con colores de la paleta del spec 04, con `<title>` y `<desc>`.
- [ ] En la comparación del paso 7, ningún juego 2D empeora más de 1 FPS ni más de 1 ms de p95 frente a la línea base medida en las mismas condiciones.
- [ ] `npx tsc --noEmit` pasa, el humo pasa y el PR pasa la quality gate de SonarCloud.

---

## Decisiones

- **Sí (lo eligió la persona): dos specs.** Primero este, el A, con el reparto por juego; después el B, con el agente que juega.
- **Sí (lo eligió la persona): los subagentes trabajan en paralelo y miden en serie,** con una cola de un turno. **No** medir en paralelo: los FPS bajarían por la carga compartida y no se podrían comparar con la línea base. **No** hacerlo todo en serie: perdería la ventaja de repartir el trabajo.
- **Sí: la skill `/perf` lanza los subagentes,** porque un subagente de Claude Code no puede lanzar otros. `@perf-tester` queda para lo común (entorno, versiones, Trivy, humo, k6, informe y limpieza), en dos fases del mismo agente para no repetir el arranque.
- **Sí: candado con `mkdir`,** porque es atómico en el sistema de archivos y no necesita servicios nuevos (los compose siguen con tres servicios). **No** un servicio de colas.
- **Sí: registros por juego versionados en `specs/perf/juegos/<id>/`,** igual que los informes. El panel los lee de `main` y el spec B escribirá al lado sus partidas.
- **Sí: el emulador también pasa por el turno,** porque hay un solo dispositivo. Lo arranca `preparar` y lo cierra `cerrar`; los subagentes solo lo usan.
- **Sí (al implementar): `--grep` con espacio delante, no con `^`.** Playwright compara el patrón con «proyecto, archivo y título», así que `"^cruce"` no encuentra nada. `" <id>: "` elige la prueba de píxel de un juego y `" <id> (2d|3d)"` todas sus pruebas de rendimiento (comprobado con `--list`).
- **Sí (al implementar): cada `@perf-juego` usa `--output e2e/resultados/artefactos/<id>`.** En la primera ejecución con el reparto, Culebra perdió su `error-context.md`: Playwright vacía la carpeta de salida al empezar, y la ejecución del juego siguiente borró la suya.
- **Sí (al implementar): el peor segundo y el momento de los cuadros largos salen de InfluxDB** (medida `frame`, una muestra por segundo), porque `rendimiento.json` solo trae el resumen y las pruebas no cambian. Los errores `consola` son lo que la prueba deja en `stderr` del informe JSON de Playwright.
- **Sí (al implementar): si el tipo `perf-juego` aún no está cargado en la sesión, `/perf` lanza un agente general que lee y sigue `.claude/agents/perf-juego.md`.** Pasó en la sesión de implementación, justo después de crear el archivo; Claude Code lo cargó minutos después. Lo normal es `subagent_type: "perf-juego"`.

---

## Riesgos

- **Más tiempo total:** la medición sigue en serie, y ahora se suma lanzar cinco subagentes. Se gana en profundidad por juego, no en velocidad.
- **Coste de cinco contextos:** cinco agentes cuestan más tokens que uno. Se acepta: es lo que pidió la persona para repartir la carga.
- **Un subagente que se queda colgado con el turno:** el candado se da por abandonado a los 20 min y se rompe. Ese juego queda como FALLA.
- **Juegos nuevos:** un juego añadido a `ARCADE_GAMES` recibe su subagente sin tocar `/perf`, pero necesita sus pruebas en `rendimiento` y en `pixel` (las huellas se graban en su propio spec).
