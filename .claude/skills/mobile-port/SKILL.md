---
name: mobile-port
description: Un solo comando para la versión mobile de Arcade Vault. Lanza el agente mobile-porter, que audita todas las páginas y los juegos en móvil y tablet (Playwright con puntero táctil y, si hay uno arrancado, el Chrome del emulador Android) siguiendo el spec 20 y docs/pruebas-mobile-android.md, promueve a specs/NN-mobile-*.md los arreglos que la persona aprobó, los implementa y propone los que falten en specs/mobile/<slug>/. Al final pregunta si se quiere revisar en emuladores. Nunca aprueba specs, nunca hace push ni merge.
disable-model-invocation: true
argument-hint: "[ruta o id de juego]"
allowed-tools: Agent, Read, AskUserQuestion, Bash(date:*), Bash(pwd), Bash(git status:*), Bash(git branch:*), Bash(ls:*), Bash(grep:*), Bash(curl:*), Bash(adb devices:*)
---

# /mobile-port: auditar, promover, implementar y proponer la versión mobile en un solo paso

## Contexto de la sesión

Fecha de hoy: !`date +%F`

Ruta del proyecto: !`pwd`

Rama actual: !`git branch --show-current`

Cambios sin guardar: !`git status --short`

Juegos jugables: !`grep -A8 "ARCADE_GAMES:" lib/arcade/index.ts`

next dev en marcha: !`curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ || echo "no responde"`

Emuladores: !`adb devices 2>/dev/null || echo "adb no está en el PATH"`

Carpetas de propuesta: !`ls specs/mobile/ 2>/dev/null || echo "ninguna"`

Specs aprobados en carpetas: !`grep -lE "Estado:\*\* *(Aprobado|Approved)" specs/mobile/*/spec*.md 2>/dev/null || echo "ninguno"`

Specs promovidos: !`ls specs/ | grep mobile || echo "ninguno"`

Argumento: `$ARGUMENTS`

## Cómo se ordena

Igual que `/skin-3d`: la auditoría vive en `specs/mobile/auditoria.md` y cada arreglo propuesto en su carpeta `specs/mobile/<slug>/` (`propuesta.md`, `spec.md`, `assets/` con capturas). Solo cuando la persona cambia a mano `**Estado:**` a `Aprobado` en un `spec.md`, el siguiente `/mobile-port` lo promueve a `specs/NN-mobile-<slug>.md` y lo implementa.

## Instrucciones

1. Si `$ARGUMENTS` trae algo, comprueba que es un id de `ARCADE_GAMES` (arriba) o una ruta que empieza por `/`. Si no, dilo, muestra los ids válidos y para.
2. Si `next dev` no responde `200`, avisa a la persona de que la auditoría será solo de código y sugiérele arrancarlo (`source ~/.nvm/nvm.sh && nvm use && npm run dev`) antes de volver a lanzar el comando; sigue igualmente.
3. Lanza **un** agente `mobile-porter` con este encargo, rellenando los datos del contexto, y espera a que termine:

   > Ejecuta tu ciclo completo (fases 1–5). Fecha: <fecha>. Ruta del proyecto: <ruta>. Rama actual: <rama>. Cambios sin guardar: <lista o "ninguno">. next dev: <código o "no responde">. Emuladores: <series en estado device o "ninguno">. Alcance: <"todo el sitio" | "solo la ruta `<ruta>`" | "solo el juego `<id>` (ficha y pantalla de juego)">.

4. Cuando termine, comprueba:
   - `ls -R specs/mobile/`: existe `auditoria.md` y cada carpeta nueva tiene `propuesta.md`, `spec.md` y al menos una captura;
   - `grep -rniE "00f5ff|ff006e|f5ff00|00ff88|39ff88|e6e9ff|8a8fb5|0a0a0f|ffcf3a|ffd24a|ff5f56" specs/mobile/` sale vacío;
   - mira con `Read` una captura de cada carpeta nueva.
5. Resume para la persona, en español:
   - la tabla de estado por página / juego y los hallazgos con su gravedad;
   - qué se promovió, qué se implementó (rama y commits) y qué carpetas se crearon;
   - decisiones discutibles y preguntas abiertas;
   - qué tiene que hacer ahora (abrir `specs/mobile/<slug>/propuesta.md` y aprobar a mano, revisar una rama, abrir un PR) y que después basta con volver a ejecutar `/mobile-port`.
6. **Siempre**, al final, pregunta con `AskUserQuestion` si quiere revisar la versión mobile a mano en emuladores (obligatorio por `CLAUDE.md` y `README.md`). Si dice que sí, guíale con `docs/pruebas-mobile-android.md`: elegir la GPU (paso 7, opción A NVIDIA o B SwiftShader si hay que ver el 3D), `adb reverse tcp:3000 tcp:3000`, abrir `http://localhost:3000` y la lista "Qué revisar en cada tamaño", empezando por las rutas y tamaños de los hallazgos.
7. No cambies tú el estado de ningún spec, no hagas push y no abras PR.
