// CRUCE (spec 23): un erizo salta de casilla en casilla por cinco carriles de
// tráfico y cinco de río hasta llenar los cinco refugios del muro. Campo
// cuadrado de 480 × 480 (sin `resize`): 15 columnas × 15 filas de 32 px.
// Todos los relojes avanzan solo en `update`, así que en pausa todo se congela.
import {
  CARRILES,
  CELDA,
  CICLO_LOSA,
  type Carril,
  LOSA_AVISO,
  LOSA_FIRME,
  OBJETOS,
  type ObjetoId,
  SPR,
} from "./cruce-datos";
import type { GameFactory, KeyCode } from "./engine";
import { crearPuntosTexto } from "./puntos-texto";

// Paleta del lienzo (spec 04).
const SCREEN = "#6e8677";
const INK = "#000000";
const LINE = "#2f3b34";

/** Fila de los refugios, de la mediana y de la salida. */
const FILA_REFUGIOS = 1;
const FILA_SALIDA = 13;
/** Centros de las 5 aberturas del muro (columnas 1, 4, 7, 10 y 13). */
const REFUGIO_X = [48, 144, 240, 336, 432] as const;
const MEDIA_ABERTURA = 24;

const X_SALIDA = 240;
const X_MIN = 16;
const X_MAX = 464;

/** Segundos que dura un salto. */
const SALTO = 0.12;
const T_REFUGIO = 0.6;
const T_RONDA = 1.2;
const T_CARTEL = 1.6;
const T_MUERTE = 0.9;
const VIDAS = 3;

const esRio = (fila: number) => fila >= 2 && fila <= 6;
const esCarretera = (fila: number) => fila >= 8 && fila <= 12;

/** Factor de velocidad: +15 % del nivel 1 por nivel, tope ×2,2 (nivel 9). */
const factor = (nivel: number) => Math.min(1 + 0.15 * (nivel - 1), 2.2);
/** Segundos por intento: 30 en el nivel 1, −2 por nivel, mínimo 18. */
const tiempoMax = (nivel: number) => Math.max(18, 30 - 2 * (nivel - 1));

/** Módulo siempre positivo. */
const mod = (a: number, n: number) => ((a % n) + n) % n;

const DIRS: Partial<Record<KeyCode, readonly [number, number]>> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

type Causa = "atropello" | "agua" | "tiempo" | "golpe";

interface CarrilVivo {
  def: Carril;
  /** Px recorridos (con el signo de `dir`); se integra, nunca salta. */
  pos: number;
  /** Objetos del carril: ceil(640 / periodo). */
  n: number;
  /** n × periodo (el bucle, siempre ≥ 640). */
  largo: number;
  /** Ancho de cada objeto: celdas × 32. */
  ancho: number;
  /** Borde izquierdo de cada objeto, en px (se recalcula en cada update). */
  izq: number[];
  /** Solo la losa: 0 firme, 1 aviso, 2 hundida. */
  estado: number[];
}

/** Estado de solo lectura para una futura vista 3D (spec 16). */
export interface CruceSnapshot {
  readonly jugadora: {
    readonly x: number;
    readonly fila: number;
    readonly x0: number;
    readonly fila0: number;
    /** 0..1: progreso del salto; 0 si no salta. */
    readonly salto: number;
    readonly estado: "viva" | "salto" | "muerta" | "refugio";
    readonly causa: Causa | null;
  };
  readonly carriles: readonly {
    readonly fila: number;
    readonly dir: 1 | -1;
    readonly objeto: ObjetoId;
    readonly celdas: number;
    readonly izq: readonly number[];
    readonly estado: readonly number[];
  }[];
  readonly refugios: readonly boolean[];
  readonly tiempo: number;
  readonly tiempoMax: number;
  readonly nivel: number;
  readonly reloj: number;
}

// ── Dibujo (recetas de `specs/game-jam/cruce/diseno.md`) ──────────────────

const COLORES: Readonly<Record<string, string>> = {
  "#": INK,
  "+": LINE,
  o: SCREEN,
};

/** Sprite de filas de caracteres a escala `k`, esquina superior izquierda. */
function pintarSprite(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  filas: readonly string[],
  ox: number,
  oy: number,
  k: number,
) {
  for (let j = 0; j < filas.length; j++) {
    const row = filas[j];
    for (let i = 0; i < row.length; i++) {
      const color = COLORES[row[i]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + i * k, oy + j * k, k, k);
    }
  }
}

// Spec 28: cada sprite, a cada escala, se pinta una sola vez con `pintarSprite`
// en un canvas aparte y en cada cuadro se copia con un único `drawImage`: un
// `fillRect` con su `fillStyle` por píxel costaba cerca de mil llamadas de
// canvas por cuadro. Coordenadas enteras y sin escalar, así que el resultado es
// idéntico al píxel (lo comprueba el proyecto Playwright `pixel`).
type Lienzo = OffscreenCanvas | HTMLCanvasElement;
const spritesListos = new WeakMap<readonly string[], Map<number, Lienzo>>();

function lienzoDe(ancho: number, alto: number): Lienzo {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(ancho, alto);
  }
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  return lienzo;
}

function spriteListo(filas: readonly string[], k: number): Lienzo | null {
  let escalas = spritesListos.get(filas);
  if (!escalas) {
    escalas = new Map();
    spritesListos.set(filas, escalas);
  }
  const hecho = escalas.get(k);
  if (hecho) return hecho;
  const ancho = Math.max(...filas.map((f) => f.length)) * k;
  const lienzo = lienzoDe(ancho, filas.length * k);
  const ctx = lienzo.getContext("2d") as
    CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) return null;
  pintarSprite(ctx, filas, 0, 0, k);
  escalas.set(k, lienzo);
  return lienzo;
}

/** Sprite de filas de caracteres a escala `k`, esquina superior izquierda. */
function dibujarSprite(
  ctx: CanvasRenderingContext2D,
  filas: readonly string[],
  px: number,
  py: number,
  k: number,
) {
  const ox = Math.round(px);
  const oy = Math.round(py);
  const lienzo = spriteListo(filas, k);
  if (!lienzo) {
    pintarSprite(ctx, filas, ox, oy, k);
    return;
  }
  // Sin escalar no interpola, pero así queda garantizado aunque cambie.
  if (ctx.imageSmoothingEnabled) ctx.imageSmoothingEnabled = false;
  ctx.drawImage(lienzo, ox, oy);
}

/** Erizo de 12 × 11 a escala `k`, centrado en `cx`, con su borde de arriba en `top`. */
function dibujarErizo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  top: number,
  saltando: boolean,
  k: number,
) {
  dibujarSprite(ctx, saltando ? SPR.erizo2 : SPR.erizo1, cx - 6 * k, top, k);
}

// Spec 28: `ctx.font` obliga al navegador a analizar la cadena de la fuente;
// solo se fija cuando cambia. Cada canvas recuerda la última que se le puso
// (ningún otro código de Cruce toca `ctx.font`).
const fuenteActual = new WeakMap<CanvasRenderingContext2D, string>();

function fijarFuente(ctx: CanvasRenderingContext2D, fuente: string) {
  if (fuenteActual.get(ctx) === fuente) return;
  ctx.font = fuente;
  fuenteActual.set(ctx, fuente);
}

/** Texto en Press Start 2P, negro, con contorno del color de la pantalla. */
function texto(
  ctx: CanvasRenderingContext2D,
  font: string,
  s: string,
  x: number,
  y: number,
  px: number,
  contorno: number,
  align: CanvasTextAlign,
) {
  // Spec 28: el contorno sigue dibujándose directo. En caché (canvas aparte
  // + `drawImage`) los bordes suavizados cambiaban algún byte (spec 28,
  // Decisiones).
  fijarFuente(ctx, `${px}px ${font}`);
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  if (contorno > 0) {
    ctx.lineJoin = "round";
    ctx.lineWidth = contorno;
    ctx.strokeStyle = SCREEN;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = INK;
  ctx.fillText(s, x, y);
}

/** Lo fijo de las zonas: bandas del HUD, hierba y carretera. */
function pintarZonasFijas(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  W: number,
) {
  ctx.fillStyle = LINE;
  ctx.fillRect(0, 30, W, 2); // banda 0
  ctx.fillRect(0, 448, W, 2); // banda 14

  // Mediana y salida: hierba.
  for (const f of [7, FILA_SALIDA]) {
    const y0 = f * CELDA;
    for (let x = 0; x < W; x += 16) {
      ctx.fillRect(x + 6, y0 + 8, 2, 4);
      ctx.fillRect(x + 14, y0 + 20, 2, 4);
    }
  }

  // Carretera: bordes negros y rayas de carril.
  for (let f = 9; f <= 12; f++)
    for (let x = 8; x < W; x += 32) ctx.fillRect(x, f * CELDA - 1, 16, 2);
  ctx.fillStyle = INK;
  ctx.fillRect(0, 256, W, 2);
  ctx.fillRect(0, 414, W, 2);
}

// Spec 28: lo fijo de las zonas (unas 180 llamadas de canvas) se pinta una vez
// por ancho y se copia con un `drawImage`, como los sprites. No se solapa con
// las rayitas del río, así que el orden no cambia el resultado.
const zonasListas = new Map<number, Lienzo>();

function zonasFijasListas(W: number): Lienzo | null {
  const hecho = zonasListas.get(W);
  if (hecho) return hecho;
  const lienzo = lienzoDe(W, 480);
  const ctx = lienzo.getContext("2d") as
    CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) return null;
  pintarZonasFijas(ctx, W);
  zonasListas.set(W, lienzo);
  return lienzo;
}

/** Río con rayitas que se mueven, hierba, carretera y bandas del HUD. */
function dibujarZonas(ctx: CanvasRenderingContext2D, W: number, reloj: number) {
  const fijas = zonasFijasListas(W);
  if (fijas) {
    if (ctx.imageSmoothingEnabled) ctx.imageSmoothingEnabled = false;
    ctx.drawImage(fijas, 0, 0);
  } else {
    pintarZonasFijas(ctx, W);
  }

  // Río: rayitas de 14 × 2 cada 96 px, a 12 px/s en el sentido del carril.
  ctx.fillStyle = LINE;
  for (const c of CARRILES) {
    if (!esRio(c.fila)) continue;
    const y0 = c.fila * CELDA;
    const off = mod(c.dir * 12 * reloj, 96);
    for (let x = off - 96; x < W; x += 96) {
      ctx.fillRect(Math.round(x), y0 + 7, 14, 2);
      ctx.fillRect(Math.round(x + 48), y0 + 23, 14, 2);
    }
  }
}

/** Muro de la fila 1 con sus juntas y los 5 refugios (el erizo en los llenos). */
function dibujarMuro(
  ctx: CanvasRenderingContext2D,
  W: number,
  refugios: readonly boolean[],
) {
  for (let k = 0; k <= REFUGIO_X.length; k++) {
    const a = k === 0 ? 0 : REFUGIO_X[k - 1] + MEDIA_ABERTURA;
    const b = k === REFUGIO_X.length ? W : REFUGIO_X[k] - MEDIA_ABERTURA;
    ctx.fillStyle = INK;
    ctx.fillRect(a, 32, b - a, 32);
    ctx.fillStyle = SCREEN;
    ctx.fillRect(a, 41, b - a, 2);
    ctx.fillRect(a, 53, b - a, 2);
  }
  ctx.fillStyle = LINE;
  for (const cx of REFUGIO_X) {
    ctx.fillRect(cx - MEDIA_ABERTURA, 32, 2 * MEDIA_ABERTURA, 2);
    ctx.fillRect(cx - MEDIA_ABERTURA, 62, 2 * MEDIA_ABERTURA, 2);
  }
  refugios.forEach((lleno, i) => {
    if (lleno) dibujarErizo(ctx, REFUGIO_X[i], 37, false, 2);
  });
}

type Rect = readonly [
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
];

/** Recetas de rectángulos desde `izq` en el sentido del movimiento; `y` desde la fila. */
const RECETAS: Readonly<Record<Exclude<ObjetoId, "losa">, readonly Rect[]>> = {
  coche: [
    [INK, 2, 8, 60, 16],
    [INK, 14, 4, 32, 6],
    [SCREEN, 18, 6, 10, 4],
    [SCREEN, 32, 6, 10, 4],
    [LINE, 10, 22, 10, 6],
    [LINE, 46, 22, 10, 6],
    [SCREEN, 58, 12, 4, 4],
  ],
  camion: [
    [INK, 2, 6, 64, 20],
    [SCREEN, 4, 8, 60, 16],
    [LINE, 10, 16, 44, 2],
    [INK, 68, 10, 26, 16],
    [SCREEN, 84, 12, 8, 6],
    [LINE, 10, 23, 10, 5],
    [LINE, 40, 23, 10, 5],
    [LINE, 74, 23, 10, 5],
  ],
  moto: [
    [INK, 2, 14, 10, 10],
    [INK, 20, 14, 10, 10],
    [SCREEN, 5, 17, 4, 4],
    [SCREEN, 23, 17, 4, 4],
    [INK, 10, 16, 12, 3],
    [INK, 12, 11, 8, 5],
    [INK, 14, 4, 6, 6],
    [INK, 22, 10, 2, 6],
  ],
  tronco: [
    [INK, 2, 5, 124, 22],
    [LINE, 12, 11, 28, 2],
    [LINE, 52, 17, 36, 2],
    [LINE, 96, 11, 20, 2],
    [LINE, 30, 21, 24, 2],
    [SCREEN, 4, 9, 2, 14],
    [SCREEN, 122, 9, 2, 14],
  ],
  balsa: [
    [INK, 2, 5, 92, 22],
    [SCREEN, 6, 9, 18, 14],
    [SCREEN, 28, 9, 18, 14],
    [SCREEN, 50, 9, 18, 14],
    [SCREEN, 72, 9, 18, 14],
  ],
};

/** Un vehículo o una plataforma; con `dir = −1` la receta se espeja. */
function dibujarObjeto(
  ctx: CanvasRenderingContext2D,
  id: Exclude<ObjetoId, "losa">,
  izq: number,
  ancho: number,
  y0: number,
  dir: 1 | -1,
) {
  const base = Math.round(izq);
  for (const [color, rx, ry, w, h] of RECETAS[id]) {
    ctx.fillStyle = color;
    const px = dir === 1 ? base + rx : base + ancho - rx - w;
    ctx.fillRect(px, y0 + ry, w, h);
  }
}

/** Losa de tres piedras: firme, aviso (parpadea cada 0,1 s) o hundida (esquinas). */
function dibujarLosa(
  ctx: CanvasRenderingContext2D,
  izq: number,
  y0: number,
  estado: number,
  reloj: number,
) {
  const base = Math.round(izq);
  for (const sx of [2, 34, 66]) {
    const px = base + sx;
    const py = y0 + 6;
    ctx.fillStyle = INK;
    if (estado === 2) {
      ctx.fillRect(px, py, 4, 4);
      ctx.fillRect(px + 24, py, 4, 4);
      ctx.fillRect(px, py + 16, 4, 4);
      ctx.fillRect(px + 24, py + 16, 4, 4);
      continue;
    }
    ctx.fillRect(px, py, 28, 20);
    const hueca = estado === 1 && Math.floor(reloj * 10) % 2 === 1;
    ctx.fillStyle = hueca ? SCREEN : LINE;
    ctx.fillRect(px + 4, py + 4, 20, 12);
  }
}

/** Animaciones de 0,9 s de las cuatro muertes. */
function dibujarMuerte(
  ctx: CanvasRenderingContext2D,
  causa: Causa,
  t: number,
  x: number,
  y0: number,
) {
  const cx = Math.round(x);
  if (causa === "atropello") {
    // Seis fotogramas de 0,15 s: visible en el 0, el 2 y el 4.
    if (Math.floor(t / 0.15) % 2 === 1) return;
    ctx.fillStyle = INK;
    ctx.fillRect(cx - 14, y0 + 20, 28, 8);
    ctx.fillStyle = LINE;
    for (let s = 0; s < 4; s++) ctx.fillRect(cx - 11 + 7 * s, y0 + 14, 2, 6);
    return;
  }
  if (causa === "agua") {
    const cy = y0 + 16;
    const anillo = (lado: number) => {
      const h = lado / 2;
      ctx.fillStyle = INK;
      ctx.fillRect(cx - h, cy - h, lado, 2);
      ctx.fillRect(cx - h, cy + h - 2, lado, 2);
      ctx.fillRect(cx - h, cy - h, 2, lado);
      ctx.fillRect(cx + h - 2, cy - h, 2, lado);
    };
    anillo(10);
    if (t >= 0.3) anillo(18);
    if (t >= 0.6) {
      anillo(26);
      ctx.fillStyle = LINE;
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
    }
    return;
  }
  // Tiempo y golpe: el erizo se queda y parpadea.
  if (Math.floor(t * 8) % 2 === 0) dibujarErizo(ctx, x, y0 + 5, false, 2);
}

function crearCarril(def: Carril): CarrilVivo {
  const n = Math.ceil(640 / def.periodo);
  return {
    def,
    pos: 0,
    n,
    largo: n * def.periodo,
    ancho: OBJETOS[def.objeto].celdas * CELDA,
    izq: new Array<number>(n).fill(0),
    estado: new Array<number>(n).fill(0),
  };
}

export const cruce: GameFactory = (g) => {
  const { ctx, handlers } = g;

  const carriles = CARRILES.map(crearCarril);
  const porFila: (CarrilVivo | undefined)[] = [];
  for (const c of carriles) porFila[c.def.fila] = c;

  const refugios = [false, false, false, false, false];
  let reloj = 0;
  let score = 0;
  const puntosTexto = crearPuntosTexto(); // spec 28
  let lives = VIDAS;
  let level = 1;
  let ended = false;

  // Jugadora: `x` (centro) y `fila` son ya los de destino mientras salta.
  let x = X_SALIDA;
  let fila = FILA_SALIDA;
  let x0 = x;
  let fila0 = fila;
  let salto: number | null = null;
  let pendiente: KeyCode | null = null;
  let maxFila = FILA_SALIDA;
  let tiempo = tiempoMax(level);
  let muerte: { causa: Causa; t: number } | null = null;
  let refugioT: number | null = null;
  let rondaT: number | null = null;

  // Cartel centrado (`NIVEL n` o `+200`) y textos flotantes.
  let cartel = "";
  let cartelT = 0;
  const textos: { s: string; x: number; y: number; t: number }[] = [];

  const ponCartel = (s: string, t: number) => {
    cartel = s;
    cartelT = t;
  };

  const actualizarCarriles = (dt: number) => {
    const f = factor(level);
    for (const c of carriles) {
      const { dir, velocidad, fase, periodo } = c.def;
      c.pos += dir * velocidad * f * dt;
      const losa = OBJETOS[c.def.objeto].hunde;
      for (let i = 0; i < c.n; i++) {
        c.izq[i] = mod(fase + i * periodo + c.pos, c.largo) - 160;
        if (!losa) continue;
        // Las losas de un carril se desfasan para no hundirse a la vez.
        const u = mod(reloj + (i * CICLO_LOSA) / c.n, CICLO_LOSA);
        c.estado[i] = u < LOSA_FIRME ? 0 : u < LOSA_FIRME + LOSA_AVISO ? 1 : 2;
      }
    }
  };

  /** ¿Hay una plataforma (no hundida) bajo la jugadora en su fila de río? */
  const hayApoyo = (): boolean => {
    const c = porFila[fila];
    if (!c) return false;
    for (let i = 0; i < c.n; i++) {
      if (c.estado[i] === 2) continue;
      if (x >= c.izq[i] + 2 && x <= c.izq[i] + c.ancho - 2) return true;
    }
    return false;
  };

  /** ¿La hitbox de la jugadora toca un vehículo de su fila? */
  const atropellada = (): boolean => {
    const c = porFila[fila];
    if (!c) return false;
    for (let i = 0; i < c.n; i++) {
      if (x + 8 >= c.izq[i] + 2 && x - 8 <= c.izq[i] + c.ancho - 2) return true;
    }
    return false;
  };

  const morir = (causa: Causa) => {
    if (muerte) return;
    muerte = { causa, t: 0 };
    salto = null;
    pendiente = null;
    lives--;
    handlers.lives(lives);
  };

  const reaparecer = () => {
    x = X_SALIDA;
    fila = FILA_SALIDA;
    x0 = x;
    fila0 = fila;
    salto = null;
    pendiente = null;
    maxFila = FILA_SALIDA;
    tiempo = tiempoMax(level);
    muerte = null;
    refugioT = null;
  };

  const sumar = (puntos: number) => {
    score += puntos;
    handlers.score(score);
  };

  /** Índice de la abertura bajo `px`, o -1 si es muro. */
  const abertura = (px: number) =>
    REFUGIO_X.findIndex((cx) => Math.abs(px - cx) < MEDIA_ABERTURA);

  const entrar = (idx: number) => {
    refugios[idx] = true;
    const puntos = 50 + 10 * Math.floor(tiempo);
    textos.push({ s: `+${puntos}`, x: REFUGIO_X[idx], y: 48, t: 0 });
    sumar(puntos);
    if (refugios.every(Boolean)) sumar(200);
    refugioT = 0;
  };

  const siguienteNivel = () => {
    rondaT = null;
    refugios.fill(false);
    level++;
    handlers.level(level);
    ponCartel(`NIVEL ${level}`, T_CARTEL);
    reaparecer();
  };

  const aterrizar = () => {
    salto = null;
    if (fila === FILA_REFUGIOS) {
      const idx = abertura(x);
      x = REFUGIO_X[idx];
      if (refugios[idx]) morir("golpe");
      else entrar(idx);
      return;
    }
    // En el río, sin apoyo al aterrizar se ahoga (y no suma la fila).
    if (esRio(fila) && !hayApoyo()) return morir("agua");
    if (!esRio(fila)) x = X_MIN + CELDA * Math.round((x - X_MIN) / CELDA);
    if (fila >= 2 && fila <= 12 && fila < maxFila) {
      maxFila = fila;
      sumar(10);
    }
  };

  const saltar = (code: KeyCode) => {
    const d = DIRS[code];
    if (!d) return;
    const nx = x + d[0] * CELDA;
    const nf = fila + d[1];
    if (nf < FILA_REFUGIOS || nf > FILA_SALIDA) return;
    if (nx < X_MIN || nx > X_MAX) return;
    // Hacia la fila 1: un muro no deja saltar (ni vida ni tiempo).
    if (nf === FILA_REFUGIOS && abertura(nx) < 0) return;
    x0 = x;
    fila0 = fila;
    x = nx;
    fila = nf;
    salto = 0;
  };

  const view: CruceSnapshot = {
    jugadora: {
      get x() {
        return x;
      },
      get fila() {
        return fila;
      },
      get x0() {
        return x0;
      },
      get fila0() {
        return fila0;
      },
      get salto() {
        return salto === null ? 0 : Math.min(1, salto / SALTO);
      },
      get estado() {
        if (muerte) return "muerta";
        if (refugioT !== null || rondaT !== null) return "refugio";
        return salto !== null ? "salto" : "viva";
      },
      get causa() {
        return muerte ? muerte.causa : null;
      },
    },
    carriles: carriles.map((c) => ({
      fila: c.def.fila,
      dir: c.def.dir,
      objeto: c.def.objeto,
      celdas: OBJETOS[c.def.objeto].celdas,
      izq: c.izq,
      estado: c.estado,
    })),
    refugios,
    get tiempo() {
      return tiempo;
    },
    get tiempoMax() {
      return tiempoMax(level);
    },
    get nivel() {
      return level;
    },
    get reloj() {
      return reloj;
    },
  };

  actualizarCarriles(0);
  ponCartel("NIVEL 1", T_CARTEL);
  handlers.score(score);
  handlers.lives(lives);
  handlers.level(level);

  return {
    pauseOnScreenChange: true,

    snapshot: () => view,

    update(dt) {
      if (ended) return;

      // 1. Reloj, textos flotantes y cartel.
      reloj += dt;
      for (let i = textos.length - 1; i >= 0; i--) {
        const t = textos[i];
        t.t += dt;
        t.y -= 20 * dt;
        if (t.t >= 0.8) textos.splice(i, 1);
      }
      if (cartelT > 0) cartelT = Math.max(0, cartelT - dt);

      // 2. Carriles.
      actualizarCarriles(dt);

      // 3. Cuenta atrás de la ronda completa.
      if (rondaT !== null) {
        rondaT -= dt;
        if (rondaT <= 0) siguienteNivel();
        return;
      }

      // 4. Animación del refugio y reaparición.
      if (refugioT !== null) {
        refugioT += dt;
        if (refugioT >= T_REFUGIO) {
          refugioT = null;
          if (refugios.every(Boolean)) {
            rondaT = T_RONDA;
            ponCartel("+200", T_RONDA);
          } else reaparecer();
        }
        return;
      }

      // Animación de la muerte (0,9 s): el tráfico sigue, el tiempo no.
      if (muerte) {
        muerte.t += dt;
        if (muerte.t >= T_MUERTE) {
          if (lives <= 0) {
            ended = true;
            g.end(score);
            return;
          }
          reaparecer();
        }
        return;
      }

      // 5. Jugadora viva: tiempo, salto y aterrizaje, pulsaciones.
      tiempo -= dt;
      if (tiempo <= 0) {
        tiempo = 0;
        return morir("tiempo");
      }

      if (salto !== null) {
        salto += dt;
        if (salto >= SALTO) {
          aterrizar();
          if (muerte || refugioT !== null) return;
          if (pendiente) {
            const p = pendiente;
            pendiente = null;
            saltar(p);
          }
        }
      }

      for (const code of g.pressed) {
        if (!DIRS[code]) continue;
        if (salto === null) saltar(code);
        else pendiente = code;
      }

      // Apoyo y arrastre en el río (solo quieta: saltando no la arrastra nada).
      if (salto === null && esRio(fila)) {
        if (!hayApoyo()) return morir("agua");
        const c = porFila[fila];
        if (c) x += c.def.dir * c.def.velocidad * factor(level) * dt;
        if (x < 10 || x > 470) return morir("agua");
      }

      // Vehículos: con la fila de destino, también en mitad del salto.
      if (esCarretera(fila) && atropellada()) morir("atropello");
    },

    draw() {
      ctx.fillStyle = SCREEN;
      ctx.fillRect(0, 0, g.W, g.H);

      dibujarZonas(ctx, g.W, reloj);
      dibujarMuro(ctx, g.W, refugios);

      // Objetos de los carriles (solo los que asoman al campo).
      for (const c of carriles) {
        const y0 = c.def.fila * CELDA;
        for (let i = 0; i < c.n; i++) {
          const izq = c.izq[i];
          if (izq >= g.W || izq + c.ancho <= 0) continue;
          if (c.def.objeto === "losa")
            dibujarLosa(ctx, izq, y0, c.estado[i], reloj);
          else dibujarObjeto(ctx, c.def.objeto, izq, c.ancho, y0, c.def.dir);
        }
      }

      // El erizo: oculto mientras está en un refugio (lo dibuja el muro).
      if (refugioT === null && rondaT === null) {
        if (muerte) {
          dibujarMuerte(ctx, muerte.causa, muerte.t, x, fila * CELDA);
        } else {
          const p = salto === null ? 1 : Math.min(1, salto / SALTO);
          const cx = x0 + (x - x0) * p;
          const fy = (fila0 + (fila - fila0) * p) * CELDA;
          if (salto !== null) {
            ctx.fillStyle = LINE;
            ctx.fillRect(Math.round(cx - 7), Math.round(fy + 27), 14, 2);
          }
          const alza = salto === null ? 0 : 8 * Math.sin(Math.PI * p);
          dibujarErizo(ctx, cx, fy + 5 - alza, salto !== null, 2);
        }
      }

      // Textos flotantes y cartel.
      for (const t of textos) texto(ctx, g.font, t.s, t.x, t.y, 8, 4, "center");
      if (cartelT > 0)
        texto(ctx, g.font, cartel, g.W / 2, 250, 16, 6, "center");

      // HUD del canvas, lo último.
      texto(ctx, g.font, puntosTexto(score), 12, 22, 12, 0, "left");
      texto(ctx, g.font, `NIVEL ${level}`, g.W - 12, 22, 12, 0, "right");
      for (let i = 0; i < lives; i++)
        dibujarSprite(ctx, SPR.erizo1, 164 + 18 * i, 10, 1);
      texto(ctx, g.font, "TIEMPO", 12, 472, 8, 0, "left");
      ctx.fillStyle = INK;
      ctx.fillRect(68, 460, 280, 14);
      ctx.fillStyle = SCREEN;
      ctx.fillRect(70, 462, 276, 10);
      const parpadeo = tiempo <= 5 && Math.floor(reloj * 4) % 2 === 1;
      if (!parpadeo) {
        ctx.fillStyle = INK;
        ctx.fillRect(
          70,
          462,
          Math.round((276 * Math.max(0, tiempo)) / tiempoMax(level)),
          10,
        );
      }
    },
  };
};
