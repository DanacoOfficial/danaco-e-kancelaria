import { defineConfig } from "vitest/config";

// Testy Workera biegną w Node bez sieci: D1 na node:sqlite (schemat produkcji
// z test/schemat-d1-produkcja.sql), fetch podmieniony w test/atrapy.ts.
export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    restoreMocks: true,
    // Dzienniki Workera (console.log) tylko przy nieudanym teście.
    silent: "passed-only",
  },
});
