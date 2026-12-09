// Spec 25: proyecto Playwright del entorno local de pruebas. Solo Chromium.
// `BASE_URL` apunta al servicio `web` de docker-compose (http://localhost:3000
// desde la máquina, http://web:3000 desde el contenedor `e2e`).
import { defineConfig, devices } from "@playwright/test";

const RESULTADOS = "e2e/resultados";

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
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
