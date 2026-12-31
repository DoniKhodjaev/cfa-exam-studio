// Загружает настоящий код из src без браузера: через Vite, с тем же плагином перевода.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));

// Плагин React включает предсборку пакетов. Она пишет в общий node_modules/.vite, а файлы тестов идут
// одновременно и на чистой установке мешали бы друг другу
const noCache = { name: "no-cache", enforce: "post", config: (c) => void (c.optimizeDeps.include = []) };
// broken — файл, который «не загрузился»
const start = (broken) =>
  createServer({
    root,
    plugins: [noCache, broken && { name: "broken", enforce: "pre", load: { order: "pre", handler: (id) => { if (id.endsWith(broken)) throw new Error("нет связи"); } } }],
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
    logLevel: broken ? "silent" : "error",
    optimizeDeps: { noDiscovery: true, include: [] },
  });
const state = (lang, saved) => JSON.stringify({ v: 1, settings: { lang }, ...saved });

// Только модули src/lib
export async function loadApp({ lang = "ru", saved = {}, text = state(lang, saved) } = {}) {
  const disk = new Map([["cfa1:state", text]]);
  globalThis.localStorage = {
    getItem: (k) => disk.get(k) ?? null,
    setItem: (k, v) => void disk.set(k, String(v)),
    removeItem: (k) => void disk.delete(k),
  };
  globalThis.location = { hash: "", reload() {} };
  globalThis.document = Object.assign(new EventTarget(), { documentElement: {} });
  globalThis.window = new EventTarget();
  const vite = await start();
  const lib = (name) => vite.ssrLoadModule(`/src/lib/${name}.js`);
  await (await lib("t")).loadDict();
  return {
    disk,
    lib,
    vite: (file) => vite.ssrLoadModule(file),
    async close() {
      window.dispatchEvent(new Event("pagehide")); // отложенная запись не должна попасть в следующий тест
      await vite.close();
    },
  };
}

// Весь сайт в jsdom: страницы, кнопки, поля
// prepare — изменить браузер до запуска сайта
export async function openApp({ lang = "ru", saved = {}, hash = "#/", broken, prepare } = {}) {
  const { JSDOM, VirtualConsole } = await import("jsdom");
  const errors = [];
  const log = new VirtualConsole();
  log.on("jsdomError", (e) => errors.push(String(e.cause?.message || e.message)));
  // настоящая страница сайта; её скрипты jsdom не запускает
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const { window } = new JSDOM(html, { url: "http://localhost/cfa-exam-studio/" + hash, pretendToBeVisual: true, virtualConsole: log });
  window.localStorage.setItem("cfa1:state", state(lang, saved));
  // в новых браузерах прокрутка возвращает Promise
  window.scrollTo = () => Promise.resolve();
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.ResizeObserver = class { observe() {} disconnect() {} };
  prepare?.(window);
  const old = {};
  for (const k of ["window", "document", "location", "localStorage", "history", "navigator", "matchMedia", "HTMLElement", "HTMLIFrameElement", "Node", "getComputedStyle", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame"]) {
    old[k] = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, k, { value: k === "window" ? window : window[k], configurable: true, writable: true });
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const cE = console.error;
  console.error = (...a) => errors.push(a.map(String).join(" ").split("\n")[0].slice(0, 300));

  const vite = await start(broken);
  const lib = (name) => vite.ssrLoadModule(`/src/lib/${name}.js`);
  await (await lib("t")).loadDict();
  const { default: App } = await vite.ssrLoadModule("/src/App.jsx");
  const { createElement, act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const page = createRoot(window.document.getElementById("root"));
  await act(async () => page.render(createElement(App)));

  const app = {
    window,
    errors,
    lib,
    act: (f) => act(async () => f()),
    $: (s) => window.document.querySelector(s),
    $$: (s) => [...window.document.querySelectorAll(s)],
    text: () => window.document.body.textContent,
    button: (name) => app.$$("button, a").find((x) => x.textContent.trim() === name),
    click: (name) => app.act(() => app.button(name).click()),
    async go(to) {
      await act(async () => {
        window.location.hash = to;
        window.dispatchEvent(new window.Event("hashchange"));
        await new Promise((r) => setTimeout(r, 20));
      });
    },
    async close() {
      await act(async () => page.unmount());
      window.dispatchEvent(new window.Event("pagehide")); // отложенная запись не должна попасть в следующий тест
      console.error = cE;
      await vite.close();
      window.close();
      for (const k in old) old[k] ? Object.defineProperty(globalThis, k, old[k]) : delete globalThis[k];
    },
  };
  return app;
}
