// CULEBRA (spec 14): los 10 tipos de comida. Los sprites, nombres, bases y pesos
// son los de la propuesta aprobada (`specs/assets/14-juego-culebra/`: el objeto
// `SPR` de `propuesta.html`). De esta lista salen el juego y su ayuda "?", así
// que no se pueden desincronizar.
import type { GameHelp } from "./help";

/** "siempre": la comida que nunca falta; "extra": la que aparece y caduca. */
export type FoodKind = "siempre" | "extra";

export interface FoodType {
  id: string;
  name: string;
  /** Puntos base (negativos restan); se multiplican por el nivel. */
  base: number;
  kind: FoodKind;
  /** Probabilidad relativa dentro de su tipo. */
  weight: number;
  /** 10 filas de 10: "#" negro, "+" #2f3b34, "o" #6e8677, "." vacío. */
  sprite: readonly string[];
}

/** Segundos que dura una comida extra. */
export const EXTRA_TTL = 6;
/** Segundos sin extra hasta que aparece la siguiente. */
export const EXTRA_WAIT = 8;
/** Segundos finales en que la extra parpadea. */
export const EXTRA_BLINK = 2;
/** Largo mínimo de la culebra al encoger (su tamaño inicial). */
export const MIN_LENGTH = 3;

export const FOODS: readonly FoodType[] = [
  {
    id: "manzana",
    name: "MANZANA",
    base: 10,
    kind: "siempre",
    weight: 45,
    sprite: [
      "....#.....",
      ".....#.++.",
      "..###.###.",
      ".########.",
      "#o########",
      "#o########",
      "##########",
      ".########.",
      ".########.",
      "..##..##..",
    ],
  },
  {
    id: "cereza",
    name: "CEREZA",
    base: 15,
    kind: "siempre",
    weight: 25,
    sprite: [
      "......##..",
      ".....#.#..",
      "....#..#..",
      "...#...#..",
      "..#....#..",
      ".##...##..",
      "#o##.#o##.",
      "####.####.",
      "####.####.",
      ".##...##..",
    ],
  },
  {
    id: "uvas",
    name: "UVAS",
    base: 20,
    kind: "siempre",
    weight: 18,
    sprite: [
      ".....#....",
      "....#.++..",
      "..##.##...",
      ".#o##o##..",
      ".########.",
      "..#o##o##.",
      "..#######.",
      "...#o##...",
      "...####...",
      "....##....",
    ],
  },
  {
    id: "platano",
    name: "PLÁTANO",
    base: 25,
    kind: "siempre",
    weight: 12,
    sprite: [
      "........#.",
      ".......##.",
      "......#+#.",
      ".....#+#..",
      "....#+#...",
      "...#+##...",
      "##++##....",
      "#####.....",
      ".###......",
      "..........",
    ],
  },
  {
    id: "fresa",
    name: "FRESA",
    base: 40,
    kind: "extra",
    weight: 20,
    sprite: [
      "..+.+.+...",
      "...+++....",
      ".#######..",
      "#o##o##o#.",
      "#########.",
      ".#o##o##..",
      ".#######..",
      "..#o#o#...",
      "...###....",
      "....#.....",
    ],
  },
  {
    id: "sandia",
    name: "SANDÍA",
    base: 60,
    kind: "extra",
    weight: 12,
    sprite: [
      "##########",
      "#++#++#++#",
      ".+++++++#.",
      ".#++#+++#.",
      "..+++#++..",
      "..#+++++..",
      "...++#+...",
      "...#++#...",
      "....##....",
      "..........",
    ],
  },
  {
    id: "estrella",
    name: "ESTRELLA",
    base: 100,
    kind: "extra",
    weight: 6,
    sprite: [
      "....##....",
      "....##....",
      "...####...",
      "##########",
      ".########.",
      "..######..",
      "..##oo##..",
      ".###..###.",
      ".##....##.",
      "#........#",
    ],
  },
  {
    id: "hongo",
    name: "HONGO",
    base: -20,
    kind: "extra",
    weight: 28,
    sprite: [
      "..######..",
      ".#o####o#.",
      "####oo####",
      "#o######o#",
      "##########",
      "...++++...",
      "...+oo+...",
      "...++++...",
      "..++++++..",
      "..........",
    ],
  },
  {
    id: "chile",
    name: "CHILE",
    base: -40,
    kind: "extra",
    weight: 22,
    sprite: [
      "....#.....",
      "...##+....",
      "..####....",
      "..#o###...",
      "...#####..",
      "....#####.",
      ".....####.",
      "......###.",
      ".......##.",
      "........#.",
    ],
  },
  {
    id: "calavera",
    name: "CALAVERA",
    base: -80,
    kind: "extra",
    weight: 12,
    sprite: [
      "..######..",
      ".########.",
      "##########",
      "#oo####oo#",
      "#oo####oo#",
      "####oo####",
      ".########.",
      "..#o#o#o..",
      "..######..",
      "..........",
    ],
  },
];

function effect(food: FoodType): string {
  const when =
    food.kind === "siempre" ? "siempre hay una" : `extra, dura ${EXTRA_TTL} s`;
  return food.base > 0
    ? `crece 1 · cuenta para el nivel · ${when}`
    : `encoge 1 · no cuenta · ${when}`;
}

/** Ayuda "?" de CULEBRA, construida con la misma lista que usa el juego. */
export const culebraHelp: GameHelp = {
  title: "COMIDAS DE CULEBRA",
  items: FOODS.map((food) => ({
    sprite: food.sprite,
    name: food.name,
    points: `${food.base > 0 ? "+" : "-"}${Math.abs(food.base)} × NIVEL`,
    effect: effect(food),
    negative: food.base < 0,
  })),
  notes: [
    "Puntos = base × nivel. El nivel sube cada 5 bocados que suman. La puntuación nunca baja de 0.",
    `Encoger nunca deja la culebra por debajo de ${MIN_LENGTH} casillas. Chocar con la pared o con tu cola: -1 vida.`,
  ],
};
