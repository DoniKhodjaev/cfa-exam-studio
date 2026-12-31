import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import i18n from "./scripts/i18n-plugin.mjs";
import offline from "./scripts/offline-plugin.mjs";
import content from "./scripts/content-plugin.mjs";

export default defineConfig({
  plugins: [content(), react({ babel: { plugins: [i18n()] } }), offline()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  base: "/cfa-exam-studio/",
  build: {
    target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"], // по умолчанию Vite 7 отсекает iPhone старше iOS 16
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("?theory")) return; // отдельный файл на каждую тему
          if (id.includes("/content/en/")) return "content-en";
          if (id.includes("/content/")) return "content";
          if (id.includes("katex")) return "katex";
          if (id.includes("node_modules")) return "vendor";
        },
      },
    },
  },
});
