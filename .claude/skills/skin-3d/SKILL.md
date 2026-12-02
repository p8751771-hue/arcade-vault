---
name: skin-3d
description: Un solo comando para la skin 3D inmersiva de Arcade Vault. Lanza el agente skin-designer-3d, que audita todos los juegos (opción 3D con WebGL/three.js e identidad de marca CRT), promueve a specs/NN-skin-3d-*.md las propuestas que la persona aprobó, implementa lo promovido y crea o completa las carpetas de propuesta en specs/skin-3d/<base|id>/ (como game-jam). Nunca aprueba specs, nunca hace push ni merge.
disable-model-invocation: true
argument-hint: "[id del juego]"
allowed-tools: Agent, Read, Bash(date:*), Bash(pwd), Bash(git status:*), Bash(git branch:*), Bash(ls:*), Bash(grep:*)
---

# /skin-3d: auditar, promover, implementar y proponer la skin 3D en un solo paso

## Contexto de la sesión

Fecha de hoy: !`date +%F`

Ruta del proyecto: !`pwd`

Rama actual: !`git branch --show-current`

Cambios sin guardar: !`git status --short`

Juegos jugables: !`grep -A8 "ARCADE_GAMES:" lib/arcade/index.ts`

Carpetas de propuesta: !`ls specs/skin-3d/ 2>/dev/null || echo "ninguna"`

Specs aprobados en carpetas: !`grep -lE "Estado:\*\* *(Aprobado|Approved)" specs/skin-3d/*/spec*.md 2>/dev/null || echo "ninguno"`

Specs promovidos: !`ls specs/ | grep skin-3d || echo "ninguno"`

Argumento: `$ARGUMENTS`

## Cómo se ordena

Igual que `/game-jam`: cada propuesta vive en su carpeta `specs/skin-3d/<base|id>/` (`propuesta.md`, `spec.md` o `spec-a.md` / `spec-b.md`, `diseno.md`, `assets/propuesta.html` y PNG) y el estado de todos los juegos en `specs/skin-3d/auditoria.md`. Solo cuando la persona cambia a mano `**Estado:**` a `Aprobado` en una variante, el siguiente `/skin-3d` la promueve a `specs/NN-skin-3d-<base|id>.md` y la implementa.

## Instrucciones

1. Si `$ARGUMENTS` trae un id, comprueba que está en `ARCADE_GAMES` (arriba). Si no está, dilo, muestra los ids válidos y para.
2. Lanza **un** agente `skin-designer-3d` con este encargo, rellenando los datos del contexto, y espera a que termine:

   > Ejecuta tu ciclo completo (fases 1–5). Fecha: <fecha>. Ruta del proyecto: <ruta>. Rama actual: <rama>. Cambios sin guardar: <lista o "ninguno">. Alcance: <"todos los juegos de ARCADE_GAMES" | "solo el juego `<id>` (y base si le falta algo)">.

3. Cuando termine, comprueba:
   - `ls -R specs/skin-3d/`: cada carpeta tiene sus archivos y al menos 3 PNG;
   - el `grep` de colores prohibidos sobre `specs/skin-3d/` sale vacío;
   - mira un PNG de cada carpeta nueva con `Read`.
4. Resume para la persona, en español:
   - la tabla de estado por juego;
   - qué se promovió, qué se implementó (rama y commits) y qué carpetas se crearon o completaron;
   - decisiones discutibles y preguntas abiertas;
   - qué tiene que hacer ahora (abrir `specs/skin-3d/<x>/propuesta.md`, aprobar una variante a mano, revisar una rama, abrir un PR) y que después basta con volver a ejecutar `/skin-3d`.
5. No cambies tú el estado de ningún spec, no hagas push y no abras PR.
