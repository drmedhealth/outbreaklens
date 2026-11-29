import { fileURLToPath } from "node:url";

import { defineConfig } from "vite";

/**
 * Builds the embeddable `<outbreak-lens>` web component into public/embed/outbreaklens.js as one
 * self-contained IIFE (no imports, no globals besides the custom element), so health departments
 * can load it with a single script tag. Next.js then copies it into out/embed/.
 */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) },
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    "process.env.NEXT_PUBLIC_SITE_URL": JSON.stringify(process.env.NEXT_PUBLIC_SITE_URL ?? ""),
  },
  publicDir: false,
  build: {
    outDir: fileURLToPath(new URL("../public/embed", import.meta.url)),
    emptyOutDir: false,
    sourcemap: false,
    target: "es2020",
    lib: {
      entry: fileURLToPath(new URL("./src/main.ts", import.meta.url)),
      name: "OutbreakLens",
      formats: ["iife"],
      fileName: () => "outbreaklens.js",
    },
  },
});
