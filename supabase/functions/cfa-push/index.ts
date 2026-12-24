// Напоминание, если за день не занимался.
// Подписки и ключи лежат в таблицах cfa_push_subs и cfa_push_config: доступ только у service role.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const APP = "https://donikhodjaev.github.io/cfa-exam-studio/";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ALLOWED = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.mozilla\.com$/, /\.notify\.windows\.com$/];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DEVICES = 20;

let cfg: Record<string, string> | null = null;
async function readConfig() {
  const { data, error } = await db.from("cfa_push_config").select("key,value");
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
}
async function config() {
  if (cfg) return cfg;
  let c = await readConfig();
  if (!c.vapid) {
    // Ключи создаются здесь при первом запуске и наружу не выходят
    const k = webpush.generateVAPIDKeys();
    await db.from("cfa_push_config").upsert({ key: "vapid", value: JSON.stringify(k) }, { onConflict: "key", ignoreDuplicates: true });
    c = await readConfig();
  }
  const k = JSON.parse(c.vapid);
  webpush.setVapidDetails(APP, k.publicKey, k.privateKey);
  cfg = { ...c, pub: k.publicKey };
  return cfg;
}

// Местные дата и час устройства
function local(tz: string, now: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return { day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour };
}
function goodTz(tz: unknown) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: String(tz) });
    return String(tz).slice(0, 60);
  } catch {
    return "Asia/Tashkent";
  }
}
const diff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 100, b = n % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many;
};

function message(s: any, today: string, test = false) {
  const gap = s.last_active ? diff(s.last_active, today) : 1;
  const left = s.exam ? diff(today, s.exam) : 0;
  const parts = [s.next ? `Дальше: «${s.next}».` : "Реши десять вопросов.", "Хватит и 15 минут."];
  if (left > 0) parts.push(`До экзамена ${left} ${plural(left, "день", "дня", "дней")}.`);
  return {
    title: test ? "Напоминания включены" : gap >= 2 ? `Перерыв уже ${gap} ${plural(gap, "день", "дня", "дней")}` : "Сегодня ещё не занимался",
    body: test ? `Придёт в ${s.hour}:00, если за день не было ни одного занятия.` : parts.join(" "),
  };
}

async function send(s: any, payload: unknown) {
  try {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 10800, urgency: "high" });
    return "sent";
  } catch (e: any) {
    if (e?.statusCode === 404 || e?.statusCode === 410) {
      await db.from("cfa_push_subs").delete().eq("endpoint", s.endpoint);
      return "removed";
    }
    return "error " + String(e?.statusCode ?? e?.message ?? e);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const b = await req.json();
    const c = await config();

    if (b.action === "key") return json({ key: c.pub });

    if (b.action === "subscribe") {
      const s = b.sub;
      if (!s?.endpoint || !s?.keys?.p256dh || !s?.keys?.auth || !UUID.test(b.pid ?? "")) return json({ error: "Некорректная подписка" }, 400);
      const u = new URL(s.endpoint);
      if (u.protocol !== "https:" || s.endpoint.length > 1000 || !ALLOWED.some((r) => r.test(u.hostname))) return json({ error: "Неизвестный сервис уведомлений" }, 400);
      const { data: old } = await db.from("cfa_push_subs").select("endpoint").eq("endpoint", s.endpoint).maybeSingle();
      if (!old) {
        const { count } = await db.from("cfa_push_subs").select("*", { count: "exact", head: true });
        if ((count ?? 0) >= MAX_DEVICES) return json({ error: "Слишком много устройств" }, 429);
      }
      const row = {
        endpoint: s.endpoint, p256dh: String(s.keys.p256dh).slice(0, 200), auth: String(s.keys.auth).slice(0, 100), pid: b.pid,
        hour: Math.min(23, Math.max(6, Math.round(+b.hour) || 20)), tz: goodTz(b.tz),
        last_active: DAY.test(b.day ?? "") ? b.day : null,
        next: b.next ? String(b.next).slice(0, 120) : null, exam: DAY.test(b.exam ?? "") ? b.exam : null,
      };
      const { error } = await db.from("cfa_push_subs").upsert(row);
      if (error) throw error;
      return json({ ok: true });
    }

    // Занятие за день: приходит с любого устройства с тем же прогрессом
    if (b.action === "active") {
      if (!UUID.test(b.pid ?? "") || !DAY.test(b.day ?? "")) return json({ error: "Некорректный запрос" }, 400);
      if (Math.abs(diff(new Date().toISOString().slice(0, 10), b.day)) > 1) return json({ error: "Некорректная дата" }, 400);
      const patch: Record<string, unknown> = { last_active: b.day };
      if (b.next) patch.next = String(b.next).slice(0, 120);
      if (DAY.test(b.exam ?? "")) patch.exam = b.exam;
      const { error } = await db.from("cfa_push_subs").update(patch).eq("pid", b.pid);
      if (error) throw error;
      return json({ ok: true });
    }

    if (b.action === "unsubscribe") {
      await db.from("cfa_push_subs").delete().eq("endpoint", String(b.endpoint ?? ""));
      return json({ ok: true });
    }

    if (b.action === "test") {
      const { data } = await db.from("cfa_push_subs").select("*").eq("endpoint", String(b.endpoint ?? "")).maybeSingle();
      if (!data) return json({ error: "Подписка не найдена" }, 404);
      const r = await send(data, message(data, local(data.tz, new Date()).day, true));
      return r === "sent" ? json({ ok: true }) : json({ error: "Сервис уведомлений отклонил запрос: " + r }, 502);
    }

    // Раз в час по таймеру базы
    if (b.action === "remind") {
      if (!b.secret || b.secret !== c.cron_secret) return json({ error: "forbidden" }, 403);
      const now = b.now ? new Date(b.now) : new Date();
      const { data, error } = await db.from("cfa_push_subs").select("*");
      if (error) throw error;
      const log: string[] = [];
      for (const s of data ?? []) {
        const { day, hour } = local(s.tz, now);
        // час напоминания или следующий, если прошлый запуск сорвался
        const due = hour === s.hour || hour === s.hour + 1;
        if (!due || s.last_sent === day || (s.last_active && s.last_active >= day)) {
          log.push("skip");
          continue;
        }
        const msg = message(s, day);
        if (b.dry) {
          log.push(`${msg.title} | ${msg.body}`);
          continue;
        }
        const r = await send(s, msg);
        if (r === "sent") await db.from("cfa_push_subs").update({ last_sent: day }).eq("endpoint", s.endpoint);
        log.push(r);
      }
      return json({ ok: true, log });
    }

    return json({ error: "Неизвестное действие" }, 400);
  } catch (e: any) {
    return json({ error: String(e?.message ?? e) }, 500);
  }
});
