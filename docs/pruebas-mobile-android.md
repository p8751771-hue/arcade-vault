# Pruebas mobile con emuladores de Android Studio

Guía para abrir Arcade Vault (`next dev`) en emuladores Android de distintos tamaños y revisar el diseño responsive y los controles táctiles.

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

## Qué revisar en cada tamaño

- **Header**: el logo y el botón caben sin desbordar en móvil (hueco de 12 px en móvil, cambio a 840 px).
- **Landing y "Acerca de"**: los breakpoints de su referencia (`references/home-about/`) se aplican sin cortes ni scroll horizontal.
- **Catálogo y fichas de juego** (`/juegos`, `/juegos/:id`): grids y rankings por modalidad legibles en 360 px.
- **Pantalla de juego** (`/juegos/:id/jugar`): bajo 760 px aparece la botonera táctil. Aún no está conectada a ningún juego (spec 07), así que por ahora solo se revisa el diseño: botones de al menos 56 px de alto, sin desbordes y ocultos con el modal abierto.
- **Pantalla completa**: el botón "PANTALLA COMPLETA" y "VENTANA" funcionan con el dedo, en vertical y en horizontal.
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

## Comandos útiles

| Comando                                                    | Para qué                              |
| ---------------------------------------------------------- | ------------------------------------- |
| `adb devices`                                              | Listar emuladores y dispositivos      |
| `adb reverse --list`                                       | Ver los puentes activos               |
| `adb reverse --remove tcp:3000`                            | Quitar un puente                      |
| `adb reverse --remove-all`                                 | Quitarlos todos                       |
| `adb shell wm size`                                        | Resolución física del emulador        |
| `adb shell wm density`                                     | Densidad (para calcular el ancho CSS) |
| `adb -s emulator-5554 exec-out screencap -p > captura.png` | Captura de pantalla del emulador      |
