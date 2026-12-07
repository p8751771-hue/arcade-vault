// CRUCE (spec 23): datos puros del juego. Los sprites son los del objeto `SPR`
// de la propuesta aprobada (`specs/assets/23-juego-cruce/propuesta.html`),
// copiados fila a fila. De `OBJETOS` y `CARRILES` salen el juego y su ayuda
// "?", así que no se pueden desincronizar.
import type { GameHelp, GameHelpItem } from "./help";

/** Px por casilla. */
export const CELDA = 32;
/** Columnas del campo: 15 × 32 = 480. */
export const COLUMNAS = 15;

/** Ciclo de una losa: firme, aviso (todavía sostiene) y hundida, en segundos. */
export const LOSA_FIRME = 3.0;
export const LOSA_AVISO = 0.8;
export const LOSA_HUNDIDA = 1.6;
export const CICLO_LOSA = LOSA_FIRME + LOSA_AVISO + LOSA_HUNDIDA; // 5,4 s

/** Filas: "#" negro, "+" #2f3b34, "o" #6e8677, "." vacío. */
export const SPR = {
  erizo1: [
    "....####....",
    "...#o##o#...",
    "....####....",
    ".#.######.#.",
    ".##+#++#+##.",
    "###+#++#+###",
    "##+##++##+##",
    "###+#++#+###",
    ".##+#++#+##.",
    ".#.######.#.",
    ".....##.....",
  ],
  erizo2: [
    "....####....",
    "...#o##o#...",
    "....####....",
    "#..######..#",
    ".##+#++#+##.",
    "###+#++#+###",
    "##+##++##+##",
    "###+#++#+###",
    ".##+#++#+##.",
    "#..######..#",
    ".....##.....",
  ],
  coche: [
    "..........",
    "..######..",
    ".#oo##oo#.",
    "##########",
    "##########",
    "#########o",
    ".##....##.",
    ".##....##.",
    "..........",
    "..........",
  ],
  camion: [
    "..........",
    "#######...",
    "#ooooo#...",
    "#ooooo####",
    "#ooooo#oo#",
    "##########",
    "##########",
    ".##..##.##",
    ".##..##.##",
    "..........",
  ],
  moto: [
    "..........",
    "....##....",
    "...####.#.",
    "...###.##.",
    ".########.",
    "#oo#..#oo#",
    ".##....##.",
    "..........",
    "..........",
    "..........",
  ],
  tronco: [
    "..........",
    "..........",
    "..........",
    "##########",
    "#oo###+###",
    "#oo+###+##",
    "##########",
    "..........",
    "..........",
    "..........",
  ],
  balsa: [
    "..........",
    "..........",
    "##########",
    "#oo#oo#oo#",
    "#oo#oo#oo#",
    "#oo#oo#oo#",
    "##########",
    "..........",
    "..........",
    "..........",
  ],
  losa: [
    "..........",
    "..........",
    "..........",
    "###.###.##",
    "#+#.#+#.##",
    "###.###.##",
    "..........",
    "..........",
    "..........",
    "..........",
  ],
  refugio: [
    "..........",
    "##########",
    "##########",
    "##oooooo##",
    "##oooooo##",
    "##oooooo##",
    "##++++++##",
    "##########",
    "..........",
    "..........",
  ],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export type ObjetoId =
  "coche" | "camion" | "moto" | "tronco" | "balsa" | "losa";

export interface Objeto {
  id: ObjetoId;
  /** Nombre en mayúsculas, p. ej. "COCHE". */
  nombre: string;
  /** Largo en casillas (1 a 4). */
  celdas: number;
  /** Vehículo: tocarlo quita una vida. */
  mata: boolean;
  /** Solo la losa: se hunde cada `CICLO_LOSA` segundos. */
  hunde: boolean;
  /** 10 filas de 10: la fila de la ayuda "?". */
  icono: readonly string[];
  /** Final de la explicación de la ayuda, después de las casillas y la velocidad. */
  detalle: string;
}

export const OBJETOS: Readonly<Record<ObjetoId, Objeto>> = {
  coche: {
    id: "coche",
    nombre: "COCHE",
    celdas: 2,
    mata: true,
    hunde: false,
    icono: SPR.coche,
    detalle: "te atropella",
  },
  camion: {
    id: "camion",
    nombre: "CAMIÓN",
    celdas: 3,
    mata: true,
    hunde: false,
    icono: SPR.camion,
    detalle: "remolque hueco",
  },
  moto: {
    id: "moto",
    nombre: "MOTO",
    celdas: 1,
    mata: true,
    hunde: false,
    icono: SPR.moto,
    detalle: "la más rápida",
  },
  tronco: {
    id: "tronco",
    nombre: "TRONCO",
    celdas: 4,
    mata: false,
    hunde: false,
    icono: SPR.tronco,
    detalle: "te lleva; fuera del campo, te ahogas",
  },
  balsa: {
    id: "balsa",
    nombre: "BALSA",
    celdas: 3,
    mata: false,
    hunde: false,
    icono: SPR.balsa,
    detalle: "te lleva; fuera del campo, te ahogas",
  },
  losa: {
    id: "losa",
    nombre: "LOSA",
    celdas: 3,
    mata: false,
    hunde: true,
    icono: SPR.losa,
    detalle: "se hunde cada 5,4 s (aviso 0,8 s)",
  },
};

export interface Carril {
  /** 2..6 río, 8..12 carretera. */
  fila: number;
  /** 1 = hacia la derecha. */
  dir: 1 | -1;
  objeto: ObjetoId;
  /** Px entre el borde izquierdo de un objeto y el del siguiente. */
  periodo: number;
  /** Px/s en el nivel 1. */
  velocidad: number;
  /** Px de desfase inicial. */
  fase: number;
}

export const CARRILES: readonly Carril[] = [
  { fila: 2, dir: 1, objeto: "balsa", periodo: 160, velocidad: 52, fase: 0 },
  { fila: 3, dir: -1, objeto: "tronco", periodo: 256, velocidad: 60, fase: 96 },
  { fila: 4, dir: 1, objeto: "losa", periodo: 160, velocidad: 40, fase: 32 },
  { fila: 5, dir: -1, objeto: "balsa", periodo: 192, velocidad: 48, fase: 48 },
  { fila: 6, dir: 1, objeto: "tronco", periodo: 224, velocidad: 36, fase: 0 },
  { fila: 8, dir: 1, objeto: "camion", periodo: 224, velocidad: 56, fase: 96 },
  { fila: 9, dir: -1, objeto: "moto", periodo: 128, velocidad: 110, fase: 0 },
  { fila: 10, dir: 1, objeto: "coche", periodo: 160, velocidad: 72, fase: 32 },
  {
    fila: 11,
    dir: -1,
    objeto: "camion",
    periodo: 256,
    velocidad: 36,
    fase: 64,
  },
  { fila: 12, dir: 1, objeto: "coche", periodo: 192, velocidad: 48, fase: 0 },
];

// ── Ayuda "?" (spec 14), construida desde OBJETOS y CARRILES ──────────────

/** Velocidades del nivel 1 de un objeto, de menor a mayor: "48 y 72 px/s". */
function velocidades(id: ObjetoId): string {
  const v = [
    ...new Set(CARRILES.filter((c) => c.objeto === id).map((c) => c.velocidad)),
  ].sort((a, b) => a - b);
  const lista =
    v.length > 1 ? `${v.slice(0, -1).join(", ")} y ${v[v.length - 1]}` : v[0];
  return `${lista} px/s`;
}

function filaObjeto(o: Objeto): GameHelpItem {
  const casillas = `${o.celdas} casilla${o.celdas === 1 ? "" : "s"}`;
  // La losa ya da su ciclo en el detalle; la velocidad no aporta.
  const partes = o.hunde
    ? [casillas, o.detalle]
    : [casillas, velocidades(o.id), o.detalle];
  return {
    sprite: o.icono,
    name: o.nombre,
    points: o.mata ? "−1 VIDA" : "APOYO",
    effect: partes.join(" · "),
    negative: o.mata,
  };
}

const ORDEN_AYUDA: readonly ObjetoId[] = [
  "coche",
  "camion",
  "moto",
  "tronco",
  "balsa",
  "losa",
];

export const cruceHelp: GameHelp = {
  title: "CRUCE: QUÉ HAY EN EL CAMINO",
  items: [
    ...ORDEN_AYUDA.map((id) => filaObjeto(OBJETOS[id])),
    {
      sprite: SPR.refugio,
      name: "REFUGIO",
      points: "+50 + TIEMPO",
      effect: "uno lleno no vale otra vez · 5 llenos: +200",
    },
  ],
  notes: [
    "Cada fila nueva suma 10; cada refugio, 50 más 10 por segundo que sobra. El tiempo por intento baja con el nivel.",
    "Saltas de casilla en casilla con las flechas o WASD: una pulsación, un salto. El nivel sube al llenar los cinco refugios.",
    "Cada nivel aumenta un 15 % la velocidad del tráfico y del río, hasta el nivel 9.",
  ],
};
