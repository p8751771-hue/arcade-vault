// Liberación ordenada (spec 16): geometrías, materiales y texturas de la
// escena, después los controles y el renderizador, y por último el contexto
// WebGL, para que no quede ninguno vivo al salir.
import type { Material, Object3D, Texture, WebGLRenderer } from "three";

function disposeMaterial(material: Material) {
  for (const value of Object.values(material)) {
    if (value && typeof value === "object" && "isTexture" in value)
      (value as Texture).dispose();
  }
  material.dispose();
}

export function disposeAll(
  root: Object3D,
  renderer: WebGLRenderer,
  extra: ReadonlyArray<{ dispose(): void }> = [],
): void {
  root.traverse((object) => {
    const mesh = object as Object3D & {
      geometry?: { dispose(): void };
      material?: Material | Material[];
    };
    mesh.geometry?.dispose();
    if (Array.isArray(mesh.material)) mesh.material.forEach(disposeMaterial);
    else if (mesh.material) disposeMaterial(mesh.material);
  });
  for (const item of extra) item.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
}
