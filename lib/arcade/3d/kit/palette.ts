// Los seis tonos de la marca (spec 04) para la escena 3D (spec 16). Ninguna
// escena escribe un color fuera de esta constante.
export const PALETTE_3D = {
  screen: 0x6e8677, // pantalla / suelo del campo
  bg: 0x748c7d,
  surf: 0x8aa293, // cielo
  line: 0x2f3b34,
  ink2: 0x0e1511,
  ink: 0x000000,
} as const;

export type PaletteTone = keyof typeof PALETTE_3D;

/** El mismo tono como color CSS, para los canvas 2D del HUD y del monumento. */
export function css(tone: PaletteTone): string {
  return `#${PALETTE_3D[tone].toString(16).padStart(6, "0")}`;
}
