// Gamepad táctil (spec 20): lo que declara cada juego. Un solo gamepad sirve a
// todos los juegos; cada uno dice qué huecos de la cruceta usa y qué acciones
// tiene. Un juego tiene gamepad si tiene entrada en `TOUCH_PADS`
// (`lib/arcade/index.ts`); sin ella, la cabina no lo muestra.
import type { KeyCode } from "./engine";

export type TouchDir = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

/** Un botón de acción. `code` es la tecla que pulsa en el motor. */
export interface TouchButton {
  code: KeyCode;
  /** Texto bajo el botón (Press Start 2P, mayúsculas). */
  label: string;
}

/** Lo que declara un juego: direcciones de la cruceta y de 1 a 3 acciones. */
export interface TouchPad {
  /**
   * Huecos de la cruceta que usa el juego, con su etiqueta ("" = sin texto).
   * Los que faltan se dibujan sin uso y no hacen nada.
   */
  dirs: Partial<Record<TouchDir, string>>;
  /** Botones de acción en orden de importancia: A, B, X. Como mucho 3. */
  actions: readonly TouchButton[];
}

/** Orden de los huecos de la cruceta (arriba, izquierda, derecha, abajo). */
export const TOUCH_DIRS: readonly TouchDir[] = [
  "ArrowUp",
  "ArrowLeft",
  "ArrowRight",
  "ArrowDown",
];

/** Letras de los botones de acción, en el orden de `TouchPad.actions`. */
export const ACTION_LETTERS = ["A", "B", "X"] as const;
