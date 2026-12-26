import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/golos-text";
import "./styles.css";
import { loadDict } from "./lib/t.js";

// Сначала перевод, потом приложение: тексты уроков собираются один раз при загрузке
const dict = loadDict();
dict
  .then(() => import("./App.jsx"))
  .then(({ default: App }) =>
    createRoot(document.getElementById("root")).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    )
  )
  .catch((err) => {
    console.error(err);
    window.notLoaded(); // index.html
  });

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", async () => {
    try {
      const sw = navigator.serviceWorker;
      const save = async () => (await sw.ready).active?.postMessage({ type: "cache" });
      sw.addEventListener("controllerchange", save); // вышла новая версия
      await sw.register(import.meta.env.BASE_URL + "sw.js");
      save();
      await dict;
      const { startPush } = await import("./lib/push.js");
      startPush();
    } catch {
      /* без офлайн-режима сайт тоже работает */
    }
  });
}
