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
} from "./cruce-datos";
import type { GameFactory, KeyCode } from "./engine";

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

      // Dibujo mínimo (paso 4: el aspecto completo).
      ctx.fillStyle = INK;
      for (let k = 0; k <= REFUGIO_X.length; k++) {
        const a = k === 0 ? 0 : REFUGIO_X[k - 1] + MEDIA_ABERTURA;
        const b = k === REFUGIO_X.length ? g.W : REFUGIO_X[k] - MEDIA_ABERTURA;
        ctx.fillRect(a, 32, b - a, 32);
      }
      for (const c of carriles) {
        const y0 = c.def.fila * CELDA;
        ctx.fillStyle = esCarretera(c.def.fila) ? INK : LINE;
        for (let i = 0; i < c.n; i++)
          ctx.fillRect(c.izq[i] + 2, y0 + 5, c.ancho - 4, 22);
      }
      ctx.fillStyle = INK;
      refugios.forEach((lleno, i) => {
        if (lleno) ctx.fillRect(REFUGIO_X[i] - 10, 38, 20, 20);
      });
      if (refugioT === null && rondaT === null) {
        const p = salto === null ? 1 : Math.min(1, salto / SALTO);
        const dx = x0 + (x - x0) * p;
        const dy = (fila0 + (fila - fila0) * p) * CELDA;
        ctx.fillStyle = INK;
        ctx.fillRect(dx - 10, dy + 6, 20, 20);
      }

      ctx.font = `12px ${g.font}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(score.toLocaleString("de-DE"), 12, 22);
      ctx.textAlign = "right";
      ctx.fillText(`NIVEL ${level}`, g.W - 12, 22);
      if (cartelT > 0) {
        ctx.textAlign = "center";
        ctx.fillText(cartel, g.W / 2, 250);
      }
      for (const t of textos) {
        ctx.textAlign = "center";
        ctx.fillText(t.s, t.x, t.y);
      }
    },
  };
};
