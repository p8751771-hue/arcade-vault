// Escenario común (spec 16): suelo del campo, pared baja, suelo exterior con
// rejilla y horizonte de montañas facetadas. Cada juego puede ampliarlo con su
// decorado. Unidades: 1 = 1 px lógico; eje z hacia arriba; la `y` lógica (hacia
// abajo) se invierte con `sceneY` para que el campo sea el rectángulo
// x ∈ [0, W], y ∈ [0, H] del plano z = 0 visto con el norte arriba.
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  GridHelper,
  Group,
  Mesh,
  MeshBasicMaterial,
  Plane,
  PlaneGeometry,
  Vector3,
} from "three";
import type { EdgeKit } from "./edges";
import { createFacetMaterial } from "./facet-material";
import { PALETTE_3D } from "./palette";

/** De la `y` lógica (hacia abajo) a la `y` de la escena (hacia arriba). */
export function sceneY(logicalY: number, H: number): number {
  return H - logicalY;
}

export const WALL_HEIGHT = 16;
export const WALL_THICKNESS = 12;
export const OUTER_FLOOR_SIZE = 2400;
export const GRID_STEP = 48;
export const HORIZON_RADIUS = 1100;
export const HORIZON_BLOCKS = 16;

export interface Stage {
  readonly root: Group;
  /** Montañas del horizonte: decorado que la rebaja de rendimiento puede quitar. */
  readonly decor: Group;
  /** Planos de recorte de los bordes del campo, solo para las figuras jugables. */
  readonly clip: Plane[];
  /** El campo lógico cambió (spec 09). */
  resize(W: number, H: number): void;
}

export function createStage(
  field: { readonly W: number; readonly H: number },
  edges: EdgeKit,
): Stage {
  const root = new Group();
  const decor = new Group();
  root.add(decor);

  const clip = [
    new Plane(new Vector3(1, 0, 0), 0),
    new Plane(new Vector3(-1, 0, 0), field.W),
    new Plane(new Vector3(0, 1, 0), 0),
    new Plane(new Vector3(0, -1, 0), field.H),
  ];

  // Suelo del campo: un plano unidad escalado a W × H, con borde negro.
  const floorGeometry = new PlaneGeometry(1, 1);
  const floor = new Mesh(
    floorGeometry,
    new MeshBasicMaterial({ color: PALETTE_3D.screen }),
  );
  floor.add(edges.create(floorGeometry));
  root.add(floor);

  // Pared baja: cuatro prismas alrededor del campo (decorado, no frena nada).
  const wallGeometry = new BoxGeometry(1, 1, 1);
  const wallMaterial = createFacetMaterial("claro");
  const walls: Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const wall = new Mesh(wallGeometry, wallMaterial);
    wall.add(edges.create(wallGeometry));
    walls.push(wall);
    root.add(wall);
  }

  // Suelo exterior con rejilla, un poco por debajo del campo.
  const outer = new Mesh(
    new PlaneGeometry(OUTER_FLOOR_SIZE, OUTER_FLOOR_SIZE),
    new MeshBasicMaterial({ color: PALETTE_3D.bg }),
  );
  outer.position.z = -1;
  root.add(outer);
  const lineColor = new Color(PALETTE_3D.line);
  const grid = new GridHelper(
    OUTER_FLOOR_SIZE,
    OUTER_FLOOR_SIZE / GRID_STEP,
    lineColor,
    lineColor,
  );
  grid.rotation.x = Math.PI / 2; // del plano XZ al XY
  grid.position.z = -0.5;
  root.add(grid);

  // Horizonte: 16 montañas facetadas (pirámides de 5 caras) en un anillo.
  const mountainMaterial = createFacetMaterial("oscuro");
  for (let i = 0; i < HORIZON_BLOCKS; i++) {
    const height = 60 + ((i * 7) % 5) * 30; // 60–180, sin azar
    const radius = 70 + ((i * 3) % 4) * 15;
    const geometry = new ConeGeometry(radius, height, 5, 1);
    geometry.rotateX(Math.PI / 2); // eje del cono hacia z
    const mountain = new Mesh(geometry, mountainMaterial);
    const angle = (i / HORIZON_BLOCKS) * Math.PI * 2;
    mountain.position.set(
      Math.cos(angle) * HORIZON_RADIUS,
      Math.sin(angle) * HORIZON_RADIUS,
      height / 2,
    );
    mountain.rotation.z = angle * 1.7;
    mountain.add(edges.create(geometry));
    decor.add(mountain);
  }

  const resize = (W: number, H: number) => {
    floor.scale.set(W, H, 1);
    floor.position.set(W / 2, H / 2, 0);
    const t = WALL_THICKNESS;
    const z = WALL_HEIGHT / 2;
    // Norte y sur cubren también las esquinas.
    walls[0].scale.set(W + 2 * t, t, WALL_HEIGHT);
    walls[0].position.set(W / 2, H + t / 2, z);
    walls[1].scale.set(W + 2 * t, t, WALL_HEIGHT);
    walls[1].position.set(W / 2, -t / 2, z);
    walls[2].scale.set(t, H, WALL_HEIGHT);
    walls[2].position.set(-t / 2, H / 2, z);
    walls[3].scale.set(t, H, WALL_HEIGHT);
    walls[3].position.set(W + t / 2, H / 2, z);
    outer.position.x = grid.position.x = decor.position.x = W / 2;
    outer.position.y = grid.position.y = decor.position.y = H / 2;
    clip[1].constant = W;
    clip[3].constant = H;
  };
  resize(field.W, field.H);

  return { root, decor, clip, resize };
}
