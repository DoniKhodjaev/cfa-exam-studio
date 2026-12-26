// Офлайн-копия: public/sw.js в маленьком подобии браузера и список файлов, который вписывает сборка.
import { test, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { stamp } from "../scripts/offline-plugin.mjs";

const HOME = "https://site.test/cfa-exam-studio/";
const href = (r) => new URL(typeof r === "string" ? r : r.url, HOME).href;

// Файлы одной сборки: что лежит на сервере и готовый sw.js
function build(n, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), "cfa-"));
  const files = {
    "index.html": `<script src="/cfa-exam-studio/assets/index-${n}.js"></script>`,
    [`assets/index-${n}.js`]: `code ${n}`,
    [`assets/content-en-${n}.js`]: `english ${n}`,
    "assets/katex.js": "katex",
    "assets/font.woff2": "font",
    "assets/font.woff": "old font",
    "assets/font.ttf": "old font",
    "icon-192.png": "icon",
    ...extra,
  };
  try {
    for (const [f, text] of Object.entries({ ...files, "sw.js": readFileSync(new URL("../public/sw.js", import.meta.url), "utf8") })) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), text);
    }
    stamp(dir);
    return { files: { ...files, "": files["index.html"] }, sw: readFileSync(join(dir, "sw.js"), "utf8") };
  } finally {
    rmSync(dir, { recursive: true });
  }
}

let disk, server, asked;
beforeEach(() => {
  disk = new Map();
  server = { files: {}, answer: (body) => (body === undefined ? new Response("нет такого", { status: 404 }) : new Response(body)) };
  asked = [];
});
const caches = {
  async open(name) {
    if (!disk.has(name)) disk.set(name, new Map());
    const m = disk.get(name);
    return { match: async (r) => m.get(href(r))?.clone(), put: async (r, res) => void m.set(href(r), res) };
  },
  keys: async () => [...disk.keys()],
  delete: async (name) => disk.delete(name),
  async match(r) {
    for (const m of disk.values()) if (m.has(href(r))) return m.get(href(r)).clone();
  },
};
const ask = async (r) => {
  asked.push(href(r).replace(HOME, ""));
  return server.answer(server.files[href(r).replace(HOME, "")]);
};
const offline = () => {
  throw new TypeError("Failed to fetch");
};

// Один работающий service worker
function worker(sw) {
  const on = {};
  const self = { addEventListener: (type, f) => (on[type] = f), skipWaiting() {}, clients: { claim: async () => {} }, registration: { scope: HOME } };
  vm.runInNewContext(sw, { self, caches, fetch: ask, Response, URL, Promise, location: new URL(HOME), setTimeout: (...a) => setTimeout(...a) });
  const fire = async (type, data) => {
    const jobs = [];
    on[type]({ ...data, waitUntil: (p) => jobs.push(p) });
    await Promise.all(jobs);
  };
  return {
    async start() {
      await fire("install");
      await fire("activate");
    },
    save: () => fire("message", { data: { type: "cache" } }), // это шлёт открытая страница
    // что получит браузер
    async get(path, mode = "no-cors") {
      let answer;
      on.fetch({ request: { url: HOME + path, method: "GET", mode }, respondWith: (p) => (answer = p) });
      return answer && (await answer);
    },
    async open() {
      return (await this.get("", "navigate")).text();
    },
  };
}
async function visit(b) {
  server.files = b.files;
  const w = worker(b.sw);
  await w.start();
  await w.save();
  return w;
}

test("после первого визита без сети открывается весь сайт, даже то, что ещё не открывали", async () => {
  const w = await visit(build(1));
  server.answer = offline;
  assert.match(await w.open(), /index-1\.js/);
  assert.equal(await (await w.get("assets/index-1.js")).text(), "code 1");
  assert.equal(await (await w.get("assets/content-en-1.js")).text(), "english 1");
  assert.equal(await (await w.get("assets/font.woff2")).text(), "font");
  assert.equal(await (await w.get("icon-192.png")).text(), "icon");
});

test("лишнего не качаем: старые форматы шрифтов не нужны, прежние файлы берутся из прошлой копии", async () => {
  await visit(build(1));
  assert.ok(!asked.some((f) => /\.(woff|ttf)$/.test(f)), asked.join());
  asked = [];
  await visit(build(2));
  assert.deepEqual(asked.sort(), ["assets/content-en-2.js", "assets/index-2.js", "icon-192.png"]);
  asked = [];
  await visit(build(2)); // уже всё есть
  assert.deepEqual(asked, []);
});

test("файлы старых версий удаляются, остаётся только прошлая", async () => {
  disk.set("cfa-studio-v1", new Map([[HOME + "assets/index-0.js", new Response("code 0")]])); // так кэш назывался раньше
  for (const n of [1, 2, 3]) await visit(build(n));
  const all = [...disk.values()].flatMap((m) => [...m.keys()]).filter((u) => u.includes("index-"));
  assert.deepEqual(all.map((u) => u.split("index-")[1]), ["2.js", "3.js"]);
});

test("кэши других сайтов на том же адресе не трогаем", async () => {
  disk.set("other-app", new Map([["https://site.test/other/", new Response("другой сайт")]]));
  for (const n of [1, 2, 3]) await visit(build(n));
  assert.ok(disk.has("other-app"));
});

test("новая версия не докачалась: без сети открывается прошлая целиком, потом докачивается", async () => {
  await visit(build(1));
  const b = build(2);
  server.files = { ...b.files, "assets/content-en-2.js": undefined }; // этот файл не отдали
  const w = worker(b.sw);
  await w.start();
  await w.save();
  const { answer } = server;
  server.answer = offline;
  assert.match(await w.open(), /index-1\.js/);
  assert.equal(await (await w.get("assets/index-1.js")).text(), "code 1");
  server.answer = answer;
  server.files = b.files;
  await w.save();
  server.answer = offline;
  assert.match(await w.open(), /index-2\.js/);
  assert.equal(await (await w.get("assets/content-en-2.js")).text(), "english 2");
});

test("установка проходит и без сети: напоминаниям кэш не нужен", async () => {
  server.answer = offline;
  await worker(build(1).sw).start();
});

test("пока сеть есть, страница приходит с сервера", async () => {
  const w = await visit(build(1));
  server.files = build(2).files;
  assert.match(await w.open(), /index-2\.js/);
});

test("сеть есть, но не отвечает: через несколько секунд открывается сохранённая страница", async () => {
  const w = await visit(build(1));
  server.answer = () => new Promise(() => {});
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const page = w.open();
    mock.timers.tick(5000);
    assert.match(await page, /index-1\.js/);
  } finally {
    mock.timers.reset();
  }
});

test("сервер ответил ошибкой: сохранённая страница, а переезд на другой адрес пропускаем", async () => {
  const w = await visit(build(1));
  server.answer = () => new Response("503", { status: 503 });
  assert.match(await w.open(), /index-1\.js/);
  const moved = { ok: false, type: "opaqueredirect" };
  server.answer = () => moved;
  assert.equal(await w.get("", "navigate"), moved);
});

test("сборка меняет версию, когда изменился любой файл, и падает, если вписать список некуда", () => {
  const v = (b) => /"version":"(\w+)"/.exec(b.sw)[1];
  assert.equal(v(build(1)), v(build(1)));
  assert.notEqual(v(build(1)), v(build(2)));
  assert.notEqual(v(build(1)), v(build(1, { "icon-192.png": "new icon" })));
  const dir = mkdtempSync(join(tmpdir(), "cfa-"));
  try {
    writeFileSync(join(dir, "index.html"), "");
    writeFileSync(join(dir, "sw.js"), "// пусто");
    assert.throws(() => stamp(dir), /sw\.js/);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
