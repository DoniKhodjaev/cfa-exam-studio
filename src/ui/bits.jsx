import { useEffect, useState } from "react";
import { Building2, FileText, Gem, GitBranch, Globe, Landmark, Percent, PieChart, Scale, TrendingUp, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { MODULES, TOPICS } from "../lib/content.js";
import { EN, LOCALE } from "../lib/t.js";
import { useStore, moduleState } from "../lib/store.js";

export const pct = (x) => `${Math.round(x * 100)}%`;
export const plural = (n, one, few, many) => {
  if (EN) return Math.abs(n) === 1 ? one : many;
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
export const ruDate = (d, opt = { day: "numeric", month: "long" }) => new Date(d).toLocaleDateString(LOCALE, opt).replace(/\s?г\.$/, "");
export const dec = (x, d = 1) => (EN ? x.toFixed(d) : x.toFixed(d).replace(".", ","));
// Английское название под русским; в английской версии оно не нужно
export const Sub = ({ m, as: As = "small" }) => (EN ? null : <As>{m.en}</As>);

export function Bar({ value, mark, label }) {
  return (
    <span className="bar" role="img" aria-label={label}>
      <i style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} className={mark && value >= mark ? "good" : ""} />
      {mark ? <b style={{ left: `${mark * 100}%` }} /> : null}
    </span>
  );
}

export function Ring({ value, size = 104, children }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <span className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={r} />
        {value > 0 && <circle cx="50" cy="50" r={r} className="on" strokeDasharray={`${Math.max(0.012, value) * c} ${c}`} transform="rotate(-90 50 50)" />}
      </svg>
      <span>{children}</span>
    </span>
  );
}

const LOOK = {
  QM: [Percent, 24],
  EC: [Globe, 158],
  FS: [FileText, 212],
  CF: [Building2, 272],
  EQ: [TrendingUp, 352],
  FI: [Landmark, 190],
  DE: [GitBranch, 318],
  AL: [Gem, 44],
  PC: [PieChart, 234],
  ET: [Scale, 128],
};
export function TopicIcon({ code, size = 20 }) {
  const [I, h] = LOOK[code];
  return (
    <span className="ticon" style={{ "--h": h }} aria-hidden="true">
      <I size={size} strokeWidth={2} />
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

export const Chevron = ({ left }) => (left ? <ChevronLeft size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />);

export const STATE_TXT = { new: "не начат", open: "открыт", read: "прочитан", passed: "тест сдан" };

export const State = ({ st, n }) => (
  <span className={`mark k-${st}`} aria-hidden="true">
    {st === "passed" ? <Check size={14} strokeWidth={3} /> : n}
  </span>
);

// Модули темы: номер загорается после сданного теста
export function Keys({ code }) {
  const s = useStore();
  const t = TOPICS.find((x) => x.code === code);
  return (
    <div className="keys">
      {t.ids.map((id) => {
        const st = moduleState(s, id);
        return (
          <a key={id} href={`#/m/${id}`} className={`key k-${st}`} title={MODULES[id].ru} aria-label={`${t.ru}, модуль ${id.slice(2)}: ${MODULES[id].ru}, ${STATE_TXT[st]}`}>
            {id.slice(2)}
          </a>
        );
      })}
    </div>
  );
}

export const KeysLegend = () => (
  <p className="legend">
    <span className="key k-new" aria-hidden="true" /> не начат
    <span className="key k-read" aria-hidden="true" /> прочитан
    <span className="key k-passed" aria-hidden="true" /> тест сдан
  </p>
);

// Раз в секунду передаёт в tick, сколько секунд прошло с прошлого раза
export function useClock(on, tick) {
  useEffect(() => {
    if (!on) return;
    let last = Date.now();
    const t = setInterval(() => {
      const now = Date.now();
      tick((now - last) / 1000);
      last = now;
    }, 1000);
    return () => clearInterval(t);
  }, [on, tick]);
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
