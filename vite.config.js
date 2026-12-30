import { defineConfig } from "vite";
export default defineConfig({
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    emptyOutDir: false,
    lib: {
      entry: "app.jsx",
      formats: ["iife"],
      name: "Genex",
      fileName: () => "app.js",
    },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
