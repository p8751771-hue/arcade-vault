// Las cuatro cámaras (spec 16): una sola `PerspectiveCamera` que el rig mueve
// entre poses. General (todo el campo, quieta), tercera persona (detrás y por
// encima del personaje), primera persona (desde dentro) y libre (órbita con el
// ratón). Más la pose del monumento del ranking, fuera del ciclo de C.
//
// Spec 17: la cámara "vuelo" del modo libre (W A S D, Shift, Espacio y C con la
// partida en pausa). Arranca donde estaba la cámara, sin transición; al salir
// vuelve en 0,6 s a la de juego aunque la partida esté en pausa.
//
// Las transiciones usan el reloj real (`dt` de pared), no el del juego: con la
// partida terminada el juego está parado y la cámara sigue viajando al
// monumento. Con la partida en pausa, C cambia de cámara al instante.
import {
  MOUSE,
  Matrix4,
  PerspectiveCamera,
  Plane,
  Quaternion,
  Raycaster,
  Vector2,
  Vector3,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type {
  CameraInfo,
  CameraKind,
  FlyInput,
  Scene3DContext,
} from "../types";

export interface CameraTarget {
  /** Posición lógica del personaje (y lógica, hacia abajo). */
  x: number;
  y: number;
  z: number;
  /** Radianes, 0 = hacia la derecha del campo, en sentido lógico. */
  heading: number;
  /** false: la cámara se queda donde estaba (muerte, reaparición). */
  alive: boolean;
}

export interface RankingPose {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
  lookZ: number;
}

export interface CameraRigOptions {
  /** Las que tiene el juego. */
  kinds: readonly CameraInfo[];
  general?: { pitchDeg?: number; fovDeg?: number; maxHeight?: number };
  tercera?: { back?: number; up?: number; ahead?: number; fovDeg?: number };
  primera?: { eye?: number; fovDeg?: number };
  /** Pose del monumento, en coordenadas de la escena. */
  rankingPose: () => RankingPose;
}

export interface CameraRig {
  readonly camera: PerspectiveCamera;
  readonly kind: CameraKind;
  /** La primera persona está puesta: la escena oculta el modelo del personaje. */
  readonly hidesTarget: boolean;
  /** Una vez por cuadro. `realDt` en segundos de reloj; `frozen`: partida en pausa.
   *  Con la cámara "vuelo" llama a `setFly(ctx.fly, realDt)`. */
  update(realDt: number, target: Readonly<CameraTarget>, frozen: boolean): void;
  /** Un paso del vuelo libre (spec 17); solo actúa con la cámara "vuelo". */
  setFly(input: FlyInput, realDt: number): void;
  set(kind: CameraKind): void;
  showRanking(on: boolean): void;
  /** Tamaño CSS del canvas y campo lógico (recalcula la general). */
  resize(cssWidth: number, cssHeight: number): void;
  /** Rayo de la cámara activa contra el plano z = planeZ; coordenadas lógicas. */
  unproject(
    nx: number,
    ny: number,
    planeZ: number,
    out: { x: number; y: number },
  ): boolean;
  dispose(): void;
}

/** Duración de un cambio de cámara y del viaje al monumento, en segundos. */
export const CAMERA_TRANSITION_S = 0.6;
export const RANKING_TRANSITION_S = 1.2;
const FOLLOW_TAU = 0.15;
const TURN_TAU = 0.1;
const MARGIN_PX = 8;

/** Vuelo libre (spec 17). Unidades lógicas por segundo y segundos. */
export const FLY = {
  speed: 240,
  fastFactor: 3,
  accelTau: 0.15,
  /** Grados de giro por píxel de arrastre. */
  lookDegPerPx: 0.25,
  maxPitchDeg: 80,
  minZ: 4,
  /** Distancia máxima al centro del campo. */
  maxDistance: 1600,
} as const;

const DEG = Math.PI / 180;
const UP = new Vector3(0, 0, 1);

const smoothstep = (t: number) => t * t * (3 - 2 * t);
const follow = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);

export function createCameraRig(
  ctx: Scene3DContext,
  opts: CameraRigOptions,
): CameraRig {
  const general = {
    pitch: (opts.general?.pitchDeg ?? 30) * DEG,
    fov: opts.general?.fovDeg ?? 40,
    maxHeight: opts.general?.maxHeight ?? 48,
  };
  const tercera = {
    back: opts.tercera?.back ?? 140,
    up: opts.tercera?.up ?? 110,
    ahead: opts.tercera?.ahead ?? 80,
    fov: opts.tercera?.fovDeg ?? 60,
  };
  const primera = {
    eye: opts.primera?.eye ?? 16,
    fov: opts.primera?.fovDeg ?? 75,
  };
  const LIBRE_FOV = 50;
  const RANKING_FOV = 45;

  const camera = new PerspectiveCamera(general.fov, 1, 1, 5000);
  camera.up.copy(UP); // antes de crear los controles (calculan su giro con `up`)

  const controls = new OrbitControls(camera, ctx.pointerElement);
  controls.enabled = false;
  controls.enablePan = false;
  controls.minDistance = 150;
  controls.maxDistance = 1600;
  controls.minPolarAngle = 5 * DEG;
  controls.maxPolarAngle = 85 * DEG;
  // Con un juego que usa el ratón, el botón izquierdo es del juego.
  controls.mouseButtons = ctx.usesPointer
    ? { LEFT: null, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }
    : { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: null };

  // Estado. Todo lo temporal se reserva aquí: nada se crea por cuadro.
  let kind: CameraKind = "general";
  let ranking = false;
  let cssWidth = 1;
  let cssHeight = 1;
  let generalDistance = 800;
  let libreReady = false;

  const fromPos = new Vector3();
  const fromQuat = new Quaternion();
  let fromFov = general.fov;
  let elapsed = 0;
  let duration = 0; // 0 = sin transición

  const goalPos = new Vector3();
  const goalQuat = new Quaternion();
  let goalFov = general.fov;
  const look = new Vector3();
  const tmp = new Vector3();
  const tmp2 = new Vector3();
  const matrix = new Matrix4();
  const center = new Vector3();

  // Seguimiento amortiguado (tercera y primera).
  const followPos = new Vector3();
  const followLook = new Vector3();
  let followHeading = 0;
  let followReady = false;
  const lastTarget = { x: 0, y: 0, z: 0, heading: 0 };
  let hasTarget = false;

  // Vuelo libre: orientación, velocidad y temporales.
  let flyYaw = 0;
  let flyPitch = 0;
  let flyFov = general.fov;
  const flyVel = new Vector3();
  const flyGoal = new Vector3();
  const flyForward = new Vector3();
  const flyRight = new Vector3();

  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const hitPlane = new Plane(new Vector3(0, 0, 1), 0);
  const hit = new Vector3();

  const W = () => ctx.field.W;
  const H = () => ctx.field.H;

  const aimAt = (pos: Vector3, at: Vector3, out: Quaternion) => {
    matrix.lookAt(pos, at, UP);
    out.setFromRotationMatrix(matrix);
  };

  // Distancia mínima de la general que deja las cuatro esquinas del campo
  // (elevadas a la altura máxima de las figuras) con 8 px CSS de margen.
  const fitGeneral = () => {
    const aspect = cssWidth / cssHeight;
    const tanV =
      Math.tan((general.fov * DEG) / 2) *
      Math.max(0.5, 1 - (2 * MARGIN_PX) / cssHeight);
    const tanH =
      Math.tan((general.fov * DEG) / 2) *
      aspect *
      Math.max(0.5, 1 - (2 * MARGIN_PX) / cssWidth);
    const sin = Math.sin(general.pitch);
    const cos = Math.cos(general.pitch);
    // Ejes de la cámara: derecha (1,0,0); arriba (0, cos, sin); hacia atrás (0, -sin, cos).
    const fits = (d: number) => {
      for (let i = 0; i < 8; i++) {
        const px = (i & 1 ? W() : 0) - W() / 2;
        const py = (i & 2 ? H() : 0) - H() / 2;
        const pz = i & 4 ? general.maxHeight : 0;
        // Punto relativo a la cámara (en el centro + d · atrás).
        const rx = px;
        const ry = py + d * sin;
        const rz = pz - d * cos;
        const depth = -(ry * -sin + rz * cos); // distancia delante de la cámara
        if (depth <= 1) return false;
        const sx = rx;
        const sy = ry * cos + rz * sin;
        if (Math.abs(sx) > tanH * depth || Math.abs(sy) > tanV * depth)
          return false;
      }
      return true;
    };
    let lo = 10;
    let hi = 6000;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) hi = mid;
      else lo = mid;
    }
    generalDistance = hi;
  };

  const generalPose = (pos: Vector3, quat: Quaternion) => {
    center.set(W() / 2, H() / 2, 0);
    pos.set(
      center.x,
      center.y - generalDistance * Math.sin(general.pitch),
      generalDistance * Math.cos(general.pitch),
    );
    aimAt(pos, center, quat);
  };

  const rankingGoal = (pos: Vector3, quat: Quaternion) => {
    const p = opts.rankingPose();
    pos.set(p.x, p.y, p.z);
    look.set(p.lookX, p.lookY, p.lookZ);
    aimAt(pos, look, quat);
  };

  // Pose deseada del modo actual (sin transición), en goalPos / goalQuat / goalFov.
  const computeGoal = (realDt: number, frozen: boolean) => {
    if (ranking) {
      rankingGoal(goalPos, goalQuat);
      goalFov = RANKING_FOV;
      return;
    }
    if (kind === "general" || (kind === "libre" && !libreReady)) {
      generalPose(goalPos, goalQuat);
      goalFov = kind === "libre" ? LIBRE_FOV : general.fov;
      return;
    }
    if (kind === "libre") {
      goalPos.copy(camera.position);
      goalQuat.copy(camera.quaternion);
      goalFov = LIBRE_FOV;
      return;
    }
    if (kind === "vuelo") {
      goalPos.copy(camera.position);
      goalQuat.copy(camera.quaternion);
      goalFov = flyFov;
      return;
    }
    if (!hasTarget) {
      generalPose(goalPos, goalQuat);
      goalFov = general.fov;
      return;
    }
    const sy = sceneYOf(lastTarget.y);
    const reduced = ctx.reducedMotion();
    const instant = reduced || !followReady;
    if (kind === "tercera") {
      const dx = Math.cos(lastTarget.heading);
      const dy = -Math.sin(lastTarget.heading);
      tmp.set(
        lastTarget.x - dx * tercera.back,
        sy - dy * tercera.back,
        lastTarget.z + tercera.up,
      );
      tmp2.set(
        lastTarget.x + dx * tercera.ahead,
        sy + dy * tercera.ahead,
        lastTarget.z,
      );
      if (instant) {
        followPos.copy(tmp);
        followLook.copy(tmp2);
      } else if (!frozen) {
        const k = follow(realDt, FOLLOW_TAU);
        followPos.lerp(tmp, k);
        followLook.lerp(tmp2, k);
      }
      followReady = true;
      goalPos.copy(followPos);
      aimAt(goalPos, followLook, goalQuat);
      goalFov = tercera.fov;
      return;
    }
    // Primera persona: el ojo dentro del personaje; solo el giro se amortigua.
    let heading = lastTarget.heading;
    if (instant) followHeading = heading;
    else if (!frozen) {
      let delta = heading - followHeading;
      delta = Math.atan2(Math.sin(delta), Math.cos(delta));
      followHeading += delta * follow(realDt, TURN_TAU);
    }
    followReady = true;
    heading = followHeading;
    goalPos.set(lastTarget.x, sy, lastTarget.z + primera.eye);
    look.set(
      goalPos.x + Math.cos(heading) * 100,
      goalPos.y - Math.sin(heading) * 100,
      goalPos.z,
    );
    aimAt(goalPos, look, goalQuat);
    goalFov = primera.fov;
  };

  const sceneYOf = (logicalY: number) => H() - logicalY;

  const startTransition = (seconds: number) => {
    fromPos.copy(camera.position);
    fromQuat.copy(camera.quaternion);
    fromFov = camera.fov;
    elapsed = 0;
    duration = ctx.reducedMotion() ? 0 : seconds;
    followReady = false;
  };

  const leaveLibre = () => {
    controls.enabled = false;
    libreReady = false;
  };

  const enterLibre = () => {
    // Arranca en la pose de la general, con el centro en el centro del campo.
    libreReady = true;
    controls.target.set(W() / 2, H() / 2, 0);
    controls.enabled = true;
    controls.enableDamping = !ctx.reducedMotion();
    controls.update();
  };

  // El vuelo arranca en la pose actual de la cámara (sin transición).
  const enterFly = () => {
    camera.getWorldDirection(flyForward);
    flyPitch = Math.max(
      -FLY.maxPitchDeg * DEG,
      Math.min(FLY.maxPitchDeg * DEG, Math.asin(flyForward.z)),
    );
    flyYaw = Math.atan2(flyForward.y, flyForward.x);
    flyFov = camera.fov;
    flyVel.set(0, 0, 0);
    duration = 0;
  };

  const setFly = (input: FlyInput, realDt: number) => {
    if (kind !== "vuelo" || ranking) return;
    // Mirar: arrastre a la derecha gira a la derecha; hacia arriba, mira arriba.
    flyYaw -= input.lookDx * FLY.lookDegPerPx * DEG;
    flyPitch -= input.lookDy * FLY.lookDegPerPx * DEG;
    flyPitch = Math.max(
      -FLY.maxPitchDeg * DEG,
      Math.min(FLY.maxPitchDeg * DEG, flyPitch),
    );
    input.lookDx = 0;
    input.lookDy = 0;
    const cosP = Math.cos(flyPitch);
    flyForward.set(
      cosP * Math.cos(flyYaw),
      cosP * Math.sin(flyYaw),
      Math.sin(flyPitch),
    );
    flyRight.set(Math.sin(flyYaw), -Math.cos(flyYaw), 0);
    // Velocidad deseada: W / S en la dirección de la mirada, A / D de lado,
    // Espacio / C en vertical; en diagonal no va más rápido.
    flyGoal
      .copy(flyForward)
      .multiplyScalar(input.forward)
      .addScaledVector(flyRight, input.right);
    flyGoal.z += input.up;
    if (flyGoal.lengthSq() > 1) flyGoal.normalize();
    flyGoal.multiplyScalar(FLY.speed * (input.fast ? FLY.fastFactor : 1));
    flyVel.lerp(flyGoal, follow(realDt, FLY.accelTau));
    camera.position.addScaledVector(flyVel, realDt);
    // Límites: no atraviesa el suelo ni se aleja más de 1 600 del centro.
    if (camera.position.z < FLY.minZ) {
      camera.position.z = FLY.minZ;
      if (flyVel.z < 0) flyVel.z = 0;
    }
    center.set(W() / 2, H() / 2, 0);
    tmp.subVectors(camera.position, center);
    if (tmp.length() > FLY.maxDistance) {
      tmp.setLength(FLY.maxDistance);
      camera.position.addVectors(center, tmp);
    }
    look.addVectors(camera.position, flyForward);
    aimAt(camera.position, look, camera.quaternion);
  };

  // Primera colocación: la general.
  generalPose(camera.position, camera.quaternion);

  // La partida estaba en pausa en el último cuadro: C cambia al instante.
  let lastFrozen = false;

  return {
    camera,
    get kind() {
      return kind;
    },
    get hidesTarget() {
      return kind === "primera" && !ranking;
    },
    update(realDt, target, frozen) {
      if (target.alive) {
        lastTarget.x = target.x;
        lastTarget.y = target.y;
        lastTarget.z = target.z;
        lastTarget.heading = target.heading;
        hasTarget = true;
      }
      lastFrozen = frozen;
      computeGoal(realDt, frozen);

      if (duration > 0 && elapsed < duration) {
        elapsed = Math.min(duration, elapsed + realDt);
        const a = smoothstep(elapsed / duration);
        camera.position.lerpVectors(fromPos, goalPos, a);
        camera.quaternion.slerpQuaternions(fromQuat, goalQuat, a);
        camera.fov = fromFov + (goalFov - fromFov) * a;
      } else {
        duration = 0;
        if (kind === "vuelo" && !ranking) {
          setFly(ctx.fly, realDt);
        } else if (kind === "libre" && !ranking) {
          if (!libreReady) {
            camera.position.copy(goalPos);
            camera.quaternion.copy(goalQuat);
            enterLibre();
          }
          controls.enableDamping = !ctx.reducedMotion();
          controls.update(realDt);
        } else {
          camera.position.copy(goalPos);
          camera.quaternion.copy(goalQuat);
        }
        camera.fov = goalFov;
      }
      camera.updateProjectionMatrix();
    },
    setFly,
    set(next) {
      // "vuelo" vale en todos los juegos; las demás, solo si el juego las tiene.
      if (next !== "vuelo" && !opts.kinds.some((info) => info.kind === next))
        return;
      if (next === kind) return;
      if (kind === "libre") leaveLibre();
      const leavingFly = kind === "vuelo";
      kind = next;
      if (ranking) return; // se aplica al volver del monumento
      if (next === "vuelo") {
        enterFly();
        return;
      }
      startTransition(CAMERA_TRANSITION_S);
      // En pausa, al instante; salvo al volver del vuelo, que siempre viaja.
      if (lastFrozen && !leavingFly) duration = 0;
    },
    showRanking(on) {
      if (on === ranking) return;
      if (kind === "libre") leaveLibre();
      ranking = on;
      startTransition(on ? RANKING_TRANSITION_S : CAMERA_TRANSITION_S);
    },
    resize(width, height) {
      cssWidth = Math.max(1, width);
      cssHeight = Math.max(1, height);
      camera.aspect = cssWidth / cssHeight;
      fitGeneral();
      camera.updateProjectionMatrix();
    },
    unproject(nx, ny, planeZ, out) {
      ndc.set(nx * 2 - 1, 1 - ny * 2);
      raycaster.setFromCamera(ndc, camera);
      hitPlane.constant = -planeZ;
      if (!raycaster.ray.intersectPlane(hitPlane, hit)) return false;
      const x = hit.x;
      const y = H() - hit.y;
      if (x < 0 || x > W() || y < 0 || y > H()) return false;
      out.x = x;
      out.y = y;
      return true;
    },
    dispose() {
      controls.dispose();
    },
  };
}
