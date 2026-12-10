#!/usr/bin/env node
// Spec 29: genera el panel de estado del README.
//   GITHUB_TOKEN=$(gh auth token) node scripts/estado/main.mjs --salida estado-salida
// `--anterior <dir>` (por defecto la propia salida) es donde está la última
// publicación de la rama `estado`: de ahí salen la historia y el último dato
// de cada bloque, que se conserva si una fuente falla.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { dibujarTodo } from "./dibujar.mjs";
import { anotarDia, historiaVacia } from "./historia.mjs";
import {
  leerIssues,
  leerPruebas,
  leerRendimiento,
  leerSonar,
  leerSpecs,
} from "./recoger.mjs";

const { values: args } = parseArgs({
  options: {
    salida: { type: "string", default: "estado-salida" },
    anterior: { type: "string" },
    raiz: { type: "string", default: "." },
  },
});
const anterior = args.anterior ?? args.salida;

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
    const mensaje = error instanceof Error ? error.message : String(error);
    console.warn(`estado: ${nombre} no se pudo leer: ${mensaje}`);
    return { ...(previo[nombre] ?? { leido: null }), error: mensaje };
  }
}

const datos = {
  generado: ahora,
  issues: await bloque("issues", leerIssues),
  sonar: await bloque("sonar", leerSonar),
  pruebas: await bloque("pruebas", leerPruebas),
  specs: await bloque("specs", () => leerSpecs(args.raiz)),
  rendimiento: await bloque("rendimiento", () => leerRendimiento(args.raiz)),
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

mkdirSync(args.salida, { recursive: true });
writeFileSync(
  join(args.salida, "datos.json"),
  `${JSON.stringify(datos, null, 2)}\n`,
);
writeFileSync(
  join(args.salida, "historia.json"),
  `${JSON.stringify(historia, null, 2)}\n`,
);

for (const [nombre, svg] of Object.entries(dibujarTodo(datos, historia))) {
  writeFileSync(join(args.salida, nombre), svg);
}

const fallos = Object.entries(datos)
  .filter(([, b]) => b && typeof b === "object" && b.error)
  .map(([nombre]) => nombre);
console.log(
  `estado: ${args.salida}/ escrito${fallos.length ? `; sin conexión: ${fallos.join(", ")}` : ""}`,
);
