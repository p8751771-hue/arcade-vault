---
name: mobile-port
description: Un solo comando para la versión mobile de Arcade Vault. Lanza el agente mobile-porter, que audita todas las páginas y los juegos en móvil y tablet (Playwright con puntero táctil y el Chrome del emulador Android; si no hay uno arrancado, el agente lo arranca con la NVIDIA) siguiendo el spec 20 y docs/pruebas-mobile-android.md, promueve a specs/NN-mobile-*.md los arreglos que la persona aprobó, los implementa y propone los que falten en specs/mobile/<slug>/. Al final pregunta si se quiere revisar en emuladores. Nunca aprueba specs, nunca hace push ni merge.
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

AVD disponibles: !`ls ~/.android/avd/ 2>/dev/null | grep '\.ini$' | sed 's/\.ini$//' || echo "ninguno"`

Carpetas de propuesta: !`ls specs/mobile/ 2>/dev/null || echo "ninguna"`

Specs aprobados en carpetas: !`grep -lE "Estado:\*\* *(Aprobado|Approved)" specs/mobile/*/spec*.md 2>/dev/null || echo "ninguno"`

Specs promovidos: !`ls specs/ | grep mobile || echo "ninguno"`

Argumento: `$ARGUMENTS`

## Cómo se ordena

Igual que `/skin-3d`: la auditoría vive en `specs/mobile/auditoria.md` y cada arreglo propuesto en su carpeta `specs/mobile/<slug>/` (`propuesta.md`, `spec.md`, `assets/` con los vídeos de las pruebas e2e, nunca imágenes). Solo cuando la persona cambia a mano `**Estado:**` a `Aprobado` en un `spec.md`, el siguiente `/mobile-port` lo promueve a `specs/NN-mobile-<slug>.md` y lo implementa.

## Instrucciones

1. Si `$ARGUMENTS` trae algo, comprueba que es un id de `ARCADE_GAMES` (arriba) o una ruta que empieza por `/`. Si no, dilo, muestra los ids válidos y para.
2. Si `next dev` no responde `200`, avisa a la persona de que el agente lo arrancará con `npm run dev` (en segundo plano, con el Node de `.nvmrc`) y al terminar lo cerrará y borrará su caché (`.next/dev`); sigue igualmente. Si no hay emulador en estado `device`, avisa de que el agente arrancará uno con las opciones que elijas en el paso 3 y al terminar vaciará su caché y lo cerrará. Lo que ya estuviera abierto antes no lo cierra.
3. **Antes de lanzar el agente**, pregunta a la persona en **dos** llamadas a `AskUserQuestion` (3a y 3b) y muéstrale el resumen para que lo confirme (3c). El agente es un subagente y no puede preguntar: hace solo lo que traiga el encargo.

   **3a. Primero, qué modalidad se prueba.** Pregunta sola: «¿Qué tipo de juego quiere que pruebe el agente?». Si el alcance es un juego sin `ARCADE_SKINS_3D`, o una ruta que no es de juego, no la preguntes: es `2D`. Opciones:
   - «2D»: gamepad, cabina y fin de partida en la vista 2D;
   - «3D»: VISTA 3D, MENÚ 3D, radial y fin de partida en 3D (solo juegos con `ARCADE_SKINS_3D`);
   - «2D y 3D»: las dos, que tarda más.

   **3b. Después, las opciones de `docs/pruebas-mobile-android.md`, con la recomendación según la modalidad.** Marca «(Recomendado)» en la opción que diga esta tabla y explica el motivo en la descripción. Cada pregunta dice de qué paso de la guía sale.

   | Pregunta | 2D | 3D o «2D y 3D» |
   |---|---|---|
   | **GPU** (paso 7) | NVIDIA, opción A: la más fluida | NVIDIA, opción A, avisando de que el 3D con ella está por confirmar en este equipo. Si la escena sale vacía, el agente lo anota y no cambia de GPU; en ese caso, la próxima vez, opción B |
   | **Ajustes de fluidez** (paso 8), recomendados | «Bajar resolución» y «Prioridad al escritorio» | «Bajar resolución», «Prioridad al escritorio» y «Menos RAM» |
   | **Ajustes de fluidez** desaconsejados | «Quitar animaciones»: quita la vibración del gamepad | «Quitar animaciones»: fuerza la cámara GENERAL y no deja revisar TERCERA ni PRIMERA |

   Preguntas de 3b:
   - **GPU** (paso 7), solo si no hay emulador en estado `device`. Opciones:
     - «NVIDIA, opción A»;
     - «SwiftShader, opción B»: el 3D siempre se ve, pero carga mucho el procesador;
     - «Sin emulador»: solo Playwright, y M7 queda pendiente.
   - **Dispositivo** (paso 1), solo si no hay emulador en estado `device`. Las opciones son los AVD de «AVD disponibles», sin los de televisión, hasta 4, con el de móvil mediano primero y recomendado. Si solo queda uno, no lo preguntes: usa ese y díselo a la persona.
   - **Enlace de puertos** (paso 3). Opciones:
     - «Sí, `adb reverse tcp:3000 tcp:3000` (Recomendado)»: hace que el Chrome del emulador abra `localhost:3000` del ordenador;
     - «No»: sin enlace no hay prueba en emulador.
   - **Ajustes de fluidez** (paso 8), `multiSelect`. Pon `(Recomendado)` en las de la tabla y `(no recomendado: <motivo>)` en la desaconsejada. Si no marca ninguno, no se aplica ninguno. Opciones:
     - «Bajar resolución»: `wm size 720x1600` y `wm density 280`; el agente lo deshace al terminar;
     - «Quitar animaciones»: escalas de animación a 0; se deshace al terminar;
     - «Prioridad al escritorio»: `renice +10` al emulador;
     - «Menos RAM»: `-memory 1536`, solo si lo arranca el agente.

   Si la persona elige «Sin emulador», las demás respuestas se ignoran.

   Avísale de que, con emulador, **verá en su ventana todo lo que haga el agente**:
   - la ventana del emulador queda abierta, nunca sin ventana;
   - los toques se marcan con un círculo (`show_touches`);
   - cada acción va con una pausa para que se pueda seguir.

   **3c. Resumen antes de iniciar.** Con las respuestas, muestra a la persona un resumen y **no lances el agente todavía**. El resumen tiene cuatro partes:

   1. **Configuración:** una tabla con alcance, modalidad, `next dev` (ya en marcha o «lo arranca el agente»), emulador (ya abierto o GPU y AVD), enlace de puertos, ajustes de fluidez y modo visible.
   2. **Comandos que ejecutará el agente,** en orden y ya rellenados con lo elegido, en un bloque `bash`. Sácalos de `.claude/agents/mobile-porter.md` (preparación de la fase 1 y M7) y de `docs/pruebas-mobile-android.md`. Pon solo los que tocan según la selección:
      - arrancar `next dev`, si no responde;
      - comprobar la NVIDIA y PRIME, si se eligió la opción A;
      - el comando exacto del emulador, con `-verbose -logcat '*:E'`, `-memory 1536` si se eligió y la redirección a `.mcp-evidencias/emulador.log`;
      - la espera de arranque;
      - `adb reverse tcp:3000 tcp:3000` y `adb reverse --list`, si se autorizó;
      - los ajustes de fluidez elegidos;
      - `show_touches 1`;
      - y los comandos con los que, al terminar, deshace los ajustes y `show_touches` y deja el entorno limpio. Si los arrancó el agente:
        - borrar `/sdcard/av-*.mp4`;
        - `pm trim-caches`;
        - `adb reverse --remove`;
        - `emu kill`;
        - `lsof -ti tcp:3000 -sTCP:LISTEN | xargs -r kill` (por el puerto: un `pkill -f` con el texto «next dev» también mata cualquier comando propio que lo contenga);
        - `rm -rf .next/dev`;
        - borrar `video-tmp/`.
   3. **Qué verás en el emulador:** la ventana abierta, los círculos de los toques, las pausas de 1,5 s y el recorrido de la modalidad elegida.
   4. **Comandos para ver la consola y los registros del emulador** desde otra terminal (pasos 5 y 6 de la guía). Si ya hay un emulador, rellena `<serie>`; si no, usa `emulator-5554` y avisa de que es la serie habitual:
      - `tail -f <ruta del proyecto>/.mcp-evidencias/emulador.log`: la consola del emulador que arranque el agente (`-verbose` y errores de Android);
      - `adb -s <serie> logcat '*:E'`: los errores de Android en directo;
      - `adb -s <serie> logcat -s chromium`: los mensajes del Chrome del emulador;
      - `chrome://inspect/#devices` en el Chrome del ordenador, luego «inspect»: la consola de la página (errores, red).

   Después, pregunta con `AskUserQuestion` «¿Inicio la prueba con esta configuración?». Opciones:
   - «Iniciar (Recomendado)»: sigue al paso 4;
   - «Cambiar opciones»: vuelve a 3a;
   - «Cancelar»: para sin lanzar el agente.

   Pasa las respuestas al encargo con el formato del paso 4. Si ya había un emulador arrancado, pon `GPU: el ya arrancado` y `AVD: el ya arrancado`.
4. Lanza **un** agente `mobile-porter` con este encargo, rellenando los datos del contexto, y espera a que termine:

   > Ejecuta tu ciclo completo (fases 1–5). Fecha: <fecha>. Ruta del proyecto: <ruta>. Rama actual: <rama>. Cambios sin guardar: <lista o "ninguno">. next dev: <código o "no responde">. Emuladores: <series en estado device o "ninguno">. Modalidad a probar: <2D | 3D | 2D y 3D>. Opciones de prueba elegidas por la persona: GPU: <NVIDIA opción A | SwiftShader opción B | sin emulador | el ya arrancado>; AVD: <nombre | el ya arrancado | ninguno>; adb reverse: <autorizado | no autorizado>; ajustes de fluidez: <lista o "ninguno">; modo visible: sí (la persona mira la ventana del emulador). Alcance: <"todo el sitio" | "solo la ruta `<ruta>`" | "solo el juego `<id>` (ficha y pantalla de juego)">.

5. Cuando termine, comprueba:
   - `ls -R specs/mobile/`: existe `auditoria.md` y cada carpeta nueva tiene `propuesta.md`, `spec.md` y al menos un vídeo (`.webm` o `.mp4`) en `assets/`;
   - las carpetas nuevas no tienen imágenes como evidencia: `find specs/mobile/<carpetas nuevas> -iname '*.png' -o -iname '*.jpg'` sale vacío;
   - `grep -rniE "00f5ff|ff006e|f5ff00|00ff88|39ff88|e6e9ff|8a8fb5|0a0a0f|ffcf3a|ffd24a|ff5f56" specs/mobile/` sale vacío;
   - abre un vídeo de cada carpeta nueva en Chrome headless (`playwright-core` del caché de npx con `/usr/bin/google-chrome`), comprueba que `duration > 0`, llega al segundo que cita `propuesta.md` reproduciendo el vídeo (`play()` a ×4 hasta ese `currentTime`; asignar `currentTime` da fotogramas en blanco en los `.webm` de Playwright, que no tienen índice), dibuja ese fotograma en un `<canvas>`, guárdalo en el scratchpad y míralo con `Read` (no hay `ffmpeg`).
6. Resume para la persona, en español:
   - la tabla de estado por página / juego y los hallazgos con su gravedad;
   - qué se promovió, qué se implementó (rama y commits) y qué carpetas se crearon;
   - decisiones discutibles y preguntas abiertas;
   - los vídeos de evidencia, con su ruta absoluta y el segundo de cada hallazgo, para que la persona los abra;
   - las acciones que hizo el agente en el emulador, en orden, y los comandos de «Ver la consola del emulador» con la serie real;
   - qué tiene que hacer ahora (abrir `specs/mobile/<slug>/propuesta.md` y aprobar a mano, revisar una rama, abrir un PR) y que después basta con volver a ejecutar `/mobile-port`.
7. **Siempre**, al final, pregunta con `AskUserQuestion` si quiere revisar la versión mobile a mano en emuladores (obligatorio por `CLAUDE.md` y `README.md`). Si dice que sí, guíale con `docs/pruebas-mobile-android.md`: elegir la GPU (paso 7: por defecto opción A NVIDIA, la que mejor funcionó; B SwiftShader solo si con la NVIDIA el 3D no se ve), arrancar el emulador y `next dev` de nuevo (el agente cierra los que arrancó él), `adb reverse tcp:3000 tcp:3000`, abrir `http://localhost:3000` y la lista "Qué revisar en cada tamaño", empezando por las rutas y tamaños de los hallazgos.
8. No cambies tú el estado de ningún spec, no hagas push y no abras PR.
