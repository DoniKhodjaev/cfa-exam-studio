// Необязательная помощь Claude: работает только со своим ключом Anthropic из настроек.
import { getAiKey } from "./store.js";
import { MODULES, caseContext } from "./content.js";

export const MODELS = [
  { id: "claude-sonnet-5-6", label: "Sonnet 5.6, рекомендуется" },
  { id: "claude-haiku-5-5", label: "Haiku 5.5, дешевле" },
  { id: "claude-opus-5-6", label: "Opus 5.6, подробнее и дороже" },
];

// Модель сначала размышляет, и размышление входит в тот же лимит, что и ответ.
// Это потолок, а не расход: оплачивается только то, что написано на самом деле
const MAX_TOKENS = 16000;

async function call(model, system, content) {
  let res;
  try {
    res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": getAiKey(),
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({ model, max_tokens: MAX_TOKENS, system, messages: [{ role: "user", content }] }),
    });
  } catch {
    throw new Error("Нет связи с api.anthropic.com. Проверь интернет и попробуй ещё раз.");
  }
  if (res.status === 401) throw new Error("Ключ не принят. Проверь его в настройках.");
  if (res.status === 429) throw new Error("Слишком много запросов. Подожди минуту.");
  if (res.status >= 500) throw new Error("Серверы Claude перегружены или не отвечают. Попробуй через минуту.");
  if (!res.ok) throw new Error(`Ошибка API ${res.status}. ${await res.json().then((x) => x.error.message).catch(() => "")}`.trim());
  const data = await res.json();
  if (data.stop_reason === "refusal") throw new Error("Claude отказался отвечать на этот вопрос.");
  const text = data.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
  if (!text) throw new Error("Claude прислал пустой ответ. Попробуй ещё раз.");
  return text;
}

const plain = (b) => (b.t === "table" ? b.rows.map((r) => r.join(" | ")).join("\n") : b.t === "fig" ? "" : b.s);

// Ответ ученика: picked — номер варианта, typed — число с клавиатуры; если он пропустил вопрос, нет ни того ни другого
export function explain(q, { picked, typed }, model) {
  const ctx = q.bank ? `Условие:\n${caseContext(q).map(plain).filter(Boolean).join("\n")}\n` : "";
  const L = q.opts.map((o, i) => `${i === q.ok ? "[верно] " : ""}${i === picked ? "[ответ ученика] " : ""}${o}`).join("\n");
  const ans = typed === undefined ? `Варианты:\n${L}` : `Верный ответ: ${q.opts[q.ok]}\nОтвет ученика: ${typed}`;
  const task =
    typed !== undefined
      ? "Объясни иначе, на простом примере: как получается верный ответ. Если число ученика неверное, предположи, на каком шаге он ошибся."
      : picked === undefined || picked === q.ok
        ? "Объясни иначе, на простом примере: почему верный ответ верен, а остальные нет."
        : "Объясни иначе, на простом примере: почему верный ответ верен и в чём ошибка выбранного варианта.";
  return call(
    model,
    "Ты преподаёшь CFA Level I. Объясняй по-русски, термины оставляй на английском. Обычный текст без заголовков и списков, 2–4 коротких абзаца. Формулы пиши в $...$ (KaTeX). Знак валюты не используй.",
    `Модуль: ${MODULES[q.m].en}\n${ctx}Вопрос: ${q.q}\n${ans}\nКраткое объяснение из урока: ${q.exp}\n\n${task}`
  );
}
