// Офлайн-режим: у каждой сборки в кэше своя полная копия сайта. Номер сборки, список файлов и саму
// страницу сюда вписывает scripts/offline-plugin.mjs
const BUILD = { version: "dev", files: [], page: "" };
const NAME = "cfa-studio-";
const CACHE = NAME + BUILD.version;
// Кэш на github.io общий для всех сайтов автора, поэтому трогаем только свои
const ours = async () => (await caches.keys()).filter((k) => k.startsWith(NAME));

// Страница кладётся последней: если она есть, то есть и все её файлы
async function fill() {
  const c = await caches.open(CACHE);
  if (await c.match("./")) return;
  await Promise.all(
    BUILD.files.map(async (f) => {
      if (await c.match(f)) return;
      // у файлов из assets хеш в имени: тот же файл можно взять из прошлой копии
      const r = f.startsWith("assets/") ? (await caches.match(f)) || (await fetch(f)) : await fetch(f, { cache: "no-cache" });
      if (!r.ok) throw new Error(f);
      await c.put(f, r);
    })
  );
  await c.put("./", new Response(BUILD.page, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
  // Прошлую сборку оставляем: хостинг ещё несколько минут может отдавать её страницу
  const old = (await ours()).filter((k) => k !== CACHE);
  await Promise.all(old.slice(0, -1).map((k) => caches.delete(k)));
}
// Последняя страница, у которой есть все файлы
async function saved() {
  for (const k of (await ours()).reverse()) {
    const page = await (await caches.open(k)).match("./");
    if (page) return page;
  }
}
// Сначала сеть, но не дольше четырёх секунд
async function open(request) {
  const net = fetch(request, { cache: "no-cache" });
  const r = await Promise.race([net.catch(() => null), new Promise((done) => setTimeout(done, 4000))]);
  return r?.ok || r?.type === "opaqueredirect" ? r : (await saved()) || net;
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
// Открытая страница просит сохранить копию. Не вышло — попросит при следующем открытии
let filling;
self.addEventListener("message", (e) => {
  if (e.data?.type !== "cache") return;
  filling ??= fill().catch(() => {}).finally(() => (filling = null));
  e.waitUntil(filling);
});
self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (request.mode === "navigate") e.respondWith(open(request));
  else if (url.pathname.includes("/assets/")) e.respondWith(caches.match(request).then((hit) => hit || fetch(request)));
  else e.respondWith(fetch(request).catch(() => caches.match(request)));
});

// Напоминание, если за день не занимался
self.addEventListener("push", (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    /* пустое сообщение тоже нужно показать */
  }
  e.waitUntil(
    self.registration.showNotification(d.title || "CFA Level I Studio", {
      body: d.body || "",
      icon: "icon-192.png",
      badge: "badge-96.png",
      tag: "cfa-remind",
      renotify: true,
    })
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const home = self.registration.scope;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const c = list.find((x) => x.url.startsWith(home));
      return c ? c.focus() : self.clients.openWindow(home);
    })
  );
});
