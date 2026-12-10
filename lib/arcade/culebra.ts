// CULEBRA (spec 14). Movimiento, vidas y niveles portados de `snake(G)` en
// `references/games.js`; las 10 comidas (`./culebra-comidas`) son nuevas. El
// dibujo usa la paleta de televisor antiguo (spec 04) en lugar del neón.
import {
  EXTRA_BLINK,
  EXTRA_TTL,
  EXTRA_WAIT,
  FOODS,
  MIN_LENGTH,
  type FoodKind,
  type FoodType,
} from "./culebra-comidas";
import type { GameFactory, KeyCode } from "./engine";
import { crearPuntosTexto } from "./puntos-texto";
import {
  contextoDe,
  crearLienzo,
  dibujarSpriteListo,
  type Contexto2D,
  type Lienzo,
} from "./sprites";

const INK = "#000000"; // cabeza, texto del HUD
const LINE = "#2f3b34"; // crt-line: cuerpo
const SCREEN = "#6e8677"; // crt-well: igual que la pantalla de la cabina

// Tablero de 20 × 20 casillas de 24 px: todo el lienzo de 480 × 480.
// `N`, `S`, `HUD`, `FLOAT_OFFSETS`, `FLOAT_STEP` y `BLINK_STEP` se exportan para
// la vista 3D (spec 18), que dibuja lo mismo sin cambiar ninguna regla.
export const N = 20;
export const S = 24;
const START_LIVES = 3;
export const MAX_QUEUE = 3; // giros encolados como mucho
const BITES_PER_LEVEL = 5;

// Colores de los sprites: los tres del lienzo.
const SPRITE_COLORS: Readonly<Record<string, string>> = {
  "#": INK,
  "+": LINE,
  o: SCREEN,
};

/** Fondo de la pantalla y rejilla: un punto de 2×2 en cada cruce interior, como en BLOQUES. */
function pintarFondo(ctx: Contexto2D, W: number, H: number) {
  ctx.fillStyle = SCREEN;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = LINE;
  for (let i = 1; i < N; i++)
    for (let j = 1; j < N; j++) ctx.fillRect(i * S - 1, j * S - 1, 2, 2);
}

// Spec 28: el fondo no cambia nunca (unas 360 llamadas de canvas por cuadro):
// se pinta una vez por tamaño y se copia con un `drawImage`. Es opaco y en
// coordenadas enteras, así que el resultado es idéntico al píxel.
const fondosListos = new Map<string, Lienzo>();

function fondoListo(W: number, H: number): Lienzo | null {
  const clave = `${W}x${H}`;
  const hecho = fondosListos.get(clave);
  if (hecho) return hecho;
  const lienzo = crearLienzo(W, H);
  const ctx = contextoDe(lienzo);
  if (!ctx) return null;
  pintarFondo(ctx, W, H);
  fondosListos.set(clave, lienzo);
  return lienzo;
}

// Animaciones (propuesta aprobada): la de siempre sube y baja 2 px; la extra
// parpadea 0,2 s visible / 0,2 s oculta en sus últimos 2 s.
export const FLOAT_OFFSETS: readonly number[] = [0, -2, 0, 2];
export const FLOAT_STEP = 0.25;
export const BLINK_STEP = 0.2;

// HUD del propio juego, encima del tablero.
export const HUD = {
  margin: 12,
  textY: 22,
  fontPx: 12,
  outline: 4,
  lifeY: 36,
  life: 10,
  lifeStep: 18,
} as const;

type Cell = [number, number];

/** Casilla de solo lectura para la vista 3D (spec 18). */
export type CulebraCell = readonly [number, number];

export interface CulebraFoodView {
  readonly type: FoodType;
  readonly cell: CulebraCell;
  /** Segundos que le quedan (Infinity para la de siempre). */
  readonly ttl: number;
}

/**
 * Estado vivo de solo lectura (spec 18): un único objeto con getters sobre las
 * variables del juego, sin copias. La vista 3D no guarda los arrays entre
 * cuadros (el juego crea una casilla nueva en cada paso y un array nuevo al
 * perder una vida).
 */
export interface CulebraSnapshot {
  /** [0] = cabeza, la última = cola. */
  readonly snake: readonly CulebraCell[];
  /** Dirección actual en lógico: [1, 0] derecha, [0, -1] arriba. */
  readonly dir: CulebraCell;
  /** Cola de giros aún sin aplicar, en orden (≤ 3; incluye los de 180°). */
  readonly pending: readonly CulebraCell[];
  readonly main: CulebraFoodView | null;
  readonly extra: CulebraFoodView | null;
  /** Reloj de las animaciones del juego (solo avanza en `update`). */
  readonly clock: number;
  readonly score: number;
  readonly lives: number;
  readonly level: number;
  readonly ended: boolean;
}

interface Food {
  type: FoodType;
  cell: Cell;
  /** Segundos que le quedan (Infinity para la de siempre). */
  ttl: number;
}

const DIRS: Partial<Record<KeyCode, Cell>> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

const startSnake = (): Cell[] => [
  [10, 10],
  [9, 10],
  [8, 10],
];

// Sorteo por pesos dentro de un tipo de comida.
function pickFood(kind: FoodKind): FoodType {
  const pool = FOODS.filter((f) => f.kind === kind);
  let r = Math.random() * pool.reduce((sum, f) => sum + f.weight, 0);
  for (const f of pool) {
    r -= f.weight;
    if (r < 0) return f;
  }
  return pool[pool.length - 1];
}

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

export const culebra: GameFactory = (g) => {
  const { ctx, handlers } = g;

  let snake = startSnake();
  let dir: Cell = [1, 0];
  let pend: Cell[] = [];
  let main: Food | null = null;
  let extra: Food | null = null;
  let extraWait = EXTRA_WAIT;
  let acc = 0;
  let clock = 0; // reloj de las animaciones: solo avanza en `update`
  let score = 0;
  const puntosTexto = crearPuntosTexto(); // spec 28
  let lives = START_LIVES;
  let level = 1;
  let bites = 0;
  let ended = false;

  // Sprite de 10×10 a ×2 (20×20) dentro de su casilla, con 2 px de margen.
  // Spec 28: precalculado, un `drawImage` por sprite (lib/arcade/sprites.ts).
  const drawSprite = (sprite: readonly string[], cell: Cell, dy: number) => {
    dibujarSpriteListo(
      ctx,
      sprite,
      SPRITE_COLORS,
      cell[0] * S + 2,
      cell[1] * S + 2 + dy,
      2,
    );
  };

  // Casilla libre al azar (ni culebra ni otra comida), o null si no queda ninguna.
  const freeCell = (): Cell | null => {
    const free: Cell[] = [];
    for (let x = 0; x < N; x++)
      for (let y = 0; y < N; y++) {
        const c: Cell = [x, y];
        if (snake.some((s) => same(s, c))) continue;
        if (main && same(main.cell, c)) continue;
        if (extra && same(extra.cell, c)) continue;
        free.push(c);
      }
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  };

  // Coloca una comida de siempre nueva. Sin sitio, la partida termina.
  const placeMain = (): boolean => {
    main = null;
    const cell = freeCell();
    if (!cell) return false;
    main = { type: pickFood("siempre"), cell, ttl: Infinity };
    return true;
  };

  const finish = () => {
    ended = true;
    g.end(score);
  };

  const resetSnake = () => {
    snake = startSnake();
    dir = [1, 0];
    pend = [];
    extra = null;
    extraWait = EXTRA_WAIT;
  };

  const die = () => {
    lives--;
    handlers.lives(lives);
    if (lives <= 0) return finish();
    resetSnake();
    if (!placeMain()) finish();
  };

  // Efecto de una comida: devuelve cuántas casillas cambia el largo (+1 / −1).
  const eat = (food: FoodType): number => {
    if (food.base > 0) {
      score += food.base * level;
      bites++;
      if (bites % BITES_PER_LEVEL === 0) {
        level++;
        handlers.level(level);
      }
      handlers.score(score);
      return 1;
    }
    score = Math.max(0, score + food.base * level);
    handlers.score(score);
    return -1;
  };

  placeMain();
  handlers.score(score);
  handlers.lives(lives);
  handlers.level(level);

  const view: CulebraSnapshot = {
    get snake() {
      return snake;
    },
    get dir() {
      return dir;
    },
    get pending() {
      return pend;
    },
    get main() {
      return main;
    },
    get extra() {
      return extra;
    },
    get clock() {
      return clock;
    },
    get score() {
      return score;
    },
    get lives() {
      return lives;
    },
    get level() {
      return level;
    },
    get ended() {
      return ended;
    },
  };

  return {
    pauseOnScreenChange: true,

    snapshot: () => view,

    update(dt) {
      if (ended) return;
      clock += dt;

      // Cola de giros: las pulsaciones del cuadro, en orden (spec 14).
      for (const code of g.pressed) {
        const d = DIRS[code];
        if (d && pend.length < MAX_QUEUE) pend.push(d);
      }

      // Comida extra: espera, aparece, caduca.
      if (extra) {
        extra.ttl -= dt;
        if (extra.ttl <= 0) {
          extra = null;
          extraWait = EXTRA_WAIT;
        }
      } else {
        extraWait -= dt;
        if (extraWait <= 0) {
          const cell = freeCell();
          if (cell) extra = { type: pickFood("extra"), cell, ttl: EXTRA_TTL };
        }
      }

      // Un paso cada max(0,05; 0,14 − 0,008 × nivel) s, como la referencia.
      acc += dt;
      const interval = Math.max(0.05, 0.14 - level * 0.008);
      if (acc < interval) return;
      acc -= interval;

      const next = pend.shift();
      if (next && !(next[0] === -dir[0] && next[1] === -dir[1])) dir = next;
      const head: Cell = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
      if (
        head[0] < 0 ||
        head[1] < 0 ||
        head[0] >= N ||
        head[1] >= N ||
        snake.some((s) => same(s, head))
      )
        return die();

      snake.unshift(head);
      let growth = 0;
      let ateMain = false;
      if (main && same(main.cell, head)) {
        growth += eat(main.type);
        ateMain = true;
      }
      if (extra && same(extra.cell, head)) {
        growth += eat(extra.type);
        extra = null;
        extraWait = EXTRA_WAIT;
      }

      // Sin comer, la cola avanza (se quita una). Al crecer no se quita
      // ninguna; al encoger se quitan dos, sin bajar del largo mínimo.
      const remove = growth > 0 ? 0 : growth < 0 ? 2 : 1;
      for (let i = 0; i < remove && snake.length > MIN_LENGTH; i++) snake.pop();

      if (ateMain && !placeMain()) finish();
    },

    draw() {
      // Spec 28: fondo y rejilla precalculados, un `drawImage` por cuadro.
      const fondo = fondoListo(g.W, g.H);
      if (fondo) {
        if (ctx.imageSmoothingEnabled) ctx.imageSmoothingEnabled = false;
        ctx.drawImage(fondo, 0, 0);
      } else {
        pintarFondo(ctx, g.W, g.H);
      }

      // Comidas: la de siempre flota; la extra parpadea en sus últimos segundos.
      if (main) {
        const bob = FLOAT_OFFSETS[Math.floor(clock / FLOAT_STEP) % 4];
        drawSprite(main.type.sprite, main.cell, bob);
      }
      if (extra) {
        const blinking = extra.ttl <= EXTRA_BLINK;
        const hidden =
          blinking && Math.floor((EXTRA_BLINK - extra.ttl) / BLINK_STEP) % 2;
        if (!hidden) drawSprite(extra.type.sprite, extra.cell, 0);
      }

      // Culebra: cabeza negra y cuerpo crt-line.
      snake.forEach((s, i) => {
        ctx.fillStyle = i ? LINE : INK;
        ctx.fillRect(s[0] * S + 1, s[1] * S + 1, S - 2, S - 2);
      });

      // HUD encima de todo, con un contorno del color de la pantalla para que
      // se lea sobre la culebra.
      ctx.font = `${HUD.fontPx}px ${g.font}`;
      ctx.textBaseline = "alphabetic";
      ctx.lineJoin = "round";
      ctx.lineWidth = HUD.outline;
      ctx.strokeStyle = SCREEN;
      ctx.fillStyle = INK;
      ctx.textAlign = "left";
      const scoreText = puntosTexto(score);
      ctx.strokeText(scoreText, HUD.margin, HUD.textY);
      ctx.fillText(scoreText, HUD.margin, HUD.textY);
      ctx.textAlign = "right";
      const levelText = `NIVEL ${level}`;
      ctx.strokeText(levelText, g.W - HUD.margin, HUD.textY);
      ctx.fillText(levelText, g.W - HUD.margin, HUD.textY);
      for (let i = 0; i < lives; i++) {
        const x = HUD.margin + i * HUD.lifeStep;
        ctx.fillStyle = SCREEN;
        ctx.fillRect(x - 2, HUD.lifeY - 2, HUD.life + 4, HUD.life + 4);
        ctx.fillStyle = INK;
        ctx.fillRect(x, HUD.lifeY, HUD.life, HUD.life);
      }
    },
  };
};
