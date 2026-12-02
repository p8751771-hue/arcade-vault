// Contrato de las escenas 3D (spec 16). No importa three.js: la cabina lo
// importa sin pagar su peso. Cada escena vive en `lib/arcade/3d/<id>.ts` y solo
// se carga con el `import()` de su entrada en `ARCADE_SKINS_3D`.
import type { GameView } from "../engine";

/** Las cuatro cámaras de la dirección de diseño. */
export type CameraKind = "general" | "tercera" | "primera" | "libre";

export const CAMERA_KINDS: readonly CameraKind[] = [
  "general",
  "tercera",
  "primera",
  "libre",
];

export interface CameraInfo {
  /** Qué hace. Un juego puede sustituir "tercera" o "primera" por otra cámara
   *  inmersiva; entonces mantiene el `kind` y su spec justifica la sustitución. */
  readonly kind: CameraKind;
  /** Rótulo en Press Start 2P, ≤ 8 caracteres, sin tildes: "GENERAL", "TERCERA"… */
  readonly label: string;
  /** Nombre accesible: "cámara general", "tercera persona"… */
  readonly name: string;
}

export interface RankingRow {
  /** 1..10; 0 en la fila 11 "TU PUNTUACIÓN" (sin posición). */
  readonly pos: number;
  readonly name: string; // player_name
  readonly score: number;
  /** La puntuación recién guardada desde esta cabina. */
  readonly highlight: boolean;
}

export type RankingState =
  | { readonly status: "loading" }
  | { readonly status: "error" } // el monumento dice "NO SE PUDO CARGAR"
  | { readonly status: "ok"; readonly rows: readonly RankingRow[] };

export interface Scene3DContext {
  /** Canvas WebGL (el segundo canvas). */
  canvas: HTMLCanvasElement;
  /** Canvas 2D del motor: recibe el ratón (cámara libre y `usesPointer`). */
  pointerElement: HTMLElement;
  usesPointer: boolean;
  /** `RunningGame.state`, solo lectura; cada escena lo tipa. */
  state: unknown;
  /** Se actualiza en `fieldResize`. */
  field: { readonly W: number; readonly H: number };
  /** Press Start 2P (`GameContext.font`). */
  font: string;
  /** Título del monumento. */
  gameTitle: string;
  /** `prefers-reduced-motion: reduce`, en vivo. */
  reducedMotion(): boolean;
}

export interface Scene3D extends GameView {
  /** Cámaras del juego, en el orden en que las recorre C. La primera es "general". */
  readonly cameras: readonly CameraInfo[];
  /** Cambia de cámara (transición de 0,6 s; instantánea con movimiento reducido). */
  setCamera(kind: CameraKind): void;
  /** Datos del monumento; se puede llamar en cualquier momento. */
  setRanking(state: RankingState): void;
  /** true: la cámara viaja al monumento (fin de partida); false: vuelve a la cámara elegida. */
  showRanking(on: boolean): void;
  /** Tamaño CSS del canvas en px; la escena aplica `devicePixelRatio` (≤ 2). */
  resize(cssWidth: number, cssHeight: number): void;
  /** Libera geometrías, materiales, texturas, controles y el `WebGLRenderer`. */
  dispose(): void;
}

export type Scene3DFactory = (ctx: Scene3DContext) => Scene3D;
export type Scene3DLoader = () => Promise<Scene3DFactory>;
