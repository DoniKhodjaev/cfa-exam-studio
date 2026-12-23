import { useEffect, useState } from "react";
import { MODULES, TOPICS } from "../lib/content.js";
import { useStore, moduleState } from "../lib/store.js";

// Семисегментный индикатор, как на экране калькулятора
const SEG = {
  a: "M3 1H15L12.6 4H5.4Z",
  b: "M16 2V14.2L14.6 15.4L13 13.8V5.6Z",
  c: "M16 17.8V30L13 26.4V18.2L14.6 16.6Z",
  d: "M3 31H15L12.6 28H5.4Z",
  e: "M2 17.8V30L5 26.4V18.2L3.4 16.6Z",
  f: "M2 2V14.2L3.4 15.4L5 13.8V5.6Z",
  g: "M4.4 16L6 14.5H12L13.6 16L12 17.5H6Z",
};
const DIG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", " ": "" };

export function Seg({ value, size = 64, pad = 0, label }) {
  const s = String(value).padStart(pad, " ");
  return (
    <span className="seg" role="img" aria-label={label || String(value)}>
      {[...s].map((ch, i) =>
        ch === ":" ? (
          <svg key={i} viewBox="0 0 8 32" height={size} aria-hidden="true">
            <rect x="2.4" y="9" width="3.2" height="3.4" className="on" />
            <rect x="2.4" y="20" width="3.2" height="3.4" className="on" />
          </svg>
        ) : (
          <svg key={i} viewBox="0 0 18 32" height={size} aria-hidden="true">
            {Object.entries(SEG).map(([k, d]) => (
              <path key={k} d={d} className={DIG[ch]?.includes(k) ? "on" : "off"} />
            ))}
          </svg>
        )
      )}
    </span>
  );
}

export const pct = (x) => `${Math.round(x * 100)}%`;
export const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b > 1 && b < 5) return few;
  return many;
};
export const mmss = (s) => {
  const t = Math.max(0, Math.round(s));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const x = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
};
export const ruDate = (d, opt = { day: "numeric", month: "long" }) => new Date(d).toLocaleDateString("ru-RU", opt).replace(/\s?г\.$/, "");

export function Bar({ value, mark, label }) {
  return (
    <span className="bar" role="img" aria-label={label}>
      <i style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} className={mark && value >= mark ? "good" : ""} />
      {mark ? <b style={{ left: `${mark * 100}%` }} /> : null}
    </span>
  );
}

export function Head({ title, sub, back, children }) {
  return (
    <header className="head">
      {back && (
        <a className="back" href={back.href}>
          <Chevron left /> {back.label}
        </a>
      )}
      <div className="head-row">
        <h1>{title}</h1>
        {children}
      </div>
      {sub && <p className="sub">{sub}</p>}
    </header>
  );
}

export const Chevron = ({ left }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={left ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5"} />
  </svg>
);

const STATE_TXT = { new: "не начат", open: "открыт", read: "прочитан", passed: "тест сдан" };

// Карта курса: клавиатура, где клавиша загорается после сданного теста
export function Keypad({ codes }) {
  const s = useStore();
  return (
    <div className="pad">
      {TOPICS.filter((t) => !codes || codes.includes(t.code)).map((t) => {
        const done = t.ids.filter((id) => s.lessons[id]?.passed).length;
        return (
          <div className="pad-row" key={t.code}>
            <a className="pad-name" href={`#/learn/${t.code}`}>
              <span>{t.ru}</span>
              <small>
                {done} из {t.n}
              </small>
            </a>
            <div className="pad-keys">
              {t.ids.map((id) => {
                const st = moduleState(s, id);
                return (
                  <a key={id} href={`#/m/${id}`} className={`key k-${st}`} title={MODULES[id].ru} aria-label={`${t.ru}, модуль ${id.slice(2)}: ${MODULES[id].ru}, ${STATE_TXT[st]}`}>
                    {id.slice(2)}
                  </a>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export const PadLegend = () => (
  <p className="legend">
    <span className="key k-new" aria-hidden="true" /> не начат
    <span className="key k-read" aria-hidden="true" /> прочитан
    <span className="key k-passed" aria-hidden="true" /> тест сдан
  </p>
);

export function useTick(on = true) {
  const [, f] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => f((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [on]);
}

export function useKeys(handler) {
  useEffect(() => {
    const h = (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey || /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
      handler(ev);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });
}
