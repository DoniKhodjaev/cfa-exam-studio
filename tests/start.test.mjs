// Запуск сайта: что видно, если файлы не загрузились. Скрипт из index.html работает без остального кода.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM, VirtualConsole } from "jsdom";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

// tab — sessionStorage: переживает обновление страницы
function visit({ lang, tab = {} } = {}) {
  const reloads = [];
  const log = new VirtualConsole();
  log.on("jsdomError", (e) => reloads.push(e.message)); // jsdom не умеет обновлять страницу и сообщает об этом
  const { window } = new JSDOM(html, {
    url: "http://localhost/cfa-exam-studio/",
    runScripts: "dangerously",
    virtualConsole: log,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false });
      for (const k in tab) w.sessionStorage.setItem(k, tab[k]);
      if (lang) w.localStorage.setItem("cfa1:state", JSON.stringify({ v: 1, settings: { lang } }));
    },
  });
  const fail = (tag, attr) => {
    const el = Object.assign(window.document.createElement(tag), attr);
    window.document.head.append(el);
    el.dispatchEvent(new window.Event("error"));
  };
  return { window, reloads, fail, root: window.document.getElementById("root"), tab: () => ({ ...window.sessionStorage }) };
}
const main = { src: "/cfa-exam-studio/assets/index-abc.js" };

test("файл сайта не загрузился: страница один раз обновляется сама", () => {
  const a = visit();
  a.fail("script", main);
  assert.equal(a.reloads.length, 1);
  assert.equal(a.root.textContent.trim(), "");
});

test("после обновления снова не загрузился: сообщение и кнопка вместо пустого экрана", () => {
  for (const [lang, words] of [["ru", /Сайт не загрузился.*Обновить/s], ["en", /The site did not load.*Reload/s]]) {
    const a = visit({ lang });
    a.fail("script", main);
    const b = visit({ lang, tab: a.tab() });
    b.fail("script", main);
    assert.equal(b.reloads.length, 0, "без бесконечных обновлений");
    assert.match(b.root.textContent, words);
    assert.ok(b.root.querySelector("button"));
  }
});

test("открытый сайт и чужие скрипты сообщение не трогает", () => {
  const a = visit();
  a.fail("script", { src: "https://www.youtube.com/iframe_api" });
  a.root.innerHTML = "<p>урок</p>";
  a.fail("script", main);
  assert.equal(a.reloads.length, 0);
  assert.equal(a.root.textContent, "урок");
});
