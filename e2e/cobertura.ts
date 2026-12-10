// Spec 29: el humo importa `test` de aquí en vez de `@playwright/test`. Con
// `E2E_COBERTURA=1`, un fixture automático recoge la cobertura V8 de cada
// prueba y la añade a la caché de monocart; `cobertura-informe.ts` (teardown
// global) genera el resumen. Sin la variable, es el `test` de siempre.
import { test as base } from "@playwright/test";
import MCR from "monocart-coverage-reports";
import { COBERTURA, OPCIONES_COBERTURA } from "./cobertura-opciones";

export { expect } from "@playwright/test";

export const test = base.extend<{ cobertura: void }>({
  cobertura: [
    async ({ page }, usar) => {
      if (!COBERTURA) {
        await usar();
        return;
      }
      await page.coverage.startJSCoverage({ resetOnNavigation: false });
      await usar();
      const datos = await page.coverage.stopJSCoverage();
      await MCR(OPCIONES_COBERTURA).add(datos);
    },
    { auto: true },
  ],
});
