// Eventos de CULEBRA 3D (spec 18). La escena los deduce del snapshot (casillas
// de antes y después de cada paso, vidas, nivel y la extra), sin contadores
// nuevos en el juego, y los anima con el `dt` del juego (0 en pausa): bocado,
// comida que resta, vida perdida (fantasmas y sacudida), ola de nivel y caída
// y "sonar" de la extra. Todo se crea al montar; nada por cuadro. Son
// animaciones decorativas: con movimiento reducido o la rebaja (4) no hay
// ninguna.
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  TetrahedronGeometry,
  type InstancedMesh,
  type Material,
  type Plane,
  type Scene,
} from "three";
import type { CulebraSnapshot } from "../culebra";
import type { EdgeKit } from "./kit/edges";
import { PALETTE_3D } from "./kit/palette";

/** Duraciones (s) y medidas (unidades) del spec 18. */
export const EVENT = {
  pulse: 0.12,
  pulseScale: 0.15,
  sink: 0.2,
  sinkDepth: 4,
  bits: 6,
  bitRadius: 4,
  bitLife: 0.4,
  bitRise: 16,
  bitSpread: 36,
  ghosts: 40,
  ghostLife: 0.6,
  ghostDrop: 24,
  ghostTiltDeg: 40,
  shakeLife: 0.25,
  shake: 4,
  waveLife: 0.8,
  waveSpeed: 600,
  waveRise: 3,
  waveBand: 24,
  fallLife: 0.3,
  fallFrom: 120,
  ringLife: 0.6,
  ringFrom: 12,
  ringTo: 72,
  ringBits: 8,
} as const;
const BIT_POOL = 24;

export interface EventsOptions {
  scene: Scene;
  edges: EdgeKit;
  clip: Plane[];
  claro: Material;
  oscuro: Material;
  /** Geometría del bloque del cuerpo (para los fantasmas). */
  bodyGeometry: BufferGeometry;
  /** Puntos de la rejilla y sus posiciones (x, y de la escena) y altura. */
  dots: InstancedMesh;
  dotBase: Float32Array;
  dotZ: number;
  /** Lógico → escena. */
  cellX(c: number): number;
  cellY(c: number): number;
}

export interface CulebraEvents {
  /** Una vez por cuadro, antes de colocar los modelos. */
  observe(snap: CulebraSnapshot, enabled: boolean): void;
  /** Avanza las animaciones con el `dt` del juego; `enabled` false las corta. */
  update(dt: number, enabled: boolean): void;
  /** Escala de la cabeza (bocado). */
  readonly headScale: number;
  /** Cuánto se hunde la cabeza (comida que resta). */
  readonly headSink: number;
  /** Altura extra de la comida extra mientras cae. */
  readonly extraLift: number;
  /** Desplazamiento de la sacudida de cámara (escena). */
  readonly shakeX: number;
  readonly shakeY: number;
}

const easeOutQuad = (u: number) => 1 - (1 - u) * (1 - u);

export function createCulebraEvents(opts: EventsOptions): CulebraEvents {
  const { scene, edges, clip } = opts;
  const root = new Group();
  scene.add(root);

  // Estado anterior (arrays preasignados).
  const prevCells = new Int16Array(EVENT.ghosts * 2);
  let prevCount = 0;
  let prevHead: unknown = null;
  let prevLives = -1;
  let prevLevel = -1;
  let prevExtra = false;
  const prevMain = { x: -1, y: -1, base: 0 };
  const prevExtraFood = { x: -1, y: -1, base: 0 };
  const prevFoods = [prevMain, prevExtraFood];

  // Bocado y hundimiento.
  let pulseT = -1;
  let sinkT = -1;

  // Tetraedros.
  const bitGeometry = new TetrahedronGeometry(EVENT.bitRadius, 0);
  const bits: {
    mesh: Mesh;
    t: number;
    x: number;
    y: number;
    dx: number;
    dy: number;
  }[] = [];
  for (let i = 0; i < BIT_POOL; i++) {
    const mesh = new Mesh(bitGeometry, opts.claro);
    mesh.add(edges.create(bitGeometry, 20, clip));
    mesh.visible = false;
    root.add(mesh);
    bits.push({ mesh, t: -1, x: 0, y: 0, dx: 0, dy: 0 });
  }
  let nextBit = 0;

  // Fantasmas de la culebra anterior.
  const ghosts: Mesh[] = [];
  for (let i = 0; i < EVENT.ghosts; i++) {
    const mesh = new Mesh(opts.bodyGeometry, opts.claro);
    mesh.add(edges.create(opts.bodyGeometry, 20, clip));
    mesh.visible = false;
    root.add(mesh);
    ghosts.push(mesh);
  }
  let ghostT = -1;
  let ghostCount = 0;

  // Sacudida, ola, caída y anillo.
  let shakeT = -1;
  let shakeX = 0;
  let shakeY = 0;
  let waveT = -1;
  let waveX = 0;
  let waveY = 0;
  let fallT = -1;
  let ringT = -1;
  const ringGeometry = new BufferGeometry();
  ringGeometry.setAttribute(
    "position",
    new Float32BufferAttribute([4, 0, 0, -3, 3, 0, -3, -3, 0], 3),
  );
  const ringMaterial = new MeshBasicMaterial({
    color: PALETTE_3D.line,
    side: DoubleSide,
  });
  const ring = new Group();
  for (let k = 0; k < EVENT.ringBits; k++) {
    const tri = new Mesh(ringGeometry, ringMaterial);
    tri.rotation.z = (k / EVENT.ringBits) * Math.PI * 2;
    ring.add(tri);
  }
  ring.visible = false;
  root.add(ring);
  const matrix = new Matrix4();

  const placeRing = (r: number) => {
    for (let k = 0; k < EVENT.ringBits; k++) {
      const a = (k / EVENT.ringBits) * Math.PI * 2;
      ring.children[k].position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
    }
  };

  const burst = (x: number, y: number, material: Material) => {
    for (let k = 0; k < EVENT.bits; k++) {
      const bit = bits[nextBit];
      nextBit = (nextBit + 1) % BIT_POOL;
      const a = (k / EVENT.bits) * Math.PI * 2;
      bit.t = 0;
      bit.x = x;
      bit.y = y;
      bit.dx = Math.cos(a) * EVENT.bitSpread;
      bit.dy = Math.sin(a) * EVENT.bitSpread;
      bit.mesh.material = material;
      bit.mesh.visible = true;
    }
  };

  const resetDots = () => {
    const n = opts.dotBase.length / 2;
    for (let k = 0; k < n; k++) {
      matrix.makeTranslation(
        opts.dotBase[k * 2],
        opts.dotBase[k * 2 + 1],
        opts.dotZ,
      );
      opts.dots.setMatrixAt(k, matrix);
    }
    opts.dots.instanceMatrix.needsUpdate = true;
  };

  const stopAll = () => {
    pulseT = sinkT = shakeT = fallT = ringT = ghostT = -1;
    shakeX = shakeY = 0;
    for (const bit of bits) {
      bit.t = -1;
      bit.mesh.visible = false;
    }
    for (const ghost of ghosts) ghost.visible = false;
    ring.visible = false;
    if (waveT >= 0) {
      waveT = -1;
      resetDots();
    }
  };

  return {
    observe(snap, enabled) {
      const snake = snap.snake;
      const head = snake[0];
      const stepped = head !== prevHead;
      if (prevLives >= 0 && enabled) {
        if (snap.lives < prevLives) {
          // Vida perdida: la culebra anterior cae mientras la nueva ya está.
          ghostT = 0;
          ghostCount = prevCount;
          for (let i = 0; i < EVENT.ghosts; i++) {
            const ghost = ghosts[i];
            ghost.visible = i < ghostCount;
            if (!ghost.visible) continue;
            ghost.position.set(
              opts.cellX(prevCells[i * 2]),
              opts.cellY(prevCells[i * 2 + 1]),
              0,
            );
            ghost.rotation.set(0, 0, 0);
          }
          shakeT = 0;
        } else if (stepped) {
          const hx = head[0];
          const hy = head[1];
          for (const food of prevFoods) {
            if (food.base === 0 || food.x !== hx || food.y !== hy) continue;
            const x = opts.cellX(hx);
            const y = opts.cellY(hy);
            if (food.base > 0) {
              pulseT = 0;
              burst(x, y, opts.claro);
            } else {
              sinkT = 0;
              burst(x, y, opts.oscuro);
            }
          }
        }
        if (snap.level > prevLevel) {
          waveT = 0;
          waveX = opts.cellX(head[0]);
          waveY = opts.cellY(head[1]);
        }
        if (snap.extra && !prevExtra) {
          fallT = 0;
          ringT = 0;
          placeRing(EVENT.ringFrom);
          ring.position.set(
            opts.cellX(snap.extra.cell[0]),
            opts.cellY(snap.extra.cell[1]),
            0.5,
          );
        }
      }
      // Guarda el estado para el cuadro siguiente.
      prevHead = head;
      prevLives = snap.lives;
      prevLevel = snap.level;
      prevExtra = snap.extra !== null;
      prevCount = Math.min(EVENT.ghosts, snake.length);
      for (let i = 0; i < prevCount; i++) {
        prevCells[i * 2] = snake[i][0];
        prevCells[i * 2 + 1] = snake[i][1];
      }
      const main = snap.main;
      prevMain.base = main ? main.type.base : 0;
      prevMain.x = main ? main.cell[0] : -1;
      prevMain.y = main ? main.cell[1] : -1;
      const extra = snap.extra;
      prevExtraFood.base = extra ? extra.type.base : 0;
      prevExtraFood.x = extra ? extra.cell[0] : -1;
      prevExtraFood.y = extra ? extra.cell[1] : -1;
    },
    update(dt, enabled) {
      if (!enabled) {
        stopAll();
        return;
      }
      if (pulseT >= 0 && (pulseT += dt) >= EVENT.pulse) pulseT = -1;
      if (sinkT >= 0 && (sinkT += dt) >= EVENT.sink) sinkT = -1;
      if (fallT >= 0 && (fallT += dt) >= EVENT.fallLife) fallT = -1;

      for (const bit of bits) {
        if (bit.t < 0) continue;
        bit.t += dt;
        const u = bit.t / EVENT.bitLife;
        if (u >= 1) {
          bit.t = -1;
          bit.mesh.visible = false;
          continue;
        }
        bit.mesh.position.set(
          bit.x + bit.dx * u,
          bit.y + bit.dy * u,
          8 + EVENT.bitRise * Math.sin(Math.PI * u) - 8 * u,
        );
        bit.mesh.rotation.set(u * 6, u * 4, 0);
      }

      if (ghostT >= 0) {
        ghostT += dt;
        const u = Math.min(1, ghostT / EVENT.ghostLife);
        const tilt = (EVENT.ghostTiltDeg * Math.PI * u) / 180;
        for (let i = 0; i < ghostCount; i++) {
          const ghost = ghosts[i];
          ghost.position.z = -EVENT.ghostDrop * u * u;
          ghost.rotation.set(i % 2 ? tilt : 0, i % 2 ? 0 : tilt, 0);
          ghost.visible = u < 1;
        }
        if (u >= 1) ghostT = -1;
      }

      shakeX = shakeY = 0;
      if (shakeT >= 0) {
        shakeT += dt;
        const u = shakeT / EVENT.shakeLife;
        if (u >= 1) shakeT = -1;
        else {
          const a = EVENT.shake * (1 - u);
          shakeX = a * Math.sin(u * 60);
          shakeY = a * Math.cos(u * 47);
        }
      }

      if (waveT >= 0) {
        waveT += dt;
        if (waveT >= EVENT.waveLife) {
          waveT = -1;
          resetDots();
        } else {
          const front = EVENT.waveSpeed * waveT;
          const n = opts.dotBase.length / 2;
          for (let k = 0; k < n; k++) {
            const x = opts.dotBase[k * 2];
            const y = opts.dotBase[k * 2 + 1];
            const d = Math.hypot(x - waveX, y - waveY);
            const lift =
              EVENT.waveRise *
              Math.max(0, 1 - Math.abs(d - front) / EVENT.waveBand);
            matrix.makeTranslation(x, y, opts.dotZ + lift);
            opts.dots.setMatrixAt(k, matrix);
          }
          opts.dots.instanceMatrix.needsUpdate = true;
        }
      }

      if (ringT >= 0) {
        ringT += dt;
        const u = ringT / EVENT.ringLife;
        ring.visible = u < 1;
        if (u >= 1) ringT = -1;
        else {
          placeRing(EVENT.ringFrom + (EVENT.ringTo - EVENT.ringFrom) * u);
        }
      }
    },
    get headScale() {
      return pulseT >= 0
        ? 1 + EVENT.pulseScale * Math.sin((Math.PI * pulseT) / EVENT.pulse)
        : 1;
    },
    get headSink() {
      return sinkT >= 0
        ? EVENT.sinkDepth * Math.sin((Math.PI * sinkT) / EVENT.sink)
        : 0;
    },
    get extraLift() {
      return fallT >= 0
        ? EVENT.fallFrom * (1 - easeOutQuad(fallT / EVENT.fallLife))
        : 0;
    },
    get shakeX() {
      return shakeX;
    },
    get shakeY() {
      return shakeY;
    },
  };
}
