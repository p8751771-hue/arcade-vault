// Spec 28: ventana y densidad de pantalla de la medición de rendimiento, como
// un monitor 1080p con escalado al 200 %. La usan el proyecto `rendimiento`
// (playwright.config.ts) y el Chromium propio de la medición 3D.
import { devices } from "@playwright/test";

export const PANTALLA_REAL = {
  ...devices["Desktop Chrome"],
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 2,
};
