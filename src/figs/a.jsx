// Графики: количественные методы, экономика, корпоративные финансы, отчётность
import { useState } from "react";
import { plural } from "../ui/bits.jsx";
import { Fig, Slider, Pick, Plot, Curve, Fill, Dot, Seg, V, HL, Lab, Col, Stack, f, p, phi, cdf } from "./kit.jsx";

const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

export function Voldrag() {
  const [s, setS] = useState(20);
  const x = s / 100, n = 10;
  const pts = seq(n + 1, (i) => [i, 100 * seq(i, (k) => (k % 2 ? 1 - x : 1 + x)).reduce((a, b) => a * b, 1)]);
  const gm = Math.sqrt(1 - x * x) - 1;
  return (
    <Fig
      title={`Год вверх на ${s}%, год вниз на ${s}%. Среднее ноль, а деньги тают`}
      out={[["Arithmetic mean", p(0)], ["Geometric mean", p(gm), "red"], ["100 через 10 лет", f(pts[n][1], 1)]]}
      controls={<Slider label="Размах колебаний" value={s} set={setS} min={0} max={50} step={5} show={(v) => `±${v}%`} />}
      note="Чем сильнее колебания, тем больше разрыв между средними. Поэтому рост капитала измеряют по geometric mean."
    >
      <Plot x={[0, n]} y={[0, 160]} xt={[0, 2, 4, 6, 8, 10]} yt={[0, 50, 100, 150]} xl="годы" yl="капитал" alt={`Капитал через 10 лет: ${f(pts[n][1], 1)}`}>
        <HL y={100} />
        <Curve pts={pts} c="blue" />
        {pts.map(([a, b]) => <Dot key={a} x={a} y={b} c="blue" r={4} />)}
      </Plot>
    </Fig>
  );
}

export function Tvm() {
  const [r, setR] = useState(6);
  const [c, setC] = useState(6);
  const n = 8, cf = seq(n, (i) => c + (i === n - 1 ? 100 : 0)), pv = cf.map((v, i) => v / (1 + r / 100) ** (i + 1));
  const P0 = pv.reduce((a, b) => a + b, 0);
  return (
    <Fig
      title="Цена облигации — это сумма сегодняшних стоимостей всех выплат"
      out={[["Цена", f(P0, 2)], ["Всего выплат", f(100 + c * n, 0)], ["К номиналу", P0 > 100.005 ? "premium" : P0 < 99.995 ? "discount" : "par"]]}
      controls={<><Slider label="Ставка дисконтирования" value={r} set={setR} min={1} max={14} step={0.5} show={(v) => f(v) + "%"} /><Slider label="Купон в год" value={c} set={setC} min={0} max={12} step={1} /></>}
      note="Светлый столбик — сама выплата, синий — её стоимость сегодня. Подними ставку: дальние выплаты теряют больше ближних."
    >
      <Plot x={[0.4, n + 0.6]} y={[0, 115]} xt={seq(n, (i) => i + 1)} yt={[0, 50, 100]} xl="год выплаты" alt="Выплаты облигации и их приведённая стоимость">
        <Bars cf={cf} pv={pv} />
      </Plot>
    </Fig>
  );
}
const Bars = ({ cf, pv }) =>
  cf.map((v, i) => (
    <g key={i}>
      <Col x={i + 1} y1={v} bw={26} c="ink" o={0.16} />
      <Col x={i + 1} y1={pv[i]} bw={26} c="blue" />
      <Lab x={i + 1} y={v} s={f(pv[i], pv[i] >= 10 ? 0 : 1)} dy={-6} a="middle" />
    </g>
  ));

export function Skew() {
  const [k, setK] = useState(-1);
  const S = { "-1": ["Negative skew", "Mean < Median < Mode", "редкие большие убытки"], 0: ["Symmetric", "Mean = Median = Mode", "хвосты одинаковы"], 1: ["Positive skew", "Mode < Median < Mean", "редкие большие выигрыши"] }[k];
  const g = (z) => { const u = k < 0 ? -z : z; if (!k) return phi(z); const t = u + 2.05; return t > 0 ? (t ** 1.6 * Math.exp(-t / 0.78)) / 0.749 : 0; };
  // мода, медиана, среднее гамма-распределения (форма 2,6, масштаб 0,78)
  const M = k ? [2.6 - 1, 2.274, 2.6].map((v) => k * (v * 0.78 - 2.05)) : [0, 0, 0];
  return (
    <Fig
      title="Куда тянется хвост, туда же уходит среднее"
      out={[["Форма", S[0]], ["Порядок", S[1]], ["Хвост", S[2]]]}
      controls={<Pick label="Асимметрия" value={k} set={setK} opts={[[-1, "Negative"], [0, "Symmetric"], [1, "Positive"]]} />}
      note="Среднее чувствительно к выбросам, поэтому стоит ближе всех к длинному хвосту."
    >
      <Plot x={[-4, 4]} y={[0, 0.48]} alt={S[0]}>
        <Fill fn={g} from={-4} to={4} c="blue" o={0.18} />
        <Curve fn={g} c="blue" />
        <V x={M[0]} to={g(M[0])} c="ink" /><V x={M[1]} to={g(M[1])} c="ink" /><V x={M[2]} to={g(M[2])} c="red" d={false} />
        {k ? <><Lab x={M[0]} y={g(M[0])} s="Mode" dy={-8} dx={-6 * k} a={k > 0 ? "end" : "start"} /><Lab x={M[2]} y={g(M[2])} s="Mean" b dy={-2} dx={9 * k} a={k > 0 ? "start" : "end"} /></> : <Lab x={0} y={g(0)} s="Mean = Median = Mode" b dy={-8} a="middle" />}
      </Plot>
    </Fig>
  );
}

export function Normal() {
  const [m, setM] = useState(8);
  const [s, setS] = useState(12);
  const [t, setT] = useState(0);
  const g = (v) => phi((v - m) / s) / s, pr = cdf((t - m) / s);
  return (
    <Fig
      title="Какова вероятность получить меньше порога?"
      out={[["z = (порог − среднее) / σ", f((t - m) / s, 2)], ["Вероятность ниже порога", p(pr), "red"], ["Safety-first ratio", f((m - t) / s, 2)]]}
      controls={<><Slider label="Среднее" value={m} set={setM} min={0} max={16} show={(v) => v + "%"} /><Slider label="σ" value={s} set={setS} min={5} max={25} show={(v) => v + "%"} /><Slider label="Порог" value={t} set={setT} min={-30} max={30} show={(v) => v + "%"} /></>}
      note="Safety-first ratio — это z с обратным знаком. Чем он больше, тем меньше красный хвост."
    >
      <Plot x={[-50, 60]} y={[0, 0.082]} xt={[-40, -20, 0, 20, 40]} fx={(v) => f(v, 0) + "%"} xl="доходность" drag={(v) => setT(Math.round(Math.max(-30, Math.min(30, v))))} alt={`Вероятность ниже порога ${p(pr)}`}>
        <Fill fn={g} from={-50} to={t} c="red" o={0.45} />
        <Curve fn={g} c="blue" />
        <V x={t} c="red" d={false} />
        <Lab x={t} y={0.078} s="порог" dx={6} />
      </Plot>
    </Fig>
  );
}

export function Ttest() {
  const [t, setT] = useState(1.6);
  const [a, setA] = useState(0.05);
  const z = { 0.1: 1.645, 0.05: 1.96, 0.01: 2.576 }[a], rej = Math.abs(t) > z, pv = 2 * (1 - cdf(Math.abs(t)));
  return (
    <Fig
      title="Отвергаем H₀, только если статистика попала в красную зону"
      out={[["Критическое значение", "±" + f(z, 2)], ["p-value", f(pv, 3)], ["Решение", rej ? "Reject H₀" : "Fail to reject", rej ? "red" : ""]]}
      controls={<><Slider label="t-статистика" value={t} set={setT} min={-4} max={4} step={0.1} show={(v) => f(v)} /><Pick label="Уровень значимости" value={a} set={setA} opts={[[0.1, "α = 10%"], [0.05, "α = 5%"], [0.01, "α = 1%"]]} /></>}
      note="Уменьши α: красная зона сжимается. Ошибка Type I реже, зато чаще пропустим настоящий эффект — Type II. Границы даны для большой выборки, при маленькой они чуть дальше от нуля."
    >
      <Plot x={[-4, 4]} y={[0, 0.46]} xt={[-3, -2, -1, 0, 1, 2, 3]} drag={(v) => setT(+v.toFixed(1))} alt={rej ? "Статистика в зоне отвержения" : "Статистика вне зоны отвержения"}>
        <Fill fn={phi} from={-4} to={-z} c="red" o={0.5} /><Fill fn={phi} from={z} to={4} c="red" o={0.5} />
        <Curve fn={phi} c="ink" />
        <V x={t} c="blue" d={false} /><Lab x={t} y={0.44} s={`t = ${f(t)}`} b dx={t > 2 ? -6 : 6} a={t > 2 ? "end" : "start"} />
      </Plot>
    </Fig>
  );
}

export function Corr() {
  const [rho, setR] = useState(0.2);
  const [w, setW] = useState(60);
  const A = [20, 11], B = [8, 5];
  const at = (u, q = rho) => [Math.sqrt((u * A[0]) ** 2 + ((1 - u) * B[0]) ** 2 + 2 * u * (1 - u) * q * A[0] * B[0]), u * A[1] + (1 - u) * B[1]];
  const P0 = at(w / 100), avg = (w / 100) * A[0] + (1 - w / 100) * B[0];
  return (
    <Fig
      title="Корреляция меняет риск портфеля, но не его доходность"
      out={[["Доходность", f(P0[1]) + "%"], ["σ портфеля", f(P0[0]) + "%", "blue"], ["Средневзвешенная σ", f(avg) + "%"]]}
      controls={<><Slider label="Корреляция ρ" value={rho} set={setR} min={-1} max={1} step={0.1} show={(v) => f(v)} /><Slider label="Доля акций" value={w} set={setW} min={0} max={100} step={5} show={(v) => v + "%"} /></>}
      note="При ρ = 1 портфель лежит на прямой, диверсификации нет. При ρ = −1 можно убрать риск совсем: доля акций около 29%."
    >
      <Plot x={[0, 24]} y={[4, 12]} xt={[0, 5, 10, 15, 20]} yt={[4, 6, 8, 10, 12]} fx={(v) => f(v, 0) + "%"} fy={(v) => f(v, 0) + "%"} xl="риск, σ" yl="доходность" alt={`σ портфеля ${f(P0[0])}%`}>
        <Curve pts={seq(41, (i) => at(i / 40, 1))} d w={1.4} />
        <Curve pts={seq(81, (i) => at(i / 80))} c="blue" />
        <Dot x={A[0]} y={A[1]} /><Lab x={A[0]} y={A[1]} s="акции" dy={-11} a="middle" />
        <Dot x={B[0]} y={B[1]} /><Lab x={B[0]} y={B[1]} s="облигации" dx={11} dy={5} />
        <Dot x={P0[0]} y={P0[1]} c="red" r={7} /><Lab x={P0[0]} y={P0[1]} s="портфель" b dx={-12} dy={-6} a="end" />
      </Plot>
    </Fig>
  );
}

const XY = [[-6, -7], [-4, -2.5], [-3, -5], [-1.5, 0.8], [0, -1], [1, 3], [2.2, 1.2], [3.5, 5.6], [5, 4.2], [6.5, 9]];
export function Fitline() {
  const [b, setB] = useState(0.4);
  const mx = XY.reduce((a, q) => a + q[0], 0) / 10, my = XY.reduce((a, q) => a + q[1], 0) / 10;
  const sxx = XY.reduce((a, q) => a + (q[0] - mx) ** 2, 0), sxy = XY.reduce((a, q) => a + (q[0] - mx) * (q[1] - my), 0), sst = XY.reduce((a, q) => a + (q[1] - my) ** 2, 0);
  const best = sxy / sxx, l = (v) => my + b * (v - mx), sse = XY.reduce((a, q) => a + (q[1] - l(q[0])) ** 2, 0), min = sst - best * sxy;
  return (
    <Fig
      title="Подбери наклон, при котором сумма квадратов ошибок самая маленькая"
      out={[["SSE сейчас", f(sse), sse > min * 1.02 ? "red" : "blue"], ["Минимум SSE", f(min)], ["R² у лучшей прямой", f(1 - min / sst, 2)]]}
      controls={<Slider label="Наклон b₁" value={b} set={setB} min={-0.5} max={2.5} step={0.05} show={(v) => f(v, 2)} />}
      note={sse <= min * 1.002 ? "Готово: это и есть регрессия. Её наклон равен Cov(X, Y) / Var(X)." : "Красные отрезки — остатки. Регрессия выбирает прямую, у которой сумма их квадратов минимальна."}
    >
      <Plot x={[-7.5, 8]} y={[-10, 11]} xt={[-6, -3, 0, 3, 6]} yt={[-10, -5, 0, 5, 10]} xl="рынок, X" yl="акция, Y" alt={`Сумма квадратов ошибок ${f(sse)}`}>
        {XY.map((q, i) => <Seg key={i} a={q} b={[q[0], l(q[0])]} c="red" />)}
        <Curve fn={l} c="blue" />
        {XY.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} r={5} />)}
      </Plot>
    </Fig>
  );
}

export function Mrmc() {
  const [mono, setM] = useState(1);
  const [q, setQ] = useState(3);
  // спрос P = 20 − Q, MC = 2 + Q (рост), TC = 10 + 2Q + Q²/2
  const D = (v) => 20 - v, MC = (v) => 2 + v, MR = (v) => (mono ? 20 - 2 * v : 11), price = mono ? D(q) : 11, pr = price * q - (10 + 2 * q + q * q / 2), opt = mono ? 6 : 9;
  return (
    <Fig
      title="Прибыль максимальна там, где MR = MC"
      out={[["Цена", f(price)], ["MR и MC", `${f(MR(q))} и ${f(MC(q))}`], ["Прибыль", f(pr), q === opt ? "blue" : ""]]}
      controls={<><Pick label="Рынок" value={mono} set={setM} opts={[[1, "Monopoly"], [0, "Perfect competition"]]} /><Slider label="Выпуск Q" value={q} set={setQ} min={0} max={12} step={0.5} show={(v) => f(v)} /></>}
      note={q === opt ? "Точка максимума. Левее каждая новая единица ещё приносит больше, чем стоит, правее — уже меньше." : MR(q) > MC(q) ? "MR выше MC: ещё одна единица добавит прибыль. Увеличивай выпуск." : "MC выше MR: последняя единица уменьшила прибыль. Сокращай выпуск."}
    >
      <Plot x={[0, 13]} y={[0, 21]} xt={[0, 3, 6, 9, 12]} yt={[0, 5, 10, 15, 20]} xl="выпуск Q" yl="цена" drag={(v) => setQ(Math.min(12, Math.round(v * 2) / 2))} alt={`Прибыль ${f(pr)} при выпуске ${f(q)}`}>
        {mono ? <><Curve fn={D} from={0} to={13} d /><Lab x={10.6} y={D(10.6)} s="P = 20 − Q" dx={2} dy={-10} /></> : null}
        <Curve fn={MR} c="blue" to={mono ? 10 : 13} /><Lab x={mono ? 7.6 : 1} y={mono ? MR(7.6) : 11} s={mono ? "MR = 20 − 2Q" : "P = MR = 11"} b dx={mono ? -10 : 0} dy={mono ? 8 : -9} a={mono ? "end" : "start"} />
        <Curve fn={MC} c="red" /><Lab x={12} y={14} s="MC = 2 + Q" b dx={-4} dy={-14} a="end" />
        <V x={q} to={Math.max(price, MC(q))} /><Dot x={q} y={price} />
      </Plot>
    </Fig>
  );
}

const PH = [
  ["Recovery", "отрицательный, сужается", "Выпуск ниже потенциала, но догоняет его. Инфляция умеренная, может ещё падать. Фирмы добавляют сверхурочные часы, людей пока не нанимают. Хорошо идут циклические сектора."],
  ["Expansion", "положительный, расширяется", "Выпуск выше потенциала и растёт быстрее него. Безработица падает, фирмы нанимают и строят. Инфляция понемногу ускоряется."],
  ["Slowdown", "положительный, сужается", "ВВП ещё растёт, но медленнее потенциала, поэтому линия идёт вниз. Инфляция продолжает ускоряться, спред длинных и коротких ставок сужается."],
  ["Contraction", "отрицательный, расширяется", "Выпуск отстаёт от потенциала и часто падает. Сначала копятся запасы, потом сокращают часы и людей. Инфляция замедляется, но не сразу. Держатся коммунальные услуги и товары первой необходимости."],
];
export function Cycle() {
  const [k, setK] = useState(0);
  // разрыв выпуска в процентах потенциала; в slowdown он уменьшается, хотя сам ВВП ещё растёт
  const g = (v) => 3 * Math.sin(((v - 1) * Math.PI) / 2);
  const mid = k + 0.5;
  return (
    <Fig title="Нажми на фазу цикла" out={[["Фаза", PH[k][0]], ["Разрыв выпуска", PH[k][1]]]} controls={<Pick label="Фаза" value={k} set={setK} opts={PH.map((q, i) => [i, q[0]])} />} note={PH[k][2]}>
      <Plot x={[0, 4]} y={[-4, 4]} yt={[-3, 0, 3]} fy={(v) => f(v, 0) + "%"} yl="ВВП минус потенциал" alt={`Фаза ${PH[k][0]}: разрыв ${PH[k][1]}`} drag={(v) => setK(Math.min(3, Math.floor(v)))}>
        <Fill fn={g} from={k} to={k + 1} c="blue" o={0.25} />
        <HL y={0} /><Lab x={4} y={0} s="потенциал" dy={-8} a="end" />
        <Curve fn={g} c="blue" w={2.6} />
        <Dot x={mid} y={g(mid)} c="red" r={7} />
        <Lab x={2} y={g(2)} s="пик" a="middle" dy={-12} /><Lab x={0} y={g(0)} s="дно" dx={6} dy={18} /><Lab x={4} y={g(4)} s="дно" dx={-6} dy={18} a="end" />
      </Plot>
    </Fig>
  );
}

export function Multiplier() {
  const [c, setC] = useState(0.8);
  const [t, setT] = useState(0.25);
  const k = c * (1 - t), R = seq(10, (i) => 100 * k ** i), M = 1 / (1 - k);
  return (
    <Fig
      title="Государство потратило 100. Во что это превратится?"
      out={[["Каждый круг доходит", p(k, 0)], ["Мультипликатор", f(M, 2), "blue"], ["Прирост спроса", f(100 * M, 0)]]}
      controls={<><Slider label="Доля потребления, MPC" value={c} set={setC} min={0.5} max={0.95} step={0.05} show={(v) => f(v, 2)} /><Slider label="Ставка налога" value={t} set={setT} min={0} max={0.5} step={0.05} show={(v) => p(v, 0)} /></>}
      note="Столбик — новый круг трат: получил доход, заплатил налог, часть потратил дальше. Выше налог — меньше доходит до следующего круга."
    >
      <Plot x={[0.4, 10.6]} y={[0, 112]} xt={seq(10, (i) => i + 1)} yt={[0, 50, 100]} xl="круг расходов" alt={`Мультипликатор ${f(M, 2)}`}>
        {R.map((v, i) => <Col key={i} x={i + 1} y1={v} bw={20} c="blue" />)}
        <Lab x={1} y={100} s="100" dy={-5} a="middle" /><Lab x={2} y={R[1]} s={f(R[1], 0)} dy={-5} a="middle" />
      </Plot>
    </Fig>
  );
}

export function Tariff() {
  const [t, setT] = useState(2);
  // мировая цена 4; спрос Qd = 20 − P·1.5; предложение Qs = P·1.25
  const Pw = 4, Pt = Pw + t, S = (P0) => P0 * 1.25, D = (P0) => 20 - 1.5 * P0, iS = (q) => q / 1.25, iD = (q) => (20 - q) / 1.5;
  const a = ((S(Pw) + S(Pt)) / 2) * t, b = ((S(Pt) - S(Pw)) * t) / 2, c = (D(Pt) - S(Pt)) * t, d = ((D(Pw) - D(Pt)) * t) / 2;
  return (
    <Fig
      title="Кто платит за пошлину в малой стране?"
      out={[["Потребители", "−" + f(a + b + c + d), "red"], ["Производители", "+" + f(a)], ["Бюджет", "+" + f(c)], ["Страна в целом", (b + d ? "−" : "") + f(b + d), "red"]]}
      controls={<Slider label="Пошлина на единицу" value={t} set={setT} min={0} max={3} step={0.5} show={(v) => f(v)} />}
      note="Два красных треугольника никому не достаются. Это deadweight loss: лишнее дорогое производство и несостоявшиеся покупки."
    >
      <Plot x={[0, 20]} y={[0, 12]} xt={[0, 5, 10, 15, 20]} yt={[0, 4, 8, 12]} xl="количество" yl="цена" alt={`Потери страны ${f(b + d)}`}>
        {t > 0 && <><Fill fn={iS} base={Pw} from={S(Pw)} to={S(Pt)} c="red" o={0.6} /><Fill fn={() => Pt} base={Pw} from={S(Pt)} to={D(Pt)} c="blue" o={0.3} /><Fill fn={(q) => iD(q)} base={Pw} from={D(Pt)} to={D(Pw)} c="red" o={0.6} /></>}
        <Curve fn={iS} to={14} /><Curve fn={iD} /><HL y={Pw} /><HL y={Pt} d={false} />
        <Lab x={13.2} y={iS(13.2)} s="Supply" dx={-6} dy={-4} a="end" /><Lab x={2} y={iD(2)} s="Demand" dx={8} dy={-4} />
        <Lab x={20} y={Pw} s="мировая цена" dy={17} a="end" />{t > 0 && <Lab x={20} y={Pt} s="цена с пошлиной" dy={-7} a="end" />}
        {t > 0.5 && <Lab x={(S(Pt) + D(Pt)) / 2} y={(Pw + Pt) / 2} s="бюджет" a="middle" dy={5} />}
      </Plot>
    </Fig>
  );
}

export function Ccc() {
  const [i, setI] = useState(30);
  const [r, setR] = useState(20);
  const [k, setK] = useState(25);
  const T = i + r, c = T - k;
  return (
    <Fig
      title="Сколько дней бизнес работает на свои деньги?"
      out={[["DOH + DSO − DPO", `${i} + ${r} − ${k}`], ["Cash conversion cycle", `${f(c, 0)} дн.`, c > 0 ? "red" : "blue"]]}
      controls={<><Slider label="Товар на складе, DOH" value={i} set={setI} min={5} max={120} step={5} /><Slider label="Ждём оплату, DSO" value={r} set={setR} min={0} max={90} step={5} /><Slider label="Платим поставщику через, DPO" value={k} set={setK} min={0} max={120} step={5} /></>}
      note={
        c > 0
          ? "Красный отрезок нужно чем-то профинансировать: своими деньгами или кредитной линией."
          : c < 0
            ? "Цикл отрицательный: покупатели заплатили раньше, чем мы поставщику. Так живут сильные розничные сети."
            : "Цикл равен нулю: деньги от покупателей приходят как раз тогда, когда пора платить поставщику."
      }
    >
      <div className="lanes">
        <span>Склад</span><Stack total={210} parts={[{ v: i, c: "ink" }]} h={26} />
        <span>Дебиторы</span><Stack total={210} parts={[{ v: i, hollow: 1, c: "none" }, { v: r, c: "ink", o: 0.55 }]} h={26} />
        <span>Поставщик ждёт</span><Stack total={210} parts={[{ v: k, c: "blue" }]} h={26} />
        <span>Свои деньги</span><Stack total={210} parts={[{ v: Math.min(k, T), hollow: 1, c: "none" }, { v: Math.max(0, c), c: "red" }]} h={26} />
      </div>
    </Fig>
  );
}

export function Npv() {
  const [r, setR] = useState(10);
  const A = [-1000, 100, 300, 1000], B = [-1000, 800, 300, 150];
  const v = (cf, k) => cf.reduce((s, x, t) => s + x / (1 + k / 100) ** t, 0);
  const a = v(A, r), b = v(B, r);
  return (
    <Fig
      title="Два проекта на выбор: лидер зависит от ставки"
      out={[["NPV проекта A", f(a, 0), "blue"], ["NPV проекта B", f(b, 0), "red"], ["Выбираем", Math.max(a, b) <= 0 ? "ни один" : a > b ? "A" : "B"]]}
      controls={<Slider label="Стоимость капитала" value={r} set={setR} min={0} max={25} step={0.5} show={(x) => f(x) + "%"} />}
      note="A отдаёт деньги поздно, B рано. Где линия пересекает ноль, там IRR. У B она выше, но при низкой ставке больше денег даёт A. Для взаимоисключающих проектов верь NPV."
    >
      <Plot x={[0, 25]} y={[-300, 450]} xt={[0, 5, 10, 15, 20, 25]} yt={[-200, 0, 200, 400]} fx={(x) => f(x, 0) + "%"} xl="ставка" yl="NPV" drag={(x) => setR(Math.round(x * 2) / 2)} alt={`NPV A ${f(a, 0)}, B ${f(b, 0)}`}>
        <Curve fn={(x) => v(A, x)} c="blue" /><Curve fn={(x) => v(B, x)} c="red" />
        <Lab x={0} y={v(A, 0)} s="A" b dx={9} dy={-3} /><Lab x={0} y={v(B, 0)} s="B" b dx={7} dy={22} />
        <V x={r} /><Dot x={r} y={a} c="blue" /><Dot x={r} y={b} c="red" />
      </Plot>
    </Fig>
  );
}

export function Tradeoff() {
  const [d, setD] = useState(20);
  const u = 100, tx = 0.25, dis = (x) => 0.0000062 * x ** 3.6, V1 = (x) => u + tx * x - dis(x);
  let best = 0;
  for (let x = 0; x <= 70; x++) if (V1(x) > V1(best)) best = x;
  return (
    <Fig
      title="Немного долга помогает, много — вредит"
      out={[["Налоговый щит", "+" + f(tx * d), "blue"], ["Издержки проблем", "−" + f(dis(d)), "red"], ["Стоимость компании", f(V1(d))]]}
      controls={<Slider label="Долг" value={d} set={setD} min={0} max={70} />}
      note={Math.abs(d - best) <= 2 ? "Оптимум: дополнительный долг принесёт столько же налоговой выгоды, сколько и риска." : d < best ? "Щит растёт быстрее риска: долга можно взять больше." : "Риск банкротства съедает выгоду: долга слишком много."}
    >
      <Plot x={[0, 70]} y={[86, 120]} xt={[0, 20, 40, 60]} yt={[90, 100, 110, 120]} xl="долг" yl="стоимость" drag={(x) => setD(Math.round(x))} alt={`Стоимость ${f(V1(d))} при долге ${d}`}>
        <HL y={u} /><Lab x={70} y={u} s="без долга" dy={16} a="end" />
        <Curve fn={(x) => u + tx * x} c="blue" d /><Lab x={56} y={u + tx * 56} s="только налоговый щит" dx={-8} dy={-8} a="end" />
        <Curve fn={V1} c="ink" w={2.6} /><V x={best} to={V1(best)} c="ink" />
        <Dot x={d} y={V1(d)} c="red" r={7} />
      </Plot>
    </Fig>
  );
}

export function Fifo() {
  const [m, setM] = useState("FIFO");
  const [sold, setS] = useState(5);
  const lots = [10, 10, 10, 13, 13, 16, 16, 16], n = lots.length;
  const order = m === "LIFO" ? seq(n, (i) => n - 1 - i) : seq(n, (i) => i), gone = new Set(order.slice(0, sold));
  const tot = lots.reduce((a, b) => a + b, 0), av = tot / n;
  const cogs = m === "Average" ? av * sold : [...gone].reduce((a, i) => a + lots[i], 0);
  return (
    <Fig
      title="Цены растут. Какие коробки ушли первыми?"
      out={[["COGS", f(cogs, m === "Average" ? 1 : 0), "red"], ["Запасы на балансе", f(tot - cogs, m === "Average" ? 1 : 0), "blue"], ["Прибыль при цене 20", f(20 * sold - cogs, m === "Average" ? 1 : 0)]]}
      controls={<><Pick label="Метод" value={m} set={setM} opts={[["FIFO", "FIFO"], ["LIFO", "LIFO"], ["Average", "Weighted average"]]} /><Slider label="Продано коробок" value={sold} set={setS} min={0} max={8} /></>}
      note={m === "FIFO" ? "Списали старые дешёвые: COGS ниже, прибыль и запасы выше." : m === "LIFO" ? "Списали новые дорогие: COGS выше, прибыль ниже, на балансе остались старые цены. МСФО так не разрешает." : "Каждая коробка стоит одинаково, результат посередине."}
    >
      <div className="boxes">
        {lots.map((c, i) => (
          <span key={i} className={m !== "Average" && gone.has(i) ? "gone" : m === "Average" && i < sold ? "gone" : ""}>
            <b>{m === "Average" ? f(av) : c}</b>
            <small>{i < 3 ? "январь" : i < 5 ? "март" : "май"}</small>
          </span>
        ))}
      </div>
    </Fig>
  );
}

export function Deprec() {
  const [n, setN] = useState(5);
  const [s, setS] = useState(10);
  const sl = seq(n + 1, (i) => [i, 100 - ((100 - s) * i) / n]);
  // доля 2/n от остатка; когда ровное списание остатка больше, переходят на него, иначе до ликвидационной стоимости не дойти
  const dd = [[0, 100]];
  let even = false;
  for (let i = 1; i <= n; i++) {
    const b = dd[i - 1][1], flat = (b - s) / (n - i + 1), fast = (b * 2) / n;
    if (flat > fast + 1e-9) even = true;
    dd.push([i, b - Math.min(b - s, Math.max(flat, fast))]);
  }
  return (
    <Fig
      title="Один станок, два способа списать его стоимость"
      out={[["1-й год, straight-line", f(100 - sl[1][1]), "blue"], ["1-й год, double-declining", f(100 - dd[1][1]), "red"], ["Последний год, DDB", f(dd[n - 1][1] - dd[n][1])]]}
      controls={<><Slider label="Срок службы" value={n} set={setN} min={3} max={10} show={(v) => `${v} ${plural(v, "год", "года", "лет")}`} /><Slider label="Ликвидационная стоимость" value={s} set={setS} min={0} max={30} step={5} /></>}
      note={"Ускоренный метод сначала занижает прибыль, потом завышает. За весь срок сумма расходов одинакова." + (even ? " Здесь остаток под конец списывают поровну: одной доли от остатка не хватило бы, чтобы дойти до ликвидационной стоимости." : "")}
    >
      <Plot x={[0, 10]} y={[0, 108]} xt={[0, 2, 4, 6, 8, 10]} yt={[0, 50, 100]} xl="год" yl="стоимость на балансе" alt="Балансовая стоимость по годам">
        <HL y={s} />
        <Curve pts={sl} c="blue" /><Curve pts={dd} c="red" />
        {sl.map((q) => <Dot key={q[0]} x={q[0]} y={q[1]} c="blue" r={4} />)}{dd.map((q) => <Dot key={q[0]} x={q[0]} y={q[1]} c="red" r={4} />)}
        <Lab x={1} y={sl[1][1]} s="straight-line" b dx={8} dy={-8} /><Lab x={1} y={dd[1][1]} s="DDB" b dx={10} dy={-1} />
      </Plot>
    </Fig>
  );
}

export function Dupont() {
  const [m, setM] = useState(6);
  const [t, setT] = useState(1.2);
  const [l, setL] = useState(2);
  const roa = m * t, roe = roa * l;
  return (
    <Fig
      title="Три рычага ROE. Какой из них двигает твоя компания?"
      out={[["Margin × Turnover = ROA", f(roa) + "%"], ["ROA × Leverage = ROE", f(roe) + "%", "blue"]]}
      controls={<><Slider label="Net margin" value={m} set={setM} min={1} max={20} show={(v) => v + "%"} /><Slider label="Asset turnover" value={t} set={setT} min={0.2} max={3} step={0.1} show={(v) => f(v)} /><Slider label="Financial leverage" value={l} set={setL} min={1} max={5} step={0.1} show={(v) => f(v)} /></>}
      note={l > 3 ? "Большая часть ROE сделана долгом. Один плохой год, и он сработает в обратную сторону." : t > 1.8 ? "Зарабатывает оборотом: так устроены супермаркеты." : m > 12 ? "Зарабатывает маржой: сильный бренд или уникальный продукт." : "Попробуй получить ROE 20% тремя разными способами."}
    >
      <div className="lanes">
        <span>Маржа</span><Stack total={60} parts={[{ v: Math.min(60, m), c: "ink" }]} h={26} />
        <span>× оборот = ROA</span><Stack total={60} parts={[{ v: Math.min(60, roa), c: "ink", o: 0.6 }]} h={26} />
        <span>× плечо = ROE</span><Stack total={60} parts={[{ v: Math.min(60, roe), c: "blue" }]} h={26} />
      </div>
    </Fig>
  );
}
