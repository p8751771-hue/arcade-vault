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
    },
  },
});
