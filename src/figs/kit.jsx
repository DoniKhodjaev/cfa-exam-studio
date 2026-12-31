// Основа для интерактивных графиков: ЖК-экран, оси, ползунки.
import { createContext, useContext, useLayoutEffect, useRef, useState, useId } from "react";

import { EN, nb } from "../lib/t.js";

export const f = (x, d = 1) => {
  const s = Math.abs(x).toFixed(d);
  const [i, r] = s.split(".");
  return (x < 0 && +s !== 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, EN ? "," : "\u00a0") + (r ? (EN ? "." : ",") + r : "");
};
export const p = (x, d = 1) => f(x * 100, d) + "%";

export function Fig({ title, out, children, controls, note }) {
  return (
    <figure className="fig">
      <figcaption>{title}</figcaption>
      <div className="fig-lcd">
        {out && (
          <dl className="fig-out" aria-live="polite">
            {out.map(([l, v, tone]) => (
              <div key={l}>
                <dt>{l}</dt>
                <dd className={tone || ""}>{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {children}
      </div>
      {controls && <div className="fig-controls">{controls}</div>}
      {note && <p className="fig-note">{typeof note === "string" ? nb(note) : note}</p>}
    </figure>
  );
}

export function Slider({ label, value, set, min, max, step = 1, show = String }) {
  const id = useId();
  return (
    <div className="slider">
      <label htmlFor={id}>
        {label} <b>{show(value)}</b>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={show(value)} onChange={(e) => set(+e.target.value)} />
    </div>
  );
}

export const Pick = ({ value, set, opts, label }) => (
  <div className="chips" role="group" aria-label={label}>
    {opts.map(([v, l]) => (
      <button key={String(v)} type="button" className="chip" aria-pressed={v === value} onClick={() => set(v)}>
        {l}
      </button>
    ))}
  </div>
);

const Ctx = createContext(null);
export const usePlot = () => useContext(Ctx);

// x, y — границы осей; drag(x) — перетаскивание прямо по графику
export function Plot({ x, y, xt = [], yt = [], fx = (v) => f(v, 0), fy = (v) => f(v, 0), xl, yl, h = 0.56, alt, drag, children, pad = {} }) {
  const ref = useRef(null);
  const [w, setW] = useState(600);
  useLayoutEffect(() => {
    const el = ref.current;
    setW(Math.max(240, Math.round(el.clientWidth)));
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = Math.round(Math.min(360, Math.max(210, w * h)));
  const L = pad.l ?? (yt.length ? 46 : 12);
  const R = pad.r ?? 14;
  const T = pad.t ?? (yl ? 26 : 12);
  const B = pad.b ?? (xl ? 44 : xt.length ? 26 : 12);
  const X = (v) => L + ((v - x[0]) / (x[1] - x[0])) * (w - L - R);
  const Y = (v) => H - B - ((v - y[0]) / (y[1] - y[0])) * (H - B - T);
  const at = (e) => {
    if (!drag || (e.type === "pointermove" && !e.buttons && e.pointerType === "mouse")) return;
    const b = ref.current.getBoundingClientRect();
    const v = x[0] + ((e.clientX - b.left - L) / (w - L - R)) * (x[1] - x[0]);
    drag(Math.min(x[1], Math.max(x[0], v)));
  };
  return (
    <div ref={ref} className="plot">
      <svg width={w} height={H} role="img" aria-label={alt} onPointerDown={at} onPointerMove={at} style={drag ? { cursor: "ew-resize", touchAction: "pan-y" } : undefined}>
        {yt.map((v) => (
          <g key={"y" + v}>
            <line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className="grid" />
            <text x={L - 7} y={Y(v) + 4} textAnchor="end" className="tick">
              {fy(v)}
            </text>
          </g>
        ))}
        {xt.map((v) => (
          <text key={"x" + v} x={X(v)} y={H - B + 18} textAnchor="middle" className="tick">
            {fx(v)}
          </text>
        ))}
        <line x1={L} x2={w - R} y1={Y(Math.max(y[0], Math.min(y[1], 0)))} y2={Y(Math.max(y[0], Math.min(y[1], 0)))} className="axis" />
        {xl && (
          <text x={w - R} y={H - 6} textAnchor="end" className="tick">
            {xl}
          </text>
        )}
        {yl && (
          <text x={yt.length ? 4 : L} y={13} className="tick">
            {yl}
          </text>
        )}
        <Ctx.Provider value={{ X, Y, w, H, L, R, T, B, x, y }}>{children}</Ctx.Provider>
      </svg>
    </div>
  );
}

// Кривая функции или ряд точек [[x, y]…]; c: ink | blue | red, d — пунктир
export function Curve({ fn, pts, from, to, n = 120, c = "ink", d, w = 2.2 }) {
  const { X, Y, x, y } = usePlot();
  const a = from ?? x[0], b = to ?? x[1];
  const P = pts || Array.from({ length: n + 1 }, (_, i) => { const v = a + ((b - a) * i) / n; return [v, fn(v)]; });
  let s = "", pen = false;
  for (const [u, v] of P) {
    const ok = Number.isFinite(v) && v >= y[0] - (y[1] - y[0]) * 0.02 && v <= y[1] + (y[1] - y[0]) * 0.02;
    if (ok) s += `${pen ? "L" : "M"}${X(u).toFixed(1)} ${Y(v).toFixed(1)}`;
    pen = ok;
  }
  return <path d={s} className={`ln s-${c}`} strokeWidth={w} strokeDasharray={d ? "6 5" : undefined} />;
}
export function Fill({ fn, from, to, base = 0, c = "blue", o = 0.28, n = 60 }) {
  const { X, Y } = usePlot();
  if (to <= from) return null;
  const P = Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
  const s = P.map((v, i) => `${i ? "L" : "M"}${X(v).toFixed(1)} ${Y(fn(v)).toFixed(1)}`).join("") + [...P].reverse().map((v) => `L${X(v).toFixed(1)} ${Y(typeof base === "function" ? base(v) : base).toFixed(1)}`).join("") + "Z";
  return <path d={s} className={`f-${c}`} fillOpacity={o} />;
}
export function Dot({ x, y, c = "ink", r = 6 }) {
  const g = usePlot();
  return <circle cx={g.X(x)} cy={g.Y(y)} r={r} className={`dot f-${c}`} />;
}
export function Seg({ a, b, c = "ink", d, w = 1.6 }) {
  const { X, Y } = usePlot();
  return <line x1={X(a[0])} y1={Y(a[1])} x2={X(b[0])} y2={Y(b[1])} className={`ln s-${c}`} strokeWidth={w} strokeDasharray={d ? "5 4" : undefined} />;
}
export const V = ({ x, c, d = true, from, to }) => {
  const { y } = usePlot();
  return <Seg a={[x, from ?? y[0]]} b={[x, to ?? y[1]]} c={c} d={d} />;
};
export const HL = ({ y, c, d = true, from, to }) => {
  const { x } = usePlot();
  return <Seg a={[from ?? x[0], y]} b={[to ?? x[1], y]} c={c} d={d} />;
};
// Подпись; dx, dy — сдвиг в пикселях; не выходит за край экрана
export function Lab({ x, y, s, dx = 0, dy = 0, a = "start", b }) {
  const g = usePlot();
  const w = s.length * (b ? 7.8 : 7.1);
  let px = g.X(x) + dx;
  if (a === "start") px = Math.min(px, g.w - w - 2);
  if (a === "end") px = Math.max(px, w + 2);
  if (a === "middle") px = Math.min(g.w - w / 2 - 2, Math.max(w / 2 + 2, px));
  return (
    <text x={px} y={Math.max(12, g.Y(y) + dy)} textAnchor={a} className={`lab ${b ? "b" : ""}`}>
      {s}
    </text>
  );
}
// Столбик: x — центр в единицах оси, bw — ширина в пикселях
export function Col({ x, y0 = 0, y1, bw, c = "ink", o = 1 }) {
  const { X, Y } = usePlot();
  const t = Math.min(Y(y0), Y(y1));
  const h = Math.abs(Y(y0) - Y(y1));
  return <rect x={X(x) - bw / 2} y={t} width={bw} height={Math.max(0, h)} rx={Math.min(3, h / 2)} className={`f-${c}`} fillOpacity={o} />;
}
// Горизонтальный отрезок-полоса из частей: [{ v, c, l, o }]
export function Stack({ parts, total, h = 40 }) {
  const T = total ?? parts.reduce((a, q) => a + q.v, 0);
  return (
    <div className="stack" style={{ height: h }}>
      {parts.map((q, i) => (q.v > 0 ? <span key={i} style={{ width: `${(100 * q.v) / T}%`, opacity: q.o ?? 1 }} className={`bg-${q.c || "ink"} ${q.hollow ? "hollow" : ""}`} title={q.l} /> : null))}
    </div>
  );
}

export const phi = (z) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
export const cdf = (z) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const q = phi(z) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - q : q;
};
