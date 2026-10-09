import path from "path";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: path.resolve(__dirname, "./packages/board-core/dist"),
    emptyOutDir: true,
    lib: {
      entry: path.resolve(__dirname, "./src/lib.core.ts"),
      name: "BoardCore",
      formats: ["es", "cjs"],
      fileName: (format) => (format === "es" ? "index.js" : "index.cjs"),
    },
    rollupOptions: {
      // Keep the core package self-contained for consumers.
      external: [],
    },
  },
});
