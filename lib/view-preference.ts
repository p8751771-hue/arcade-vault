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

/** La cámara recordada, o null si no hay o no es válida. */
export function readCamera(): CameraKind | null {
  try {
    const value = window.localStorage.getItem(CAMERA_KEY);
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
