import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/golos-text";
import "./styles.css";
import App from "./App.jsx";
import { startPush } from "./lib/push.js";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js");
      startPush();
      await import("./figs/index.jsx"); // чтобы графики работали без интернета
      const reg = await navigator.serviceWorker.ready;
      const urls = performance
        .getEntriesByType("resource")
        .map((r) => r.name)
        .filter((u) => u.startsWith(location.origin) && u.includes("/assets/"));
      reg.active?.postMessage({ type: "cache", urls: [import.meta.env.BASE_URL, ...urls] });
    } catch {
      /* без офлайн-режима сайт тоже работает */
    }
  });
}
