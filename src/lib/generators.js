// Генераторы расчётных задач: числа каждый раз новые, ответ считается кодом,
// неправильные варианты построены на типичных ошибках.

import { EN, numOf } from "./t.js";

export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next();
  return {
    next,
    // случайное число от a до b с шагом step
    n: (lo, hi, step = 1) => {
      const k = Math.floor(next() * (Math.round((hi - lo) / step) + 1));
      return +(lo + k * step).toFixed(6);
    },
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle: (arr) => {
      const x = [...arr];
      for (let i = x.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [x[i], x[j]] = [x[j], x[i]];
      }
      return x;
    },
  };
}

const group = (s, sep) => s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
export const num = (x, d = 2) => {
  const s = (Math.abs(x) * (1 + 1e-11)).toFixed(d);
  const [i, f] = s.split(".");
  const neg = x < 0 && +s !== 0;
  return (neg ? "−" : "") + group(i, ",") + (f ? "." + f : "");
};
const N = (d) => (x) => num(x, d);
const P = (d) => (x) => num(x * 100, d) + "%";
// для объяснений: в русских — запятая и неразрывный пробел
const e = EN ? (x, d = 2) => num(x, d) : (x, d = 2) => num(x, d).replace(/,/g, "\u00a0").replace(".", ",");
const pc = (x, d = 2) => e(x * 100, d) + "%";

const LIST = [];
const G = (m, name, fn) => LIST.push({ m, name, fn });
const Q = (q, ans, wrong, fmt, exp) => ({ q, ans, wrong, fmt, exp });

// ---------- Quantitative Methods ----------
G("QM1", "real-aftertax", (r) => {
  const n = r.n(0.05, 0.11, 0.005), t = r.n(0.15, 0.35, 0.05), i = r.n(0.015, 0.04, 0.005);
  const a = (1 + n * (1 - t)) / (1 + i) - 1;
  return Q(`An investor earns a nominal return of ${num(n * 100, 1)}%, pays tax at ${num(t * 100, 0)}%, and inflation is ${num(i * 100, 1)}%. The real after-tax return is *closest* to:`,
    a, [((1 + n) / (1 + i) - 1) * (1 - t), n * (1 - t), (1 + n) / (1 + i) - 1], P(2),
    `Сначала налог: ${pc(n)} × (1 − ${e(t)}) = ${pc(n * (1 - t))}. Потом инфляция: (1 + ${e(n * (1 - t), 4)})/(1 + ${e(i, 3)}) − 1 = ${pc(a)}.`);
});
G("QM2", "geometric", (r) => {
  const x = [r.n(-0.2, -0.04, 0.01), r.n(0.05, 0.3, 0.01), r.n(0.02, 0.2, 0.01)];
  const p = x.reduce((s, v) => s * (1 + v), 1), g = p ** (1 / 3) - 1, ar = (x[0] + x[1] + x[2]) / 3;
  return Q(`A fund's annual returns were ${x.map((v) => num(v * 100, 0) + "%").join(", ")}. The geometric mean annual return is *closest* to:`,
    g, [ar, p - 1, (p - 1) / 3], P(2),
    `Перемножаем (1 + R): ${e(p, 4)}. Корень третьей степени минус 1 = ${pc(g)}. Среднее арифметическое ${pc(ar)} всегда не меньше геометрического.`);
});
G("QM2", "leverage", (r) => {
  const rp = r.n(0.05, 0.12, 0.005), rd = r.n(0.02, 0.05, 0.005), lev = r.pick([0.25, 0.5, 0.75, 1, 1.5]);
  if (Math.abs(rp - rd) < 0.009) return null;
  const a = rp + lev * (rp - rd);
  return Q(`An unlevered portfolio returns ${num(rp * 100, 1)}%. An investor borrows ${num(lev * 100, 0)} for every 100 of own capital at ${num(rd * 100, 1)}%. The levered return is *closest* to:`,
    a, [rp * (1 + lev), rp + lev * rd, rp - lev * rd], P(2),
    `R_L = R_p + (D/E)(R_p − r_d) = ${pc(rp)} + ${e(lev)} × ${pc(rp - rd)} = ${pc(a)}.`);
});
G("QM3", "twr", (r) => {
  const b = r.n(80, 200, 10), g1 = r.n(-0.1, 0.2, 0.01), c = r.n(20, 100, 10), g2 = r.n(-0.1, 0.2, 0.01);
  const v1 = +(b * (1 + g1)).toFixed(1), v2 = +((v1 + c) * (1 + g2)).toFixed(1);
  const h1 = v1 / b - 1, h2 = v2 / (v1 + c) - 1, a = (1 + h1) * (1 + h2) - 1;
  return Q(`A portfolio starts the year at ${num(b, 0)}. At mid-year it is worth ${num(v1, 1)}, and the client then adds ${num(c, 0)}. At year-end it is worth ${num(v2, 1)}. The time-weighted return for the year is *closest* to:`,
    a, [v2 / (b + c) - 1, (v2 - b) / b, (h1 + h2) / 2, h1 + h2], P(2),
    `Полугодия: ${e(v1, 1)}/${e(b, 0)} − 1 = ${pc(h1)} и ${e(v2, 1)}/${e(v1 + c, 1)} − 1 = ${pc(h2)}. TWR = ${e(1 + h1, 4)} × ${e(1 + h2, 4)} − 1 = ${pc(a)}. Взнос клиента на результат не влияет.`);
});
G("QM4", "pv-annuity", (r) => {
  const n = r.n(4, 20), y = r.n(0.04, 0.1, 0.005), pmt = r.n(1000, 9000, 500), due = r.pick([0, 0, 1]);
  const o = (pmt * (1 - (1 + y) ** -n)) / y, a = due ? o * (1 + y) : o;
  return Q(`An investment pays ${num(pmt, 0)} at the ${due ? "beginning" : "end"} of each year for ${n} years. If the discount rate is ${num(y * 100, 1)}%, its present value is *closest* to:`,
    a, [due ? o : o * (1 + y), (pmt * ((1 + y) ** n - 1)) / y, o / (1 + y)], N(0),
    `N = ${n}, I/Y = ${e(y * 100, 1)}, PMT = ${e(pmt, 0)}${due ? ", режим BGN" : ""} → PV = ${e(a, 0)}. ${due ? "Платежи в начале периода дороже в (1 + r) раз." : "Платежи в конце периода — обычный аннуитет."}`);
});
G("QM4", "growing-perp", (r) => {
  const d = r.n(1, 5, 0.25), g = r.n(0.02, 0.05, 0.005), k = +(g + r.n(0.04, 0.08, 0.005)).toFixed(4);
  const a = (d * (1 + g)) / (k - g);
  return Q(`A stock has just paid an annual dividend of ${num(d)}, expected to grow at ${num(g * 100, 1)}% forever. If the required return is ${num(k * 100, 1)}%, its value is *closest* to:`,
    a, [d / (k - g), d / k, (d * (1 + g)) / k], N(2),
    `D₁ = ${e(d)} × ${e(1 + g, 3)} = ${e(d * (1 + g), 3)}. V = D₁/(r − g) = ${e(d * (1 + g), 3)}/${e(k - g, 3)} = ${e(a)}.`);
});
G("QM4", "implied-forward", (r) => {
  const z1 = r.n(0.02, 0.05, 0.001), z2 = +(z1 + r.pick([-0.006, -0.004, 0.003, 0.005, 0.007, 0.01, 0.012])).toFixed(4);
  const a = (1 + z2) ** 2 / (1 + z1) - 1;
  return Q(`The 1-year zero-coupon rate is ${num(z1 * 100)}% and the 2-year rate is ${num(z2 * 100)}%. The implied 1-year forward rate one year from now is *closest* to:`,
    a, [(z1 + z2) / 2, z2, 2 * z2 - z1 + (z2 - z1), (1 + z2) / (1 + z1) - 1], P(2),
    `(1 + z₂)²/(1 + z₁) − 1 = ${pc(a)}. Форвард уравнивает «на 2 года» и «на год с продлением».`);
});
G("QM5", "cv", (r) => {
  const m = r.n(4, 14, 0.5), s = r.n(6, 28, 1);
  return Q(`A fund has a mean annual return of ${num(m, 1)}% and a standard deviation of ${num(s, 0)}%. Its coefficient of variation is *closest* to:`,
    s / m, [m / s, (s * s) / m / 10, s - m], N(2), `CV = σ / среднее = ${e(s, 0)}/${e(m, 1)} = ${e(s / m)}: сколько риска на единицу доходности.`);
});
G("QM5", "sample-sd", (r) => {
  const x = [0, 0, 0, 0].map(() => r.n(-6, 18));
  const m = x.reduce((a, b) => a + b) / 4, ss = x.reduce((a, b) => a + (b - m) ** 2, 0);
  return Q(`Annual returns were ${x.map((v) => num(v, 0) + "%").join(", ")}. The sample standard deviation is *closest* to:`,
    Math.sqrt(ss / 3) / 100, [Math.sqrt(ss / 4) / 100, x.reduce((a, b) => a + Math.abs(b - m), 0) / 400, ss / 300], P(2),
    `Среднее ${e(m)}%. Сумма квадратов отклонений ${e(ss)}. Делим на n − 1 = 3 и берём корень: ${e(Math.sqrt(ss / 3))}%. При делении на 4 получится генеральное σ.`);
});
G("QM6", "safety-first", (r) => {
  const m = r.n(0.06, 0.14, 0.005), s = r.n(0.08, 0.24, 0.01), t = r.n(0.01, 0.04, 0.005), rf = 0.02;
  return Q(`A portfolio has an expected return of ${num(m * 100, 1)}% and a standard deviation of ${num(s * 100, 0)}%. The investor's minimum acceptable return is ${num(t * 100, 1)}% and the risk-free rate is ${num(rf * 100, 0)}%. The safety-first ratio is *closest* to:`,
    (m - t) / s, [(m - rf) / s, m / s, (m + t) / s], N(2), `SFRatio = (E(R) − R_L)/σ = (${pc(m, 1)} − ${pc(t, 1)})/${pc(s, 0)} = ${e((m - t) / s)}. Безрисковая ставка нужна для Sharpe, здесь она лишняя.`);
});
G("QM7", "stderr-t", (r) => {
  const n = r.pick([25, 36, 49, 64, 100]), s = r.n(4, 20, 1), m = r.n(1, 6, 0.5), h = 0;
  const se = s / Math.sqrt(n), t = (m - h) / se;
  return Q(`A sample of ${n} monthly excess returns has a mean of ${num(m, 1)}% and a standard deviation of ${num(s, 0)}%. The t-statistic for testing whether the mean differs from zero is *closest* to:`,
    t, [m / s, m / (s / n), m / (s / Math.sqrt(n - 1)) + 0.35], N(2), `Стандартная ошибка = ${e(s, 0)}/√${n} = ${e(se, 3)}. t = ${e(m, 1)}/${e(se, 3)} = ${e(t)}.`);
});
G("QM8", "two-asset-sd", (r) => {
  const w = r.n(0.2, 0.8, 0.1), a = r.n(0.12, 0.3, 0.01), b = r.n(0.05, 0.18, 0.01), p = r.n(-0.3, 0.7, 0.1);
  const v = w * w * a * a + (1 - w) ** 2 * b * b + 2 * w * (1 - w) * p * a * b;
  return Q(`A portfolio has ${num(w * 100, 0)}% in Asset A (σ = ${num(a * 100, 0)}%) and ${num((1 - w) * 100, 0)}% in Asset B (σ = ${num(b * 100, 0)}%). The correlation is ${num(p, 1)}. The portfolio standard deviation is *closest* to:`,
    Math.sqrt(v), [w * a + (1 - w) * b, Math.sqrt(w * w * a * a + (1 - w) ** 2 * b * b), Math.sqrt(w * w * a * a + (1 - w) ** 2 * b * b + w * (1 - w) * p * a * b)], P(1),
    `Дисперсия = w₁²σ₁² + w₂²σ₂² + 2w₁w₂ρσ₁σ₂ = ${e(v, 5)}. Корень = ${pc(Math.sqrt(v), 1)}. Средневзвешенная ${pc(w * a + (1 - w) * b, 1)} была бы при ρ = 1.`);
});
G("QM10", "slope", (r) => {
  const cov = r.n(20, 180, 5), vx = r.n(60, 260, 10), vy = r.n(200, 500, 10);
  return Q(`The covariance between stock returns (Y) and market returns (X) is ${num(cov, 0)}. The variance of X is ${num(vx, 0)} and the variance of Y is ${num(vy, 0)}. The slope of the regression of Y on X is *closest* to:`,
    cov / vx, [cov / vy, cov / Math.sqrt(vx * vy), vx / cov], N(2), `Наклон = Cov(X, Y)/Var(X) = ${e(cov, 0)}/${e(vx, 0)} = ${e(cov / vx)}. Делить на произведение σ нужно для корреляции.`);
});
G("QM10", "r2-f", (r) => {
  const n = r.n(22, 62, 10), sst = r.n(200, 900, 50), r2 = r.n(0.2, 0.8, 0.05), sse = +(sst * (1 - r2)).toFixed(1);
  const f = (sst - sse) / (sse / (n - 2));
  return Q(`A simple linear regression with ${n} observations has a total sum of squares of ${num(sst, 0)} and a sum of squared errors of ${num(sse, 1)}. The standard error of the estimate is *closest* to:`,
    Math.sqrt(sse / (n - 2)), [Math.sqrt(sse / n) * 0.93, sse / (n - 2), Math.sqrt(sst / (n - 1))], N(2),
    `SEE = √(SSE/(n − 2)) = √(${e(sse, 1)}/${n - 2}) = ${e(Math.sqrt(sse / (n - 2)))}. Для справки: R² = ${e(1 - sse / sst)}, F = ${e(f, 1)}.`);
});

// ---------- Economics ----------
G("EC1", "hhi", (r) => {
  const a = r.n(25, 40), b = r.n(15, 24), c = r.n(8, 14), k = 100 - a - b - c;
  return Q(`An industry has four firms with market shares of ${a}%, ${b}%, ${c}%, and ${k}%. Its Herfindahl–Hirschman index (shares in percent) is:`,
    a * a + b * b + c * c + k * k, [a * a + b * b + c * c, (a + b + c) ** 2, a * a + b * b], N(0), `HHI — сумма квадратов долей: ${a * a} + ${b * b} + ${c * c} + ${k * k} = ${e(a * a + b * b + c * c + k * k, 0)}.`);
});
G("EC3", "multiplier", (r) => {
  const c = r.n(0.6, 0.9, 0.05), t = r.n(0.1, 0.35, 0.05), g = r.n(10, 90, 10), a = g / (1 - c * (1 - t));
  return Q(`The marginal propensity to consume is ${num(c)} and the tax rate is ${num(t * 100, 0)}%. An increase in government spending of ${g} billion will raise aggregate demand by an amount *closest* to:`,
    a, [g / (1 - c), g / (1 - t), (g * c) / (1 - c * (1 - t))], N(1), `Мультипликатор = 1/(1 − c(1 − t)) = 1/(1 − ${e(c)} × ${e(1 - t)}) = ${e(1 / (1 - c * (1 - t)))}. Умножаем на ${g}: ${e(a, 1)}.`);
});
G("EC8", "fwd", (r) => {
  const s = r.n(1.05, 1.45, 0.01), rf = r.n(0.03, 0.06, 0.005), rd = r.n(0.005, 0.03, 0.005), d = r.pick([90, 180, 360]);
  const a = (s * (1 + (rf * d) / 360)) / (1 + (rd * d) / 360);
  return Q(`The spot rate is ${num(s, 4)} USD per EUR. The ${d}-day interest rates are ${num(rf * 100, 1)}% for USD and ${num(rd * 100, 1)}% for EUR (360-day year). The no-arbitrage forward rate is *closest* to:`,
    a, [(s * (1 + (rd * d) / 360)) / (1 + (rf * d) / 360), s * (1 + (rf * d) / 360), s], N(4),
    `Ставка валюты цены (USD) — в числителе: ${e(s, 4)} × ${e(1 + (rf * d) / 360, 5)}/${e(1 + (rd * d) / 360, 5)} = ${e(a, 4)}. Валюта с большей ставкой в форварде дешевеет.`);
});
G("EC8", "cross", (r) => {
  const a = r.n(1.05, 1.3, 0.01), b = r.n(105, 155, 1);
  return Q(`Exchange rates are ${num(a, 4)} USD per EUR and ${num(b, 2)} JPY per USD. The JPY per EUR cross rate is *closest* to:`,
    a * b, [b / a, a / b, b + a], N(2), `JPY/EUR = (JPY/USD) × (USD/EUR) = ${e(b)} × ${e(a, 4)} = ${e(a * b)}: доллар сокращается.`);
});
G("EC7", "real-fx", (r) => {
  const n = r.n(-0.05, 0.08, 0.01), pf = r.n(0.01, 0.05, 0.01), pd = r.n(0.02, 0.09, 0.01), a = ((1 + n) * (1 + pf)) / (1 + pd) - 1;
  return Q(`The domestic price of a foreign currency changed by ${num(n * 100, 0)}% over a year. Inflation was ${num(pf * 100, 0)}% abroad and ${num(pd * 100, 0)}% at home. The change in the real exchange rate (domestic/foreign) is *closest* to:`,
    a, [((1 + n) * (1 + pd)) / (1 + pf) - 1, n, n + pf + pd], P(1), `(1 + ΔS)(1 + π_f)/(1 + π_d) − 1 = ${pc(a, 1)}. Рост цен дома снижает реальную цену иностранной валюты.`);
});

// ---------- Corporate Finance ----------
G("CF4", "ccc", (r) => {
  const i = r.n(25, 80), s = r.n(20, 60), p = r.n(20, 70);
  return Q(`A company has days of inventory on hand of ${i}, days of sales outstanding of ${s}, and days of payables outstanding of ${p}. Its cash conversion cycle, in days, is:`,
    i + s - p, [i + s + p, i + p - s, i + s], N(0), `CCC = DOH + DSO − DPO = ${i} + ${s} − ${p} = ${i + s - p}.`);
});
G("CF4", "trade-credit", (r) => {
  const d = r.pick([0.01, 0.015, 0.02, 0.025, 0.03]), p = r.pick([5, 7, 10, 15]), n = r.pick([30, 40, 45, 50, 60]);
  const a = (1 + d / (1 - d)) ** (365 / (n - p)) - 1;
  return Q(`A supplier offers terms of ${+(d * 100).toFixed(1)}/${p}, net ${n}. The effective annual cost of not taking the discount (365-day year) is *closest* to:`,
    a, [(d / (1 - d)) * (365 / (n - p)), (1 + d / (1 - d)) ** (365 / n) - 1, d * (365 / n)], P(1),
    `(1 + ${e(d, 3)}/${e(1 - d, 3)})^(365/${n - p}) − 1 = ${pc(a, 1)}. Отсрочка — это ${n - p} дней, а не ${n}.`);
});
G("CF5", "npv", (r) => {
  const c0 = r.n(500, 1500, 100), k = r.n(0.07, 0.14, 0.01), cf = [1, 2, 3].map(() => r.n(0.3, 0.6, 0.05) * c0);
  const pv = cf.reduce((s, x, i) => s + x / (1 + k) ** (i + 1), 0), a = pv - c0;
  return Q(`A project costs ${num(c0, 0)} today and returns ${cf.map((x) => num(x, 0)).join(", ")} at the end of years 1 to 3. At a required return of ${num(k * 100, 0)}%, its NPV is *closest* to:`,
    a, [cf[0] + cf[1] + cf[2] - c0, a / (1 + k), pv - c0 / (1 + k)], N(0), `PV потоков = ${e(pv, 1)}. NPV = ${e(pv, 1)} − ${e(c0, 0)} = ${e(a, 1)}.`);
});
G("CF6", "wacc", (r) => {
  const w = r.n(0.2, 0.6, 0.05), kd = r.n(0.04, 0.09, 0.005), ke = r.n(0.1, 0.17, 0.005), t = r.n(0.15, 0.3, 0.05);
  const a = w * kd * (1 - t) + (1 - w) * ke;
  return Q(`A company is financed ${num(w * 100, 0)}% with debt and ${num((1 - w) * 100, 0)}% with equity. Its pre-tax cost of debt is ${num(kd * 100, 1)}%, cost of equity ${num(ke * 100, 1)}%, and tax rate ${num(t * 100, 0)}%. Its WACC is *closest* to:`,
    a, [w * kd + (1 - w) * ke, (w * kd + (1 - w) * ke) * (1 - t), (1 - w) * kd * (1 - t) + w * ke], P(2),
    `${e(w)} × ${pc(kd, 1)} × (1 − ${e(t)}) + ${e(1 - w)} × ${pc(ke, 1)} = ${pc(a)}. Налоговый щит — только у долга.`);
});
G("CF6", "mm2", (r) => {
  const r0 = r.n(0.08, 0.13, 0.005), kd = r.n(0.04, 0.065, 0.005), de = r.pick([0.25, 0.5, 0.75, 1, 1.5]);
  const a = r0 + (r0 - kd) * de;
  return Q(`Under Modigliani–Miller Proposition II without taxes, an all-equity company has a cost of capital of ${num(r0 * 100, 1)}%. If it issues debt at ${num(kd * 100, 1)}% to reach a debt-to-equity ratio of ${num(de)}, its cost of equity will be *closest* to:`,
    a, [r0, r0 + kd * de, r0 * (1 + de) - 0.0], P(2), `r_e = r₀ + (r₀ − r_d) × D/E = ${pc(r0, 1)} + ${pc(r0 - kd, 1)} × ${e(de)} = ${pc(a)}.`);
});

G("CF5", "roic", (r) => {
  const ebit = r.n(100, 600, 10), t = r.n(0.15, 0.3, 0.05), c0 = r.n(800, 3000, 100), c1 = c0 + r.n(50, 500, 50), a = (ebit * (1 - t)) / ((c0 + c1) / 2);
  return Q(`A company has operating income of ${ebit} and a tax rate of ${num(t * 100, 0)}%. Its invested capital was ${num(c0, 0)} at the beginning and ${num(c1, 0)} at the end of the year. Its return on invested capital (using average capital) is *closest* to:`,
    a, [ebit / ((c0 + c1) / 2), (ebit * (1 - t)) / c1, (ebit * (1 - t)) / c0], P(1), `NOPAT = ${ebit} × (1 − ${e(t)}) = ${e(ebit * (1 - t), 1)}. Средний капитал ${e((c0 + c1) / 2, 0)}. ROIC = ${pc(a, 1)}.`);
});

// ---------- FSA ----------
G("FS2", "diluted-opt", (r) => {
  const ni = r.n(800, 3000, 100), sh = r.n(400, 1000, 100), op = r.n(50, 150, 10), x = r.n(15, 25), mp = x + r.n(5, 15);
  const add = op * (1 - x / mp), a = ni / (sh + add);
  return Q(`A company has net income of ${num(ni, 0)}, ${num(sh, 0)} common shares, and ${op} options with an exercise price of ${x}. The average share price was ${mp}. Diluted EPS is *closest* to:`,
    a, [ni / (sh + op), ni / sh, ni / (sh + (op * x) / mp)], N(2), `Treasury stock: добавочные акции = ${op} × (1 − ${x}/${mp}) = ${e(add, 1)}. EPS = ${e(ni, 0)}/${e(sh + add, 1)} = ${e(a)}.`);
});
G("FS2", "basic-eps", (r) => {
  const ni = r.n(1000, 5000, 100), pd = r.n(100, 400, 50), s = r.n(500, 1500, 100), iss = r.n(120, 480, 120), mo = r.pick([3, 6, 9]);
  const w = s + (iss * (12 - mo)) / 12, a = (ni - pd) / w;
  return Q(`Net income is ${num(ni, 0)} and preferred dividends are ${pd}. The company had ${num(s, 0)} common shares on 1 January and issued ${iss} more after ${mo} months. Basic EPS is *closest* to:`,
    a, [ni / w, (ni - pd) / (s + iss), (ni - pd) / s], N(2), `Средневзвешенно: ${s} + ${iss} × ${12 - mo}/12 = ${e(w, 0)}. EPS = (${e(ni, 0)} − ${pd})/${e(w, 0)} = ${e(a)}.`);
});
G("FS4", "cfo-indirect", (r) => {
  const ni = r.n(200, 900, 10), da = r.n(40, 150, 10), rec = r.n(-60, 80, 10), inv = r.n(-40, 60, 10), ap = r.n(-40, 60, 10), g = r.n(5, 40, 5);
  const a = ni + da - g - rec - inv + ap;
  const ch = (x, n) => (x ? `${n} ${x > 0 ? "increased" : "decreased"} by ${Math.abs(x)}` : `${n} did not change`);
  return Q(`Net income is ${ni}, depreciation ${da}, and gain on the sale of equipment ${g}. ${ch(rec, "Receivables")}, ${ch(inv, "inventory")}, and ${ch(ap, "payables")}. Cash flow from operations is:`,
    a, [a + 2 * g, a + 2 * rec + 2 * inv - 2 * ap, a + g], N(0), `${ni} + ${da} − ${g} − (${e(rec, 0)}) − (${e(inv, 0)}) + (${e(ap, 0)}) = ${e(a, 0)}. Прибыль от продажи вычитаем: эти деньги в CFI. Рост активов забирает деньги, рост обязательств даёт.`);
});
G("FS5", "fcff", (r) => {
  const cfo = r.n(300, 900, 10), i = r.n(20, 90, 10), t = r.n(0.15, 0.3, 0.05), cx = r.n(80, 250, 10), nb = r.n(-50, 80, 10);
  const ff = cfo + i * (1 - t) - cx, fe = cfo - cx + nb, eq = r.pick([0, 1]);
  return Q(`Under US GAAP, cash flow from operations is ${cfo}, interest paid ${i}, the tax rate ${num(t * 100, 0)}%, fixed capital investment ${cx}, and net borrowing ${num(nb, 0)}. Free cash flow to ${eq ? "equity" : "the firm"} is *closest* to:`,
    eq ? fe : ff, eq ? [ff, cfo - cx, ff + nb] : [cfo + i - cx, fe, cfo - cx], N(0),
    eq ? `FCFE = CFO − FCInv + Net borrowing = ${cfo} − ${cx} + (${e(nb, 0)}) = ${e(fe, 0)}. Проценты уже вычтены в CFO.` : `FCFF = CFO + Int × (1 − t) − FCInv = ${cfo} + ${e(i * (1 - t), 1)} − ${cx} = ${e(ff, 1)}.`);
});
G("FS6", "lifo", (r) => {
  const inv = r.n(400, 900, 10), l0 = r.n(40, 100, 5), d = r.n(10, 40, 5), cg = r.n(1500, 4000, 100), k = r.pick([0, 1]);
  return Q(`A company using LIFO reports inventory of ${inv} and COGS of ${num(cg, 0)}. Its LIFO reserve rose from ${l0} to ${l0 + d} during the year. ${k ? "Inventory" : "COGS"} under FIFO would be:`,
    k ? inv + l0 + d : cg - d, k ? [inv + d, inv - l0 - d, inv + l0] : [cg + d, cg - l0 - d, cg + l0 + d], N(0),
    k ? `FIFO inventory = LIFO inventory + LIFO reserve = ${inv} + ${l0 + d} = ${inv + l0 + d}.` : `FIFO COGS = LIFO COGS − изменение резерва = ${e(cg, 0)} − ${d} = ${e(cg - d, 0)}.`);
});
G("FS7", "ddb", (r) => {
  const c = r.n(500, 2000, 100), s = r.n(50, 200, 50), n = r.pick([4, 5, 8, 10]), a = (c - (c * 2) / n) * (2 / n);
  if (c * (1 - 2 / n) ** 2 < s) return null; // ниже остаточной стоимости не списывают
  return Q(`Equipment costs ${num(c, 0)}, has a residual value of ${s} and a useful life of ${n} years. Under the double-declining balance method, depreciation in year 2 is *closest* to:`,
    a, [(c * 2) / n, (c - s) / n, (c - s) * (1 - 2 / n) * (2 / n)], N(0), `Год 1: ${e(c, 0)} × 2/${n} = ${e((c * 2) / n, 0)}. Остаток ${e(c - (c * 2) / n, 0)}. Год 2: × 2/${n} = ${e(a, 0)}. Остаточную стоимость не вычитаем.`);
});
G("FS9", "tax-exp", (r) => {
  const p = r.n(60, 200, 5), l = r.n(5, 30, 5), d = r.n(5, 25, 5);
  if (l === d) return null;
  return Q(`Income taxes payable for the year are ${p}. The deferred tax liability increased by ${l} and the deferred tax asset increased by ${d}. Income tax expense is:`,
    p + l - d, [p + l + d, p - l + d, p], N(0), `Tax expense = Taxes payable + ΔDTL − ΔDTA = ${p} + ${l} − ${d} = ${p + l - d}.`);
});
G("FS11", "dupont", (r) => {
  const m = r.n(0.03, 0.14, 0.01), t = r.n(0.6, 2, 0.1), l = r.n(1.4, 3, 0.1), a = m * t * l;
  return Q(`A company has a net profit margin of ${num(m * 100, 0)}%, total asset turnover of ${num(t, 1)}, and financial leverage of ${num(l, 1)}. Its return on equity is *closest* to:`,
    a, [m * t, (m * t) / l, m * l], P(1), `ROE = маржа × оборачиваемость × плечо = ${pc(m, 0)} × ${e(t, 1)} × ${e(l, 1)} = ${pc(a, 1)}. ROA = ${pc(m * t, 1)}.`);
});
G("FS11", "days", (r) => {
  const rev = r.n(1000, 5000, 100), ar0 = r.n(150, 400, 10), ar1 = ar0 + r.n(20, 120, 10), av = (ar0 + ar1) / 2, a = (365 * av) / rev;
  return Q(`Revenue is ${num(rev, 0)}. Receivables were ${ar0} at the beginning and ${ar1} at the end of the year. Days of sales outstanding (using average receivables) is *closest* to:`,
    a, [(365 * ar1) / rev, (365 * ar0) / rev, rev / av], N(1), `Средняя дебиторка ${e(av, 0)}. DSO = 365 × ${e(av, 0)}/${e(rev, 0)} = ${e(a, 1)} дня.`);
});

// ---------- Equities ----------
G("EQ3", "margin-call", (r) => {
  const p = r.n(30, 120, 5), im = r.pick([0.4, 0.5, 0.6]), mm = r.pick([0.25, 0.3, 0.35]), a = (p * (1 - im)) / (1 - mm);
  return Q(`An investor buys shares at ${p} on margin. The initial margin is ${num(im * 100, 0)}% and the maintenance margin ${num(mm * 100, 0)}%. A margin call first occurs at a price *closest* to:`,
    a, [p * (1 - mm), p * (1 - im), (p * im) / (1 - mm)], N(2), `P = ${p} × (1 − ${e(im)})/(1 − ${e(mm)}) = ${e(a)}.`);
});
G("EQ4", "total-return", (r) => {
  const a = r.n(20, 90), b = a + r.n(-8, 14), d = r.n(0.4, 3, 0.2);
  return Q(`A share is bought at ${a}, pays a dividend of ${num(d)}, and is sold one year later at ${b}. The total return is *closest* to:`,
    (b - a + d) / a, [(b - a) / a, (b - a + d) / b, d / a], P(1), `(${b} − ${a} + ${e(d)})/${a} = ${pc((b - a + d) / a, 1)}. Без дивиденда — ${pc((b - a) / a, 1)}.`);
});
G("EQ6", "two-stage", (r) => {
  const d0 = r.n(1, 4, 0.5), g1 = r.n(0.08, 0.2, 0.01), g2 = r.n(0.03, 0.05, 0.005), k = r.n(0.09, 0.12, 0.005);
  const d1 = d0 * (1 + g1), d2 = d1 * (1 + g1), p2 = (d2 * (1 + g2)) / (k - g2), a = d1 / (1 + k) + (d2 + p2) / (1 + k) ** 2;
  return Q(`A stock just paid a dividend of ${num(d0)}. Dividends will grow at ${num(g1 * 100, 0)}% for two years and at ${num(g2 * 100, 1)}% thereafter. With a required return of ${num(k * 100, 1)}%, the stock's value is *closest* to:`,
    a, [d1 / (1 + k) + d2 / (1 + k) ** 2 + p2 / (1 + k) ** 3, d1 + d2 + p2, p2 / (1 + k) ** 2, (d0 * (1 + g2)) / (k - g2)], N(2),
    `D₁ = ${e(d1, 3)}, D₂ = ${e(d2, 3)}. P₂ = D₂ × ${e(1 + g2, 3)}/(${e(k, 3)} − ${e(g2, 3)}) = ${e(p2)}. V₀ = D₁/(1 + r) + (D₂ + P₂)/(1 + r)² = ${e(a)}. P₂ дисконтируем на 2 года.`);
});
G("EQ6", "gordon-g", (r) => {
  const roe = r.n(0.08, 0.2, 0.01), po = r.n(0.3, 0.7, 0.05), eps = r.n(2, 6, 0.5), k = r.n(0.12, 0.16, 0.005), g = roe * (1 - po);
  if (k - g < 0.025) return null;
  const a = (eps * po * (1 + g)) / (k - g);
  return Q(`A company just reported EPS of ${num(eps)}. Its payout ratio is ${num(po * 100, 0)}%, ROE is ${num(roe * 100, 0)}%, and the required return is ${num(k * 100, 1)}%. Using sustainable growth, the stock's value is *closest* to:`,
    a, [(eps * po) / (k - g), (eps * po * (1 + roe * po)) / Math.max(k - roe * po, 0.02), (eps * po) / k], N(2),
    `g = (1 − ${e(po)}) × ${pc(roe, 0)} = ${pc(g)}. D₀ = ${e(eps * po)}. V = D₀(1 + g)/(r − g) = ${e(a)}.`);
});
G("EQ6", "preferred", (r) => {
  const par = r.pick([25, 50, 100]), c = r.n(0.045, 0.08, 0.0025), k = r.n(0.05, 0.1, 0.0025), a = (par * c) / k;
  return Q(`A non-callable perpetual preferred share has a par value of ${par} and a dividend rate of ${num(c * 100)}%. If the required return is ${num(k * 100)}%, its value is *closest* to:`,
    a, [par, (par * c) / (1 + k), (par * k) / c], N(2), `Дивиденд ${e(par * c)}. V = D/r = ${e(par * c)}/${e(k, 4)} = ${e(a)}.`);
});
G("EQ7", "justified-pe", (r) => {
  const po = r.n(0.3, 0.7, 0.05), g = r.n(0.03, 0.06, 0.005), k = +(g + r.n(0.03, 0.06, 0.005)).toFixed(4), a = po / (k - g);
  return Q(`A company is expected to pay out ${num(po * 100, 0)}% of earnings and grow at ${num(g * 100, 1)}% per year. The required return is ${num(k * 100, 1)}%. Its justified forward P/E is *closest* to:`,
    a, [(1 - po) / (k - g), (po * (1 + g)) / (k - g), po / k], N(1), `Payout/(r − g) = ${e(po)}/${e(k - g, 3)} = ${e(a, 1)}. Умножив на (1 + g), получим trailing P/E.`);
});
G("EQ7", "ev-ebitda", (r) => {
  const p = r.n(10, 60), s = r.n(20, 100, 5), d = r.n(100, 900, 50), c = r.n(20, 95, 5), eb = r.n(100, 500, 10), ev = p * s + d - c;
  return Q(`A company has ${s} million shares trading at ${p}, debt of ${d} million, cash of ${c} million, and EBITDA of ${eb} million. Its EV/EBITDA is *closest* to:`,
    ev / eb, [(p * s) / eb, (p * s + d + c) / eb, (p * s - d + c) / eb], N(1), `EV = ${e(p * s, 0)} + ${d} − ${c} = ${e(ev, 0)}. EV/EBITDA = ${e(ev / eb, 1)}.`);
});
G("EQ8", "ev-to-share", (r) => {
  const f = r.n(40, 120, 5), g = r.n(0.02, 0.04, 0.005), w = r.n(0.08, 0.11, 0.005), d = r.n(100, 400, 50), c = r.n(20, 80, 10), s = r.n(40, 120, 10);
  const ev = f / (w - g), a = (ev - d + c) / s;
  if (a < 1) return null;
  return Q(`Next year's FCFF is expected to be ${f} million, growing at ${num(g * 100, 1)}% forever. WACC is ${num(w * 100, 1)}%, debt ${d} million, cash ${c} million, and there are ${s} million diluted shares. Value per share is *closest* to:`,
    a, [ev / s, (ev - d - c) / s, ((f * (1 + g)) / (w - g) - d + c) / s], N(2), `EV = ${f}/(${e(w, 3)} − ${e(g, 3)}) = ${e(ev, 1)}. Капитал = EV − долг + деньги = ${e(ev - d + c, 1)}. На акцию ${e(a)}. FCFF уже за следующий год — растить не надо.`);
});
G("EQ10", "dol", (r) => {
  const q = r.n(1000, 9000, 500), p = r.n(20, 60, 5), v = Math.round(p * r.n(0.4, 0.7, 0.05)), cm = q * (p - v), f = Math.round((cm * r.n(0.3, 0.65, 0.05)) / 1000) * 1000;
  const a = cm / (cm - f);
  return Q(`A company sells ${num(q, 0)} units at ${p} with a variable cost of ${v} per unit and fixed operating costs of ${num(f, 0)}. Its degree of operating leverage is *closest* to:`,
    a, [(q * p) / (cm - f), cm / f, (cm + f) / cm], N(2), `Q(P − V) = ${e(cm, 0)}. DOL = ${e(cm, 0)}/(${e(cm, 0)} − ${e(f, 0)}) = ${e(a)}.`);
});
G("EQ12", "capm", (r) => {
  const rf = r.n(0.02, 0.05, 0.005), rm = +(rf + r.n(0.04, 0.07, 0.005)).toFixed(4), b = r.n(0.6, 1.8, 0.1), a = rf + b * (rm - rf);
  return Q(`The risk-free rate is ${num(rf * 100, 1)}%, the expected market return is ${num(rm * 100, 1)}%, and a stock's beta is ${num(b, 1)}. Its required return is *closest* to:`,
    a, [rf + b * rm, b * rm, b * (rm - rf)], P(2), `${pc(rf, 1)} + ${e(b, 1)} × (${pc(rm, 1)} − ${pc(rf, 1)}) = ${pc(a)}. В условии дана доходность рынка, а не премия.`);
});
G("EQ12", "relever", (r) => {
  const b = r.n(0.9, 1.7, 0.1), d1 = r.n(0.2, 1, 0.1), d2 = r.n(0.2, 1.5, 0.1), t = r.n(0.15, 0.3, 0.05);
  if (Math.abs(d1 - d2) < 0.25) return null;
  const u = b / (1 + (1 - t) * d1), a = u * (1 + (1 - t) * d2);
  return Q(`A listed peer has an equity beta of ${num(b)} and a D/E ratio of ${num(d1)}. The target company has a D/E ratio of ${num(d2)}. Both pay tax at ${num(t * 100, 0)}%. The target's estimated equity beta is *closest* to:`,
    a, [u, b, (b / (1 + d1)) * (1 + (1 - t) * d2)], N(2), `Без долга: ${e(b)}/(1 + ${e(1 - t)} × ${e(d1)}) = ${e(u, 3)}. С долгом цели: × (1 + ${e(1 - t)} × ${e(d2)}) = ${e(a)}.`);
});

// ---------- Fixed Income ----------
const bond = (c, y, n, m = 1) => { const k = y / m, N_ = n * m, p = (c * 100) / m; return (p * (1 - (1 + k) ** -N_)) / k + 100 / (1 + k) ** N_; };
G("FI6", "price", (r) => {
  const n = r.n(3, 15), c = r.n(0.03, 0.08, 0.005), y = r.n(0.03, 0.09, 0.005);
  if (Math.abs(c - y) < 0.009) return null;
  const a = bond(c, y, n, 2);
  return Q(`A ${n}-year bond pays a ${num(c * 100, 1)}% annual coupon in semiannual installments. If its yield-to-maturity is ${num(y * 100, 1)}%, its price per 100 of par is *closest* to:`,
    a, [bond(y, c, n, 2), bond(c, y / 2, n) , bond(c * 2, y, n, 2)], N(2), `N = ${2 * n}, I/Y = ${e(y * 50)}, PMT = ${e(c * 50)}, FV = 100 → PV = ${e(a)}. Купон ${c > y ? "выше" : "ниже"} доходности — цена ${c > y ? "выше" : "ниже"} номинала.`);
});
G("FI6", "full-price", (r) => {
  const n = r.n(3, 8), c = r.n(0.03, 0.08, 0.005), y = r.n(0.03, 0.08, 0.005), d = r.pick([60, 90, 120, 180, 240]);
  const pv = bond(c, y, n), full = pv * (1 + y) ** (d / 360), ai = (c * 100 * d) / 360;
  return Q(`On the last coupon date a bond with a ${num(c * 100, 1)}% annual coupon was worth ${num(pv)}. Now ${d} days of the 360-day coupon period have passed and the yield is still ${num(y * 100, 1)}%. The flat price is *closest* to:`,
    full - ai, [full, pv - ai, full + ai], N(2), `Full = ${e(pv)} × ${e(1 + y, 3)}^(${d}/360) = ${e(full)}. AI = ${e(c * 100, 1)} × ${d}/360 = ${e(ai)}. Flat = Full − AI = ${e(full - ai)}.`);
});
G("FI8", "tbill", (r) => {
  const dr = r.n(0.02, 0.06, 0.0025), d = r.pick([90, 120, 180, 270]), pv = 100 * (1 - (dr * d) / 360), a = (365 / d) * ((100 - pv) / pv);
  return Q(`A ${d}-day Treasury bill is quoted at a discount rate of ${num(dr * 100)}% (360-day year). Its bond equivalent yield (365-day add-on rate) is *closest* to:`,
    a, [dr, (dr * 365) / 360, (360 / d) * ((100 - pv) / pv)], P(3), `Цена: 100 × (1 − ${d}/360 × ${e(dr, 4)}) = ${e(pv, 3)}. BEY = 365/${d} × (100 − ${e(pv, 3)})/${e(pv, 3)} = ${pc(a, 3)}.`);
});
G("FI9", "spot-price", (r) => {
  const c = r.n(3, 8), z1 = r.n(0.015, 0.035, 0.005), z2 = z1 + r.n(0.005, 0.01, 0.005), z3 = z2 + r.n(0.005, 0.01, 0.005);
  const a = c / (1 + z1) + c / (1 + z2) ** 2 + (100 + c) / (1 + z3) ** 3, av = (z1 + z2 + z3) / 3;
  return Q(`Spot rates for 1, 2, and 3 years are ${[z1, z2, z3].map((z) => num(z * 100, 1) + "%").join(", ")}. The no-arbitrage price of a 3-year bond with a ${c}% annual coupon is *closest* to:`,
    a, [bond(c / 100, av, 3), bond(c / 100, z1, 3), bond(c / 100, z3, 3) - 1.1], N(2), `Каждую выплату — по своей ставке: ${e(c / (1 + z1))} + ${e(c / (1 + z2) ** 2)} + ${e((100 + c) / (1 + z3) ** 3)} = ${e(a)}.`);
});
G("FI9", "fwd-rate", (r) => {
  const A = r.n(1, 4), B = A + r.n(1, 2), za = r.n(0.02, 0.045, 0.0025), zb = +(za + r.n(0.0025, 0.0125, 0.0025)).toFixed(4);
  const a = ((1 + zb) ** B / (1 + za) ** A) ** (1 / (B - A)) - 1;
  return Q(`The ${A}-year spot rate is ${num(za * 100)}% and the ${B}-year spot rate is ${num(zb * 100)}%. The "${A}y${B - A}y" implied forward rate is *closest* to:`,
    a, [(za + zb) / 2, zb, zb + (zb - za)].filter((x) => Math.abs(x - a) > 0.0003), P(2), `[(1 + ${e(zb, 4)})^${B}/(1 + ${e(za, 4)})^${A}]${B - A > 1 ? `^(1/${B - A})` : ""} − 1 = ${pc(a)}.`);
});
G("FI11", "dur-price", (r) => {
  const mac = r.n(3, 12, 0.1), y = r.n(0.03, 0.08, 0.005), dy = r.pick([-75, -50, -25, 25, 50, 75]), md = mac / (1 + y), a = (-md * dy) / 10000;
  return Q(`An annual-pay bond has a Macaulay duration of ${num(mac, 1)} and a yield of ${num(y * 100, 1)}%. If the yield ${dy > 0 ? "rises" : "falls"} by ${Math.abs(dy)} bps, the price change is *approximately*:`,
    a, [-a, (-mac * dy) / 10000 * 1.02, (-md * dy) / 5000], P(2), `ModDur = ${e(mac, 1)}/${e(1 + y, 3)} = ${e(md)}. −${e(md)} × ${dy < 0 ? `(${e(dy / 100)}%)` : `${e(dy / 100)}%`} = ${pc(a)}. Знак противоположен изменению ставки.`);
});
G("FI11", "approx-dur", (r) => {
  const n = r.n(4, 20), c = r.n(0.02, 0.07, 0.005), y = r.n(0.03, 0.07, 0.005), h = 0.0025, p0 = +bond(c, y, n).toFixed(3), u = +bond(c, y + h, n).toFixed(3), d = +bond(c, y - h, n).toFixed(3);
  const a = (d - u) / (2 * h * p0);
  return Q(`A bond is priced at ${num(p0, 3)}. If its yield falls by 25 bps the price is ${num(d, 3)}; if it rises by 25 bps, ${num(u, 3)}. Its approximate modified duration is *closest* to:`,
    a, [a * 2, a / 2, (d - p0) / (2 * h * p0)], N(2), `(${e(d, 3)} − ${e(u, 3)})/(2 × 0,0025 × ${e(p0, 3)}) = ${e(a)}. Двойка в знаменателе — потому что сдвигов два.`);
});
G("FI12", "convexity", (r) => {
  const md = r.n(4, 15, 0.5), cx = Math.round(md * md * r.n(1.1, 1.5, 0.1)), dy = r.pick([-0.015, -0.01, 0.01, 0.015]), a = -md * dy + 0.5 * cx * dy * dy;
  return Q(`A bond has a modified duration of ${num(md, 1)} and convexity of ${cx}. If its yield ${dy > 0 ? "increases" : "decreases"} by ${num(Math.abs(dy) * 100, 1)}%, the estimated price change is *closest* to:`,
    a, [-md * dy, -md * dy - 0.5 * cx * dy * dy, -md * dy + cx * dy * dy], P(2), `Дюрация: ${pc(-md * dy)}. Выпуклость: 0,5 × ${cx} × ${e(dy * dy, 6)} = ${pc(0.5 * cx * dy * dy)}. Всего ${pc(a)}.`);
});
G("FI14", "el", (r) => {
  const pd = r.n(0.01, 0.08, 0.005), rec = r.n(0.2, 0.6, 0.05);
  return Q(`A bond has an annual probability of default of ${num(pd * 100, 1)}% and an expected recovery rate of ${num(rec * 100, 0)}%. The expected annual credit loss is *closest* to:`,
    pd * (1 - rec), [pd * rec, pd, pd / (1 - rec)], P(2), `LGD = 1 − ${e(rec)} = ${e(1 - rec)}. EL = ${pc(pd, 1)} × ${e(1 - rec)} = ${pc(pd * (1 - rec))}.`);
});
G("FI4", "repo", (r) => {
  const v = r.n(1010, 1080, 5), c = 1000, d = r.pick([7, 30, 60, 90]), i = r.n(0.02, 0.06, 0.005);
  return Q(`A bond worth ${num(v, 0)} is sold in a ${d}-day repo for ${num(c, 0)} at a repo rate of ${num(i * 100, 1)}% (360-day year). The repurchase price is *closest* to:`,
    c * (1 + (i * d) / 360), [v * (1 + (i * d) / 360), c * (1 + i), v], N(2), `${e(c, 0)} × (1 + ${e(i, 3)} × ${d}/360) = ${e(c * (1 + (i * d) / 360))}. Процент — на полученные деньги, а не на стоимость бумаги.`);
});

// ---------- Derivatives ----------
G("DE2", "opt-profit", (r) => {
  const x = r.n(30, 100, 5), pr = r.n(2, 8, 0.5), s = x + r.n(-15, 20), call = r.pick([1, 0]), pay = call ? Math.max(0, s - x) : Math.max(0, x - s);
  return Q(`An investor buys a ${call ? "call" : "put"} option with an exercise price of ${x} for a premium of ${num(pr)}. At expiration the underlying is at ${s}. The investor's profit is:`,
    pay - pr, [pay, pay + pr, (call ? s - x : x - s) - pr, -pr - 1.5].filter((w) => Math.abs(w - (pay - pr)) > 0.01), N(2), `Выплата max(0; ${call ? `${s} − ${x}` : `${x} − ${s}`}) = ${e(pay, 0)}. Минус премия ${e(pr)}: ${e(pay - pr)}.`);
});
G("DE4", "fwd-div", (r) => {
  const s = r.n(40, 180, 5), i = r.n(0.02, 0.07, 0.005), d = r.n(1, 5, 0.5), a = (s - d) * (1 + i);
  return Q(`A stock trades at ${s} and will pay dividends with a present value of ${num(d)} during the next year. The annual risk-free rate is ${num(i * 100, 1)}%. The no-arbitrage 1-year forward price is *closest* to:`,
    a, [s * (1 + i), (s + d) * (1 + i), s - d], N(2), `(${s} − ${e(d)}) × ${e(1 + i, 3)} = ${e(a)}. Доход владельца снижает форвардную цену.`);
});
G("DE5", "fwd-value", (r) => {
  const f = r.n(50, 150, 5), s = f + r.n(-12, 12), i = r.n(0.02, 0.07, 0.005), m = r.pick([3, 6, 9]), pv = f / (1 + i) ** (m / 12), a = s - pv;
  return Q(`An investor is long a forward contract with a forward price of ${f}. With ${m} months to expiration the spot price is ${s} and the annual risk-free rate is ${num(i * 100, 1)}%. The contract's value to the investor is *closest* to:`,
    a, [s - f, -a, s / (1 + i) ** (m / 12) - f], N(2), `V = S − F/(1 + r)^(T−t) = ${s} − ${e(pv)} = ${e(a)}. Дисконтируем фиксированную цену, а не спот.`);
});
G("DE7", "swap-rate", (r) => {
  const z = r.n(0.018, 0.045, 0.001), dz = r.n(0.001, 0.007, 0.001), df = [1, 2, 3].map((t) => +((1 + z + dz * (t - 1)) ** -t).toFixed(4));
  const a = (1 - df[2]) / (df[0] + df[1] + df[2]);
  return Q(`Discount factors for 1, 2, and 3 years are ${df.map((x) => num(x, 4)).join(", ")}. The 3-year par swap rate (annual payments) is *closest* to:`,
    a, [(1 - df[2]) / 3 - 0.0008, 1 - df[2], (1 - df[0]) / df[0]], P(2), `(1 − ${e(df[2], 4)})/(${df.map((x) => e(x, 4)).join(" + ")}) = ${pc(a)}.`);
});
G("DE9", "parity", (r) => {
  const x = r.n(40, 120, 5), s = x + r.n(-6, 8), i = r.n(0.02, 0.07, 0.005), pvx = x / (1 + i), pb = +(Math.max(0, pvx - s) + r.n(1.5, 6, 0.25)).toFixed(2), a = pb + s - pvx;
  return Q(`A European put with an exercise price of ${x} and one year to expiration costs ${num(pb)}. The underlying trades at ${s} and the risk-free rate is ${num(i * 100, 1)}%. The price of a call with the same terms is *closest* to:`,
    a, [pb + s - x, pb + pvx - s, pb], N(2), `c = p + S − PV(X) = ${e(pb)} + ${s} − ${e(pvx)} = ${e(a)}.`);
});
G("DE10", "binomial", (r) => {
  const s = r.n(40, 120, 10), u = r.pick([1.1, 1.15, 1.2, 1.25]), d = r.pick([0.8, 0.85, 0.9]), i = r.n(0.02, 0.05, 0.01), x = s, pi = (1 + i - d) / (u - d), cu = s * u - x, a = (pi * cu) / (1 + i);
  return Q(`A stock at ${s} can move to ${num(s * u, 1)} or ${num(s * d, 1)} in one period. The risk-free rate is ${num(i * 100, 0)}% per period. The value of a one-period call with an exercise price of ${x} is *closest* to:`,
    a, [pi * cu, (0.5 * cu) / (1 + i), ((1 - pi) * cu) / (1 + i)], N(2), `π = (${e(1 + i)} − ${e(d)})/(${e(u)} − ${e(d)}) = ${e(pi, 4)}. c⁺ = ${e(cu, 1)}. c₀ = ${e(pi, 4)} × ${e(cu, 1)}/${e(1 + i)} = ${e(a)}.`);
});

// ---------- Alternatives ----------
G("AL1", "hard-hurdle", (r) => {
  const b = r.n(50, 300, 25), g = r.n(0.12, 0.3, 0.01), h = r.pick([0.05, 0.06, 0.08]), pf = 0.2, hard = r.pick([0, 1]), H = pf * b * (g - h), S = pf * b * g;
  return Q(`A fund with ${b} million of capital earns ${num(g * 100, 0)}% in its first year. The performance fee is 20% with a ${hard ? "hard" : "soft"} hurdle rate of ${num(h * 100, 0)}%. Ignoring the management fee, the performance fee in millions is *closest* to:`,
    hard ? H : S, [hard ? S : H, b * (g - h), pf * b * h], N(2), hard ? `Hard hurdle: комиссия только с превышения. 20% × ${b} × (${pc(g, 0)} − ${pc(h, 0)}) = ${e(H)}.` : `Soft hurdle: порог пройден, комиссия со всей прибыли. 20% × ${b} × ${pc(g, 0)} = ${e(S)}.`);
});
G("AL2", "fees", (r) => {
  const b = r.n(100, 400, 50), g = r.n(0.1, 0.3, 0.01), mf = r.pick([0.01, 0.015, 0.02]), pf = r.pick([0.15, 0.2]), net = r.pick([0, 1]);
  const end = b * (1 + g), M = mf * end, I = pf * (end - b - M), D = pf * (end - b), a = (end - M - (net ? I : D)) / b - 1, o = (end - M - (net ? D : I)) / b - 1;
  return Q(`A hedge fund starts the year with ${num(b, 0)} million and earns a gross return of ${num(g * 100, 0)}%. Fees are ${num(mf * 100, 1)}% of year-end assets and ${num(pf * 100, 0)}% of gains, with the performance fee calculated ${net ? "net of the management fee" : "independently of the management fee"}. The investor's net return is *closest* to:`,
    a, [o, g - mf, g * (1 - pf)], P(2), `Конец года ${e(end, 1)}. Management ${e(M)}. Performance ${e(pf)} × ${net ? `(${e(end - b, 1)} − ${e(M)})` : e(end - b, 1)} = ${e(net ? I : D)}. Чистая доходность ${pc(a)}.`);
});
G("AL2", "moic", (r) => {
  const pi = r.n(20, 80, 5), re = r.n(10, 90, 5), un = r.n(20, 90, 5);
  return Q(`A private equity fund has called ${pi} million of capital, distributed ${re} million, and holds investments valued at ${un} million. Its multiple of invested capital is *closest* to:`,
    (re + un) / pi, [re / pi, un / pi, (re + un - pi) / pi], N(2), `MOIC = (${re} + ${un})/${pi} = ${e((re + un) / pi)}×. Время не учитывается.`);
});
G("AL2", "lev-ret", (r) => {
  const a0 = r.n(0.04, 0.12, 0.005), d = r.n(0.03, 0.06, 0.005), b = r.pick([50, 100, 150, 200]), a = a0 + (b / 100) * (a0 - d);
  if (Math.abs(a0 - d) < 0.004) return null;
  return Q(`A fund has 100 million of investor capital and borrows ${b} million at ${num(d * 100, 1)}%. If its assets return ${num(a0 * 100, 1)}%, the return to investors is *closest* to:`,
    a, [a0 * (1 + b / 100), a0, a0 - (b / 100) * d], P(1), `r_L = ${pc(a0, 1)} + ${e(b / 100, 1)} × (${pc(a0, 1)} − ${pc(d, 1)}) = ${pc(a, 1)}.`);
});
G("AL4", "cap-rate", (r) => {
  const rent = r.n(800, 3000, 100), ex = Math.round(rent * r.n(0.25, 0.45, 0.05)), k = r.n(0.05, 0.1, 0.005), noi = rent - ex;
  return Q(`A property is expected to earn rent of ${num(rent, 0)} thousand and incur operating expenses of ${num(ex, 0)} thousand. At a capitalization rate of ${num(k * 100, 1)}%, its value in thousands is *closest* to:`,
    noi / k, [rent / k, noi / (1 + k), ex / k], N(0), `NOI = ${e(noi, 0)}. V = NOI/cap rate = ${e(noi, 0)}/${e(k, 3)} = ${e(noi / k, 0)}.`);
});
G("AL6", "merger-arb", (r) => {
  const off = r.n(30, 90, 5), gap = r.n(1, 4), pr = off - gap, dn = pr - r.n(6, 15), a = (pr - dn) / (off - dn);
  return Q(`After a cash offer of ${off} per share, the target trades at ${pr}. If the deal fails, the price is expected to fall to ${dn}. Ignoring the time value of money, the probability of completion implied by the market price is *closest* to:`,
    a, [gap / (pr - dn), pr / off, 1 - a], P(0), `p × ${off} + (1 − p) × ${dn} = ${pr} → p = (${pr} − ${dn})/(${off} − ${dn}) = ${pc(a, 0)}.`);
});
G("AL5", "commodity", (r) => {
  const s = r.n(-8, 12), roll = r.n(-6, 6), c = r.n(1, 5), cont = roll < 0;
  if (!roll) return null;
  return Q(`Over a year, a commodity's spot price changed by ${num(s, 0)}%, the futures roll yield was ${num(roll, 0)}%, and collateral earned ${c}%. The total return on the fully collateralized futures position is:`,
    (s + roll + c) / 100, [(s - roll + c) / 100, (s + c) / 100, (s + roll) / 100], P(0), `Spot + roll + collateral = ${e(s, 0)} + (${e(roll, 0)}) + ${c} = ${e(s + roll + c, 0)}%. Рынок в ${cont ? "contango, поэтому roll yield отрицательный" : "backwardation, поэтому roll yield положительный"}.`);
});

// ---------- Portfolio ----------
G("PC1", "utility", (r) => {
  const m = r.n(0.06, 0.16, 0.01), s = r.n(0.08, 0.26, 0.02), A = r.n(2, 6), a = m - 0.5 * A * s * s;
  return Q(`A portfolio has an expected return of ${num(m * 100, 0)}% and a standard deviation of ${num(s * 100, 0)}%. For an investor with a risk aversion coefficient of ${A}, its utility is *closest* to:`,
    a, [m - A * s * s, m - 0.5 * s * s, m - 0.5 * A * s], N(4), `U = E(R) − ${e(0.5, 1)} × Aσ² = ${e(m)} − ${e(0.5, 1)} × ${A} × ${e(s * s, 4)} = ${e(a, 4)}.`);
});
G("PC1", "cal", (r) => {
  const rf = r.n(0.02, 0.04, 0.005), m = r.n(0.08, 0.14, 0.01), s = r.n(0.14, 0.24, 0.02), w = r.n(0.3, 1.5, 0.1);
  if (Math.abs(w - 1) < 0.05) return null;
  const a = rf + w * (m - rf);
  return Q(`The risk-free rate is ${num(rf * 100, 1)}%. The optimal risky portfolio has an expected return of ${num(m * 100, 0)}% and a standard deviation of ${num(s * 100, 0)}%. An investor wants a portfolio on the CAL with a standard deviation of ${num(w * s * 100, 1)}%. Its expected return is *closest* to:`,
    a, [w * m, m, rf + w * m], P(2), `Доля рискового портфеля ${e(w * s * 100, 1)}/${e(s * 100, 0)} = ${e(w, 1)}. E(R) = ${pc(rf, 1)} + ${e(w, 1)} × ${pc(m - rf, 1)} = ${pc(a)}.`);
});
G("PC2", "alpha", (r) => {
  const rf = r.n(0.02, 0.04, 0.005), rm = r.n(0.07, 0.12, 0.005), b = r.n(0.7, 1.5, 0.1), rp = r.n(0.06, 0.17, 0.005), a = rp - (rf + b * (rm - rf));
  return Q(`A portfolio returned ${num(rp * 100, 1)}% with a beta of ${num(b, 1)}. The risk-free rate was ${num(rf * 100, 1)}% and the market returned ${num(rm * 100, 1)}%. Jensen's alpha is *closest* to:`,
    a, [rp - rm, rp - rf - b * rm, (rp - rf) / b - (rm - rf) + 0.004], P(2), `CAPM требует ${pc(rf, 1)} + ${e(b, 1)} × ${pc(rm - rf, 1)} = ${pc(rf + b * (rm - rf))}. Alpha = ${pc(a)}.`);
});
G("PC2", "m2", (r) => {
  const rf = r.n(0.02, 0.04, 0.005), rp = r.n(0.08, 0.18, 0.01), sp = r.n(0.16, 0.3, 0.02), sm = r.n(0.12, 0.2, 0.02), a = ((rp - rf) * sm) / sp + rf;
  if (sp === sm) return null;
  return Q(`A portfolio returned ${num(rp * 100, 0)}% with a standard deviation of ${num(sp * 100, 0)}%. The risk-free rate is ${num(rf * 100, 1)}% and the market's standard deviation is ${num(sm * 100, 0)}%. Its M-squared is *closest* to:`,
    a, [((rp - rf) * sm) / sp, ((rp - rf) * sp) / sm + rf, (rp * sm) / sp], P(2), `(${pc(rp, 0)} − ${pc(rf, 1)}) × ${e(sm * 100, 0)}/${e(sp * 100, 0)} + ${pc(rf, 1)} = ${pc(a)}.`);
});
G("PC2", "treynor", (r) => {
  const rf = r.n(0.02, 0.04, 0.005), rp = r.n(0.08, 0.18, 0.01), sp = r.n(0.12, 0.3, 0.02), b = r.n(0.7, 1.6, 0.1), k = r.pick([0, 1]);
  return Q(`A portfolio returned ${num(rp * 100, 0)}% with a standard deviation of ${num(sp * 100, 0)}% and a beta of ${num(b, 1)}. The risk-free rate is ${num(rf * 100, 1)}%. Its ${k ? "Sharpe" : "Treynor"} ratio is *closest* to:`,
    k ? (rp - rf) / sp : (rp - rf) / b, k ? [rp / sp, (rp - rf) / b, (rp - rf) / (sp * sp)] : [(rp - rf) / sp, rp / b, (rp - rf) * b], N(3),
    k ? `Sharpe = (Rp − Rf)/σ = ${e(rp - rf, 3)}/${e(sp)} = ${e((rp - rf) / sp, 3)}.` : `Treynor = (Rp − Rf)/β = ${e(rp - rf, 3)}/${e(b, 1)} = ${e((rp - rf) / b, 3)}. В знаменателе Sharpe — σ.`);
});

G("PC2", "beta", (r) => {
  const p = r.n(0.3, 0.9, 0.05), si = r.n(0.18, 0.45, 0.01), sm = r.n(0.12, 0.22, 0.01), a = (p * si) / sm;
  return Q(`A stock's correlation with the market is ${num(p)}. The stock's standard deviation is ${num(si * 100, 0)}% and the market's is ${num(sm * 100, 0)}%. The stock's beta is *closest* to:`,
    a, [si / sm, (p * sm) / si, p * si * 10], N(2), `β = ρ × σᵢ/σₘ = ${e(p)} × ${e(si * 100, 0)}/${e(sm * 100, 0)} = ${e(a)}.`);
});

const An = (n) => (n === 8 || n === 11 || n === 18 ? "An" : "A");

// ---------- Добавлено позже: новые задачи только в конец, номер хранится в прогрессе ----------
G("QM4", "fv-annuity", (r) => {
  const c = r.n(1000, 9000, 500), n = r.n(5, 15), i = r.n(0.03, 0.09, 0.005), k = ((1 + i) ** n - 1) / i;
  return Q(`An investor deposits ${num(c, 0)} at the end of each year for ${n} years and earns ${num(i * 100, 1)}% a year. The value at the end of year ${n} is *closest* to:`,
    c * k, [c * k * (1 + i), (c * k) / (1 + i) ** n, c * n * (1 + i)], N(0),
    `N = ${n}, I/Y = ${e(i * 100, 1)}, PMT = −${e(c, 0)}, PV = 0 → FV = ${e(c * k, 0)}. Взносы в начале года дали бы в (1 + r) раз больше.`);
});
G("QM4", "loan-payment", (r) => {
  const L = r.n(50000, 400000, 10000), y = r.pick([5, 10, 15, 20]), i = r.n(0.036, 0.12, 0.006), m = i / 12, n = y * 12, a = (L * m) / (1 - (1 + m) ** -n);
  return Q(`A loan of ${num(L, 0)} is repaid in equal monthly payments over ${y} years. The stated annual rate is ${num(i * 100, 1)}%, compounded monthly. The monthly payment is *closest* to:`,
    a, [L / n, L / n + L * m, (L * i) / (1 - (1 + i) ** -y) / 12], N(0),
    `N = ${n}, I/Y = ${e(m * 100, 2)}, PV = ${e(L, 0)}, FV = 0 → PMT = ${e(a, 0)}. Ставку делим на 12, срок умножаем на 12.`);
});
G("QM2", "harmonic", (r) => {
  const p = [r.n(8, 14, 0.5), r.n(15, 22, 0.5), r.n(10, 25, 0.5)], h = 3 / (1 / p[0] + 1 / p[1] + 1 / p[2]), a = (p[0] + p[1] + p[2]) / 3;
  if (a - h < 0.2) return null;
  return Q(`An investor spends the same amount on a stock each month and pays ${p.map((x) => num(x)).join(", ")} per share. The average cost per share is *closest* to:`,
    h, [a, (p[0] * p[1] * p[2]) ** (1 / 3), 2 * a - h], N(2),
    `Harmonic mean: 3/(1/${e(p[0])} + 1/${e(p[1])} + 1/${e(p[2])}) = ${e(h)}. Арифметическое среднее ${e(a)} завышает: дешёвых акций куплено больше.`);
});
G("QM2", "log-return", (r) => {
  const a = r.n(40, 120, 2), b = +(a * r.n(0.82, 1.3, 0.01)).toFixed(1);
  if (Math.abs(b / a - 1) < 0.05) return null;
  return Q(`A stock price moves from ${num(a, 0)} to ${num(b, 1)} with no dividend. The continuously compounded return is *closest* to:`,
    Math.log(b / a), [b / a - 1, 1 - a / b, Math.exp(b / a - 1) - 1], P(2),
    `ln(${e(b, 1)}/${e(a, 0)}) = ${pc(Math.log(b / a))}. Обычная доходность ${pc(b / a - 1)} всегда выше.`);
});
G("QM3", "split-divisor", (r) => {
  const p = [r.n(60, 150, 10), r.n(30, 90, 10), r.n(20, 60, 10)], k = r.pick([2, 4, 5]), old = p[0] + p[1] + p[2], nw = old - p[0] + p[0] / k, a = (3 * nw) / old;
  return Q(`A price-weighted index holds three stocks priced at ${p.join(", ")} and has a divisor of 3. The first stock splits ${k}-for-1. The new divisor is *closest* to:`,
    a, [3, 3 / k, (3 * old) / nw], N(2),
    `Индекс ${e(old, 0)}/3 = ${e(old / 3)} не должен измениться. Новая сумма цен ${e(nw, 1)}, делитель ${e(nw, 1)}/${e(old / 3)} = ${e(a)}.`);
});
G("QM6", "bayes", (r) => {
  const d = r.n(0.02, 0.12, 0.01), t = r.n(0.6, 0.95, 0.05), f = r.n(0.05, 0.25, 0.05), p = d * t + (1 - d) * f, a = (d * t) / p;
  return Q(`Of a bank's borrowers, ${num(d * 100, 0)}% default. A model flags ${num(t * 100, 0)}% of borrowers who default and ${num(f * 100, 0)}% of those who do not. The probability that a flagged borrower defaults is *closest* to:`,
    a, [t, d * t, (d * t) / ((1 - d) * f)], P(1),
    `Верные сигналы: ${e(d)} × ${e(t)} = ${e(d * t, 4)}. Ложные: ${e(1 - d)} × ${e(f)} = ${e((1 - d) * f, 4)}. Доля верных среди всех: ${pc(a, 1)}.`);
});
G("QM6", "scenario-sd", (r) => {
  const x = [r.n(1, 2.5, 0.5), r.n(3, 4.5, 0.5), r.n(5, 7, 0.5)], w = r.pick([[0.2, 0.5, 0.3], [0.25, 0.5, 0.25], [0.3, 0.4, 0.3], [0.1, 0.6, 0.3]]);
  const m = x.reduce((s, v, i) => s + v * w[i], 0), v = x.reduce((s, y, i) => s + w[i] * (y - m) ** 2, 0), u = (x[0] + x[1] + x[2]) / 3;
  return Q(`An analyst expects EPS of ${x.map((v, i) => `${num(v)} with probability ${num(w[i] * 100, 0)}%`).join(", ")}. The standard deviation of EPS is *closest* to:`,
    Math.sqrt(v), [v, Math.sqrt(x.reduce((s, y) => s + (y - u) ** 2, 0) / 2), Math.sqrt(v) * 1.35], N(2),
    `E(EPS) = ${e(m)}. Дисперсия — средний квадрат отклонения с весами-вероятностями: ${e(v, 4)}. Корень ${e(Math.sqrt(v))}.`);
});
G("QM7", "ci", (r) => {
  const m = r.n(4, 12, 0.5), s = r.n(12, 28, 1), n = r.pick([25, 36, 49, 64, 100]), t = r.pick([1.96, 2.0]), se = s / Math.sqrt(n), k = r.pick([1, -1]);
  return Q(`A sample of ${n} annual returns has a mean of ${num(m, 1)}% and a standard deviation of ${num(s, 0)}%. With a reliability factor of ${num(t)}, the ${k > 0 ? "upper" : "lower"} limit of the 95% confidence interval for the mean is *closest* to:`,
    (m + k * t * se) / 100, [(m + k * t * s) / 100, (m + k * se) / 100, (m - k * t * se) / 100], P(1),
    `Стандартная ошибка ${e(s, 0)}/√${n} = ${e(se)}. Граница: ${e(m, 1)} ${k > 0 ? "+" : "−"} ${e(t)} × ${e(se)} = ${e(m + k * t * se, 1)}%.`);
});
G("EC1", "monopoly", (r) => {
  const b = r.pick([1, 2, 4]), mc = r.n(10, 40, 5), a = mc + b * r.n(10, 40, 2) * 2, q = (a - mc) / (2 * b), p = a - b * q;
  return Q(`A monopolist faces demand P = ${a} − ${b === 1 ? "" : b}Q and a constant marginal cost of ${mc}. The profit-maximizing price is *closest* to:`,
    p, [mc, q, a - (mc * b) / 2], N(1),
    `MR = ${a} − ${2 * b}Q = ${mc}, поэтому Q = ${e(q, 1)}. Цена с кривой спроса: ${e(p, 1)}.`);
});
G("EC8", "ccy-change", (r) => {
  const a = r.n(1.05, 1.6, 0.01), b = +(a * r.pick([0.9, 0.93, 0.95, 1.06, 1.08, 1.1, 1.12])).toFixed(4);
  return Q(`The USD/EUR rate moves from ${num(a, 4)} to ${num(b, 4)}. The percentage change in the value of the US dollar against the euro is *closest* to:`,
    a / b - 1, [b / a - 1, 1 - a / b, -(b / a - 1)], P(1),
    `Доллар стоит 1/(USD/EUR) евро: ${e(a, 4)}/${e(b, 4)} − 1 = ${pc(a / b - 1, 1)}. Евро изменился на ${pc(b / a - 1, 1)}: проценты не зеркальны.`);
});
G("CF5", "irr-two", (r) => {
  const c = r.n(400, 1600, 100), k = r.n(0.55, 0.72, 0.01), f = Math.round(c * k), x = (f + Math.sqrt(f * f + 4 * c * f)) / (2 * c), a = x - 1;
  return Q(`A project costs ${num(c, 0)} and returns ${num(f, 0)} at the end of each of the next two years. Its IRR is *closest* to:`,
    a, [(2 * f) / c - 1, ((2 * f) / c - 1) / 2, f / c / 4], P(1),
    `CF0 = −${e(c, 0)}, C01 = ${e(f, 0)}, F01 = 2 → IRR = ${pc(a, 1)}. Проверка: при этой ставке NPV равен нулю.`);
});
G("CF7", "breakeven", (r) => {
  const p = r.n(20, 120, 5), v = +(p * r.n(0.4, 0.75, 0.05)).toFixed(1), q = r.n(2000, 12000, 500), F = Math.round((p - v) * q), t = r.n(20000, 90000, 10000);
  return Q(`A product sells for ${num(p, 0)} and has variable costs of ${num(v, 1)} per unit. Fixed costs are ${num(F, 0)}. The number of units needed for an operating profit of ${num(t, 0)} is *closest* to:`,
    (F + t) / (p - v), [F / (p - v), (F + t) / p, (F + t) / v], N(0),
    `(Постоянные затраты + прибыль)/(P − V) = (${e(F, 0)} + ${e(t, 0)})/${e(p - v, 1)} = ${e((F + t) / (p - v), 0)}. Точка безубыточности — ${e(F / (p - v), 0)}.`);
});
G("EQ6", "sustainable-g", (r) => {
  const eps = r.n(3, 9, 0.5), pay = r.n(0.2, 0.7, 0.05), d = +(eps * pay).toFixed(2), roe = r.n(0.08, 0.24, 0.01), b = 1 - d / eps;
  if (Math.abs(b - 0.5) < 0.04) return null;
  return Q(`A company has EPS of ${num(eps)}, a dividend of ${num(d)} per share, and an ROE of ${num(roe * 100, 0)}%. Its sustainable growth rate is *closest* to:`,
    b * roe, [(1 - b) * roe, roe, b * roe * 1.4], P(1),
    `Retention rate b = 1 − ${e(d)}/${e(eps)} = ${e(b)}. g = b × ROE = ${e(b)} × ${pc(roe, 0)} = ${pc(b * roe, 1)}.`);
});
G("EQ3", "rights-issue", (r) => {
  const n = r.n(2, 8), p = r.n(12, 60, 2), s = +(p * r.n(0.6, 0.85, 0.05)).toFixed(1), a = (n * p + s) / (n + 1);
  return Q(`A company offers one new share at ${num(s, 1)} for every ${n} shares held. The shares trade at ${num(p, 0)} before the offer. The theoretical ex-rights price is *closest* to:`,
    a, [(p + s) / 2, p, p - (p - s) / n], N(2),
    `(${n} × ${e(p, 0)} + ${e(s, 1)})/${n + 1} = ${e(a)}. Скидка распределяется на все акции, старые и новую.`);
});
G("EQ7", "ev-peer", (r) => {
  const m = r.n(5, 12, 0.5), E = r.n(40, 200, 10), D = r.n(60, 300, 20), c = r.n(10, 60, 10), n = r.n(10, 60, 5), q = m * E - D + c;
  if (q < 60) return null;
  return Q(`Peers trade at an EV/EBITDA of ${num(m, 1)}. A company has EBITDA of ${E}, debt of ${D}, cash of ${c}, and ${n} million shares (amounts in millions). Its estimated value per share is *closest* to:`,
    q / n, [(m * E) / n, (m * E - D) / n, (m * E + D - c) / n], N(2),
    `EV = ${e(m, 1)} × ${E} = ${e(m * E, 0)}. Капитал = EV − долг + деньги = ${e(q, 0)}. На акцию ${e(q / n)}.`);
});
G("FI1", "current-yield", (r) => {
  const c = r.n(2, 9, 0.5), p = r.n(82, 116, 0.5);
  if (Math.abs(p - 100) < 4) return null;
  return Q(`A bond with an annual coupon of ${num(c, 1)}% trades at ${num(p, 1)} per 100 of par. Its current yield is *closest* to:`,
    c / p, [c / 100, (c + (100 - p) / 5) / p, (c / 100) * (p / 100)], P(2),
    `${e(c, 1)}/${e(p, 1)} = ${pc(c / p)}. Current yield не учитывает движение цены к номиналу.`);
});
G("FI6", "semi-price", (r) => {
  const y = r.n(2, 10), c = r.n(3, 8, 0.5), i = r.n(3, 9, 0.5), n = 2 * y;
  if (Math.abs(c - i) < 0.6) return null;
  const k = i / 200, pv = (h, m, q) => (q * (1 - (1 + h) ** -m)) / h + 100 / (1 + h) ** m, a = pv(k, n, c / 2);
  return Q(`${An(y)} ${y}-year bond pays a coupon of ${num(c, 1)}% a year in two installments and has a yield-to-maturity of ${num(i, 1)}% on a semiannual basis. Its price per 100 of par is *closest* to:`,
    a, [200 - a, pv(k, y, c / 2), pv(i / 100, n, c)], N(2),
    `N = ${n}, I/Y = ${e(i / 2)}, PMT = ${e(c / 2)}, FV = 100 → PV = −${e(a)}. Срок удваиваем, ставку и купон делим пополам.`);
});
G("FI7", "g-spread", (r) => {
  const y1 = r.n(2.5, 4.5, 0.1), y2 = +(y1 + r.n(0.4, 1.2, 0.1)).toFixed(1), t = r.n(6, 9), g = y1 + ((t - 5) / 5) * (y2 - y1), s = r.n(80, 260, 5), y = +(g + s / 100).toFixed(2), a = Math.round((y - g) * 100);
  return Q(`${An(t)} ${t}-year corporate bond yields ${num(y)}%. The 5-year government yield is ${num(y1, 1)}% and the 10-year government yield is ${num(y2, 1)}%. The bond's G-spread, using linear interpolation, is *closest* to:`,
    a, [(y - y1) * 100, (y - y2) * 100, (y - (y1 + y2) / 2) * 100 + 9], (x) => num(x, 0) + " bps",
    `Госставка на ${t} лет: ${e(y1, 1)} + ${t - 5}/5 × ${e(y2 - y1, 1)} = ${e(g)}%. Спред: ${e(y)} − ${e(g)} = ${a} б. п.`);
});
G("FI8", "add-on", (r) => {
  const p = r.n(96.8, 99.2, 0.1), d = r.pick([60, 90, 120, 180]), x = 100 - p, a = (x / p) * (360 / d);
  return Q(`A ${d}-day money market instrument is priced at ${num(p, 1)} per 100 of face value. Its add-on rate for a 360-day year is *closest* to:`,
    a, [(x / 100) * (360 / d), (x / p) * (365 / d), x / p], P(2),
    `${e(x, 1)}/${e(p, 1)} × 360/${d} = ${pc(a)}. Делим на вложенные деньги. Discount rate делит на номинал.`);
});
G("FI9", "par-two", (r) => {
  const s1 = r.n(0.015, 0.045, 0.0025), s2 = +(s1 + r.n(0.005, 0.015, 0.0025)).toFixed(4), d1 = 1 / (1 + s1), d2 = 1 / (1 + s2) ** 2, a = (1 - d2) / (d1 + d2);
  return Q(`The 1-year spot rate is ${num(s1 * 100)}% and the 2-year spot rate is ${num(s2 * 100)}%. The 2-year par rate is *closest* to:`,
    a, [(s1 + s2) / 2, (1 + s2) ** 2 / (1 + s1) - 1, s1], P(2),
    `Коэффициенты дисконтирования ${e(d1, 4)} и ${e(d2, 4)}. (1 − ${e(d2, 4)})/(${e(d1, 4)} + ${e(d2, 4)}) = ${pc(a)}: чуть ниже двухлетнего спота.`);
});
G("FI11", "money-duration", (r) => {
  const par = r.n(5, 60, 5), p = r.n(88, 112, 1), d = r.n(2.5, 9, 0.5), b = r.pick([5, 10, 20, 25]), a = par * 1e6 * (p / 100) * d * (b / 1e4);
  if (p === 100) return null;
  return Q(`An investor holds a par amount of ${par} million of a bond with a full price of ${p} and a modified duration of ${num(d, 1)}. If the yield rises by ${b} basis points, the loss is *closest* to:`,
    a, [(a * 100) / p, a / 10, a * 10], N(0),
    `Рыночная стоимость ${e(par * p / 100)} млн × ${e(d, 1)} × ${e(b / 1e4, 4)} = ${e(a, 0)}. Берём полную цену, а не номинал.`);
});
G("FI12", "portfolio-duration", (r) => {
  const w = r.n(0.2, 0.7, 0.05), d1 = r.n(1.5, 4, 0.5), d2 = r.n(5, 11, 0.5), a = w * d1 + (1 - w) * d2, dy = r.pick([25, 50, 75, 100]);
  return Q(`A bond portfolio has ${num(w * 100, 0)}% of its market value in a bond with a modified duration of ${num(d1, 1)} and the rest in a bond with a modified duration of ${num(d2, 1)}. Using duration only, a parallel yield increase of ${dy} basis points changes its value by *approximately*:`,
    (-a * dy) / 1e4, [(-(d1 + d2) / 2 * dy) / 1e4, (-((1 - w) * d1 + w * d2) * dy) / 1e4, (a * dy) / 1e4], P(2),
    `Дюрация портфеля: ${e(w)} × ${e(d1, 1)} + ${e(1 - w)} × ${e(d2, 1)} = ${e(a)}. −${e(a)} × ${e(dy / 100)}% = ${pc((-a * dy) / 1e4)}.`);
});
G("FI16", "net-leverage", (r) => {
  const E = r.n(80, 400, 10), D = Math.round(E * r.n(1.8, 5.5, 0.1)), c = Math.round(D * r.n(0.08, 0.3, 0.02)), i = Math.round(D * 0.07), k = r.pick([0, 1]);
  return Q(`A company has total debt of ${D}, cash of ${c}, EBITDA of ${E}, and interest expense of ${i}. Its ${k ? "net debt to EBITDA" : "EBITDA interest coverage"} is *closest* to:`,
    k ? (D - c) / E : E / i, k ? [D / E, (D + c) / E, E / (D - c)] : [i / E * 10, D / E, (E - i) / i], N(1),
    k ? `(${D} − ${c})/${E} = ${e((D - c) / E, 1)}. Валовой долг к EBITDA — ${e(D / E, 1)}.` : `EBITDA/проценты = ${E}/${i} = ${e(E / i, 1)}. Чем выше, тем легче обслуживать долг.`);
});
G("DE6", "futures-gain", (r) => {
  const p = r.n(40, 160, 0.5), d = r.pick([-1, 1]) * r.n(0.4, 3, 0.2), n = r.n(2, 20), k = r.pick([100, 250, 1000]), L = r.pick([1, -1]), a = L * d * n * k;
  return Q(`A trader is ${L > 0 ? "long" : "short"} ${n} futures contracts of ${num(k, 0)} units each. The settlement price moves from ${num(p, 1)} to ${num(p + d, 1)}. The change in the margin account that day is *closest* to:`,
    a, [-a, a / n, a / k], N(0),
    `(${e(p + d, 1)} − ${e(p, 1)}) × ${e(k, 0)} × ${n} = ${e(d * n * k, 0)}${L < 0 ? "; у короткой позиции знак обратный" : ""}. Расчёт каждый день.`);
});
G("DE8", "call-bound", (r) => {
  const X = r.n(40, 90, 5), S = X + r.n(1, 12), i = r.n(0.02, 0.07, 0.005), t = r.pick([0.5, 1, 2]), a = S - X / (1 + i) ** t;
  return Q(`A European call on a non-dividend-paying stock has an exercise price of ${X} and expires in ${t === 0.5 ? "6 months" : t === 1 ? "one year" : "two years"}. The stock trades at ${S} and the risk-free rate is ${num(i * 100, 1)}%. The lower bound of the call's value is *closest* to:`,
    a, [S - X, S / (1 + i) ** t - X, a + (S - X)], N(2),
    `S − X/(1 + r)^T = ${S} − ${e(X / (1 + i) ** t)} = ${e(a)}. Страйк платят позже, поэтому граница выше разницы ${S - X}.`);
});
G("DE10", "rn-probability", (r) => {
  const u = r.n(1.1, 1.4, 0.05), d = r.n(0.7, 0.92, 0.02), i = r.n(0.01, 0.06, 0.005), p = (1 + i - d) / (u - d);
  if (Math.abs(p - 0.5) < 0.03) return null;
  return Q(`In a one-period binomial model the up factor is ${num(u)}, the down factor is ${num(d)}, and the risk-free rate is ${num(i * 100, 1)}%. The risk-neutral probability of an up move is *closest* to:`,
    p, [1 - p, 0.5, (1 - d) / (u - d)], N(3),
    `(1 + r − d)/(u − d) = (${e(1 + i, 3)} − ${e(d)})/(${e(u)} − ${e(d)}) = ${e(p, 3)}. Реальная вероятность роста здесь не нужна.`);
});
G("AL2", "irr-from-moic", (r) => {
  const m = r.n(1.4, 3.5, 0.1), n = r.n(3, 8), a = m ** (1 / n) - 1;
  return Q(`A private equity investment returns ${num(m, 1)} times the invested capital after ${n} years, with no cash flows in between. Its IRR is *closest* to:`,
    a, [(m - 1) / n, m / n / 2, a / 1.6], P(1),
    `${e(m, 1)}^(1/${n}) − 1 = ${pc(a, 1)}. Простое деление прибыли на годы даёт ${pc((m - 1) / n, 1)} и забывает о сложном проценте.`);
});
G("PC1", "target-risk", (r) => {
  const rf = r.n(0.02, 0.05, 0.005), er = r.n(0.08, 0.14, 0.01), s = r.n(0.15, 0.25, 0.01), t = r.n(0.06, 0.14, 0.01), w = t / s;
  if (w > 0.9) return null;
  return Q(`The risk-free rate is ${num(rf * 100, 1)}%. The optimal risky portfolio has an expected return of ${num(er * 100, 0)}% and a standard deviation of ${num(s * 100, 0)}%. An investor who wants a standard deviation of ${num(t * 100, 0)}% should expect a return *closest* to:`,
    rf + w * (er - rf), [w * er, rf + w * er, rf + (1 - w) * (er - rf)], P(1),
    `Доля рискового портфеля ${e(t * 100, 0)}/${e(s * 100, 0)} = ${e(w)}. ${pc(rf, 1)} + ${e(w)} × ${pc(er - rf, 1)} = ${pc(rf + w * (er - rf), 1)}.`);
});
G("PC2", "systematic-share", (r) => {
  const b = r.n(0.6, 1.6, 0.1), sm = r.n(0.12, 0.2, 0.01), s = r.n(0.25, 0.45, 0.01), a = (b * sm) ** 2 / s ** 2;
  if (a > 0.85) return null;
  return Q(`A stock has a beta of ${num(b, 1)} and a standard deviation of ${num(s * 100, 0)}%. The market's standard deviation is ${num(sm * 100, 0)}%. The share of the stock's variance that is systematic is *closest* to:`,
    a, [(b * sm) / s, 1 - a, (b * sm * sm) / (s * s)], P(0),
    `β²σ_m²/σ² = (${e(b, 1)} × ${e(sm * 100, 0)})²/${e(s * 100, 0)}² = ${pc(a, 0)}. Это R² рыночной модели.`);
});
G("PC3", "fund-discount", (r) => {
  const A = r.n(300, 900, 20), L = r.n(20, 120, 10), n = r.n(10, 40, 2), nav = (A - L) / n, p = +(nav * r.pick([0.88, 0.9, 0.93, 0.95, 1.04, 1.06])).toFixed(2);
  return Q(`A closed-end fund has assets of ${A} million, liabilities of ${L} million, and ${n} million shares. The shares trade at ${num(p)}. The premium or discount to net asset value is *closest* to:`,
    p / nav - 1, [nav / p - 1, p / (A / n) - 1, 1 - p / nav], P(1),
    `NAV = (${A} − ${L})/${n} = ${e(nav)}. ${e(p)}/${e(nav)} − 1 = ${pc(p / nav - 1, 1)}. Минус — дисконт.`);
});

// ---------- Основы с нуля ----------
// Вопросы здесь на русском, поэтому числа в вариантах тоже записаны по-русски
const U = (d) => (x) => (EN ? `USD ${num(x, d)}` : `${e(x, d)}\u00a0USD`);
const R = (d) => (x) => pc(x, d);
const years = (n) => `${n} ${n < 5 ? "года" : "лет"}`;
const keys = (...k) => k.map((x) => "`" + x + "`").join(" ");

G("ST3", "net-price", (r) => {
  const t = r.n(0.08, 0.25, 0.01), net = r.n(200, 2400, 50), p = net * (1 + t);
  return Q(`Цена вместе с налогом ${pc(t, 0)} равна ${e(p)} USD. Сколько товар стоит без налога?`,
    net, [p * (1 - t), p * t], U(2),
    `Налог прибавили к цене без налога, поэтому делим: ${e(p)} / ${e(1 + t)} = ${e(net)}. Просто отнять ${pc(t, 0)} нельзя, получится ${e(p * (1 - t))}: это процент уже от другого числа.`);
});
G("ST3", "up-down", (r) => {
  const a = r.n(0.1, 0.5, 0.05), b = r.n(0.1, 0.4, 0.05), up = 100 * (1 + a), x = (1 + a) * (1 - b) - 1;
  if (Math.abs(x) < 0.005) return null;
  return Q(`Цена акции выросла на ${pc(a, 0)}, а потом упала на ${pc(b, 0)}. Как она изменилась за всё время?`,
    x, [a - b, (1 + a) * (1 + b) - 1, a * (1 - b)], R(2),
    `Возьми 100. После роста ${e(up, 0)}, после падения ${e(up, 0)} × ${e(1 - b)} = ${e(up * (1 - b))}. Итог ${pc(x)}. Сложить проценты нельзя: второй считают уже от новой цены.`);
});
G("ST3", "mix", (r) => {
  const w = r.pick([0.2, 0.25, 0.3, 0.35, 0.4, 0.6, 0.7, 0.75]), x = r.n(0.02, 0.06, 0.005), y = r.n(0.08, 0.14, 0.005), a = w * x + (1 - w) * y;
  return Q(`В портфеле ${pc(w, 0)} облигаций с доходностью ${pc(x, 1)}, остальное — акции с доходностью ${pc(y, 1)}. Какая доходность у всего портфеля?`,
    a, [w * y + (1 - w) * x, (x + y) / 2, x + y], R(2),
    `Веса ${e(w)} и ${e(1 - w)}: ${e(w)} × ${pc(x, 1)} + ${e(1 - w)} × ${pc(y, 1)} = ${pc(a)}.`);
});
G("ST4", "average-growth", (r) => {
  const n = r.n(3, 8), k = r.n(0.25, 1.2, 0.05), a = (1 + k) ** (1 / n) - 1;
  return Q(`Фонд вырос на ${pc(k, 0)} за ${years(n)}. Сколько это в среднем за год, если считать проценты на проценты?`,
    a, [k / n], R(2),
    `Сумма стала в ${e(1 + k)} раза больше. ${e(1 + k)}^(1/${n}) − 1 = ${pc(a)}. Если просто разделить ${pc(k, 0)} на ${n}, получится ${pc(k / n)}: здесь забыты проценты на проценты.`);
});
G("ST4", "log-return", (r) => {
  const p0 = r.n(20, 90), p1 = p0 + r.pick([-1, 1]) * r.n(3, 15), x = Math.log(p1 / p0);
  return Q(`Цена акции была ${p0} USD, стала ${p1} USD. Чему равна непрерывная доходность?`,
    x, [p1 / p0 - 1, 1 - p0 / p1], R(2),
    `ln(${p1}/${p0}) = ${pc(x)}. Обычная доходность: ${p1}/${p0} − 1 = ${pc(p1 / p0 - 1)}. Непрерывная всегда меньше обычной.`);
});
G("ST4", "how-long", (r) => {
  const pv = r.n(1000, 6000, 500), k = r.pick([1.5, 2, 2.5, 3, 4]), i = r.n(0.03, 0.12, 0.01), x = Math.log(k) / Math.log(1 + i);
  return Q(`За сколько лет ${e(pv, 0)} USD превратятся в ${e(pv * k, 0)} USD, если вклад растёт на ${pc(i, 0)} в год?`,
    x, [(k - 1) / i, Math.log(k) / i], (v) => e(v, 1),
    `ln(${e(pv * k, 0)}/${e(pv, 0)}) / ln(${e(1 + i)}) = ${e(Math.log(k), 4)} / ${e(Math.log(1 + i), 4)} = ${e(x, 1)}. С простыми процентами вышло бы ${e((k - 1) / i, 1)}.`);
});
G("ST5", "plug-in", (r) => {
  const d = r.n(1, 5, 0.1), k = r.n(0.08, 0.13, 0.01), g = r.n(0.02, 0.05, 0.01), x = d / (k - g);
  return Q(`Есть формула $P=\\frac{D}{r-g}$. Известно: $D$ = ${e(d)}, $r$ = ${pc(k, 0)}, $g$ = ${pc(g, 0)}. Чему равна $P$?`,
    x, [d / k, d / (k + g), d / k - g], (v) => e(v, 2),
    `Сначала знаменатель: ${e(k)} − ${e(g)} = ${e(k - g)}. Потом ${e(d)} / ${e(k - g)} = ${e(x)}. Проценты подставляют долями, а черта дроби работает как скобки.`);
});
G("ST5", "solve-for", (r) => {
  const rf = r.n(0.02, 0.05, 0.01), p = r.n(0.04, 0.07, 0.01), b = r.n(0.5, 1.8, 0.1), x = rf + b * p;
  return Q(`Есть формула $r=r_f+\\beta\\times p$. Известно: $r$ = ${pc(x, 1)}, $r_f$ = ${pc(rf, 0)}, $p$ = ${pc(p, 0)}. Чему равна $\\beta$?`,
    b, [x / p, (x + rf) / p, x / (rf + p)], (v) => e(v, 2),
    `Сначала отними $r_f$: ${pc(x, 1)} − ${pc(rf, 0)} = ${pc(x - rf, 1)}. Потом раздели на то, что умножали на $\\beta$: ${pc(x - rf, 1)} / ${pc(p, 0)} = ${e(b)}.`);
});
G("ST6", "loan", (r) => {
  const y = r.n(2, 6), i = r.pick([0.06, 0.09, 0.12, 0.15, 0.18]), L = r.n(5000, 40000, 1000), m = 12 * y, j = i / 12;
  const pay = (L * j) / (1 - (1 + j) ** -m), yearly = (L * i) / (1 - (1 + i) ** -y);
  return Q(`Кредит ${e(L, 0)} USD на ${years(y)} под ${pc(i, 0)} в год отдают равными платежами в конце каждого месяца. Сколько платить в месяц?`,
    pay, [L / m, yearly / 12, L / m + L * j], U(2),
    `Месяцев ${m}, ставка за месяц ${pc(j)}. ${keys(m, "N", +(j * 100).toFixed(2), "I/Y", L, "PV", 0, "FV", "CPT", "PMT")} → −${e(pay)}. Минус значит, что ты платишь. Без процентов вышло бы ${e(L / m)}.`);
});
G("ST6", "npv-two", (r) => {
  const c = r.n(500, 3000, 100), a = Math.round(c * r.n(0.45, 0.7, 0.05)), b = Math.round(c * r.n(0.55, 0.8, 0.05)), i = r.n(0.05, 0.12, 0.01);
  const pv = a / (1 + i) + b / (1 + i) ** 2, x = pv - c;
  if (x < 0.03 * c) return null;
  return Q(`Проект требует ${e(c, 0)} USD сегодня и приносит ${e(a, 0)} USD через год и ${e(b, 0)} USD через два года. Ставка ${pc(i, 0)}. Чему равна NPV?`,
    x, [a + b - c, pv, (a + b) / (1 + i) - c, (a + b) / (1 + i) ** 2 - c], U(2),
    `${e(a, 0)}/${e(1 + i)} + ${e(b, 0)}/${e(1 + i)}² = ${e(pv)}. Отнимаем вложенное: ${e(pv)} − ${e(c, 0)} = ${e(x)}. Если забыть про ставку, получится ${e(a + b - c)}.`);
});
G("ST7", "worth-today", (r) => {
  const F = r.n(1000, 9000, 500), n = r.n(3, 10), i = r.n(0.04, 0.11, 0.01), x = F / (1 + i) ** n;
  return Q(`Через ${years(n)} тебе заплатят ${e(F, 0)} USD. Ставка ${pc(i, 0)}. Сколько это стоит сегодня?`,
    x, [F / (1 + i * n), F * (1 + i) ** n, F / (1 + i) ** (n - 1)], U(2),
    `${e(F, 0)} / ${e(1 + i)}^${n} = ${e(x)}. На калькуляторе: ${keys(n, "N", num(i * 100, 0), "I/Y", 0, "PMT", F, "FV", "CPT", "PV")} → −${e(x)}.`);
});
G("ST7", "equal-payments", (r) => {
  const A = r.n(100, 900, 50), n = r.n(3, 8), i = r.n(0.04, 0.12, 0.01), x = (A * (1 - (1 + i) ** -n)) / i;
  return Q(`Тебе будут платить ${e(A, 0)} USD в конце каждого года, всего ${years(n)}. Ставка ${pc(i, 0)}. Сколько это стоит сегодня?`,
    x, [A * n, (A * n) / (1 + i) ** n, x * (1 + i)], U(2),
    `${keys(n, "N", num(i * 100, 0), "I/Y", A, "PMT", 0, "FV", "CPT", "PV")} → −${e(x)}. Просто сложить платежи нельзя: ${e(A * n, 0)} USD получилось бы при нулевой ставке.`);
});
G("ST7", "real-rate-year", (r) => {
  const i = r.n(0.06, 0.24, 0.01), [m, how] = r.pick([[2, "раз в полгода"], [4, "каждый квартал"], [12, "каждый месяц"]]), x = (1 + i / m) ** m - 1;
  return Q(`Банк называет ставку ${pc(i, 0)} в год и начисляет проценты ${how}. Чему равна эффективная годовая ставка?`,
    x, [i, Math.exp(i) - 1], R(2),
    `Ставка за период ${pc(i, 0)}/${m} = ${pc(i / m)}. (1 + ${e(i / m, 4)})^${m} − 1 = ${pc(x)}. Это больше ${pc(i, 0)}, потому что проценты тоже приносят проценты.`);
});
G("ST8", "slope", (r) => {
  const x0 = r.n(0, 4), dx = r.n(2, 8), y0 = r.n(3, 20), dy = r.pick([-1, 1]) * r.n(2, 14), b = dy / dx;
  if (Math.abs(b) === 1 || y0 + dy < 0) return null;
  return Q(`Прямая проходит через точки (${x0}; ${y0}) и (${x0 + dx}; ${y0 + dy}). Чему равен её наклон?`,
    b, [dx / dy, -b, (y0 + dy) / (x0 + dx)], (v) => e(v, 2),
    `По вертикали ${y0 + dy} − ${y0} = ${e(dy, 0)}, по горизонтали ${x0 + dx} − ${x0} = ${dx}. Наклон ${e(dy, 0)}/${dx} = ${e(b)}. Если перевернуть дробь, получится ${e(dx / dy)}.`);
});
G("ST10", "share-year", (r) => {
  const p0 = r.n(20, 120), d = r.n(0.5, 4, 0.5), p1 = Math.round(p0 * r.n(0.85, 1.25, 0.05)), x = (p1 - p0 + d) / p0;
  if (p1 === p0 || Math.abs(x) < 0.01) return null;
  return Q(`Акцию купили за ${p0} USD. Через год она стоит ${p1} USD, а дивиденд за год был ${e(d)} USD. Чему равна доходность?`,
    x, [(p1 - p0) / p0, (p1 - p0 + d) / p1, (p1 - p0 - d) / p0], R(2),
    `(${p1} − ${p0} + ${e(d)}) / ${p0} = ${pc(x)}. Без дивиденда было бы ${pc((p1 - p0) / p0)}. Делят всегда на цену покупки.`);
});
G("ST10", "bond-price", (r) => {
  const c = r.n(0.03, 0.09, 0.01), i = r.n(0.03, 0.1, 0.01), n = r.n(2, 6), C = 1000 * c, at = (k, y, t) => (1000 * k * (1 - (1 + y) ** -t)) / y + 1000 / (1 + y) ** t, x = at(c, i, n);
  if (c === i) return null;
  return Q(`Облигация с номиналом 1 000 USD платит купон ${pc(c, 0)} раз в год, до погашения ${years(n)}. Рынок требует доходность ${pc(i, 0)}. Сколько она стоит?`,
    x, [1000, at(i, c, n), 1000 + C * n, at(c, i, n) - C], U(2),
    `${keys(n, "N", num(i * 100, 0), "I/Y", C, "PMT", 1000, "FV", "CPT", "PV")} → −${e(x)}. ${c < i ? "Купон ниже того, что требует рынок, поэтому облигация дешевле номинала." : "Купон выше того, что требует рынок, поэтому облигация дороже номинала."}`);
});
G("ST11", "gdp", (r) => {
  const c = r.n(180, 400, 10), i = r.n(40, 110, 5), g = r.n(40, 120, 5), ex = r.n(20, 90, 5), im = r.n(20, 90, 5), x = c + i + g + ex - im;
  if (ex === im) return null;
  return Q(`За год люди потратили ${c} млрд USD, компании вложили ${i}, государство закупило на ${g}. Экспорт ${ex}, импорт ${im}. Чему равен ВВП в млрд USD?`,
    x, [c + i + g + ex + im, c + i + g, c + i + g - ex + im], (v) => e(v, 0),
    `${c} + ${i} + ${g} + (${ex} − ${im}) = ${x}. Импорт отнимаем: эти товары сделали в другой стране.`);
});
G("ST11", "inflation", (r) => {
  const a = r.n(105, 240, 0.5), b = +(a * (1 + r.n(0.01, 0.12, 0.005))).toFixed(1), x = b / a - 1;
  return Q(`Индекс цен за год вырос с ${e(a, 1)} до ${e(b, 1)}. Чему равна инфляция?`,
    x, [(b - a) / 100, 1 - a / b, b / 100 - 1], R(2),
    `${e(b, 1)}/${e(a, 1)} − 1 = ${pc(x)}. Разница ${e(b - a, 1)} — это пункты индекса, а не проценты.`);
});
G("ST12", "equity", (r) => {
  const l = r.n(120, 400, 10) * 1000, s = r.n(30, 110, 10) * 1000, q = r.n(80, 420, 10) * 1000, A = l + s + q;
  return Q(`Активы компании ${e(A, 0)} USD. Она должна банку ${e(l, 0)} USD и поставщикам ${e(s, 0)} USD. Чему равен собственный капитал?`,
    q, [A - l, A - s, A + l + s, l + s], U(0),
    `Капитал — это всё, что осталось после долгов: ${e(A, 0)} − ${e(l, 0)} − ${e(s, 0)} = ${e(q, 0)}.`);
});
G("ST12", "working-capital", (r) => {
  const c = r.n(20, 90, 5) * 1000, v = r.n(40, 160, 10) * 1000, a = r.n(30, 120, 10) * 1000, p = r.n(40, 110, 10) * 1000, m = r.n(200, 600, 50) * 1000, x = c + v + a - p;
  if (x < 20000) return null;
  return Q(`В балансе: деньги ${e(c, 0)}, запасы ${e(v, 0)}, долги покупателей ${e(a, 0)}, станки ${e(m, 0)}, долг поставщикам ${e(p, 0)} USD. Чему равен рабочий капитал?`,
    x, [x + m, c + v + a + p, c + v - p, c + a - p], U(0),
    `Оборотные активы: ${e(c, 0)} + ${e(v, 0)} + ${e(a, 0)} = ${e(c + v + a, 0)}. Минус долг, который платить в этом году: ${e(c + v + a, 0)} − ${e(p, 0)} = ${e(x, 0)}. Станки служат дольше года, их не считаем.`);
});
G("ST13", "net-income", (r) => {
  const s = r.n(400, 1500, 50) * 1000, k = Math.round(s * r.n(0.6, 0.8, 0.05)), n = r.n(10, 60, 5) * 1000, t = r.n(0.15, 0.3, 0.05), op = s - k, x = (op - n) * (1 - t);
  if (op - n < 30000) return null;
  return Q(`Выручка ${e(s, 0)} USD, все расходы основного дела ${e(k, 0)}, проценты по кредиту ${e(n, 0)}, налог ${pc(t, 0)}. Чему равна чистая прибыль?`,
    x, [op * (1 - t), op - n, op * (1 - t) - n, op], U(0),
    `Прибыль от основного дела: ${e(s, 0)} − ${e(k, 0)} = ${e(op, 0)}. После процентов ${e(op - n, 0)}. После налога ${e(op - n, 0)} × ${e(1 - t)} = ${e(x, 0)}.`);
});
G("ST13", "profit-to-cash", (r) => {
  const p = r.n(60, 240, 10) * 1000, d = r.n(10, 50, 5) * 1000, a = r.n(10, 60, 5) * 1000, v = r.n(5, 40, 5) * 1000, s = r.n(5, 30, 5) * 1000, x = p + d - a - v + s;
  if (x < 10000) return null;
  return Q(`Чистая прибыль ${e(p, 0)} USD, амортизация ${e(d, 0)}. За год долги покупателей выросли на ${e(a, 0)}, запасы — на ${e(v, 0)}, долг поставщикам — на ${e(s, 0)}. Сколько денег принесло основное дело?`,
    x, [p + d + a + v - s, p - d - a - v + s, p + d - a - v - s, p + d], U(0),
    `${e(p, 0)} + ${e(d, 0)} − ${e(a, 0)} − ${e(v, 0)} + ${e(s, 0)} = ${e(x, 0)}. Амортизацию возвращаем: деньги за неё в этом году не платили. Покупатели и склад деньги забрали, поставщики подождали.`);
});
G("ST14", "sample-sd", (r) => {
  const m = r.n(4, 12), a = r.n(3, 12), b = r.n(-6, 6), v = [m - a, m + b, m + a - b], ss = a * a + b * b + (a - b) ** 2, x = Math.sqrt(ss / 2) / 100;
  if (new Set(v).size < 3) return null;
  return Q(`Доходности фонда за три года: ${v.map((y) => pc(y / 100, 0)).join(", ")}. Чему равно стандартное отклонение выборки?`,
    x, [Math.sqrt(ss / 3) / 100, Math.sqrt(ss) / 100, (Math.abs(a) + Math.abs(b) + Math.abs(a - b)) / 300], R(2),
    `Среднее ${m}%. Отклонения: ${v.map((y) => e(y - m, 0)).join(", ")}. Сумма квадратов ${ss}, делим на 3 − 1 = 2, получается ${e(ss / 2, 1)}. Корень из этого числа: ${pc(x)}.`);
});
G("ST14", "expected-value", (r) => {
  const p = r.n(0.2, 0.5, 0.05), q = r.n(0.2, 0.4, 0.05), o = 1 - p - q, a = r.n(400, 1200, 50), b = r.n(100, 350, 50), c = r.n(100, 500, 50), x = p * a + q * b - o * c;
  if (o < 0.1 || x < 20) return null;
  return Q(`С вероятностью ${pc(p, 0)} сделка принесёт ${e(a, 0)} USD, с вероятностью ${pc(q, 0)} — ${e(b, 0)} USD. Иначе убыток ${e(c, 0)} USD. Какой результат ожидать в среднем?`,
    x, [(a + b - c) / 3, p * a + q * b, p * a + q * b + o * c], U(2),
    `Для убытка остаётся ${pc(o, 0)}. ${e(p)} × ${e(a, 0)} + ${e(q)} × ${e(b, 0)} − ${e(o)} × ${e(c, 0)} = ${e(x)}.`);
});
G("ST14", "at-least-one", (r) => {
  const p = r.n(0.03, 0.3, 0.01), q = r.n(0.03, 0.3, 0.01), x = 1 - (1 - p) * (1 - q);
  return Q(`Одна компания не вернёт долг с вероятностью ${pc(p, 0)}, другая — с вероятностью ${pc(q, 0)}. Компании друг на друга не влияют. С какой вероятностью хотя бы одна не вернёт?`,
    x, [p + q, p * q, (1 - p) * (1 - q), Math.max(p, q)], R(2),
    `Обе вернут: ${e(1 - p)} × ${e(1 - q)} = ${e((1 - p) * (1 - q), 4)}. Значит, хотя бы одна не вернёт: 1 − ${e((1 - p) * (1 - q), 4)} = ${pc(x)}. Простая сумма ${pc(p + q)} дважды считает случай, когда не вернут обе.`);
});

export const GENERATORS = LIST;
export const GEN_BY_MODULE = LIST.reduce((acc, g, i) => {
  (acc[g.m] ||= []).push(i);
  return acc;
}, {});

// Собирает готовый вопрос. Одинаковый seed всегда даёт одинаковый вопрос.
export function generate(index, seed) {
  const g = LIST[index];
  for (let k = 0; k < 60; k++) {
    const r = rng((seed * 7919 + k * 104729 + index * 31) >>> 0);
    const x = g.fn(r);
    if (!x || !Number.isFinite(x.ans)) continue;
    const right = x.fmt(x.ans);
    const gap = Math.max(Math.abs(x.ans) * 0.012, 1e-9);
    // типичные ошибки ниже и выше правильного ответа
    const low = [], high = [];
    for (const w of r.shuffle(x.wrong)) {
      if (!Number.isFinite(w) || Math.abs(w - x.ans) < gap) continue;
      const s = x.fmt(w);
      const side = w < x.ans ? low : high;
      if (s !== right && !low.includes(s) && !high.includes(s)) side.push(s);
    }
    // место правильного ответа выбираем случайно, но хотя бы один вариант — настоящая ошибка
    const place = r.pick([0, 1, 2].filter((p) => Math.min(p, low.length) + Math.min(2 - p, high.length) >= 1));
    if (place === undefined) continue;
    // придуманный вариант такой же круглый, как правильный: иначе ответ виден сразу
    const whole = Number.isInteger(+x.ans.toFixed(6)) ? String(Math.round(Math.abs(x.ans))) : "";
    const unit = whole.length > 2 ? 10 ** Math.min(/0*$/.exec(whole)[0].length, whole.length - 2) : 0;
    const like = (v) => (unit > 1 ? Math.round(v / unit) * unit : v);
    const fill = (side, need, sign) => {
      const out = side.slice(0, need);
      let d = r.n(0.07, 0.17, 0.01);
      for (let t = 0; out.length < need && t < 12; t++, d *= 1.6) {
        const s = x.fmt(like(x.ans + sign * Math.max(Math.abs(x.ans), 1e-4) * d));
        if (s !== right && !out.includes(s)) out.push(s);
      }
      return out;
    };
    const wrong = [...fill(low, place, -1), ...fill(high, 2 - place, 1)];
    if (new Set(wrong).size < 2 || (x.ans > 0 && wrong.some((s) => numOf(s) === 0))) continue;
    const opts = [right, ...wrong].sort((a, b) => numOf(a) - numOf(b));
    // точный ответ в тех же единицах, что на экране: по нему проверяется ввод числом
    const val = right.endsWith("%") ? x.ans * 100 : x.ans;
    return { id: `g:${index}:${seed}`, m: g.m, q: x.q, opts, ok: opts.indexOf(right), val, exp: x.exp, gen: true, sorted: true };
  }
  return null;
}
