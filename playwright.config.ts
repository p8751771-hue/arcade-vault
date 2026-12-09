// Spec 25: proyecto Playwright del entorno local de pruebas. Solo Chromium.
// `BASE_URL` apunta al servicio `web` de docker-compose (http://localhost:3000
// desde la máquina, http://web:3000 desde el contenedor `e2e`).
import { defineConfig, devices } from "@playwright/test";

const RESULTADOS = "e2e/resultados";

// Spec 27: `VIDEO` graba cada escenario en .webm (se ve en el informe HTML).
// Por defecto `on`: pase o falle. `retain-on-failure` u `off` para aligerar.
const MODOS_VIDEO = ["on", "retain-on-failure", "off"] as const;
type ModoVideo = (typeof MODOS_VIDEO)[number];
const videoPedido = process.env.VIDEO ?? "on";
if (!MODOS_VIDEO.includes(videoPedido as ModoVideo)) {
  throw new Error(
    `VIDEO="${videoPedido}" no es válido: usa ${MODOS_VIDEO.join(", ")}.`,
  );
}
const video = videoPedido as ModoVideo;

export default defineConfig({
  testDir: "e2e",
  outputDir: `${RESULTADOS}/artefactos`,
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: `${RESULTADOS}/informe`, open: "never" }],
    ["json", { outputFile: `${RESULTADOS}/resultados.json` }],
  ],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    video,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
