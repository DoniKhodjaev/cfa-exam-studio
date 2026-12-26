import { useState } from "react";
import { T } from "../lib/inline.jsx";
import { MODULES, topicOf, CASE } from "../lib/content.js";
import { getAiKey, get } from "../lib/store.js";
import { explain } from "../lib/ai.js";

export function Options({ q, order, picked, reveal, onPick }) {
  return (
    <div className="opts" role="radiogroup" aria-label="Варианты ответа">
      {order.map((k, i) => {
        const cls = reveal ? (k === q.ok ? "right" : k === picked ? "wrong" : "") : k === picked ? "picked" : "";
        return (
          <button key={k} type="button" role="radio" aria-checked={k === picked} className={`opt ${cls}`} disabled={reveal} onClick={() => onPick(k)}>
            <span className="opt-key">{"ABC"[i]}</span>
            <T s={q.opts[k]} />
            {reveal && k === q.ok && <span className="opt-note">верно</span>}
            {reveal && k === picked && k !== q.ok && <span className="opt-note">твой ответ</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Explain({ q, picked, typed, inCase }) {
  const m = MODULES[q.m];
  const [ai, setAi] = useState({ state: "idle", text: "" });
  const ask = async () => {
    setAi({ state: "load", text: "" });
    try {
      setAi({ state: "ok", text: await explain(q, { picked, typed }, get().settings.model) });
    } catch (err) {
      setAi({ state: "err", text: err.message });
    }
  };
  return (
    <div className="exp">
      <T as="p" s={q.exp} />
      <p className="exp-links">
        <a href={`#/m/${q.m}`}>
          Урок: {m.ru}, {topicOf(q.m).ru.toLowerCase()}
        </a>
        {q.bank && !inCase && <a href={`#/bank/${q.bank}`}>Разбор: {CASE[q.bank].title}</a>}
        {getAiKey() && ai.state !== "load" && (
          <button type="button" className="link" onClick={ask}>
            Объяснить иначе
          </button>
        )}
        {ai.state === "load" && <span className="muted">Claude пишет объяснение…</span>}
      </p>
      {ai.text && <div className={`ai ${ai.state}`} role="status">{ai.text.split(/\n+/).map((p, i) => <T key={i} as="p" s={p} />)}</div>}
    </div>
  );
}
