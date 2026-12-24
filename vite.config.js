import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import i18n from "./scripts/i18n-plugin.mjs";

export default defineConfig({
  plugins: [react({ babel: { plugins: [i18n()] } })],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  base: "/cfa-exam-studio/",
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/content/en/")) return "content-en";
          if (id.includes("/content/")) return "content";
          if (id.includes("katex")) return "katex";
          if (id.includes("node_modules")) return "vendor";
        },
      },
    },
  },
});
