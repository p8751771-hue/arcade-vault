#!/usr/bin/env node
// Spec 29: genera el panel de estado del README, desde la raíz del repo:
//   GITHUB_TOKEN=$(gh auth token) node scripts/estado/main.mjs
// Lee la última publicación de la rama `estado` de `estado-anterior/` (si no
// existe, usa la propia salida): de ahí salen la historia y el último dato de
// cada bloque, que se conserva si una fuente falla. Escribe en `estado-salida/`.
// Carpetas fijas y sin argumentos: el script no acepta rutas de fuera.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { dibujarTodo } from "./dibujar.mjs";
import { anotarDia, historiaVacia } from "./historia.mjs";
import {
  leerErrores,
  leerIssues,
  leerPruebas,
  leerRendimiento,
  leerSonar,
  leerSpecs,
} from "./recoger.mjs";

const SALIDA = "estado-salida";
const anterior = existsSync("estado-anterior") ? "estado-anterior" : SALIDA;

function leerJson(ruta, porDefecto) {
  return existsSync(ruta) ? JSON.parse(readFileSync(ruta, "utf8")) : porDefecto;
}

const previo = leerJson(join(anterior, "datos.json"), {});
const ahora = new Date().toISOString();

/** Lee un bloque; si falla, conserva la lectura anterior y anota el error. */
async function bloque(nombre, leer) {
  try {
    return { leido: ahora, error: null, ...(await leer()) };
  } catch (error) {
    // Una sola línea, sin saltos que pudieran falsear el registro.
    const mensaje = String(error instanceof Error ? error.message : error)
      .replace(/[\r\n]+/g, " ")
      .slice(0, 200);
    console.warn(`estado: ${nombre} no se pudo leer: ${mensaje}`);
    return { ...(previo[nombre] ?? { leido: null }), error: mensaje };
  }
}

const datos = {
  generado: ahora,
  issues: await bloque("issues", leerIssues),
  sonar: await bloque("sonar", leerSonar),
  pruebas: await bloque("pruebas", leerPruebas),
  specs: await bloque("specs", () => leerSpecs()),
  rendimiento: await bloque("rendimiento", () => leerRendimiento()),
  errores: await bloque("errores", () => leerErrores()),
};

// Si el artefacto de cobertura caducó, se queda la última cobertura conocida
// (con su fecha y su PR), como dice el spec.
if (!datos.pruebas.error) {
  for (const base of ["main", "qa"]) {
    datos.pruebas.cobertura[base] ??= previo.pruebas?.cobertura?.[base] ?? null;
  }
}

const historia = anotarDia(
  leerJson(join(anterior, "historia.json"), historiaVacia()),
  ahora.slice(0, 10),
  datos,
);

mkdirSync(SALIDA, { recursive: true });
writeFileSync(
  join(SALIDA, "datos.json"),
  `${JSON.stringify(datos, null, 2)}\n`,
);
writeFileSync(
  join(SALIDA, "historia.json"),
  `${JSON.stringify(historia, null, 2)}\n`,
);

for (const [nombre, svg] of Object.entries(dibujarTodo(datos, historia))) {
  writeFileSync(join(SALIDA, nombre), svg);
}

const fallos = Object.entries(datos)
  .filter(([, b]) => b && typeof b === "object" && b.error)
  .map(([nombre]) => nombre);
console.log(
  `estado: ${SALIDA}/ escrito${fallos.length ? `; sin conexión: ${fallos.join(", ")}` : ""}`,
);
