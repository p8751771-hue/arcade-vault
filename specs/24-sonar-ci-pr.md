# SPEC 24 — SonarCloud en CI: análisis de cada PR con quality gate bloqueante

> **Estado:** Implementado
> **Depende de:** PR #41 (agente Scan-SonarQube y `/scan-sonarqube`), PR #129 (exclusiones de `references/` y `specs/`)
> **Fecha:** 2026-12-09
> **Objetivo:** Que una GitHub Action analice con SonarCloud cada PR a `main` y cada push a `main`, y que un PR no se pueda mergear si no pasa la quality gate.

---

## Por qué existe este spec

Hoy SonarCloud usa el análisis automático y solo se revisa a posteriori con `/scan-sonarqube`. En la tercera pasada (2026-12-07) los 81 hallazgos estaban resueltos, pero dos de ellos se arreglaron después de mergear (#127 y #128), y #128 hizo fallar la quality gate de su propio PR sin que nada lo impidiera.

`/spec-impl` no hace push, así que Sonar solo puede ver el código cuando el PR ya está en GitHub. Por eso el control va en el PR y no dentro de `/spec-impl`.

`references/` y `specs/` siguen fuera del análisis (PR #129). Sus hallazgos no se corrigen y el código que se porta desde ellas se analiza al entrar en `app/`, `components/` y `lib/`.

## Alcance

**Dentro:**

- Un workflow nuevo `.github/workflows/sonarcloud.yml` que analiza con la Action oficial `SonarSource/sonarqube-scan-action` en `pull_request` (rama base `main`) y en `push` a `main`.
- Un archivo nuevo `sonar-project.properties` con la configuración del análisis en CI. Sustituye a `.sonarcloud.properties`, que solo sirve para el análisis automático y se borra.
- El secreto `SONAR_TOKEN` en el repositorio de GitHub.
- Desactivar el análisis automático del proyecto en SonarCloud. Sonar no permite tener a la vez el análisis automático y el de CI.
- Añadir el job de Sonar como check obligatorio en la protección de `main`, que ya existe con `strict: true`, PR obligatorio y `enforce_admins: true`.
- La documentación: el paso 3 del flujo en `CLAUDE.md`, `.claude/skills/spec-impl-game/SKILL.md` (apartado "Qué hacer ahora"), `docs/sonarqube-criterios.md`, y `.claude/agents/scan-sonarqube.md` y `.claude/skills/scan-sonarqube/SKILL.md` si hablan del análisis automático.

**Fuera de alcance (para specs futuros):**

- `.agents/skills/spec-impl/SKILL.md`. Viene de un repo externo fijado en `skills-lock.json` y no se toca.
- Que `/scan-sonarqube` acepte un número de PR como filtro.
- Una quality gate propia. Se usa la "Sonar way" por defecto.
- Cobertura de tests. No hay test runner. La "Sonar way" sí exige un 80 % de cobertura en el código nuevo, así que todo el código queda fuera del cálculo de cobertura (`sonar.coverage.exclusions=**/*`) hasta que exista un spec de tests (corrección del 2026-12-09, ver Decisiones).
- Otros checks obligatorios (lint, `tsc`, build) en CI.
- PR desde forks. No reciben el secreto y no se contemplan en un repo de una sola persona.

## Modelo de datos

Este spec no introduce estructuras de datos de la app. Solo añade configuración.

`sonar-project.properties` (contenido orientativo):

```properties
sonar.projectKey=p8751771-hue_arcade-vault
sonar.organization=<organización de SonarCloud del proyecto, se lee de la API al implementar>
sonar.exclusions=references/**,specs/**
sonar.coverage.exclusions=**/*
sonar.qualitygate.wait=true
```

- `sonar.coverage.exclusions=**/*` deja fuera de la cobertura todo el código (corrección del 2026-12-09). Sin tests, la condición de la gate "cobertura del código nuevo ≥ 80 %" no tiene líneas que medir y no se aplica. El resto de condiciones sigue igual: fiabilidad, seguridad, mantenibilidad, duplicación y hotspots revisados.

- `sonar.exclusions` se copia tal cual de `.sonarcloud.properties`, con su comentario explicativo.
- `sonar.qualitygate.wait=true` hace que el job espere a la quality gate y falle si no pasa. Así el check bloquea el merge.

Workflow `.github/workflows/sonarcloud.yml` (forma, no código final):

- Nombre del job, que es también el nombre del check obligatorio: `SonarCloud`.
- `actions/checkout` con `fetch-depth: 0`, porque Sonar necesita el historial para calcular el código nuevo y atribuir los cambios.
- La Action fijada por SHA de commit, con su versión en un comentario. El SHA se elige al implementar, de la última versión estable publicada.
- Permisos mínimos: `contents: read` y `pull-requests: read`.
- Variables de entorno: `SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}`. `GITHUB_TOKEN` solo si la Action lo pide para decorar el PR.

## Plan de implementación

1. **Configuración en el repo.** Crear `sonar-project.properties` y `.github/workflows/sonarcloud.yml`, y borrar `.sonarcloud.properties`. Verificar que el YAML es válido (`gh workflow view` después del push, o un linter de YAML local).
2. **Secreto en GitHub (con aprobación).** Pedir confirmación y ejecutar `gh secret set SONAR_TOKEN` leyendo el valor de `.env` sin mostrarlo nunca. Verificar con `gh secret list` que existe.
3. **Desactivar el análisis automático (con aprobación).** Pedir confirmación y desactivarlo con la API de SonarCloud (o, si la API no lo permite, dejar el paso exacto para que la persona lo haga en Administration → Analysis Method). Verificar con la API que el proyecto ya no usa el análisis automático.
4. **Primer análisis en CI.** Al abrir el PR de este spec, comprobar que el job `SonarCloud` se ejecuta, termina en verde y aparece en el PR. Este es el primer paso que necesita push. Como `/spec-impl` no hace push, el paso se hace cuando la persona abre el PR, y la protección de rama todavía no se ha cambiado.
5. **Check obligatorio (con aprobación).** Cuando el check `SonarCloud` ya ha corrido al menos una vez, pedir confirmación y añadirlo a `required_status_checks` de `main` con `gh api`. Se conservan `strict: true` y `enforce_admins: true` y no se toca nada más de la protección. Verificar leyendo la protección con `gh api`.
6. **Documentación.**
   - `CLAUDE.md`, paso 3 del flujo: el PR solo se mergea con el check `SonarCloud` en verde. Si la gate falla por un falso positivo, se marca en Sonar con `/scan-sonarqube`, se vuelve a ejecutar el job y la protección no se salta.
   - `.claude/skills/spec-impl-game/SKILL.md`, apartado "Qué hacer ahora": lo mismo, en una línea.
   - `docs/sonarqube-criterios.md`: el análisis es en CI, las exclusiones viven en `sonar-project.properties` y la gate bloquea el merge.
   - `.claude/agents/scan-sonarqube.md` y `.claude/skills/scan-sonarqube/SKILL.md`: solo si mencionan el análisis automático o `.sonarcloud.properties`.

## Criterios de aceptación

- [x] `.sonarcloud.properties` no existe. `sonar-project.properties` tiene `sonar.exclusions=references/**,specs/**` y `sonar.qualitygate.wait=true`.
- [x] `gh secret list` muestra `SONAR_TOKEN`. El valor del token no aparece en ningún archivo del repo, ni en la conversación, ni en los logs del workflow.
- [x] La API de SonarCloud indica que el proyecto ya no usa el análisis automático. La API no tiene ningún endpoint de lectura para ese estado (`api/autoscan/activation` es solo POST y `api/autoscan/eligibility` no lo devuelve). La desactivación respondió `HTTP 200`, y Sonar aceptó después el análisis desde CI, que rechaza mientras el análisis automático está activo.
- [x] En el PR de este spec, el job `SonarCloud` se ejecuta y termina en verde, y SonarCloud muestra un análisis de ese PR.
- [x] Tras el merge, un push a `main` lanza el job y Sonar registra un análisis nuevo de la rama `main`. **Primer intento (merge de #130, `f8b9bd8`):** el job se lanzó y Sonar registró el análisis, pero la gate falló por `new_coverage` 0,0 % (umbral 80 %). **Tras la corrección (merge de #132, `b9cb3c4`):** el job se lanzó y Sonar registró el análisis de `b9cb3c4` el 2026-12-09 a las 07:25:36 UTC.
- [x] El job `SonarCloud` del push a `main` termina en verde, y la gate de `main` no tiene la condición `new_coverage` en `ERROR`. Run del push de `b9cb3c4`: `success` y `QUALITY GATE STATUS: PASSED`. `api/qualitygates/project_status?branch=main` devuelve `OK`, con fiabilidad, seguridad, mantenibilidad, duplicación y hotspots en `OK` y sin la condición de cobertura.
- [x] `gh api repos/p8751771-hue/arcade-vault/branches/main/protection` incluye `SonarCloud` en los checks obligatorios y mantiene `strict: true` y `enforce_admins: true`.
- [x] Prueba del bloqueo: un PR de prueba con un hallazgo nuevo deliberado hace fallar el job y GitHub no permite mergearlo. El PR se cierra sin mergear y su rama se borra.
- [x] `CLAUDE.md`, `.claude/skills/spec-impl-game/SKILL.md` y `docs/sonarqube-criterios.md` describen el check obligatorio y cómo actuar ante un falso positivo.
- [x] `.agents/skills/spec-impl/SKILL.md` no ha cambiado.

Verificado el 2026-12-09:

- **PR #130:** el run 48249350611 dio `Pull request 130` y `QUALITY GATE STATUS: PASSED`. `api/qualitygates/project_status?pullRequest=130` devuelve `OK`. El token aparece 0 veces en el log.
- **Protección de `main`:** `checks: [{context: "SonarCloud", app_id: 15368}]` (GitHub Actions), `strict: true`, `enforce_admins: true`.
- **PR de prueba #131:** `lib/sonar-prueba-bloqueo.ts`, con una condición repetida y un ternario con las dos ramas iguales. El run 48249693019 dio `QUALITY GATE STATUS: FAILED` y GitHub dejó el PR en `mergeStateStatus: BLOCKED`. Se cerró sin mergear y la rama `prueba-sonar-bloqueo` se borró en local y en remoto.
- **#130 con el check ya obligatorio:** `mergeStateStatus: CLEAN`.
- **Gate "Sonar way" del proyecto (corregido):** la primera verificación decía que no tenía condición de cobertura, y era un error. Sí la tiene, 80 % en el código nuevo, pero Sonar la ignora cuando hay menos de 20 líneas nuevas, y por eso no aparecía en #127, #128 ni #130. En `main` falló con 0,0 %. Se corrige con `sonar.coverage.exclusions=**/*`.
- **Orden de los pasos:** el paso 6 (documentación) se hizo antes del 4, con el visto bueno de la persona, para que el primer análisis en CI cubriera el PR completo.

## Decisiones tomadas y descartadas

- **Sí:** análisis en CI con la Action oficial. Es determinista y deja un check con nombre fijo que se puede hacer obligatorio. (Elegido por la persona.)
- **No:** mantener el análisis automático y que la Action solo espere la gate por la API. Depende de cuánto tarde Sonar y no es un análisis del commit exacto del PR. (Descartado por la persona.)
- **No:** `/scan-sonarqube <PR>` como único control, o solo documentarlo. No impide mergear. (Descartado por la persona.)
- **Sí:** quality gate bloqueante, también para los administradores (`enforce_admins` sigue en `true`). Un falso positivo se marca en Sonar, no se esquiva. (Elegido por la persona.)
- **Sí:** analizar los PR a `main` y los push a `main`. El push mantiene la línea base del código nuevo. (Elegido por la persona.)
- **Sí:** la "Sonar way" por defecto. No hay que configurar nada a mano en Sonar. (Elegido por la persona.)
- **Sí:** `sonar.coverage.exclusions=**/*` mientras no haya tests. Sin esa línea, todo PR con más de 20 líneas nuevas quedaría bloqueado por cobertura 0 %, y la protección no se puede saltar. Se quita en el spec que añada tests. (Elegido por la persona el 2026-12-09, tras el fallo de la gate en `main`.)
- **No:** una quality gate propia sin la condición de cobertura. Configuración a mano fuera del repo, y quizá no disponible en el plan gratuito. (Descartado por la persona.)
- **No:** quitar el check obligatorio hasta tener tests. Deja sin efecto el objetivo del spec. (Descartado por la persona.)
- **Sí:** el paso del PR va en `CLAUDE.md` y en `/spec-impl-game`. `/spec-impl` es externo y no se toca. (Elegido por la persona.)
- **Sí:** los cambios fuera del repo (secreto, análisis automático, protección de rama) los hace Claude con `gh` y la API de Sonar, pidiendo confirmación antes de cada uno. (Elegido por la persona.)
- **Sí:** la protección se cambia después del primer análisis en verde. Exigir un check que todavía no existe bloquearía el propio PR de este spec. (Decisión mía.)
- **Sí:** fijar la Action por SHA. Una etiqueta móvil puede cambiar el código que se ejecuta con el secreto. (Decisión mía.)

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Entre desactivar el análisis automático y el primer análisis en CI, Sonar no analiza nada. | Los pasos 3 y 4 se hacen seguidos, en el mismo PR. |
| Un falso positivo bloquea un PR urgente. | Se marca en Sonar con `/scan-sonarqube` y se vuelve a ejecutar el job. Es la contrapartida aceptada de no dejar saltar la protección. |
| El nombre del check no coincide con el que se exige y todos los PR quedan bloqueados para siempre. | El paso 5 usa el nombre que GitHub muestra en el PR del paso 4, no uno escrito a mano. |
| `fetch-depth` corto da un código nuevo incorrecto. | `fetch-depth: 0` en el checkout. |
| El token se filtra en los logs. | Solo se pasa como secreto de GitHub, que los logs ocultan. Nunca se hace `echo` del token. |
| La gate exige cobertura y el proyecto no tiene tests: bloquearía todo PR con más de 20 líneas nuevas. | `sonar.coverage.exclusions=**/*` hasta el spec de tests. |

## Preguntas abiertas

- Ninguna que bloquee. La organización de SonarCloud y el SHA de la Action se leen al implementar.

## Lo que **no** entra en este spec

- Cambios en `.agents/skills/spec-impl/SKILL.md`.
- `/scan-sonarqube` con un número de PR como filtro.
- Una quality gate propia, cobertura de tests u otros checks obligatorios en CI.
- Volver a analizar `references/` o `specs/`.
- PR desde forks.

Cada uno de ellos, si llega, va en su propio spec.
