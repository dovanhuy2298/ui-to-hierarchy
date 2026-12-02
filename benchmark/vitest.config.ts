import { defineConfig } from "vitest/config";

// Run with: npx vitest run --config benchmark/vitest.config.ts
export default defineConfig({
  test: { environment: "node", include: ["benchmark/**/*.test.ts"] },
});
