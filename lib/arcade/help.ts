// Ayuda de un juego (spec 14): lo que enseña el diálogo "?" de la cabina. Es un
// dato del juego, no del motor. Un juego tiene ayuda si tiene entrada en
// `GAME_HELP` (`lib/arcade/index.ts`); sin ella, la cabina no muestra el botón.

/** Colores de los sprites de la ayuda (los del lienzo de los juegos). */
export const HELP_SPRITE_COLORS: Readonly<Record<string, string>> = {
  "#": "#000000",
  "+": "#2f3b34",
  o: "#6e8677",
};

export interface GameHelpItem {
  /** Filas de igual longitud: "#" negro, "+" #2f3b34, "o" #6e8677, "." vacío. */
  sprite: readonly string[];
  /** Nombre en mayúsculas, p. ej. "FRESA". */
  name: string;
  /** P. ej. "+40 × NIVEL". */
  points: string;
  /** P. ej. "crece 1 · cuenta para el nivel · extra, dura 6 s". */
  effect: string;
  /** Resta puntos: la fila lleva una barra negra a la izquierda. */
  negative?: boolean;
}

export interface GameHelp {
  /** Título del diálogo, p. ej. "COMIDAS DE CULEBRA". */
  title: string;
  items: readonly GameHelpItem[];
  /** Reglas generales, una por línea. */
  notes: readonly string[];
}
