// Utilidades compartidas de las pruebas del motor (spec 32). No es un archivo de
// pruebas: Vitest solo recoge `*.test.ts`. Los subagentes no lo editan; una
// utilidad que solo necesite un archivo de pruebas vive en ese archivo.
import { vi, type Mock } from "vitest";
import {
  startGame,
  type ArcadeGame,
  type GameContext,
  type GameHandlers,
  type RunningGame,
} from "./engine";

/** Bucle paso a paso: la prueba decide el instante de cada cuadro. */
export interface Bucle {
  /** Ejecuta el callback pendiente de `requestAnimationFrame` con el instante `t` (ms). */
  cuadro(t: number): void;
  /** Callbacks en espera (0 tras `destroy`). */
  pendientes(): number;
  /** Ids recibidos por `cancelAnimationFrame`, en orden. */
  cancelados: number[];
  /** Último id devuelto por `requestAnimationFrame`. */
  ultimoId(): number;
}

/**
 * Sustituye `requestAnimationFrame`, `cancelAnimationFrame` y `performance.now`
 * (que devuelve `inicio`). Llamarla antes de `startGame`, que lee la hora al arrancar.
 */
export function crearBucle(inicio = 0): Bucle {
  const espera = new Map<number, FrameRequestCallback>();
  const cancelados: number[] = [];
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    id += 1;
    espera.set(id, cb);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (n: number) => {
    cancelados.push(n);
    espera.delete(n);
  });
  vi.spyOn(performance, "now").mockReturnValue(inicio);
  return {
    cuadro(t) {
      const callbacks = [...espera.values()];
      espera.clear();
      for (const cb of callbacks) cb(t);
    },
    pendientes: () => espera.size,
    cancelados,
    ultimoId: () => id,
  };
}

export interface OpcionesCanvas {
  /** `canvas.width` inicial; por defecto 480. */
  width?: number;
  /** Lo que devuelve `getBoundingClientRect`; por defecto 0, 0, 480 × 480. */
  rect?: Partial<DOMRect>;
  /** `getContext("2d")` devuelve null (jsdom no implementa canvas). */
  sinContexto?: boolean;
}

/**
 * Canvas de jsdom metido en `document.body`, con `getContext("2d")` falso y
 * `getBoundingClientRect` fijo. Para cambiar el rect en una prueba:
 * `vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(...)`.
 */
export function crearCanvasFalso(opts: OpcionesCanvas = {}): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = opts.width ?? 480;
  canvas.height = 480;
  const ctx = opts.sinContexto ? null : ({} as CanvasRenderingContext2D);
  vi.spyOn(canvas, "getContext").mockReturnValue(
    ctx as unknown as ReturnType<HTMLCanvasElement["getContext"]>,
  );
  const rect = { left: 0, top: 0, width: 480, height: 480, ...opts.rect };
  vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
    x: rect.left,
    y: rect.top,
    right: rect.left + rect.width,
    bottom: rect.top + rect.height,
    toJSON: () => rect,
    ...rect,
  } as DOMRect);
  document.body.appendChild(canvas);
  return canvas;
}

export type ManejadoresFalsos = {
  [K in keyof GameHandlers]: Mock<GameHandlers[K]>;
};

/** `GameHandlers` con un `vi.fn()` en cada método. */
export function crearManejadores(): ManejadoresFalsos {
  return {
    score: vi.fn(),
    lives: vi.fn(),
    level: vi.fn(),
    over: vi.fn(),
    field: vi.fn(),
  };
}

export interface JuegoFalso extends ArcadeGame {
  update: Mock<ArcadeGame["update"]>;
  draw: Mock<ArcadeGame["draw"]>;
}

export interface Partida {
  running: RunningGame;
  /** El `GameContext` que recibió la fábrica. */
  g: GameContext;
  juego: JuegoFalso;
  canvas: HTMLCanvasElement;
  bucle: Bucle;
  manejadores: ManejadoresFalsos;
}

/**
 * Arranca el motor con un juego falso (`update` y `draw` son `vi.fn()`) al que
 * se le añaden `opciones` (p. ej. `{ wasdAsArrows: false, resize: vi.fn() }`).
 * El bucle empieza en el instante 0.
 */
export function arrancar(
  opciones: Partial<ArcadeGame> = {},
  opcionesCanvas: OpcionesCanvas = {},
): Partida {
  const bucle = crearBucle(0);
  const canvas = crearCanvasFalso(opcionesCanvas);
  const manejadores = crearManejadores();
  const juego: JuegoFalso = {
    update: vi.fn(),
    draw: vi.fn(),
    ...opciones,
  } as JuegoFalso;
  let g: GameContext | undefined;
  const running = startGame(
    (contexto) => {
      g = contexto;
      return juego;
    },
    canvas,
    manejadores,
  );
  return { running, g: g as GameContext, juego, canvas, bucle, manejadores };
}

/** Para `afterEach`: deshace los stubs y quita los canvas del documento. */
export function limpiar(): void {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
}
