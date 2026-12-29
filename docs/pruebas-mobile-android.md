# Pruebas mobile con emuladores de Android Studio

Guía para abrir Arcade Vault (`next dev`) en emuladores Android de distintos tamaños y revisar el diseño responsive y los controles táctiles.

> Antes de la revisión a mano puedes lanzar `/mobile-port`: el agente `mobile-porter` recorre esta guía y el spec 20 de forma automática (Playwright con puntero táctil y, si hay un emulador arrancado, capturas con `adb`) y deja los hallazgos en `specs/mobile/auditoria.md`.

## Requisitos

- **Android Studio** con el Android SDK (incluye `platform-tools`, que trae `adb`).
- El proyecto arrancado en tu máquina con `npm run dev` (puerto 3000). Node está fijado en `.nvmrc`: con nvm, `nvm use` antes de arrancar.
- `adb` en el `PATH`. En Linux suele estar en `~/Android/Sdk/platform-tools`; en macOS en `~/Library/Android/sdk/platform-tools`; en Windows en `%LOCALAPPDATA%\Android\Sdk\platform-tools`.

  ```bash
  # Linux / macOS (añádelo a tu ~/.bashrc o ~/.zshrc)
  export PATH="$PATH:$HOME/Android/Sdk/platform-tools"
  adb version
  ```

## 1. Crear emuladores de varios tamaños

En Android Studio: **Tools → Device Manager → Create Virtual Device** (o el botón **+**). Elige un perfil de hardware, una imagen del sistema **con Google Play o Google APIs** (traen Chrome) y termina el asistente.

Crea al menos un emulador por cada franja de breakpoints del proyecto:

| Perfil sugerido                 | Ancho CSS aprox. (vertical)           | Qué cubre                                                       |
| ------------------------------- | ------------------------------------- | --------------------------------------------------------------- |
| Small Phone                     | ~360 px                               | Móvil pequeño, `max-[521px]`                                    |
| Medium Phone / Pixel 9          | ~412 px                               | Móvil normal; el header está ajustado para caber en 390 px      |
| Pixel Fold / Foldable (abierto) | ~670–840 px                           | Franja `760 px` (pantallas de la spec 01) y `840 px` (header)   |
| Medium Tablet / Pixel Tablet    | ~800 px vertical, ~1280 px horizontal | Tablet; `max-[901px]`, `max-[981px]` y escritorio en horizontal |

Gira cada emulador a horizontal (botones de rotación de la barra lateral o `Ctrl + ←/→`, `Cmd + ←/→` en macOS): así cubres más anchos con el mismo dispositivo.

> El ancho CSS es la resolución física dividida por la densidad (`devicePixelRatio`). Para ver el valor real, abre la consola remota (paso 5) y ejecuta `window.innerWidth`.

## 2. Arrancar el emulador y comprobar que adb lo ve

Pulsa ▶ en el Device Manager y, cuando haya arrancado:

```bash
adb devices
# List of devices attached
# emulator-5554   device
```

Si sale `offline` o no aparece, espera a que termine de arrancar o ejecuta `adb kill-server && adb start-server`.

## 3. Conectar el puerto 3000 con `adb reverse`

El emulador es como un móvil aparte con su propia red: para él, `localhost` es **el propio emulador**, no tu ordenador. `adb reverse` crea un puente para que el puerto 3000 del emulador lleve al puerto 3000 de tu máquina:

```bash
adb -s emulator-5554 reverse tcp:3000 tcp:3000
adb -s emulator-5554 reverse --list   # comprobar: tcp:3000 tcp:3000
```

```
Chrome del emulador → localhost:3000 (emulador)
                         │  adb reverse
                         ▼
                      localhost:3000 (tu PC) → next dev
```

- `-s emulator-5554` elige el dispositivo (necesario si hay más de uno abierto; con uno solo se puede omitir).
- El primer `tcp:3000` es el puerto en el emulador; el segundo, el de tu máquina.
- **Con varios emuladores** repite el comando para cada uno (`emulator-5556`, `emulator-5558`, …).
- El puente se pierde al reiniciar el emulador o adb: vuelve a ejecutarlo.

Antes de culpar al emulador, comprueba que el servidor responde en tu máquina:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/   # 200
```

## 4. Abrir la app

En el Chrome del emulador abre **`http://localhost:3000`**.

Se usa `localhost` a propósito: en desarrollo, Next.js 16 bloquea las peticiones de otros orígenes a sus recursos de desarrollo (recarga en caliente, etc.) y solo permite `localhost` sin configurar nada (ver `allowedDevOrigins` en `node_modules/next/dist/docs/`).

## 5. Inspeccionar desde el ordenador

Con el emulador abierto, en el Chrome de tu ordenador ve a **`chrome://inspect/#devices`** y pulsa **inspect** bajo la pestaña de Arcade Vault. Tendrás DevTools completo (consola, elementos, red) de la página que corre en el emulador.

Es la única forma de ver los **errores de la página** (`console.error`, excepciones, peticiones fallidas): el emulador no los envía a la terminal.

## 6. Errores del emulador y de Android

Para ver en la terminal lo que hace el emulador y los errores de Android (cierres de Chrome, fallos de la GPU), arráncalo desde la terminal con `-verbose` y `-logcat`:

```bash
~/Android/Sdk/emulator/emulator -avd Medium_Phone_API_37.0 -verbose -logcat '*:E'
```

Los parámetros se explican en las tablas del paso 7. Con el emulador ya abierto, los mismos errores salen en otra terminal con `adb logcat '*:E'`.

## 7. Elegir la GPU del emulador

El emulador puede dibujar con tres GPU distintas, y no todas sirven igual. Lo aprendimos revisando el gamepad táctil (spec 20) en un portátil con **AMD Radeon integrada + NVIDIA GeForce RTX 2060**, 16 hilos y 14 GB de RAM:

| GPU                                            | 2D (gamepad, diseño) | Vista 3D (WebGL)                                            | Fluidez                                                       |
| ---------------------------------------------- | -------------------- | ----------------------------------------------------------- | ------------------------------------------------------------- |
| Por defecto (`auto`, en Linux la Radeon)       | Bien                 | **No se ve**: pantalla vacía o blanca con una carita triste | Buena                                                         |
| **Opción A: NVIDIA RTX** (`-gpu host` + PRIME) | Bien                 | Pendiente de confirmar en este equipo                       | **La mejor**: ~340 % de CPU, carga del sistema ~4             |
| **Opción B: SwiftShader** (por software)       | Bien                 | **Se ve**                                                   | Mala: ~1000 % de CPU, carga ~19, aviso «Emulator no responde» |

Con la Radeon el emulador **crea el contexto WebGL y dibuja, pero no muestra nada**: no hay errores en la consola y el botón `VISTA 3D` queda pulsado, así que la cabina no puede detectarlo ni volver a 2D. Es un problema del emulador, no de la app: un canvas WebGL mínimo tampoco se ve, y en un móvil real se ve bien.

El ajuste **Extended Controls → Settings → Advanced → Graphics Acceleration** no siempre se aplica: elige la GPU con los comandos de abajo, desde la terminal.

### Opción A: NVIDIA RTX (recomendada si el equipo tiene una)

En portátiles con dos GPU, Linux usa la integrada salvo que se pida la NVIDIA con **PRIME offload**. Primero comprueba que está y que PRIME funciona:

```bash
nvidia-smi --query-gpu=name,driver_version --format=csv
__NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia glxinfo -B | grep "renderer string"
# OpenGL renderer string: NVIDIA GeForce RTX 2060/PCIe/SSE2  → PRIME funciona
```

Comando completo, para copiar y pegar:

```bash
__NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia __VK_LAYER_NV_optimus=NVIDIA_only ~/Android/Sdk/emulator/emulator -avd Medium_Phone_API_37.0 -gpu host -no-snapshot-load -no-snapshot-save -no-boot-anim
```

| Parámetro                           | Qué hace                                                                                                                                                      | ¿Obligatorio?                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `__NV_PRIME_RENDER_OFFLOAD=1`       | Pide a Linux que este programa dibuje con la NVIDIA en lugar de la integrada.                                                                                 | Sí                                 |
| `__GLX_VENDOR_LIBRARY_NAME=nvidia`  | Usa el OpenGL de NVIDIA.                                                                                                                                      | Sí                                 |
| `__VK_LAYER_NV_optimus=NVIDIA_only` | Usa solo la NVIDIA también en Vulkan (el emulador usa los dos).                                                                                               | Sí                                 |
| `~/Android/Sdk/emulator/emulator`   | El programa del emulador que trae el SDK (en macOS `~/Library/Android/sdk/emulator/emulator`, en Windows `%LOCALAPPDATA%\Android\Sdk\emulator\emulator.exe`). | Sí                                 |
| `-avd Medium_Phone_API_37.0`        | Qué dispositivo virtual arrancar. El nombre sale de `emulator -list-avds`.                                                                                    | Sí                                 |
| `-gpu host`                         | Dibuja con la GPU del ordenador (la que eligen las tres variables de arriba).                                                                                 | Sí                                 |
| `-no-snapshot-load`                 | Arranque en frío: no carga el estado guardado (Quick Boot), que se creó con otra GPU.                                                                         | La primera vez tras cambiar de GPU |
| `-no-snapshot-save`                 | No guarda el estado al cerrar: cierra antes y no escribe varios GB a disco.                                                                                   | No                                 |
| `-no-boot-anim`                     | Quita la animación de arranque de Android.                                                                                                                    | No                                 |

Para comprobar que la usa: `nvidia-smi` debe listar `qemu-system-x86_64` entre sus procesos.

### Opción B: SwiftShader (sin tarjeta dedicada, o si con la NVIDIA el 3D no se ve)

SwiftShader dibuja con el procesador. Es la opción segura para ver el 3D, pero carga mucho el equipo: úsala solo para revisar el 3D y haz el 2D con la GPU por defecto o la opción A.

Comando completo, para copiar y pegar:

```bash
~/Android/Sdk/emulator/emulator -avd Medium_Phone_API_37.0 -gpu swiftshader_indirect -cores 4 -no-snapshot-load -no-snapshot-save -no-boot-anim -logcat '*:E'
```

| Parámetro                   | Qué hace                                                                                                                                                                                                                                               | ¿Obligatorio?                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| `-gpu swiftshader_indirect` | Dibuja con el procesador (SwiftShader). Es lo que hace que el 3D se vea sin GPU que funcione.                                                                                                                                                          | Sí                                 |
| `-cores 4`                  | Núcleos para el Android (por defecto 8). Deja procesador libre para SwiftShader y el escritorio.                                                                                                                                                       | No, pero ayuda                     |
| `-no-snapshot-load`         | Arranque en frío, sin el estado guardado con otra GPU.                                                                                                                                                                                                 | La primera vez tras cambiar de GPU |
| `-no-snapshot-save`         | No guarda el estado al cerrar.                                                                                                                                                                                                                         | No                                 |
| `-no-boot-anim`             | Quita la animación de arranque, que con SwiftShader es lenta.                                                                                                                                                                                          | No                                 |
| `-logcat '*:E'`             | Muestra en la terminal el registro de Android (logcat). `*` = todas las etiquetas (apps y sistema), `:E` = solo nivel Error o peor. Otros niveles: `W` avisos, `I` información, `D` depuración. Las comillas evitan que la terminal interprete el `*`. | No, solo para diagnosticar         |
| `-verbose`                  | (No incluido.) Muestra el arranque paso a paso. Escribe cientos de líneas por segundo y añade carga: úsalo solo para diagnosticar el arranque.                                                                                                         | No                                 |

### Después de arrancar, con cualquier opción

```bash
adb reverse tcp:3000 tcp:3000   # el puente se pierde al reiniciar el emulador
```

Para comprobar qué GPU usa Chrome, en la consola remota (paso 5):

```js
const gl = document.createElement("canvas").getContext("webgl2");
gl.getParameter(
  gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
);
// "… (NVIDIA GeForce RTX …)" → opción A
// "… (Google SwiftShader)"    → opción B, el 3D se ve
// "… (AMD Radeon …)"          → GPU por defecto, el 3D puede salir vacío
```

Para cerrar el emulador y liberar su memoria: `adb emu kill`.

## 8. Que el emulador vaya fluido

El emulador es una máquina virtual (QEMU, el proceso `qemu-system-x86_64`) y pide mucho: recomienda 16 GB de RAM y llegó a ocupar ~6 GB y casi 11 de 16 hilos con SwiftShader. Lo que funcionó, de más a menos efecto:

| Medida                                | Cómo                                                                                                                                                                                                                                                                                                                                             | Para deshacerlo                                         |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| Usar la NVIDIA (opción A)             | Ver paso 7                                                                                                                                                                                                                                                                                                                                       | —                                                       |
| Liberar RAM                           | Cerrar el navegador ( llegó a 2,5 GB), Android Studio (el emulador arrancado desde la terminal funciona sin él) y VS Code si no se usan                                                                                                                                                                                                          | —                                                       |
| Bajar la resolución del Android       | `adb shell wm size 720x1600` y `adb shell wm density 280`: el ancho CSS sigue en ~411 px, pero se pintan un 56 % menos de píxeles. Se mantiene al reiniciar el emulador                                                                                                                                                                          | `adb shell wm size reset && adb shell wm density reset` |
| Quitar las animaciones de Android     | `adb shell settings put global window_animation_scale 0` (y lo mismo con `transition_animation_scale` y `animator_duration_scale`). **Ojo:** Chrome lo lee como `prefers-reduced-motion: reduce`, así que la app se comporta como con movimiento reducido (sin vibración, el 3D arranca en GENERAL). Para revisar esas funciones, déjalas en `1` | El mismo comando con `1`                                |
| Dar prioridad al escritorio           | `renice +10 -p $(pgrep -f qemu-system-x86_64)`: el emulador usa el procesador que sobre, pero el escritorio y la terminal van primero                                                                                                                                                                                                            | Se pierde al cerrar el emulador                         |
| Menos RAM para el Android             | Añadir `-memory 1536` al comando (por defecto 2048)                                                                                                                                                                                                                                                                                              | Quitar el parámetro                                     |
| Salir de VISTA 3D cuando no se revisa | El 3D se redibuja ~60 veces por segundo                                                                                                                                                                                                                                                                                                          | —                                                       |

Para ver qué consume: `top` o `htop`. En htop cada **hilo** sale como una fila (por eso `next-server` o `claude` aparecen muchas veces con la misma memoria): pulsa `H` para ver un proceso por fila. `free -h` muestra la RAM disponible y el swap; si el swap crece, el equipo se congela.

### Problemas que encontramos y qué hacer

| Lo que pasa                                                                                             | Por qué                                                                                                                               | Qué hacer                                                                    |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Sin vibración, o el 3D siempre empieza en GENERAL                                                       | Las animaciones de Android están a `0` (paso 8) y Chrome activa `prefers-reduced-motion`                                              | Volver a poner las tres escalas de animación a `1` y recargar la página      |
| VISTA 3D: pantalla vacía, o blanca con una carita triste en la esquina                                  | La GPU por defecto (Radeon) no muestra lo que dibuja WebGL                                                                            | Opción A o B del paso 7                                                      |
| Aviso de Ubuntu **«Emulator» no responde**                                                              | GNOME pregunta a cada ventana si sigue viva y espera 5 s; con el procesador saturado (SwiftShader) el emulador tarda más en contestar | Pulsar **Esperar**. Bajar la carga (paso 8) o usar la opción A               |
| La terminal muestra `Terminado (killed)` y el emulador desaparece                                       | Se pulsó **«Forzar la salida»** en ese aviso: GNOME lo mata al momento (`SIGKILL`)                                                    | Volver a arrancarlo y repetir `adb reverse`. Nunca pulsar «Forzar la salida» |
| Los logs con `-verbose` se llenan de `DEBUG` / `VERBOSE` (`CMD_REPAINT`, `ColorBuffer`, `RenderThread`) | Es el detalle normal del dibujo de cada fotograma, no son errores. Los errores llevan `ERROR` o `FATAL`                               | Arrancar sin `-verbose` o filtrar: `… 2>&1 \| grep -E "ERROR\|FATAL"`        |
| `Failed to load snapshot … different renderer/AVD configuration`                                        | Se cambió de GPU o de núcleos y el estado guardado ya no sirve                                                                        | Nada: arranca en frío, es lo esperado                                        |
| `Suggested minimum system RAM … 16384 MiB`                                                              | El equipo tiene menos de 16 GB                                                                                                        | Funciona igual; liberar RAM ayuda                                            |
| `adb: device offline` durante el arranque                                                               | Android aún no estaba listo                                                                                                           | Nada; si sigue, `adb kill-server && adb start-server`                        |
| La página no carga en el emulador tras reiniciarlo                                                      | El puente `adb reverse` se pierde al reiniciar                                                                                        | `adb reverse tcp:3000 tcp:3000`                                              |
| Los errores de la página no salen en la terminal                                                        | El emulador no los envía                                                                                                              | `chrome://inspect` (paso 5)                                                  |

## Qué revisar en cada tamaño

- **Header**: el logo y el botón caben sin desbordar en móvil (hueco de 12 px en móvil, cambio a 840 px).
- **Landing y "Acerca de"**: los breakpoints de su referencia (`references/home-about/`) se aplican sin cortes ni scroll horizontal.
- **Catálogo y fichas de juego** (`/juegos`, `/juegos/:id`): grids y rankings por modalidad legibles en 360 px.
- **Pantalla de juego** (`/juegos/:id/jugar`, spec 20): con puntero táctil, a cualquier ancho, aparece la consola con cruceta y botones A/B/X según el juego (`TOUCH_PADS`). Los cuatro juegos se juegan solo con toques; dos botones a la vez funcionan (en ASTEROIDES, EMPUJE + DISPARA); arrastrar el dedo fuera no suelta la tecla; al pausar no queda ninguna pegada; botones de al menos 48 px y sin desbordes en 360 px; vibración corta en cada toque. Al terminar la partida no se abre el teclado del móvil: el campo "TU NOMBRE" solo se enfoca al tocarlo (spec 22). En BLOQUES, mantener el brazo de abajo de la cruceta hace la bajada rápida (como ↓ en el teclado, sin sumar puntos; spec 21).
- **Pantalla completa**: PANTALLA / VENTANA funcionan con el dedo; al entrar intenta girar a horizontal y el campo no se estira. En horizontal en ventana sale el aviso «TOCA: PANTALLA COMPLETA».
- **Vista 3D** (CULEBRA): VISTA 3D y MENÚ 3D con un toque, sectores del radial tocándolos, MODO LIBRE deshabilitado con «NO TÁCTIL». Si la escena sale vacía, ver el paso 7 (elegir la GPU).
- **Imán**: no debe aparecer en táctil (solo con `(hover: hover) and (pointer: fine)`).
- **Paleta**: texto negro legible, scanlines y banda de refresco sin tapar el contenido (spec 04).
- Sin **scroll horizontal** en ninguna página: en la consola remota, `document.documentElement.scrollWidth > innerWidth` debe dar `false`.

## Alternativas a `adb reverse`

| Opción                            | Cuándo                                                                     | Qué hace falta                                                                                       |
| --------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `adb reverse` + `localhost:3000`  | Emulador en tu propia máquina (**recomendado**)                            | Nada más                                                                                             |
| `http://10.0.2.2:3000`            | Emulador sin adb a mano (`10.0.2.2` es tu máquina vista desde el emulador) | Añadir `10.0.2.2` a `allowedDevOrigins` en `next.config.ts`                                          |
| Túnel (VS Code Dev Tunnels, etc.) | Móvil físico o un dispositivo que no está en tu máquina                    | Túnel público o iniciar sesión, y añadir su dominio (p. ej. `*.devtunnels.ms`) a `allowedDevOrigins` |

Tras cambiar `next.config.ts`, reinicia `next dev`.

## Partidas semanales en GitHub Actions (spec 33)

Todo lo de arriba se hace también solo, sin tu PC, en `.github/workflows/mobile-android.yml`. GitHub lo ejecuta en sus servidores aunque tu PC esté apagado y aunque tú no tengas internet.

**Cuándo corre.** Todos los sábados a las **06:10, hora de Santiago, todo el año**. El `schedule` de Actions solo admite UTC, así que hay dos crons (`10 9 * * 6` y `10 10 * * 6`). El primer job, `hora`, deja seguir solo el que cae a las 06:10 locales, con horario de verano o de invierno. Para lanzarlo a mano: **Actions → mobile-android → Run workflow**, o `gh workflow run mobile-android.yml`.

**Qué hace.** Son 8 jobs en paralelo, uno por emulador: Small Phone, Medium Phone, Pixel Fold y Medium Tablet, cada uno en vertical y en horizontal. Cada job:

1. activa KVM en el runner gratuito (`ubuntu-latest`, el repo es público);
2. levanta `web` con el compose del spec 25;
3. instala y arranca el emulador (Android 14, `google_apis`, x86_64) con el SDK del runner;
4. hace `adb reverse tcp:3000 tcp:3000`;
5. corre un paso por escenario con el proyecto Playwright `android`: páginas, los cinco juegos en 2D y CULEBRA en 3D.

Cada juego se juega hasta «FIN DEL JUEGO» tocando el gamepad, y la puntuación se guarda como `BOT.AND`.

**Dónde ver los resultados.**

- **En vivo:** la página del run en Actions. Cada emulador es un job y cada escenario un paso.
- **Vídeos:** el artefacto `mobile-android-<perfil>-<orientación>` del run, un `.mp4` por escenario, en tramos de 3 min. Son públicos y se guardan 90 días.
- **Puntuaciones:** el issue «Partidas Android (spec 33)», con la etiqueta `mobile-android`. Cada run deja un comentario con una línea «¡logré N puntos!» por partida y el tiempo del run.
- **Ranking:** las filas `BOT.AND` del Salón de la Fama.

**Aislamiento que ya existe.**

- `web` publica solo en `127.0.0.1:3000` (spec 25).
- El runner es una VM efímera, sin conexiones entrantes, que se destruye al terminar.
- `adb reverse` va por el canal de `adb` dentro de esa VM.
- `workflow_dispatch` solo lo pueden lanzar quienes tienen permiso de escritura.
- Los secrets (solo los dos `NEXT_PUBLIC_SUPABASE_*`) no llegan a forks.
- Solo el job `comentar` tiene `issues: write`.

**Rarezas del emulador en CI.**

- **Puntero táctil:** el multitáctil virtual se anuncia como `TOUCHSCREEN | STYLUS`, y Chrome lo toma por puntero fino (`pointer: fine`), así que no mostraría el gamepad. Por eso Playwright abre Chrome con `hasTouch`, como el dedo de un móvil real.
- **3D:** el emulador renderiza por software, así que la vista 3D va lenta. Si cae a «3D NO DISPONIBLE», el paso falla con `infraestructura:`.
- **Pestañas:** Chrome a veces cierra la pestaña al abrirla. El proyecto `android` tiene un reintento.

**Riesgo: 60 días sin actividad.** GitHub desactiva los `schedule` de un repo público cuando pasa 60 días sin actividad. No está comprobado si cuentan los commits horarios de `estado.yml` a la rama `estado`. Si el workflow aparece desactivado, se reactiva en **Actions → mobile-android → Enable workflow**.

## Comandos útiles

| Comando                                                                                                                                                                                                                 | Para qué                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `adb devices`                                                                                                                                                                                                           | Listar emuladores y dispositivos                                       |
| `adb reverse --list`                                                                                                                                                                                                    | Ver los puentes activos                                                |
| `adb reverse --remove tcp:3000`                                                                                                                                                                                         | Quitar un puente                                                       |
| `adb reverse --remove-all`                                                                                                                                                                                              | Quitarlos todos                                                        |
| `adb shell wm size`                                                                                                                                                                                                     | Resolución física del emulador                                         |
| `adb shell wm density`                                                                                                                                                                                                  | Densidad (para calcular el ancho CSS)                                  |
| `adb -s emulator-5554 exec-out screencap -p > captura.png`                                                                                                                                                              | Captura de pantalla del emulador                                       |
| `~/Android/Sdk/emulator/emulator -list-avds`                                                                                                                                                                            | Nombres de los emuladores (`-avd`)                                     |
| `adb logcat '*:E'`                                                                                                                                                                                                      | Errores de Android en la terminal                                      |
| `__NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia __VK_LAYER_NV_optimus=NVIDIA_only ~/Android/Sdk/emulator/emulator -avd Medium_Phone_API_37.0 -gpu host -no-snapshot-load -no-snapshot-save -no-boot-anim` | Arrancar el emulador con la NVIDIA (paso 7, opción A)                  |
| `~/Android/Sdk/emulator/emulator -avd Medium_Phone_API_37.0 -gpu swiftshader_indirect -cores 4 -no-snapshot-load -no-snapshot-save -no-boot-anim -logcat '*:E'`                                                         | Arrancar el emulador con SwiftShader, el 3D visible (paso 7, opción B) |
| `renice +10 -p $(pgrep -f qemu-system-x86_64)`                                                                                                                                                                          | Dar prioridad al escritorio frente al emulador (paso 8)                |
| `nvidia-smi`                                                                                                                                                                                                            | Ver si el emulador usa la NVIDIA                                       |
| `adb emu kill`                                                                                                                                                                                                          | Cerrar el emulador                                                     |
