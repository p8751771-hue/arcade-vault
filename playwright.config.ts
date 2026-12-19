// Spec 25: proyecto Playwright del entorno local de pruebas. Solo Chromium.
// `BASE_URL` apunta al servicio `web` de docker-compose (http://localhost:3000
// desde la máquina, http://web:3000 desde el contenedor `e2e`).
import { defineConfig, devices } from "@playwright/test";
import { PANTALLA_REAL } from "./e2e/pantalla";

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
  // Spec 29: con `E2E_COBERTURA=1`, vaciar y generar la cobertura del humo.
  globalSetup: "./e2e/cobertura-inicio.ts",
  globalTeardown: "./e2e/cobertura-informe.ts",
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
  },
  // Spec 26: dos proyectos. `humo` es el de por defecto de la imagen `e2e`
  // (`--project=humo`) y del CI; `rendimiento` se lanza aparte y dura minutos.
  projects: [
    {
      name: "humo",
      testMatch: "humo.spec.ts",
      use: { ...devices["Desktop Chrome"], trace: "retain-on-failure", video },
    },
    {
      // Una partida real: sin vídeo ni traza aunque `VIDEO=on`, porque grabar
      // gasta CPU y falsearía los FPS. Un juego cada vez, nunca en paralelo.
      name: "rendimiento",
      testMatch: "rendimiento.spec.ts",
      fullyParallel: false,
      workers: 1,
      timeout: 120_000,
      // Spec 28: pantalla como la de la persona (1080p con DPR 2), no 720p.
      use: { ...PANTALLA_REAL, trace: "off", video: "off" },
    },
    {
      // Spec 28: huellas al píxel de los cinco juegos con reloj y azar fijos.
      // Solo valen dentro de la imagen `e2e` (mismas fuentes y Chromium).
      name: "pixel",
      testMatch: "pixel.spec.ts",
      fullyParallel: false,
      workers: 1,
      timeout: 180_000,
      use: { ...devices["Desktop Chrome"], trace: "off", video: "off" },
    },
    {
      // Spec 33: Chrome real de un emulador Android con el API `_android`. Solo
      // en `.github/workflows/mobile-android.yml`; el vídeo es `screenrecord`
      // (`e2e/android/grabacion.ts`), no el de Playwright. Partidas largas.
      name: "android",
      testMatch: "mobile-android.spec.ts",
      fullyParallel: false,
      workers: 1,
      timeout: 15 * 60_000,
      // Chrome del emulador a veces se cierra al abrir una pestaña: un reintento
      // (con conexión nueva). Guardar es lo último, así que no duplica filas.
      retries: 1,
      use: { trace: "off", video: "off" },
    },
  ],
});
