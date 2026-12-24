// Офлайн-режим: страница — сначала сеть, файлы сборки — сначала кэш.
const CACHE = "cfa-studio-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())
  )
);
self.addEventListener("message", (e) => {
  if (e.data?.type !== "cache") return;
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(e.data.urls.map((u) => c.match(u).then((hit) => hit || c.add(u).catch(() => {}))))
    )
  );
});
self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (request.mode === "navigate") {
    e.respondWith(
      fetch(request)
        .then((r) => {
          const copy = r.clone();
          if (r.ok) caches.open(CACHE).then((c) => c.put("./", copy));
          return r;
        })
        .catch(() => caches.open(CACHE).then((c) => c.match("./")))
    );
    return;
  }
  if (!url.pathname.includes("/assets/")) {
    e.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }
  e.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((r) => {
          const copy = r.clone();
          if (r.ok) caches.open(CACHE).then((c) => c.put(request, copy));
          return r;
        })
    )
  );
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
    self.registration.showNotification(d.title || "Сегодня ещё не занимался", {
      body: d.body || "Хватит и 15 минут.",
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
