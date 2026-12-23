// Необязательная помощь Claude: работает только со своим ключом Anthropic из настроек.
import { getAiKey } from "./store.js";
import { MODULES } from "./content.js";

export const MODELS = [
  { id: "claude-sonnet-5-6", label: "Sonnet 5.6, рекомендуется" },
  { id: "claude-haiku-5-5", label: "Haiku 5.5, дешевле" },
  { id: "claude-opus-5-6", label: "Opus 5.6, подробнее и дороже" },
];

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
      body: JSON.stringify({ model, max_tokens: 1500, system, messages: [{ role: "user", content }] }),
    });
  } catch {
    throw new Error("Нет связи с api.anthropic.com. Проверь интернет и попробуй ещё раз.");
  }
  if (res.status === 401) throw new Error("Ключ не принят. Проверь его в настройках.");
  if (res.status === 429) throw new Error("Слишком много запросов. Подожди минуту.");
  if (!res.ok) throw new Error(`Ошибка API ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const data = await res.json();
  return data.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
}

export function explain(q, picked, model) {
  const L = q.opts.map((o, i) => `${i === q.ok ? "[верно] " : ""}${i === picked ? "[ответ ученика] " : ""}${o}`).join("\n");
  return call(
    model,
    "Ты преподаёшь CFA Level I. Объясняй по-русски, термины оставляй на английском. Обычный текст без заголовков и списков, 2–4 коротких абзаца. Формулы пиши в $...$ (KaTeX). Знак валюты не используй.",
    `Модуль: ${MODULES[q.m].en}\nВопрос: ${q.q}\nВарианты:\n${L}\nКраткое объяснение из урока: ${q.exp}\n\nОбъясни иначе, на простом примере: почему верный ответ верен и в чём ошибка выбранного варианта.`
  );
}
