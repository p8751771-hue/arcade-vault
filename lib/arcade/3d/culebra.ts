// CULEBRA 3D (spec 18): el tablero de 20 × 20 como un recinto amurallado
// low-poly. La escena solo lee `CulebraSnapshot` (getters del juego) y nunca lo
// modifica: las reglas, las teclas y la puntuación son las de 2D. Los modelos
// saltan de casilla en casilla como en 2D; solo la cámara se suaviza.
import {
  type BufferGeometry,
  type Material,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Scene,
} from "three";
import {
  BLINK_STEP,
  FLOAT_OFFSETS,
  FLOAT_STEP,
  HUD,
  MAX_QUEUE,
  N,
  S,
  type CulebraFoodView,
  type CulebraSnapshot,
} from "../culebra";
import { EXTRA_BLINK, FOODS } from "../culebra-comidas";
import {
  bodyEdgeTemplate,
  bodyGeometry,
  box,
  eyesGeometry,
  FOOD_MODELS,
  headGeometry,
  merge,
  battlementsGeometry,
  pedestalGeometry,
  plazaGeometry,
  towerCapsGeometry,
  towersGeometry,
  treesGeometry,
  shadowGeometry,
  tailGeometry,
} from "./culebra-modelos";
import { createCameraRig, type CameraTarget } from "./kit/cameras";
import { disposeAll } from "./kit/dispose";
import { createEdgeKit } from "./kit/edges";
import { createFacetMaterial } from "./kit/facet-material";
import { createHud, drawPlatedText } from "./kit/hud";
import { createOffscreenMarkers, MARKER_NEAR } from "./kit/offscreen-markers";
import { css, PALETTE_3D } from "./kit/palette";
import { createPerfMonitor } from "./kit/perf";
import { createRankingBoard } from "./kit/ranking-board";
import { createRenderer } from "./kit/renderer";
import { createStage, WALL_HEIGHT, WALL_THICKNESS } from "./kit/stage";
import { createCulebraEvents } from "./culebra-eventos";
import { createKeyRose, ROSE_DIRS } from "./culebra-rosa";
import type { CameraInfo, Scene3DContext, Scene3DFactory } from "./types";

// Teclas relativas (spec 18): W A S D llegan al motor como flechas.
const KEY_ALIAS: Readonly<Record<string, string>> = {
  KeyW: "ArrowUp",
  KeyA: "ArrowLeft",
  KeyS: "ArrowDown",
  KeyD: "ArrowRight",
};
const RELATIVE_KEYS: ReadonlySet<string> = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

const CAMERAS: readonly CameraInfo[] = [
  { kind: "general", label: "GENERAL", name: "cámara general" },
  { kind: "tercera", label: "TERCERA", name: "tercera persona" },
  { kind: "primera", label: "PRIMERA", name: "primera persona" },
  { kind: "libre", label: "LIBRE", name: "cámara libre" },
];

const MAX_REAL_DT = 0.05;
const MAX_CELLS = N * N;
const BODY_EDGES = 24;
/** Hilada encima de la pared baja del kit: tramos de 48 y 16 de alto. */
const COURSE = { length: 48, height: 16 };
/** Puntos de la rejilla: 4 × 4 a z = 0,3 en cada cruce interior. */
const DOT = { size: 4, z: 0.3 };
/** Altura de la cabeza (para la general y la primera persona). */
const HEAD_HEIGHT = 20;
/** Monumento al norte, fuera del campo, mirando al sur (lógico). */
const MONUMENT = { y: -300, facingDeg: 90 };
/** Pose de fin de partida (lógico): la placa arriba a la derecha, libre del modal. */
const RANKING_EYE = { x: 330, y: 140, z: 230 };
const RANKING_LOOK = { x: 190, y: -280, z: 180 };
/** Las comidas se apoyan a z = 4 (sobre la peana si restan). */
const FOOD_Z = 4;
const SHADOW_Z = 0.4;
/** Primera persona: el ojo va 8 por delante (el hocico) y se suaviza 0,08 s. */
const EYE_AHEAD = 8;
const EYE_TAU = 0.08;
/** Altura del punto que siguen los indicadores (centro de la comida). */
const MARKER_Z = FOOD_Z + 8;

/** Centro de una casilla en lógico. */
const cellCenter = (c: number) => c * S + S / 2;

export const culebra3d: Scene3DFactory = (ctx: Scene3DContext) => {
  const snap = ctx.state as CulebraSnapshot;
  const renderer = createRenderer(ctx.canvas); // sin WebGL lanza: fallback
  renderer.autoClear = false;
  const field = { W: ctx.field.W, H: ctx.field.H };
  const local: Scene3DContext = { ...ctx, field };
  const sy = (logicalY: number) => field.H - logicalY;

  const scene = new Scene();
  const edges = createEdgeKit();
  const stage = createStage(field, edges);
  scene.add(stage.root);

  /** Rebaja (4): sin giro de las comidas ni animaciones de eventos. */
  let decorativeAnimations = true;

  const claro = createFacetMaterial("claro", stage.clip);
  const oscuro = createFacetMaterial("oscuro", stage.clip);
  const wallMaterial = createFacetMaterial("claro");

  // ------------------------------------------------------------ recinto
  // Hilada del muro (z 16–32): 10 tramos de 48 por lado y 4 esquinas de 12.
  const t = WALL_THICKNESS;
  const z0 = WALL_HEIGHT;
  const courseParts = [];
  for (let i = 0; i < N / 2; i++) {
    const x = i * COURSE.length + COURSE.length / 2;
    courseParts.push(
      box(COURSE.length, t, COURSE.height, x, field.H + t / 2, z0),
      box(COURSE.length, t, COURSE.height, x, -t / 2, z0),
      box(t, COURSE.length, COURSE.height, -t / 2, x, z0),
      box(t, COURSE.length, COURSE.height, field.W + t / 2, x, z0),
    );
  }
  for (const [x, y] of [
    [-t / 2, -t / 2],
    [field.W + t / 2, -t / 2],
    [-t / 2, field.H + t / 2],
    [field.W + t / 2, field.H + t / 2],
  ])
    courseParts.push(box(t, t, COURSE.height, x, y, z0));
  const courseGeometry = merge(courseParts);
  const course = new Mesh(courseGeometry, wallMaterial);
  course.add(edges.create(courseGeometry));
  scene.add(course);

  // Puntos de la rejilla: 361 instancias de un cuadrado plano.
  const dotGeometry = new PlaneGeometry(DOT.size, DOT.size);
  const dots = new InstancedMesh(
    dotGeometry,
    new MeshBasicMaterial({ color: PALETTE_3D.line }),
    (N - 1) * (N - 1),
  );
  const dotBase = new Float32Array((N - 1) * (N - 1) * 2);
  const matrix = new Matrix4();
  {
    let k = 0;
    for (let i = 1; i < N; i++)
      for (let j = 1; j < N; j++) {
        dotBase[k * 2] = i * S;
        dotBase[k * 2 + 1] = sy(j * S);
        matrix.makeTranslation(i * S, sy(j * S), DOT.z);
        dots.setMatrixAt(k++, matrix);
      }
  }
  scene.add(dots);

  // ------------------------------------------------------------ escenario
  // Decorado: torres con remates distintos, almenas, plaza y árboles. Cada
  // grupo del mismo tono es una sola geometría con una sola arista.
  const decor = new Group();
  const addDecor = (geometry: BufferGeometry, material: Material) => {
    const mesh = new Mesh(geometry, material);
    mesh.add(edges.create(geometry));
    decor.add(mesh);
    return mesh;
  };
  addDecor(towersGeometry(), wallMaterial);
  addDecor(towerCapsGeometry(), createFacetMaterial("oscuro"));
  addDecor(battlementsGeometry(field.W, field.H), wallMaterial);
  addDecor(
    treesGeometry(field.W / 2, field.H / 2),
    createFacetMaterial("oscuro"),
  );
  const plaza = addDecor(
    plazaGeometry(),
    new MeshBasicMaterial({ color: PALETTE_3D.surf }),
  );
  plaza.position.set(field.W / 2, sy(MONUMENT.y), DOT.z);
  scene.add(decor);

  // ------------------------------------------------------------ culebra
  const headGroup = new Mesh(headGeometry(), oscuro);
  headGroup.add(edges.create(headGroup.geometry, 20, stage.clip));
  const eyesGeo = eyesGeometry();
  const eyes = new Mesh(eyesGeo, claro);
  eyes.add(edges.create(eyesGeo, 20, stage.clip));
  headGroup.add(eyes);
  scene.add(headGroup);

  const bodyGeo = bodyGeometry();
  const body = new InstancedMesh(bodyGeo, claro, MAX_CELLS);
  body.count = 0;
  body.frustumCulled = false;
  scene.add(body);
  const bodyTemplate = bodyEdgeTemplate(bodyGeo);
  const bodyEdges = edges.createDynamic(MAX_CELLS * BODY_EDGES, stage.clip);
  scene.add(bodyEdges.group);

  const tailGeo = tailGeometry();
  const tail = new Mesh(tailGeo, claro);
  tail.add(edges.create(tailGeo, 20, stage.clip));
  scene.add(tail);

  // Reescribe instancias y aristas del cuerpo; solo al dar un paso.
  let lastHead: unknown = null;
  let occupied = 0;
  let lastLength = -1;
  const placeSnake = () => {
    const snake = snap.snake;
    if (snake[0] === lastHead && snake.length === lastLength) return;
    lastHead = snake[0];
    lastLength = snake.length;
    const head = snake[0];
    headGroup.position.set(cellCenter(head[0]), sy(cellCenter(head[1])), 0);
    headGroup.rotation.z = -Math.atan2(snap.dir[1], snap.dir[0]);
    const last = snake.length - 1;
    const tailCell = snake[last];
    const before = snake[last - 1];
    tail.position.set(cellCenter(tailCell[0]), sy(cellCenter(tailCell[1])), 0);
    tail.rotation.z = -Math.atan2(
      tailCell[1] - before[1],
      tailCell[0] - before[0],
    );
    const positions = bodyEdges.positions;
    let n = 0;
    for (let i = 1; i < last; i++) {
      const x = cellCenter(snake[i][0]);
      const y = sy(cellCenter(snake[i][1]));
      matrix.makeTranslation(x, y, 0);
      body.setMatrixAt(n, matrix);
      const base = n * BODY_EDGES * 6;
      for (let k = 0; k < BODY_EDGES * 6; k += 3) {
        positions[base + k] = bodyTemplate[k] + x;
        positions[base + k + 1] = bodyTemplate[k + 1] + y;
        positions[base + k + 2] = bodyTemplate[k + 2];
      }
      n++;
    }
    body.count = n;
    body.instanceMatrix.needsUpdate = true;
    bodyEdges.commit(n * BODY_EDGES);

    // Casillas vecinas de la cabeza ocupadas (muro, cuerpo o cola) para la rosa.
    occupied = 0;
    for (let k = 0; k < 4; k++) {
      const nx = head[0] + ROSE_DIRS[k][0];
      const ny = head[1] + ROSE_DIRS[k][1];
      let busy = nx < 0 || ny < 0 || nx >= N || ny >= N;
      for (let i = 1; i < snake.length && !busy; i++)
        busy = snake[i][0] === nx && snake[i][1] === ny;
      if (busy) occupied |= 1 << k;
    }
  };

  // ------------------------------------------------------------ eventos
  const events = createCulebraEvents({
    scene,
    edges,
    clip: stage.clip,
    claro,
    oscuro,
    bodyGeometry: bodyGeo,
    dots,
    dotBase,
    dotZ: DOT.z,
    cellX: (c) => cellCenter(c),
    cellY: (c) => sy(cellCenter(c)),
  });
  const animationsOn = () => decorativeAnimations && !ctx.reducedMotion();

  // ------------------------------------------------------------ comidas
  // Un grupo por tipo, creado al montar. La de siempre y la extra son de tipos
  // distintos ("siempre" / "extra"), así que nunca comparten grupo.
  const foodGroups = new Map<string, Group>();
  for (const food of FOODS) {
    const group = new Group();
    for (const part of FOOD_MODELS[food.id]()) {
      const material =
        part.tone === "claro"
          ? claro
          : part.tone === "oscuro"
            ? oscuro
            : [claro, oscuro];
      const mesh = new Mesh(part.geometry, material);
      mesh.add(edges.create(part.geometry, 20, stage.clip));
      group.add(mesh);
    }
    group.visible = false;
    scene.add(group);
    foodGroups.set(food.id, group);
  }
  const pedestalGeo = pedestalGeometry();
  const shadowGeo = shadowGeometry();
  const shadowMaterial = new MeshBasicMaterial({ color: PALETTE_3D.line });
  interface FoodSlot {
    group: Group | null;
    pedestal: Mesh;
    shadow: Mesh;
  }
  const makeSlot = (): FoodSlot => {
    const pedestal = new Mesh(pedestalGeo, oscuro);
    pedestal.add(edges.create(pedestalGeo, 20, stage.clip));
    const shadow = new Mesh(shadowGeo, shadowMaterial);
    pedestal.visible = false;
    shadow.visible = false;
    scene.add(pedestal, shadow);
    return { group: null, pedestal, shadow };
  };
  const mainSlot = makeSlot();
  const extraSlot = makeSlot();

  /** Coloca una comida (o la oculta con `food` null); `lift` suma a su z. */
  const placeFood = (
    slot: FoodSlot,
    food: CulebraFoodView | null,
    lift: number,
  ) => {
    const group = food ? (foodGroups.get(food.type.id) ?? null) : null;
    if (slot.group && slot.group !== group) slot.group.visible = false;
    slot.group = group;
    if (!food || !group) {
      slot.pedestal.visible = false;
      slot.shadow.visible = false;
      return;
    }
    const x = cellCenter(food.cell[0]);
    const y = sy(cellCenter(food.cell[1]));
    group.visible = true;
    group.position.set(x, y, FOOD_Z + lift);
    // Quietas con el frente hacia el sur con movimiento reducido o rebaja (4).
    group.rotation.z =
      decorativeAnimations && !ctx.reducedMotion()
        ? (snap.clock * Math.PI) / 2
        : -Math.PI / 2;
    const subtracts = food.type.base < 0;
    slot.pedestal.visible = subtracts;
    slot.shadow.visible = !subtracts;
    slot.pedestal.position.set(x, y, 0);
    slot.shadow.position.set(x, y, SHADOW_Z);
  };

  /** La extra está oculta en su parpadeo (misma fórmula que en 2D). */
  const extraHidden = (extra: CulebraFoodView) =>
    extra.ttl <= EXTRA_BLINK &&
    Math.floor((EXTRA_BLINK - extra.ttl) / BLINK_STEP) % 2 === 1;

  const placeFoods = () => {
    const bob = FLOAT_OFFSETS[Math.floor(snap.clock / FLOAT_STEP) % 4];
    placeFood(mainSlot, snap.main, -bob); // z hacia arriba: el signo cambia
    const extra = snap.extra;
    placeFood(
      extraSlot,
      extra && !extraHidden(extra) ? extra : null,
      events.extraLift,
    );
  };

  // ------------------------------------------------------------ monumento
  const board = createRankingBoard(
    local,
    { x: field.W / 2, y: MONUMENT.y, facingDeg: MONUMENT.facingDeg },
    edges,
    renderer,
  );
  scene.add(board.root);

  const rig = createCameraRig(local, {
    kinds: CAMERAS,
    general: { maxHeight: HEAD_HEIGHT + 4 },
    tercera: { back: 120, up: 130, ahead: 96, fovDeg: 60 },
    primera: { eye: 0.8 * HEAD_HEIGHT, fovDeg: 75 },
    rankingPose: () => ({
      x: RANKING_EYE.x,
      y: sy(RANKING_EYE.y),
      z: RANKING_EYE.z,
      lookX: RANKING_LOOK.x,
      lookY: sy(RANKING_LOOK.y),
      lookZ: RANKING_LOOK.z,
    }),
  });

  // ------------------------------------------------------------ HUD
  const hud = createHud(ctx.font, field);
  const rose = createKeyRose();
  const markers = createOffscreenMarkers(hud, 2);
  let shownScore = -1;
  let shownLives = -1;
  let shownLevel = -1;
  hud.setPainter((g, W, H, font) => {
    const top = HUD.textY - HUD.fontPx;
    drawPlatedText(
      g,
      snap.score.toLocaleString("de-DE"),
      HUD.margin,
      top,
      HUD.fontPx,
      font,
    );
    drawPlatedText(
      g,
      `NIVEL ${snap.level}`,
      W - HUD.margin,
      top,
      HUD.fontPx,
      font,
      "right",
    );
    for (let i = 0; i < snap.lives; i++) {
      const x = HUD.margin + i * HUD.lifeStep;
      g.fillStyle = css("screen");
      g.fillRect(x - 2, HUD.lifeY - 2, HUD.life + 4, HUD.life + 4);
      g.fillStyle = css("ink");
      g.fillRect(x, HUD.lifeY, HUD.life, HUD.life);
    }
    rose.paint(g, H);
  });
  const perf = createPerfMonitor();

  const target: CameraTarget = { x: 0, y: 0, z: 0, heading: 0, alive: true };
  let eyeX = 0;
  let eyeY = 0;
  let eyeReady = false;
  let last = performance.now();
  let cssWidth = 1;
  let cssHeight = 1;

  const applyPerf = (level: number) => {
    if (level >= 1) renderer.setPixelRatio(1);
    if (level >= 2) edges.setThin(true);
    if (level >= 3) stage.decor.visible = decor.visible = false;
    if (level >= 4) decorativeAnimations = false;
    resize(cssWidth, cssHeight);
  };

  const resize = (width: number, height: number) => {
    cssWidth = Math.max(1, width);
    cssHeight = Math.max(1, height);
    renderer.setSize(cssWidth, cssHeight, false);
    edges.setResolution(cssWidth, cssHeight);
    rig.resize(cssWidth, cssHeight);
    hud.resize(cssWidth, cssHeight, renderer.getPixelRatio());
  };

  // ------------------------------------------------------------ teclas relativas
  // En TERCERA y PRIMERA ← / → giran respecto a la cabeza (spec 18). Se traducen
  // a la flecha absoluta antes del motor: el juego no cambia.
  const relativeKeys = () =>
    (rig.kind === "tercera" || rig.kind === "primera") && !snap.ended;
  // Giros traducidos desde el último cuadro: el motor aún no los ha pasado a la
  // cola del juego (`pending`); se vacía en cada `render`.
  const injected: (readonly [number, number])[] = [];
  /** Dirección que tendrá la culebra tras los giros encolados (como el juego:
   *  como mucho MAX_QUEUE, y los de 180° se ignoran). */
  const plannedDir = (): [number, number] => {
    let dx = snap.dir[0];
    let dy = snap.dir[1];
    let n = 0;
    for (const queue of [snap.pending, injected])
      for (const [qx, qy] of queue) {
        if (n++ >= MAX_QUEUE) return [dx, dy];
        if (qx === -dx && qy === -dy) continue;
        dx = qx;
        dy = qy;
      }
    return [dx, dy];
  };
  const arrowOf = (dx: number, dy: number) =>
    dx > 0
      ? "ArrowRight"
      : dx < 0
        ? "ArrowLeft"
        : dy < 0
          ? "ArrowUp"
          : "ArrowDown";
  const mapKey = (code: string): string | null | undefined => {
    const key = KEY_ALIAS[code] ?? code;
    if (!RELATIVE_KEYS.has(key) || !relativeKeys()) return undefined;
    if (key === "ArrowUp" || key === "ArrowDown") return null; // recto / atrás
    const [dx, dy] = plannedDir();
    // Lógico con la y hacia abajo: izquierda de (dx, dy) = (dy, −dx).
    const turn =
      key === "ArrowLeft" ? ([dy, -dx] as const) : ([-dy, dx] as const);
    injected.push(turn);
    return arrowOf(turn[0], turn[1]);
  };

  return {
    cameras: CAMERAS,
    mapKey,
    render(dt) {
      injected.length = 0; // el motor ya los pasó a `pending` (o los descartó en pausa)
      const now = performance.now();
      const realDt = Math.min(MAX_REAL_DT, (now - last) / 1000);
      if (perf.sample((now - last) / 1000)) applyPerf(perf.level);
      last = now;

      const animate = animationsOn();
      events.observe(snap, animate);
      events.update(dt, animate);
      placeSnake();
      headGroup.scale.setScalar(events.headScale);
      headGroup.position.z = -events.headSink;
      placeFoods();
      if (
        snap.score !== shownScore ||
        snap.lives !== shownLives ||
        snap.level !== shownLevel
      ) {
        shownScore = snap.score;
        shownLives = snap.lives;
        shownLevel = snap.level;
        hud.invalidate();
      }

      const head = snap.snake[0];
      const dir = snap.dir;
      const hx = cellCenter(head[0]);
      const hy = cellCenter(head[1]);
      // Ojo de la primera persona: el hocico, suavizado para no saltar 24.
      const ex = hx + dir[0] * EYE_AHEAD;
      const ey = hy + dir[1] * EYE_AHEAD;
      if (!eyeReady || ctx.reducedMotion()) {
        eyeX = ex;
        eyeY = ey;
        eyeReady = true;
      } else {
        const k = 1 - Math.exp(-realDt / EYE_TAU);
        eyeX += (ex - eyeX) * k;
        eyeY += (ey - eyeY) * k;
      }
      const firstPerson = rig.kind === "primera";
      target.x = firstPerson ? eyeX : hx;
      target.y = firstPerson ? eyeY : hy;
      target.heading = Math.atan2(dir[1], dir[0]);
      target.alive = !snap.ended;
      rig.update(realDt, target, dt === 0);
      // Sacudida al perder una vida: solo en tercera y primera persona.
      if (rig.kind === "tercera" || rig.kind === "primera") {
        rig.camera.position.x += events.shakeX;
        rig.camera.position.y += events.shakeY;
      }
      headGroup.visible = !rig.hidesTarget;

      // Ayudas: rosa e indicadores en todas las cámaras salvo la general.
      const helpers = rig.kind !== "general" && !snap.ended;
      if (rose.update(rig.camera, dir, occupied, helpers, relativeKeys()))
        hud.invalidate();
      markers.begin();
      const main = snap.main;
      if (main) {
        const fx = cellCenter(main.cell[0]);
        const fy = cellCenter(main.cell[1]);
        const near = Math.hypot(fx - hx, fy - hy) < MARKER_NEAR;
        markers.point(fx, sy(fy), MARKER_Z, near, main.type.base < 0);
      }
      const extra = snap.extra;
      if (extra && !extraHidden(extra)) {
        const fx = cellCenter(extra.cell[0]);
        const fy = cellCenter(extra.cell[1]);
        const near = Math.hypot(fx - hx, fy - hy) < MARKER_NEAR;
        markers.point(fx, sy(fy), MARKER_Z, near, extra.type.base < 0);
      }
      markers.end(rig.camera, helpers);

      renderer.clear();
      renderer.render(scene, rig.camera);
      hud.render(renderer, realDt);
    },
    fieldResize(W, H) {
      field.W = W;
      field.H = H;
      stage.resize(W, H);
      board.fieldResize(H);
      hud.fieldResize(W, H);
      rig.resize(cssWidth, cssHeight);
    },
    setCamera(kind) {
      rig.set(kind);
      const info = CAMERAS.find((c) => c.kind === kind);
      if (info) hud.showCameraLabel(info.label);
    },
    setRanking(state) {
      board.setRanking(state);
    },
    showRanking(on) {
      rig.showRanking(on);
    },
    resize,
    dispose() {
      markers.dispose();
      hud.dispose();
      board.dispose();
      edges.dispose();
      disposeAll(scene, renderer, [rig]);
    },
  };
};
