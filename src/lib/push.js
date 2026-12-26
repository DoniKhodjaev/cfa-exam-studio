// Напоминание, если за день не занимался. Сервер знает только адрес уведомлений,
// дату последнего занятия, название следующего урока и день экзамена (supabase/functions/cfa-push).
import { useSyncExternalStore } from "react";
import { MODULES, ORDER } from "./content.js";
import { get, subscribe, ensurePid, dayKey } from "./store.js";

const FN = "https://dcneuqtjulqyvtfslopa.supabase.co/functions/v1/cfa-push";
const KEY = "cfa1:push"; // { endpoint, hour, pid } — включено на этом устройстве
const PING = "cfa1:ping"; // что уже сообщили серверу

const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k);
  } catch {
    /* хранилище недоступно */
  }
};

let local = read(KEY);
const subs = new Set();
const setLocal = (v) => {
  local = v;
  write(KEY, v);
  subs.forEach((f) => f());
};
export const usePush = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => local);

// ok — можно включить, install — сначала добавить на экран «Домой», no — браузер не умеет
export function support() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const app = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  if (ios && !app) return "install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "no";
  return Notification.permission === "denied" ? "denied" : "ok";
}

async function call(body) {
  let r;
  try {
    r = await fetch(FN, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("Нет связи с сервером. Проверь интернет и попробуй ещё раз.");
  }
  // сервер пишет ошибки по-русски, поэтому объясняем их здесь
  if (r.status === 404) throw new Error("Подписка пропала. Выключи напоминание и включи снова.");
  if (r.status === 429) throw new Error("Свободных мест для напоминаний больше нет.");
  if (r.status === 502) throw new Error("Служба уведомлений не приняла сообщение. Выключи напоминание и включи снова.");
  if (!r.ok) throw new Error(`Сервер ответил ошибкой ${r.status}. Попробуй ещё раз позже.`);
  return r.json();
}

const bytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64.length / 4) * 4, "=")), (c) => c.charCodeAt(0));

export const nextLesson = (s) => ORDER.filter((id) => s.lessons[id]?.step && !s.lessons[id].passed).at(-1) || ORDER.find((id) => !s.lessons[id]?.passed);

const facts = () => {
  const s = get();
  const next = nextLesson(s);
  const last = s.hist.at(-1);
  // по языку названия сервер выбирает язык напоминания
  return { day: s.active || (last ? dayKey(new Date(last[0])) : undefined), next: next ? MODULES[next].ru : "Пробный экзамен", exam: s.settings.exam };
};
const mark = (pid, f) => [pid, f.day, f.next, f.exam].join("|");

async function register(sub, hour) {
  const pid = ensurePid();
  const f = facts();
  await call({ action: "subscribe", sub: sub.toJSON(), pid, hour, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, ...f });
  write(PING, mark(pid, f));
  setLocal({ endpoint: sub.endpoint, hour, pid });
}

export async function enable(hour) {
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) throw new Error("Приложение ещё загружается. Обнови страницу и попробуй снова.");
  // разрешение спрашиваем первым: на iPhone это возможно только сразу после нажатия
  const p = await Notification.requestPermission();
  if (p !== "granted") throw new Error(p === "denied" ? "Уведомления запрещены. Разреши их для этого сайта в настройках телефона или браузера." : "Без разрешения уведомления не придут. Нажми «Включить» ещё раз.");
  const { key } = await call({ action: "key" });
  await navigator.serviceWorker.ready;
  let sub;
  try {
    sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }));
  } catch {
    throw new Error("Браузер не смог подключиться к службе уведомлений. Проверь интернет и попробуй ещё раз.");
  }
  await register(sub, hour);
}

const current = async () => (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) || null;

export async function changeHour(hour) {
  const sub = await current();
  if (!sub) throw new Error("Подписка пропала. Выключи напоминание и включи снова.");
  await register(sub, hour);
}
export async function disable() {
  const sub = await current();
  const endpoint = sub?.endpoint || local?.endpoint;
  await sub?.unsubscribe();
  setLocal(null);
  if (endpoint) await call({ action: "unsubscribe", endpoint }).catch(() => {}); // мёртвый адрес сервер удалит сам
}
export const test = () => call({ action: "test", endpoint: local.endpoint });

// Сообщает о занятии: раз в день и когда сменился следующий урок
let busy = false;
async function sync() {
  const s = get();
  if (busy || !navigator.onLine) return;
  busy = true;
  try {
    const f = facts();
    const m = mark(s.pid, f);
    const news = s.pid && read(PING) !== m;
    if (news && s.active && (!local || local.pid === s.pid)) {
      await call({ action: "active", pid: s.pid, ...f });
      write(PING, m);
    } else if (local && (news || local.pid !== s.pid)) {
      // ещё не занимался, но сменил язык или дату экзамена; или прогресс загружен из файла либо удалён,
      // и подписка переезжает к новому номеру
      const sub = await current();
      if (sub) await register(sub, local.hour);
    }
  } catch {
    /* повторим при следующем действии */
  } finally {
    busy = false;
  }
}

export async function startPush() {
  let t = 0;
  const later = () => {
    clearTimeout(t);
    t = setTimeout(sync, 1500);
  };
  subscribe(later);
  window.addEventListener("online", later);
  if (local) {
    // браузер мог сменить или отозвать адрес
    try {
      const sub = await current();
      if (!sub) setLocal(null);
      else if (sub.endpoint !== local.endpoint) await register(sub, local.hour);
    } catch {
      /* проверим при следующем запуске */
    }
  }
  later();
}
