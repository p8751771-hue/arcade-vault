// Ayudas de visión (spec 16): para cada posición que el juego pase en el
// cuadro, si cae fuera del encuadre dibuja en la capa de HUD un triángulo
// negro de 14 px lógicos en el borde de la pantalla, apuntando hacia ella. Si
// está a menos de 120 unidades del personaje (`near`), lleva además un
// contorno negro de 3 px. Las ayudas no cambian ninguna regla.
import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  type PerspectiveCamera,
} from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import type { Hud } from "./hud";
import { PALETTE_3D } from "./palette";

export const MARKER_SIZE = 14;
export const MARKER_NEAR = 120;
const NEAR_LINE_PX = 3;
const HOLLOW_LINE = 2;

export interface OffscreenMarkers {
  begin(): void;
  /** Un punto en coordenadas de la escena. `near`: a menos de 120 del personaje.
   *  `hollow` (spec 18): triángulo hueco, contorno negro de 2 px y relleno `#6e8677`. */
  point(x: number, y: number, z: number, near: boolean, hollow?: boolean): void;
  /** Coloca los indicadores con la cámara activa; `show` false los oculta todos. */
  end(camera: PerspectiveCamera, show: boolean): void;
  dispose(): void;
}

export function createOffscreenMarkers(hud: Hud, max = 8): OffscreenMarkers {
  const half = MARKER_SIZE / 2;
  // Triángulo que apunta hacia +x.
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(
      [half, 0, 0, -half, half, 0, -half, -half, 0],
      3,
    ),
  );
  const material = new MeshBasicMaterial({
    color: PALETTE_3D.ink,
    depthTest: false,
    depthWrite: false,
  });
  // Relleno del triángulo hueco: el mismo triángulo con 2 px menos de borde
  // (escalado desde el incentro, en x = half · (1 − √5) / (1 + √5), con radio
  // inscrito half · 2 / (1 + √5)).
  const incenter = (half * (1 - Math.sqrt(5))) / (1 + Math.sqrt(5));
  const inradius = (half * 2) / (1 + Math.sqrt(5));
  const shrink = Math.max(0, (inradius - HOLLOW_LINE) / inradius);
  const innerGeometry = geometry.clone();
  innerGeometry.translate(-incenter, 0, 0);
  innerGeometry.scale(shrink, shrink, 1);
  innerGeometry.translate(incenter, 0, 0);
  const innerMaterial = new MeshBasicMaterial({
    color: PALETTE_3D.screen,
    depthTest: false,
    depthWrite: false,
  });
  const o = 1.6; // contorno separado del triángulo
  const outline = new LineSegmentsGeometry().setPositions([
    half * o,
    0,
    0,
    -half * o,
    half * o,
    0,
    -half * o,
    half * o,
    0,
    -half * o,
    -half * o,
    0,
    -half * o,
    -half * o,
    0,
    half * o,
    0,
    0,
  ]);
  const lineMaterial = new LineMaterial({
    color: PALETTE_3D.ink,
    linewidth: NEAR_LINE_PX,
    worldUnits: false,
    depthTest: false,
  });

  const root = new Group();
  root.renderOrder = 11;
  hud.overlay.add(root);
  const items: { group: Group; ring: LineSegments2; inner: Mesh }[] = [];
  for (let i = 0; i < max; i++) {
    const group = new Group();
    const tri = new Mesh(geometry, material);
    tri.renderOrder = 11;
    const inner = new Mesh(innerGeometry, innerMaterial);
    inner.renderOrder = 12;
    inner.visible = false;
    const ring = new LineSegments2(outline, lineMaterial);
    ring.renderOrder = 11;
    group.add(tri, inner, ring);
    group.visible = false;
    root.add(group);
    items.push({ group, ring, inner });
  }

  const points = new Float32Array(max * 3);
  const nearFlags: boolean[] = new Array<boolean>(max).fill(false);
  const hollowFlags: boolean[] = new Array<boolean>(max).fill(false);
  let count = 0;
  const v = new Vector3();

  return {
    begin() {
      count = 0;
    },
    point(x, y, z, near, hollow = false) {
      if (count >= max) return;
      points[count * 3] = x;
      points[count * 3 + 1] = y;
      points[count * 3 + 2] = z;
      nearFlags[count] = near;
      hollowFlags[count] = hollow;
      count++;
    },
    end(camera, show) {
      const { W, H } = hud.field;
      lineMaterial.resolution.set(hud.cssWidth, hud.cssHeight);
      const tanV = Math.tan((camera.fov * Math.PI) / 360);
      const tanH = tanV * camera.aspect;
      const mx = 1 - MARKER_SIZE / (W / 2);
      const my = 1 - MARKER_SIZE / (H / 2);
      let used = 0;
      for (let i = 0; i < count && show; i++) {
        v.set(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]);
        v.applyMatrix4(camera.matrixWorldInverse);
        const ahead = -v.z;
        let dx = v.x / tanH;
        let dy = v.y / tanV;
        if (ahead > 0 && Math.abs(dx) <= ahead && Math.abs(dy) <= ahead)
          continue; // se ve: sin indicador
        if (ahead > 0) {
          dx /= ahead;
          dy /= ahead;
        }
        const len = Math.hypot(dx, dy);
        if (len < 1e-6) {
          dx = 0;
          dy = -1; // justo detrás: abajo
        }
        const s = Math.min(
          dx !== 0 ? mx / Math.abs(dx) : Infinity,
          dy !== 0 ? my / Math.abs(dy) : Infinity,
        );
        const nx = dx * s;
        const ny = dy * s;
        const item = items[used++];
        item.group.visible = true;
        item.ring.visible = nearFlags[i];
        item.inner.visible = hollowFlags[i];
        item.group.position.set(((nx + 1) / 2) * W, ((ny + 1) / 2) * H, 0);
        item.group.rotation.z = Math.atan2(ny * H, nx * W);
      }
      for (let i = used; i < items.length; i++) items[i].group.visible = false;
    },
    dispose() {
      hud.overlay.remove(root);
      geometry.dispose();
      material.dispose();
      innerGeometry.dispose();
      innerMaterial.dispose();
      outline.dispose();
      lineMaterial.dispose();
    },
  };
}
