// Escena de prueba del spec 16 (`?skin3d=prueba`, solo fuera de producción).
// No lee el estado del juego: un "personaje" (pirámide de 4 caras) recorre una
// circunferencia alrededor del centro y tres poliedros de prueba esperan en el
// campo. Sirve para probar el kit entero: escenario, cámaras, HUD, indicadores,
// monumento del ranking, rebajas de rendimiento y liberación.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Mesh,
  Scene,
  type BufferGeometry,
} from "three";
import { createCameraRig, type CameraTarget } from "./kit/cameras";
import { disposeAll } from "./kit/dispose";
import { createEdgeKit } from "./kit/edges";
import { createFacetMaterial } from "./kit/facet-material";
import { createHud, drawPlatedText } from "./kit/hud";
import { createOffscreenMarkers, MARKER_NEAR } from "./kit/offscreen-markers";
import { createPerfMonitor } from "./kit/perf";
import { createRankingBoard } from "./kit/ranking-board";
import { createRenderer } from "./kit/renderer";
import { createStage } from "./kit/stage";
import type { CameraInfo, Scene3DContext, Scene3DFactory } from "./types";

const CAMERAS: readonly CameraInfo[] = [
  { kind: "general", label: "GENERAL", name: "cámara general" },
  { kind: "tercera", label: "TERCERA", name: "tercera persona" },
  { kind: "primera", label: "PRIMERA", name: "primera persona" },
  { kind: "libre", label: "LIBRE", name: "cámara libre" },
];

const ORBIT_RADIUS = 140;
const ORBIT_SECONDS = 8;
const CHARACTER = { base: 32, height: 24 };
const MAX_REAL_DT = 0.05;

export const prueba3d: Scene3DFactory = (ctx: Scene3DContext) => {
  const renderer = createRenderer(ctx.canvas); // sin WebGL lanza: fallback
  renderer.autoClear = false;
  const field = { W: ctx.field.W, H: ctx.field.H };
  const local: Scene3DContext = { ...ctx, field };

  const scene = new Scene();
  const edges = createEdgeKit();
  const stage = createStage(field, edges);
  scene.add(stage.root);

  // Monumento al norte del campo, mirando al campo (hacia abajo en lógico).
  const board = createRankingBoard(
    local,
    { x: field.W / 2, y: -260, facingDeg: 90 },
    edges,
    renderer,
  );
  scene.add(board.root);

  const rig = createCameraRig(local, {
    kinds: CAMERAS,
    general: { maxHeight: CHARACTER.height },
    primera: { eye: 0.8 * CHARACTER.height },
    rankingPose: () => board.pose(),
  });
  const hud = createHud(ctx.font, field);
  hud.setPainter((g, W, H, font) =>
    drawPlatedText(g, "PRUEBA 3D", 12, 12, 12, font),
  );
  const markers = createOffscreenMarkers(hud);
  const perf = createPerfMonitor();

  // Figuras: material por caras recortado al campo, con aristas.
  const figureMaterial = createFacetMaterial("claro", stage.clip);
  const figure = (geometry: BufferGeometry) => {
    const mesh = new Mesh(geometry, figureMaterial);
    mesh.add(edges.create(geometry, 20, stage.clip));
    scene.add(mesh);
    return mesh;
  };
  // Pirámide de base cuadrada (32 de lado) y 24 de alto.
  const characterGeometry = new ConeGeometry(
    (CHARACTER.base / 2) * Math.SQRT2,
    CHARACTER.height,
    4,
    1,
  );
  characterGeometry.rotateX(Math.PI / 2);
  characterGeometry.translate(0, 0, CHARACTER.height / 2);
  const character = figure(characterGeometry);

  const ico = new IcosahedronGeometry(24, 0);
  ico.translate(0, 0, 24);
  const hex = new CylinderGeometry(20, 20, 40, 6, 1);
  hex.rotateX(Math.PI / 2);
  hex.translate(0, 0, 20);
  const cube = new BoxGeometry(48, 48, 48);
  cube.translate(0, 0, 24);
  // Posiciones lógicas, relativas a los bordes (valen con el campo ancho).
  const props = [
    { mesh: figure(ico), x: () => 72, y: 80 },
    { mesh: figure(hex), x: () => field.W - 72, y: 96 },
    { mesh: figure(cube), x: () => field.W - 90, y: 400 },
  ];

  let angle = 0;
  let spin = 0;
  const target: CameraTarget = { x: 0, y: 0, z: 0, heading: 0, alive: true };
  let last = performance.now();
  let cssWidth = 1;
  let cssHeight = 1;
  let decorativeAnimations = true;

  const applyPerf = (level: number) => {
    if (level >= 1) renderer.setPixelRatio(1);
    if (level >= 2) edges.setThin(true);
    if (level >= 3) stage.decor.visible = false;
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

  return {
    cameras: CAMERAS,
    render(dt) {
      const now = performance.now();
      const realDt = Math.min(MAX_REAL_DT, (now - last) / 1000);
      if (perf.sample((now - last) / 1000)) applyPerf(perf.level);
      last = now;

      // El personaje solo avanza con la partida en marcha (dt > 0).
      angle += (dt * Math.PI * 2) / ORBIT_SECONDS;
      if (decorativeAnimations) spin += dt * 0.8;
      const cx = field.W / 2;
      const cy = field.H / 2;
      target.x = cx + Math.cos(angle) * ORBIT_RADIUS;
      target.y = cy + Math.sin(angle) * ORBIT_RADIUS;
      target.heading = angle + Math.PI / 2;
      character.position.set(target.x, field.H - target.y, 0);
      character.rotation.z = -target.heading;

      markers.begin();
      for (const prop of props) {
        const x = prop.x();
        prop.mesh.position.set(x, field.H - prop.y, 0);
        prop.mesh.rotation.z = spin;
        const near = Math.hypot(x - target.x, prop.y - target.y) < MARKER_NEAR;
        markers.point(x, field.H - prop.y, 24, near);
      }

      rig.update(realDt, target, dt === 0);
      character.visible = !rig.hidesTarget;
      markers.end(rig.camera, rig.kind !== "general");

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
    unproject: ctx.usesPointer
      ? (nx, ny, out) => rig.unproject(nx, ny, 0, out)
      : undefined,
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
