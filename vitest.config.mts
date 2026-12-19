// Pruebas unitarias (spec 32). Solo `lib/**/*.test.ts`: los `*.spec.ts` de `e2e/`
// son de Playwright y no se mezclan.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["lib/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["lib/arcade/engine.ts"],
      reporter: ["text", "html"],
      reportsDirectory: "coverage",
      // Spec 32: sentencias 99 y no 100 porque el `return` de
      // `onChangeOnly.field` con el mismo tamaño no se alcanza desde la API.
      thresholds: { lines: 100, functions: 100, statements: 99, branches: 95 },
    },
  },
});
