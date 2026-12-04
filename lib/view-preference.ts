// Vista y cámara recordadas en este dispositivo (spec 16), para todos los
// juegos. Sin localStorage (modo privado, bloqueado) todo sigue funcionando: la
// vista empieza en 2D y la cámara en la de por defecto.
import { CAMERA_KINDS, type CameraKind } from "@/lib/arcade/3d/types";

export const VIEW_KEY = "av_view";
export const CAMERA_KEY = "av_camera";
export type GameViewMode = "2d" | "3d";

/** "3d" solo si está guardado así; si no, "2d". */
export function readViewMode(): GameViewMode {
  try {
    return window.localStorage.getItem(VIEW_KEY) === "3d" ? "3d" : "2d";
  } catch {
    return "2d";
  }
}

/** Recuerda la vista. Ignora cualquier error de almacenamiento. */
export function saveViewMode(mode: GameViewMode): void {
  try {
    window.localStorage.setItem(VIEW_KEY, mode);
  } catch {
    // sin almacenamiento: la vista no se recuerda
  }
}

/** La cámara recordada, o null si no hay o no es válida. La órbita "libre"
 *  (retirada en el spec 19) se lee como "general". */
export function readCamera(): CameraKind | null {
  try {
    const value = window.localStorage.getItem(CAMERA_KEY);
    if (value === "libre") return "general";
    return CAMERA_KINDS.find((kind) => kind === value) ?? null;
  } catch {
    return null;
  }
}

/** Recuerda la cámara. Ignora cualquier error de almacenamiento. */
export function saveCamera(kind: CameraKind): void {
  try {
    window.localStorage.setItem(CAMERA_KEY, kind);
  } catch {
    // sin almacenamiento: la cámara no se recuerda
  }
}

// Spec 17: tecla del menú radial de la vista 3D. Se guarda el
// `KeyboardEvent.code` (no depende de la distribución del teclado).
export const RADIAL_KEY = "av_radial_key";
export const DEFAULT_RADIAL_KEY = "KeyQ";

// Teclas que no puede tener el menú: las de la cabina (P, F, H, V), las del
// vuelo libre (W A S D, Shift, Espacio, C), las de los juegos (flechas,
// Espacio, A, D), las del propio menú (Esc, Enter) y las que mueven el foco o
// son modificadores.
const RESERVED_KEYS: ReadonlySet<string> = new Set([
  "KeyP",
  "KeyF",
  "KeyH",
  "KeyV",
  "KeyC",
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "Space",
  "ShiftLeft",
  "ShiftRight",
  "Escape",
  "Enter",
  "NumpadEnter",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Tab",
  "ControlLeft",
  "ControlRight",
  "AltLeft",
  "AltRight",
  "MetaLeft",
  "MetaRight",
  "CapsLock",
  "ContextMenu",
]);

export function isReservedRadialKey(code: string): boolean {
  return !code || RESERVED_KEYS.has(code);
}

// `localStorage` no avisa de los cambios hechos en esta pestaña: se avisa a mano.
const radialListeners = new Set<() => void>();

export function subscribeRadialKey(onChange: () => void): () => void {
  radialListeners.add(onChange);
  return () => radialListeners.delete(onChange);
}

/** La tecla guardada, o Q si no hay, no es válida o no hay almacenamiento. */
export function readRadialKey(): string {
  try {
    const value = window.localStorage.getItem(RADIAL_KEY);
    return value && !isReservedRadialKey(value) ? value : DEFAULT_RADIAL_KEY;
  } catch {
    return DEFAULT_RADIAL_KEY;
  }
}

/** Guarda la tecla (ya validada). Sin almacenamiento vale hasta recargar. */
let sessionRadialKey: string | null = null;
export function writeRadialKey(code: string): void {
  sessionRadialKey = code;
  try {
    window.localStorage.setItem(RADIAL_KEY, code);
  } catch {
    // sin almacenamiento: la tecla no se recuerda al recargar
  }
  for (const listener of radialListeners) listener();
}

/** Lo que usa la cabina: la de esta sesión si se cambió, si no la guardada. */
export function currentRadialKey(): string {
  return sessionRadialKey ?? readRadialKey();
}
