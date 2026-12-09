---
name: spec-impl-game
description: Implementa un spec aprobado igual que /spec-impl (misma validación del estado, rama spec-NN-slug, pasos con commit y pausa) y, al terminar, lanza uno detrás de otro (nunca en paralelo) el agente skin-designer-3d (ciclo de /skin-3d) y después el agente mobile-porter (ciclo de /mobile-port), limitados al juego del spec. Nunca aprueba specs, nunca hace push ni merge.
disable-model-invocation: true
argument-hint: <NN-spec-name>
allowed-tools: Agent, Read, Glob, Grep, Edit, Write, AskUserQuestion, Bash(git status:*), Bash(git branch:*), Bash(git checkout:*), Bash(git log:*), Bash(git diff:*), Bash(git stash:*), Bash(git add:*), Bash(git commit:*), Bash(git show:*), Bash(cat:*), Bash(ls:*), Bash(date:*), Bash(pwd), Bash(grep:*), Bash(curl:*), Bash(adb devices:*)
---

# /spec-impl-game: implementar un spec y después pasar la skin 3D y la revisión mobile

Es `/spec-impl` con dos pasos más al final: cuando el spec queda `Implementado`, se lanza el agente `skin-designer-3d` y, **solo cuando termina**, el agente `mobile-porter`. Los dos, limitados al juego del spec.

`/spec-impl`, `/skin-3d` y `/mobile-port` no se pueden invocar desde aquí (tienen `disable-model-invocation`), así que **lee sus `SKILL.md` y sigue sus instrucciones** tal como están. No las copies ni las reinterpretes: si cambian, este comando cambia con ellas.

## Contexto de la sesión

Fecha de hoy: !`date +%F`

Ruta del proyecto: !`pwd`

Rama actual: !`git branch --show-current`

Cambios sin guardar: !`git status --short`

Specs disponibles: !`ls specs/ 2>/dev/null || echo "No existe la carpeta specs/"`

Configuración del flujo: !`cat specs/.spec-config.yml 2>/dev/null || echo "Sin archivo de configuración: AutoCreateBranch: true, AutoCommitSteps: false"`

Juegos jugables: !`grep -A8 "ARCADE_GAMES:" lib/arcade/index.ts`

Juegos con 3D: !`grep -A6 "ARCADE_SKINS_3D:" lib/arcade/index.ts`

next dev en marcha: !`curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ || echo "no responde"`

Emuladores: !`adb devices 2>/dev/null || echo "adb no está en el PATH"`

AVD disponibles: !`ls ~/.android/avd/ 2>/dev/null | grep '\.ini$' | sed 's/\.ini$//' || echo "ninguno"`

Argumento: `$ARGUMENTS`

## Instrucciones

Sigue las fases en orden estricto. No pases a la siguiente si la anterior no terminó bien.

### Fase 1: implementar el spec (igual que `/spec-impl`)

1. Lee `.agents/skills/spec-impl/SKILL.md` y sigue sus **fases 1 a 4 al pie de la letra** con `$ARGUMENTS` como argumento y el contexto de arriba (estado de git, `specs/`, `specs/.spec-config.yml`):
   - si no hay argumento o no encuentras el spec, lista `specs/` y pide el nombre;
   - si el estado no significa "Aprobado", muestra su mensaje de error estándar y **para: no lances ningún agente**;
   - avisa de los cambios sin guardar y espera la respuesta;
   - crea o reanuda la rama `spec-NN-slug`, muestra el resumen y espera la confirmación;
   - implementa paso a paso, con el commit `spec-NN-step-MM` si `AutoCommitSteps` es `true` y **la pausa tras cada paso** para que la persona revise el diff.
2. Al terminar el último paso, cierra el spec como pide `CLAUDE.md`: verifica los criterios de aceptación uno a uno, márcalos, cambia el estado a `Implementado` y haz el commit `docs: spec NN implementado` (terminado con la línea de atribución de la sesión).
3. Cumple también `CLAUDE.md` y `.claude/rules/` (Node con `source ~/.nvm/nvm.sh && nvm use >/dev/null &&`, `npx tsc --noEmit`, Edit / Write para editar, `USUARIO-TEST` en las pruebas).

### Fase 2: puerta antes de los agentes

Solo pasas a la fase 3 si:

- están hechos todos los pasos del plan y existe el commit `docs: spec NN implementado` en la rama;
- `git status --short` no tiene cambios fuera de los archivos sin seguimiento que ya había al empezar (los agentes paran su fase de implementación si el árbol está sucio).

Si la persona paró a mitad, un paso falló o los criterios no se cumplen, **no lances los agentes**. Di que no se lanzaron y que al volver a ejecutar `/spec-impl-game NN` se reanuda la rama y se lanzarán al terminar.

### Fase 3: deducir el juego

1. Saca el id del juego del spec: del nombre del archivo (`NN-juego-<id>.md`) o de su cabecera (`**Juego:**`, el id que usa `ARCADE_GAMES`).
2. Comprueba con `grep -A12 "ARCADE_GAMES:" lib/arcade/index.ts` que ese id está ahora en `ARCADE_GAMES`.
3. Si no es un spec de juego o el id no está en `ARCADE_GAMES`, el alcance de los dos agentes es **todo** (sin argumento) y se lo dices a la persona.

### Fase 4: agente 1, `skin-designer-3d`

Lee `.claude/skills/skin-3d/SKILL.md` y sigue sus instrucciones **1 a 5** con el id de la fase 3 como argumento:

- lanza **un** agente `skin-designer-3d` con el encargo de ese skill. En "Rama actual" pon `spec-NN-slug` y añade "(recién implementada con /spec-impl-game, sin mergear)";
- lánzalo en primer plano y **espera a que termine**. No lances nada más mientras tanto;
- haz las comprobaciones de su paso 3 y muestra el resumen de su paso 4.

Si el agente falla o no termina su ciclo, díselo a la persona y pregúntale con `AskUserQuestion` si seguir con la revisión mobile («Seguir con mobile (Recomendado)» / «Parar aquí»).

### Fase 5: agente 2, `mobile-porter`

Solo cuando haya terminado la fase 4. Lee `.claude/skills/mobile-port/SKILL.md` y sigue sus instrucciones **1 a 8** con el mismo id como argumento:

- vuelve a comprobar `next dev` (`curl` a `localhost:3000`) y `adb devices`, porque el agente de 3D pudo cambiarlos;
- hazle a la persona las preguntas 3a y 3b, muéstrale el resumen 3c y pide la confirmación. Si elige «Cancelar», para aquí y dilo en el resumen final;
- lanza **un** agente `mobile-porter` con el encargo de su paso 4 y espera a que termine;
- haz las comprobaciones de su paso 5, el resumen de su paso 6 y, **siempre**, la pregunta de su paso 7 (revisar en emuladores).

### Fase 6: resumen final

En español, breve:

1. **Spec:** archivo, rama `spec-NN-slug` y commits (hash y mensaje).
2. **Skin 3D:** estado del juego en `specs/skin-3d/auditoria.md`, carpetas creadas o completadas y ramas o commits que hiciera el agente.
3. **Mobile:** hallazgos, carpetas de `specs/mobile/`, vídeos de evidencia (ruta absoluta) y ramas o commits del agente.
4. **Qué hacer ahora:** revisar la rama `spec-NN-slug` (sale de `qa`) y abrir su PR **contra `qa`** (`gh pr create --base qa`, spec 27), que solo se mergea con los checks obligatorios `SonarCloud` y `e2e` en verde; a `main` solo se llega después con el PR `qa → main` (`SonarCloud`, `e2e` y `Origen qa`). Si `SonarCloud` falla (spec 24; si falla por un falso positivo, se marca en Sonar con `/scan-sonarqube` y se vuelve a lanzar el job, sin saltarse la protección); abrir `specs/skin-3d/<id>/propuesta.md` y `specs/mobile/<slug>/propuesta.md` y aprobar a mano lo que quiera; después basta con `/skin-3d <id>` o `/mobile-port <id>`.

## Límites

- Nunca cambias un estado a `Aprobado`: lo hace la persona.
- Nunca lanzas los dos agentes a la vez: primero `skin-designer-3d`, y `mobile-porter` solo cuando el primero ha terminado.
- No haces `git push`, no abres PR y no mergeas.
- Si algo del spec es ambiguo o se pide algo fuera de su alcance, actúas como `/spec-impl`: paras, das opciones y lo dejas para otro spec.
