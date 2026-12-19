// Spec 33: Chrome real del emulador Android, manejado con el API `_android` de
// Playwright (experimental). Corre en el runner, no en el contenedor `e2e`,
// porque necesita el `adb` del anfitrión. La app llega por `adb reverse`.
import {
  _android as android,
  type AndroidDevice,
  type BrowserContext,
} from "playwright";

export const BASE = process.env.BASE_URL ?? "http://localhost:3000";
export const PERFIL = process.env.ANDROID_PERFIL ?? "medium_phone";
export const ORIENTACION = process.env.ANDROID_ORIENTACION ?? "vertical";
export const CARPETA = "e2e/resultados/android";

export interface Movil {
  dispositivo: AndroidDevice;
  contexto: BrowserContext;
}

/** El primer emulador de `adb devices`, con Chrome recién abierto. */
export async function conectar(): Promise<Movil> {
  const [dispositivo] = await android.devices();
  if (!dispositivo) throw new Error("No hay ningún emulador en `adb devices`.");
  await dispositivo.shell("am force-stop com.android.chrome");
  // El multitáctil virtual del emulador se anuncia como TOUCHSCREEN | STYLUS y
  // Chrome lo toma por puntero fino (`pointer: fine`): sin gamepad (spec 20).
  // `hasTouch` activa la emulación táctil de Chrome, como el dedo de un móvil.
  const contexto = await dispositivo.launchBrowser({ hasTouch: true });
  return { dispositivo, contexto };
}

/** Ancho visible y ancho del documento: si el segundo es mayor, hay scroll horizontal. */
export function medirAncho(): { ancho: number; scroll: number } {
  return {
    ancho: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
  };
}
