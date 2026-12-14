// Spec 25: prueba de humo del entorno local. Solo lee: nunca abre el
// formulario de guardar puntuación, así que no escribe en `scores`.
import type { Page } from "@playwright/test";
// Spec 29: `test` con la cobertura opcional del navegador (`E2E_COBERTURA=1`).
import { expect, test } from "./cobertura";
import { ARCADE_GAMES } from "@/lib/arcade";

// Los juegos jugables salen del registro: un juego nuevo entra solo en el humo.
const JUEGOS = Object.keys(ARCADE_GAMES);

const PAGINAS = [
  "/",
  "/biblioteca",
  "/historia",
  "/acerca-de",
  "/salon-de-la-fama",
  ...JUEGOS.flatMap((id) => [`/juegos/${id}`, `/juegos/${id}/jugar`]),
];

/** Errores de consola y excepciones no capturadas de la página. */
function vigilarErrores(page: Page): string[] {
  const errores: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errores.push(msg.text());
  });
  page.on("pageerror", (err) => errores.push(err.message));
  return errores;
}

test("hay cinco juegos jugables", () => {
  expect(JUEGOS).toHaveLength(5);
});

for (const ruta of PAGINAS) {
  test(`${ruta} responde 200 y sin errores en consola`, async ({ page }) => {
    const errores = vigilarErrores(page);
    const respuesta = await page.goto(ruta);
    expect(respuesta?.status()).toBe(200);
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("NO SE PUDO CARGAR")).toHaveCount(0);
    expect(errores).toEqual([]);
  });
}

for (const id of JUEGOS) {
  test(`/juegos/${id}/jugar dibuja el campo`, async ({ page }) => {
    await page.goto(`/juegos/${id}/jugar`);
    const canvas = page.locator('canvas[aria-label^="Pantalla de"]');
    await expect(canvas).toBeVisible();
    // Tras la pantalla de carga el juego arranca solo y pinta su campo: el
    // canvas deja de ser de un único color.
    await expect
      .poll(
        () =>
          canvas.evaluate((el: HTMLCanvasElement) => {
            const ctx = el.getContext("2d");
            if (!ctx) return 0;
            const { data } = ctx.getImageData(0, 0, el.width, el.height);
            const colores = new Set<number>();
            for (let i = 0; i < data.length; i += 4 * 97) {
              colores.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
            }
            return colores.size;
          }),
        { timeout: 10_000 },
      )
      .toBeGreaterThan(1);
  });
}

for (const ruta of ["/juegos/no-existe", "/juegos/no-existe/jugar"]) {
  test(`${ruta} responde 404`, async ({ page }) => {
    const respuesta = await page.goto(ruta);
    expect(respuesta?.status()).toBe(404);
  });
}
