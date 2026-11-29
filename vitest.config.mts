import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.ts"],
    // Testes contra a planilha real só rodam com LIVE=1 (npm run test:live).
    exclude: process.env.LIVE ? [] : ["src/lib/__live__/**"],
  },
});
