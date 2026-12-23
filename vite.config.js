import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/cfa-exam-studio/",
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/content/")) return "content";
          if (id.includes("katex")) return "katex";
          if (id.includes("node_modules")) return "vendor";
        },
      },
    },
  },
});
