// Aristas negras (spec 16): `EdgesGeometry` → `LineSegments2` con
// `LineMaterial` negro de 2 px de pantalla. Cada figura lleva sus aristas como
// hijo, así se lee la forma desde cualquier ángulo. Para la rebaja de
// rendimiento existe la variante `LineSegments` de 1 px: cada arista guarda las
// dos y el kit enseña una u otra.
import {
  BufferAttribute,
  BufferGeometry,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  type Plane,
} from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { PALETTE_3D } from "./palette";

/** Grosor de las aristas en px CSS. */
export const EDGE_WIDTH = 2;

/**
 * Aristas que cambian (spec 18): un búfer de capacidad fija que la escena
 * reescribe en sitio (p. ej. el cuerpo de la culebra en cada paso). La versión
 * de 2 px y la de 1 px comparten el mismo `Float32Array`.
 */
export interface DynamicEdges {
  /** Grupo con las dos versiones (la rebaja elige una). */
  readonly group: Group;
  /** 6 floats por segmento (x1, y1, z1, x2, y2, z2), en coordenadas del grupo. */
  readonly positions: Float32Array;
  /** Dibuja los `count` primeros segmentos y sube el búfer a la GPU. */
  commit(count: number): void;
}

export interface EdgeKit {
  /** Aristas de `geometry` (ángulo mínimo entre caras en grados) como un grupo hijo. */
  create(
    geometry: BufferGeometry,
    thresholdDeg?: number,
    clip?: Plane[],
  ): Group;
  /** Aristas reescribibles con capacidad para `capacity` segmentos (spec 18). */
  createDynamic(capacity: number, clip?: Plane[]): DynamicEdges;
  /** Tamaño del canvas en px CSS (los `LineMaterial` lo necesitan). */
  setResolution(cssWidth: number, cssHeight: number): void;
  /** Rebaja: aristas de 1 px (`LineSegments`) en vez de 2 px. */
  setThin(thin: boolean): void;
  dispose(): void;
}

interface Entry {
  wide: LineSegments2;
  thin: LineSegments;
}

export function createEdgeKit(): EdgeKit {
  const entries: Entry[] = [];
  // Un material por conjunto de planos de recorte (normalmente dos: sin recorte
  // y con los cuatro bordes del campo).
  const wideMaterials = new Map<Plane[] | undefined, LineMaterial>();
  const thinMaterials = new Map<Plane[] | undefined, LineBasicMaterial>();
  const geometries: BufferGeometry[] = [];
  let thin = false;
  let width = 1;
  let height = 1;

  const wideMaterial = (clip?: Plane[]) => {
    let material = wideMaterials.get(clip);
    if (!material) {
      material = new LineMaterial({
        color: PALETTE_3D.ink,
        linewidth: EDGE_WIDTH,
        worldUnits: false,
      });
      material.resolution.set(width, height);
      if (clip) material.clippingPlanes = clip;
      wideMaterials.set(clip, material);
    }
    return material;
  };
  const thinMaterial = (clip?: Plane[]) => {
    let material = thinMaterials.get(clip);
    if (!material) {
      material = new LineBasicMaterial({ color: PALETTE_3D.ink });
      if (clip) material.clippingPlanes = clip;
      thinMaterials.set(clip, material);
    }
    return material;
  };

  return {
    create(geometry, thresholdDeg = 20, clip) {
      const edges = new EdgesGeometry(geometry, thresholdDeg);
      const segments = new LineSegmentsGeometry().fromEdgesGeometry(edges);
      geometries.push(edges, segments);
      const wide = new LineSegments2(segments, wideMaterial(clip));
      const thinLines = new LineSegments(edges, thinMaterial(clip));
      wide.visible = !thin;
      thinLines.visible = thin;
      // Las aristas no se eligen con el ratón ni bloquean rayos.
      wide.raycast = () => {};
      thinLines.raycast = () => {};
      const group = new Group();
      group.add(wide, thinLines);
      entries.push({ wide, thin: thinLines });
      return group;
    },
    createDynamic(capacity, clip) {
      const positions = new Float32Array(Math.max(1, capacity) * 6);
      // `setPositions` usa el array recibido sin copiarlo (three 0.187).
      const segments = new LineSegmentsGeometry().setPositions(positions);
      const lineGeometry = new BufferGeometry();
      const attribute = new BufferAttribute(positions, 3);
      lineGeometry.setAttribute("position", attribute);
      geometries.push(segments, lineGeometry);
      const wide = new LineSegments2(segments, wideMaterial(clip));
      const thinLines = new LineSegments(lineGeometry, thinMaterial(clip));
      // Su caja se calculó vacía: sin recorte por el encuadre.
      wide.frustumCulled = false;
      thinLines.frustumCulled = false;
      wide.visible = !thin;
      thinLines.visible = thin;
      wide.raycast = () => {};
      thinLines.raycast = () => {};
      const group = new Group();
      group.add(wide, thinLines);
      entries.push({ wide, thin: thinLines });
      const start = segments.getAttribute("instanceStart") as unknown as {
        data: { needsUpdate: boolean };
      };
      const commit = (count: number) => {
        const n = Math.max(0, Math.min(capacity, count));
        segments.instanceCount = n;
        start.data.needsUpdate = true;
        lineGeometry.setDrawRange(0, n * 2);
        attribute.needsUpdate = true;
      };
      commit(0);
      return { group, positions, commit };
    },
    setResolution(cssWidth, cssHeight) {
      width = Math.max(1, cssWidth);
      height = Math.max(1, cssHeight);
      for (const material of wideMaterials.values())
        material.resolution.set(width, height);
    },
    setThin(value) {
      thin = value;
      for (const entry of entries) {
        entry.wide.visible = !thin;
        entry.thin.visible = thin;
      }
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of wideMaterials.values()) m.dispose();
      for (const m of thinMaterials.values()) m.dispose();
      geometries.length = 0;
      entries.length = 0;
      wideMaterials.clear();
      thinMaterials.clear();
    },
  };
}
