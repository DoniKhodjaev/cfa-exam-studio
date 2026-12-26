// Расчёты как на BA II Plus: PV + PMT × аннуитет + FV × дисконт = 0
const f = ({ n, iy, pv, pmt, fv }, bgn) => {
  const i = iy / 100;
  if (Math.abs(i) < 1e-12) return pv + pmt * n + fv;
  const d = (1 + i) ** -n;
  return pv + (pmt * (1 + (bgn ? i : 0)) * (1 - d)) / i + fv * d;
};

export function solveTVM(key, x, bgn = false) {
  if (key === "pv") return -f({ ...x, pv: 0 }, bgn);
  if (key === "pmt" || key === "fv") {
    const a = f({ ...x, [key]: 0 }, bgn);
    const b = f({ ...x, [key]: 1 }, bgn);
    return b === a ? null : -a / (b - a);
  }
  const g = (v) => f({ ...x, [key]: v }, bgn);
  return key === "iy" ? root(g, -99, 1000, 4000) : root(g, 1e-6, 2000, 4000);
}

// Корень: ищем смену знака ближе к началу, потом делим пополам
function root(g, lo, hi, steps) {
  const at = (k) => lo + (hi - lo) * (k / steps) ** 2;
  let a = lo, fa = g(lo), best = null;
  for (let k = 1; k <= steps; k++) {
    const b = at(k), fb = g(b);
    if (Number.isFinite(fa) && Number.isFinite(fb) && fa * fb <= 0) {
      let l = a, h = b, fl = fa;
      for (let j = 0; j < 200; j++) {
        const m = (l + h) / 2, fm = g(m);
        if (fl * fm <= 0) h = m;
        else (l = m), (fl = fm);
      }
      const r = (l + h) / 2;
      if (best === null || Math.abs(r) < Math.abs(best)) best = r;
      if (r > 0) break;
    }
    a = b;
    fa = fb;
  }
  return best;
}

// ---------- Запись чисел ----------
// «1 000,5» по-русски и «1,000.5» по-английски. Вопросы написаны по-английски, поэтому 100,000 и в русской
// версии — сто тысяч: после десятичной запятой лишних нулей не пишут.
export function readNum(text, en) {
  const t = String(text).trim().replace(/[−–]/g, "-").replace(/%$/, "");
  let s = t.replace(/\s/g, "");
  if (!/\d/.test(s) || !/^-?[\d.,]+$/.test(s)) return null;
  const thousands = /^-?[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(s) && !/\d\s/.test(t) && (en || /\.|,.*,|0$/.test(s));
  s = thousands ? s.replace(/,/g, "") : s.replace(",", ".");
  return Number.isFinite(+s) ? +s : null;
}
export const writeNum = (x, en, d = 6) => x.toLocaleString(en ? "en-GB" : "ru-RU", { maximumFractionDigits: d });
// Потоки: «1; 2», «1, 2», «1 2» или «1,2». Запятая внутри числа остаётся, если числа разделены чем-то ещё
export function readFlows(text, en) {
  const t = text.trim();
  const by = /;|,\s/.test(t) ? /;|,(?=\s|$)/ : /\s/.test(t) ? /\s+/ : ",";
  return t
    .split(by)
    .flatMap((x) => (readNum(x, en) === null ? x.split(",") : [x]))
    .map((x) => readNum(x, en))
    .filter((x) => x !== null);
}

export const npv = (k, cf) => cf.reduce((s, x, t) => s + x / (1 + k) ** t, 0);
export function irr(cf) {
  if (!cf.some((x) => x > 0) || !cf.some((x) => x < 0)) return null;
  const r = root((v) => npv(v / 100, cf), -99, 1000, 4000);
  return r === null ? null : r / 100;
}
