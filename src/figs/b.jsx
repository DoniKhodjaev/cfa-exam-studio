// Графики: акции, облигации, деривативы, альтернативы, портфель, этика
import { useState } from "react";
import { plural } from "../ui/bits.jsx";
import { Fig, Slider, Pick, Plot, Curve, Fill, Dot, Seg, V, HL, Lab, Col, Stack, f, p, phi, cdf } from "./kit.jsx";

const yr = (v) => `${v} ${plural(v, "год", "года", "лет")}`;
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const bond = (c, y, n) => (Math.abs(y) < 1e-9 ? c * n + 100 : (c * (1 - (1 + y) ** -n)) / y + 100 / (1 + y) ** n);

export function Margin() {
  const [im, setI] = useState(50);
  const [mm, setM] = useState(30);
  const [P1, setP] = useState(85);
  const P0 = 100, loan = P0 * (1 - im / 100), eq = P1 - loan, em = eq / P1, call = (P0 * (1 - im / 100)) / (1 - mm / 100), bad = em < mm / 100 - 1e-9;
  return (
    <Fig
      title="Купил акцию за 100, часть занял. Когда позвонит брокер?"
      out={[["Свои деньги", `${f(eq)} (${p(em, 0)})`, bad ? "red" : ""], ["Цена margin call", f(call, 2)], ["Доход на свои", p((P1 - P0) / (P0 - loan), 0), P1 < P0 ? "red" : "blue"]]}
      controls={<><Slider label="Цена акции" value={P1} set={setP} min={45} max={140} /><Slider label="Initial margin" value={im} set={setI} min={40} max={100} step={10} show={(v) => v + "%"} /><Slider label="Maintenance margin" value={mm} set={setM} min={20} max={35} step={5} show={(v) => v + "%"} /></>}
      note={bad ? "Доля своих денег ниже поддерживающей маржи: нужно довнести или позицию закроют." : "Долг постоянный, поэтому всё падение цены ложится на свои деньги."}
    >
      <div className="lanes">
        <span>Цена акции</span><Stack total={140} parts={[{ v: Math.max(0, eq), c: bad ? "red" : "blue" }, { v: Math.min(loan, P1), c: "ink", o: 0.35 }]} h={34} />
        <span /><p className="key-line"><i className={bad ? "bg-red" : "bg-blue"} /> свои деньги <i className="bg-ink" style={{ opacity: 0.35 }} /> заём брокера, {f(loan, 0)}</p>
      </div>
    </Fig>
  );
}

export function Gordon() {
  const [g, setG] = useState(4);
  const [r, setR] = useState(9);
  const v = (x) => (2 * (1 + x / 100)) / ((r - x) / 100), V0 = v(g);
  return (
    <Fig
      title="Один процент роста меняет оценку на четверть"
      out={[["D₁", f(2 * (1 + g / 100), 2)], ["r − g", f(r - g) + "%"], ["Стоимость акции", f(V0, 2), "blue"]]}
      controls={<><Slider label="Рост g" value={g} set={setG} min={0} max={Math.min(7, r - 1)} step={0.5} show={(x) => f(x) + "%"} /><Slider label="Требуемая доходность r" value={r} set={(x) => (setR(x), g > x - 1 && setG(x - 1))} min={7} max={14} step={0.5} show={(x) => f(x) + "%"} /></>}
      note="Дивиденд сейчас 2. Чем ближе g к r, тем круче кривая. Поэтому результат DCF показывают диапазоном, а рост берут не выше роста экономики."
    >
      <Plot x={[0, 8]} y={[0, 160]} xt={[0, 2, 4, 6, 8]} yt={[0, 50, 100, 150]} fx={(x) => f(x, 0) + "%"} xl="рост g" yl="стоимость" drag={(x) => setG(Math.min(7, r - 1, Math.round(x * 2) / 2))} alt={`Стоимость ${f(V0, 2)}`}>
        <Curve fn={v} to={Math.min(8, r - 0.3)} c="blue" w={2.6} />
        {r <= 8 && <><V x={r} c="red" /><Lab x={r} y={150} s="g = r" dx={-6} a="end" /></>}
        <V x={g} to={V0} /><Dot x={g} y={V0} c="red" r={7} /><Lab x={g} y={V0} s={f(V0, 1)} b dx={-10} dy={-8} a="end" />
      </Plot>
    </Fig>
  );
}

export function Sml() {
  const [b, setB] = useState(1.2);
  const [e, setE] = useState(12);
  const rf = 3, m = (x) => rf + 6 * x, a = e - m(b);
  return (
    <Fig
      title="Выше линии — покупать, ниже — продавать"
      out={[["Требует рынок", f(m(b)) + "%"], ["Ждёшь ты", f(e) + "%"], ["Alpha", (a > 0 ? "+" : "") + f(a) + "%", a >= 0 ? "blue" : "red"]]}
      controls={<><Slider label="Бета" value={b} set={setB} min={0} max={2} step={0.1} show={(v) => f(v)} /><Slider label="Ожидаемая доходность" value={e} set={setE} min={0} max={18} step={0.5} show={(v) => f(v) + "%"} /></>}
      note={Math.abs(a) < 0.05 ? "Акция на линии: оценена справедливо." : a > 0 ? "Акция обещает больше, чем положено за её риск: undervalued." : "За такой риск рынок платит больше: overvalued."}
    >
      <Plot x={[0, 2.1]} y={[0, 19]} xt={[0, 0.5, 1, 1.5, 2]} yt={[0, 3, 6, 9, 12, 15, 18]} fx={(v) => f(v)} fy={(v) => f(v, 0) + "%"} xl="бета" yl="доходность" alt={`Alpha ${f(a)}%`}>
        <Curve fn={m} c="ink" w={2.4} /><Lab x={2} y={m(2)} s="SML" b dx={-4} dy={-10} a="end" />
        <Dot x={1} y={m(1)} /><Lab x={1} y={m(1)} s="рынок" dx={10} dy={14} />
        <Seg a={[b, m(b)]} b={[b, e]} c={a >= 0 ? "blue" : "red"} w={3} />
        <Dot x={b} y={e} c={a >= 0 ? "blue" : "red"} r={7} /><Lab x={b} y={e} s="акция" b dx={-11} dy={5} a="end" />
      </Plot>
    </Fig>
  );
}

export function Priceyield() {
  const [c, setC] = useState(6);
  const [n, setN] = useState(10);
  const [y, setY] = useState(6);
  const g = (v) => bond(c, v / 100, n), P0 = g(y);
  return (
    <Fig
      title="Доходность вверх, цена вниз. Насколько — зависит от срока и купона"
      out={[["Цена", f(P0, 2), "blue"], ["Ставка +1%", p(g(y + 1) / P0 - 1), "red"], ["Ставка −1%", "+" + p(g(y - 1) / P0 - 1)]]}
      controls={<><Slider label="Доходность" value={y} set={setY} min={1} max={14} step={0.5} show={(v) => f(v) + "%"} /><Slider label="Купон" value={c} set={setC} min={0} max={10} show={(v) => v + "%"} /><Slider label="Срок" value={n} set={setN} min={1} max={30} show={yr} /></>}
      note="Поставь купон 0 и срок 30: это самая чувствительная облигация. Заметь, что падение ставки всегда прибавляет больше, чем рост отнимает."
    >
      <Plot x={[0, 15]} y={[0, 260]} xt={[0, 3, 6, 9, 12, 15]} yt={[0, 50, 100, 150, 200, 250]} fx={(v) => f(v, 0) + "%"} xl="доходность" yl="цена" drag={(v) => setY(Math.min(14, Math.max(1, Math.round(v * 2) / 2)))} alt={`Цена ${f(P0, 2)}`}>
        <HL y={100} /><Lab x={15} y={100} s="номинал" dy={-6} a="end" />
        <Curve fn={g} c="blue" w={2.6} /><V x={y} to={P0} /><Dot x={y} y={P0} c="red" r={7} />
      </Plot>
    </Fig>
  );
}

export function Curves() {
  const [k, setK] = useState(1);
  const z = (t) => 0.04 + k * 0.018 * (1 - Math.exp(-t / 4)) * 1.1 - (k ? k * 0.008 : 0);
  const df = (t) => (1 + z(t)) ** -t, par = (t) => (1 - df(t)) / seq(t, (i) => df(i + 1)).reduce((a, b) => a + b, 0), fw = (t) => df(t - 1) / df(t) - 1;
  const T = seq(10, (i) => i + 1), F = (g) => T.map((t) => [t, 100 * g(t)]);
  const S = F(z), P0 = F(par), W = F((t) => (t === 1 ? z(1) : fw(t)));
  return (
    <Fig
      title="Три кривые об одном и том же"
      out={[["Порядок", k > 0 ? "forward > spot > par" : k < 0 ? "forward < spot < par" : "все равны"], ["10 лет: forward, spot, par", [W, S, P0].map((q) => f(q[9][1], 2) + "%").join("; ")]]}
      controls={<Pick label="Форма спот-кривой" value={k} set={setK} opts={[[1, "Растёт"], [0, "Плоская"], [-1, "Падает"]]} />}
      note="Форвард — это ставка за каждый следующий год, поэтому он убегает вперёд. Par усредняет спот-ставки с весом на последний год и отстаёт."
    >
      <Plot x={[1, 11.4]} y={[1.5, 6.5]} xt={[1, 3, 5, 7, 9]} yt={[2, 3, 4, 5, 6]} fy={(v) => f(v, 0) + "%"} xl="срок, лет" alt="Спот, par и форвардная кривые">
        <Curve pts={W} c="red" /><Curve pts={S} c="blue" w={2.8} /><Curve pts={P0} c="ink" d />
        {k !== 0 ? <><Lab x={10} y={W[9][1]} s="forward" b dx={6} dy={k > 0 ? -7 : 17} /><Lab x={10} y={S[9][1]} s="spot" b dx={6} dy={k > 0 ? 1 : 5} /><Lab x={10} y={P0[9][1]} s="par" dx={6} dy={k > 0 ? 17 : -9} /></> : <Lab x={6} y={S[5][1]} s="forward = spot = par" b dy={-10} a="middle" />}
      </Plot>
    </Fig>
  );
}

export function Horizon() {
  const [h, setH] = useState(5);
  const [d, setD] = useState(2);
  const c = 8, n = 10, y0 = 0.08, P0 = 100;
  const res = (H, dy) => { const y = y0 + dy / 100, a = seq(H, (i) => c * (1 + y) ** (H - i - 1)).reduce((s, v) => s + v, 0), b = bond(c, y, n - H); return [a, H === n ? 100 : b]; };
  const mac = seq(n, (i) => ((i + 1) * (c + (i === n - 1 ? 100 : 0))) / 1.08 ** (i + 1)).reduce((a, b) => a + b, 0) / P0;
  const [a1, b1] = res(h, d), [a0, b0] = res(h, 0), hy = ((a1 + b1) / P0) ** (1 / h) - 1;
  const G = seq(n, (i) => { const [q, w] = res(i + 1, d); return [i + 1, 100 * (((q + w) / P0) ** (1 / (i + 1)) - 1)]; });
  return (
    <Fig
      title="Ставки изменились сразу после покупки. Кто выиграл?"
      out={[["Реинвестирование", (a1 >= a0 ? "+" : "") + f(a1 - a0), a1 >= a0 ? "blue" : "red"], ["Цена продажи", (b1 >= b0 ? "+" : "") + f(b1 - b0), b1 >= b0 ? "blue" : "red"], ["Доходность за срок", p(hy, 2)]]}
      controls={<><Slider label="Держишь облигацию" value={h} set={setH} min={1} max={10} show={yr} /><Slider label="Сдвиг ставок" value={d} set={setD} min={-3} max={3} step={0.5} show={(v) => (v > 0 ? "+" : "") + f(v) + "%"} /></>}
      note={`Купон 8%, срок 10 лет, Macaulay duration ${f(mac, 2)}. Около этого горизонта линия всегда проходит рядом с 8%: два риска гасят друг друга.`}
    >
      <Plot x={[1, 10]} y={[-12, 28]} xt={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} yt={[-10, 0, 8, 20]} fy={(v) => f(v, 0) + "%"} xl="горизонт, лет" yl="доходность за срок" drag={(v) => setH(Math.round(v))} alt={`Доходность ${p(hy, 2)} на горизонте ${h}`}>
        <HL y={8} /><V x={mac} /><Lab x={mac} y={26} s="Macaulay duration" dx={-6} a="end" />
        <Curve pts={G} c="blue" w={2.6} /><Dot x={h} y={G[h - 1][1]} c="red" r={7} />
      </Plot>
    </Fig>
  );
}

export function Convexity() {
  const [d, setD] = useState(2);
  const y0 = 0.05, n = 20, c = 5, g = (v) => bond(c, v / 100, n), h = 1e-4, P0 = 100;
  const up = bond(c, y0 + h, n), dn = bond(c, y0 - h, n), D = (dn - up) / (2 * h * P0), C = (dn + up - 2 * P0) / (h * h * P0);
  const x = d / 100, real = bond(c, y0 + x, n) / P0 - 1, e1 = -D * x, e2 = e1 + 0.5 * C * x * x, sg = (v) => (v > 0 ? "+" : "") + p(v);
  return (
    <Fig
      title="Дюрация — прямая линейка на кривой. Выпуклость поправляет"
      out={[["По дюрации", sg(e1), "red"], ["С выпуклостью", sg(e2)], ["На самом деле", sg(real), "blue"]]}
      controls={<Slider label="Изменение доходности" value={d} set={setD} min={-4} max={4} step={0.25} show={(v) => (v > 0 ? "+" : "") + f(v, 2) + "%"} />}
      note={`20 лет, купон 5%, ModDur ${f(D)}, convexity ${f(C, 0)}. При малом сдвиге линейка почти точна, при большом всегда занижает цену.`}
    >
      <Plot x={[0.5, 9.5]} y={[30, 190]} xt={[1, 3, 5, 7, 9]} yt={[50, 100, 150]} fx={(v) => f(v, 0) + "%"} xl="доходность" yl="цена" drag={(v) => setD(Math.min(4, Math.max(-4, Math.round((v - 5) * 4) / 4)))} alt="Цена, касательная и ошибка дюрации">
        <Curve fn={g} c="blue" w={2.6} /><Curve fn={(v) => P0 * (1 - D * (v / 100 - y0))} c="red" d />
        <Lab x={1.4} y={g(1.4)} s="цена" b dx={8} dy={-4} /><Lab x={8.4} y={P0 * (1 - D * 0.034)} s="по дюрации" dx={-8} dy={10} a="end" />
        <Seg a={[5 + d, P0 * (1 + e1)]} b={[5 + d, P0 * (1 + real)]} c="ink" w={3} />
        <Dot x={5 + d} y={P0 * (1 + real)} c="blue" r={7} /><Dot x={5 + d} y={P0 * (1 + e1)} c="red" r={5} />
      </Plot>
    </Fig>
  );
}

export function Callable() {
  const [k, setK] = useState("call");
  const g = (v) => bond(6, v / 100, 12), s = 5.5;
  // сглаженный минимум/максимум с ценой опциона
  const sm = (a, b) => -s * Math.log(Math.exp(-a / s) + Math.exp(-b / s)), sM = (a, b) => s * Math.log(Math.exp(a / s) + Math.exp(b / s));
  const o = (v) => (k === "call" ? sm(g(v), 104) : sM(g(v), 96));
  return (
    <Fig
      title={k === "call" ? "Эмитент может отозвать: цена упирается в потолок" : "Инвестор может вернуть: у цены есть пол"}
      out={[["Чьё право", k === "call" ? "эмитента" : "инвестора"], ["Цена против обычной", k === "call" ? "ниже" : "выше"], ["Когда исполняют", k === "call" ? "ставки упали" : "ставки выросли"]]}
      controls={<Pick label="Облигация" value={k} set={setK} opts={[["call", "Callable"], ["put", "Putable"]]} />}
      note={k === "call" ? "Слева кривая загибается вниз: ставки падают, а цена почти не растёт. Это negative convexity. Расстояние между линиями — стоимость опциона." : "Справа падение остановлено: дальше облигацию выгоднее вернуть. За такую защиту платят меньшей доходностью."}
    >
      <Plot x={[1, 12]} y={[50, 165]} xt={[2, 4, 6, 8, 10, 12]} yt={[60, 80, 100, 120, 140, 160]} fx={(v) => f(v, 0) + "%"} xl="доходность" yl="цена" alt={k}>
        <Fill fn={g} base={o} from={1} to={12} c={k === "call" ? "red" : "blue"} o={0.18} />
        <Curve fn={g} d /><Curve fn={o} c={k === "call" ? "red" : "blue"} w={2.8} />
        <Lab x={2.6} y={g(2.6)} s="обычная" dx={8} dy={-4} />
        <Lab x={k === "call" ? 2.4 : 10.5} y={o(k === "call" ? 2.4 : 10.5)} s={k === "call" ? "callable" : "putable"} b dy={k === "call" ? 20 : -12} a="middle" />
      </Plot>
    </Fig>
  );
}

export function Credit() {
  const [pd, setP] = useState(3);
  const [rec, setR] = useState(40);
  const [s, setS] = useState(250);
  const el = pd * (100 - rec), rest = s - el;
  return (
    <Fig
      title="Хватает ли спреда на ожидаемые потери?"
      out={[["Expected loss = PD × LGD", f(el / 100, 2) + "%", "red"], ["Спред", f(s / 100, 2) + "%"], ["Остаётся", (rest > 0 ? "+" : "") + f(rest / 100, 2) + "%", rest >= 0 ? "blue" : "red"]]}
      controls={<><Slider label="Вероятность дефолта, PD" value={pd} set={setP} min={0} max={10} step={0.5} show={(v) => f(v) + "%"} /><Slider label="Recovery rate" value={rec} set={setR} min={0} max={90} step={5} show={(v) => v + "%"} /><Slider label="Кредитный спред" value={s} set={setS} min={0} max={800} step={10} show={(v) => v + " б. п."} /></>}
      note={rest >= 0 ? "Остаток — плата за неликвидность и за то, что потери могут оказаться больше ожидаемых." : "Спред не покрывает даже средние потери. Такой кредит убыточен."}
    >
      <div className="lanes">
        <span>Спред</span><Stack total={1000} parts={[{ v: s, c: "ink" }]} h={28} />
        <span>Потери</span><Stack total={1000} parts={[{ v: el, c: "red" }]} h={28} />
      </div>
    </Fig>
  );
}

export function Tranches() {
  const [l, setL] = useState(6);
  const T = [["Equity", 8], ["Mezzanine", 12], ["Senior", 80]];
  let left = l;
  const R = T.map(([n, v]) => { const x = Math.min(v, left); left -= x; return [n, v, x]; });
  return (
    <Fig
      title="Кто первым теряет, если заёмщики не платят?"
      out={R.map(([n, v, x]) => [`${n}, ${v}`, x ? "−" + p(x / v, 0) : "цел", x ? "red" : "blue"])}
      controls={<Slider label="Потери пула из 100" value={l} set={setL} min={0} max={40} />}
      note={l <= 8 ? "Пока всё забирает equity: за это ему и платят больше всех." : l <= 20 ? "Equity обнулён, платит mezzanine. Senior ещё не тронут." : "Защита исчерпана, потери дошли до senior. Именно это и случилось с частью бумаг в 2008 году."}
    >
      <div className="pool">
        {[...R].reverse().map(([n, v, x]) => (
          <div key={n} style={{ flexGrow: Math.sqrt(v) }}>
            <i style={{ width: `${(100 * x) / v}%` }} />
            <span>{n}</span>
            <b>{f(v - x, 0)} из {v}</b>
          </div>
        ))}
      </div>
    </Fig>
  );
}

const POS = { lc: ["Long call", 1, 1], sc: ["Short call", 1, -1], lp: ["Long put", 0, 1], sp: ["Short put", 0, -1] };
export function Payoff() {
  const [k, setK] = useState("lc");
  const [s, setS] = useState(62);
  const X = 50, c = 5, [n, call, side] = POS[k], pay = (v) => side * Math.max(0, call ? v - X : X - v), pr = (v) => pay(v) - side * c, be = call ? X + c : X - c;
  return (
    <Fig
      title={`${n}: страйк 50, премия 5`}
      out={[["Выплата", f(pay(s), 0)], ["Прибыль", f(pr(s), 0), pr(s) >= 0 ? "blue" : "red"], ["Breakeven", String(be)]]}
      controls={<><Pick label="Позиция" value={k} set={setK} opts={Object.entries(POS).map(([a, b]) => [a, b[0]])} /><Slider label="Цена актива в срок" value={s} set={setS} min={20} max={80} /></>}
      note={{ lc: "Потерять можно только премию, заработать — сколько угодно.", sc: "Зеркало long call: премия — весь заработок, убыток не ограничен.", lp: "Выигрываешь от падения. Максимум 45, если актив обесценится.", sp: "Продавец страховки: копит премии и изредка платит много." }[k]}
    >
      <Plot x={[20, 80]} y={[-30, 30]} xt={[20, 30, 40, 50, 60, 70, 80]} yt={[-20, 0, 20]} xl="цена актива" yl="прибыль" drag={(v) => setS(Math.round(v))} alt={`Прибыль ${f(pr(s), 0)}`}>
        <Fill fn={(v) => Math.max(0, Math.min(30, pr(v)))} from={20} to={80} c="blue" n={120} /><Fill fn={(v) => Math.min(0, Math.max(-30, pr(v)))} from={20} to={80} c="red" n={120} />
        <Curve fn={pay} d w={1.5} /><Curve fn={pr} c="ink" w={2.6} />
        <V x={s} c="ink" /><Dot x={s} y={Math.max(-30, Math.min(30, pr(s)))} c={pr(s) >= 0 ? "blue" : "red"} r={7} />
      </Plot>
    </Fig>
  );
}

export function Carry() {
  const [r, setR] = useState(5);
  const [c, setC] = useState(1);
  const [y, setY] = useState(2);
  const b = r + c - y, F = (t) => 100 * Math.exp((b / 100) * t);
  return (
    <Fig
      title="Форвардная цена — это спот плюс стоимость ожидания"
      out={[["Ставка + хранение − доход", f(b) + "%"], ["Форвард на год", f(F(1), 2), "blue"], ["Рынок", b > 0.01 ? "contango" : b < -0.01 ? "backwardation" : "плоский"]]}
      controls={<><Slider label="Безрисковая ставка" value={r} set={setR} min={0} max={10} step={0.5} show={(v) => f(v) + "%"} /><Slider label="Хранение" value={c} set={setC} min={0} max={6} step={0.5} show={(v) => f(v) + "%"} /><Slider label="Доход или convenience yield" value={y} set={setY} min={0} max={14} step={0.5} show={(v) => f(v) + "%"} /></>}
      note="Подними convenience yield выше ставки и хранения: дефицит товара переворачивает кривую. Прогноза цены здесь нет."
    >
      <Plot x={[0, 3]} y={[70, 145]} xt={[0, 1, 2, 3]} yt={[80, 100, 120, 140]} xl="срок, лет" yl="форвардная цена" alt={`Форвард на год ${f(F(1), 2)}`}>
        <HL y={100} /><Lab x={3} y={100} s="спот" dy={b >= 0 ? 16 : -7} a="end" />
        <Curve fn={F} c={b >= 0 ? "blue" : "red"} w={2.8} /><Dot x={0} y={100} /><Dot x={1} y={F(1)} c={b >= 0 ? "blue" : "red"} />
      </Plot>
    </Fig>
  );
}

export function Parity() {
  const [s, setS] = useState(38);
  const X = 50, put = Math.max(0, X - s), call = Math.max(0, s - X);
  return (
    <Fig
      title="Два разных набора всегда дают одну и ту же сумму"
      out={[["Акция + put", `${s} + ${put} = ${s + put}`, "blue"], ["Call + облигация", `${call} + ${X} = ${call + X}`, "blue"]]}
      controls={<Slider label="Цена акции в срок" value={s} set={setS} min={10} max={90} />}
      note={s < X ? "Акция упала: put добрал до 50. Call сгорел, но облигация вернула те же 50." : "Акция выросла: put сгорел, а call добавил к облигации ровно столько же."}
    >
      <div className="lanes">
        <span>Protective put</span><Stack total={92} parts={[{ v: s, c: "ink" }, { v: put, c: "red" }]} h={34} />
        <span>Fiduciary call</span><Stack total={92} parts={[{ v: X, c: "ink", o: 0.5 }, { v: call, c: "blue" }]} h={34} />
        <span /><p className="key-line"><i className="bg-ink" /> акция <i className="bg-red" /> put <i className="bg-ink" style={{ opacity: 0.5 }} /> облигация <i className="bg-blue" /> call</p>
      </div>
    </Fig>
  );
}

export function Tree() {
  const [u, setU] = useState(20);
  const [d, setD] = useState(10);
  const [r, setR] = useState(5);
  const S = 100, X = 100, su = S * (1 + u / 100), sd = S * (1 - d / 100), cu = su - X, cd = 0, h = (cu - cd) / (su - sd), q = (r + d) / (u + d), c = (q * cu) / (1 + r / 100);
  return (
    <Fig
      title="Цена опциона без прогноза: две ветки и ставка"
      out={[["Hedge ratio", f(h, 2)], ["π, risk-neutral", f(q, 2)], ["Цена call", f(c, 2), "blue"]]}
      controls={<><Slider label="Рост" value={u} set={setU} min={10} max={40} step={5} show={(v) => "+" + v + "%"} /><Slider label="Падение" value={d} set={setD} min={5} max={40} step={5} show={(v) => "−" + v + "%"} /><Slider label="Безрисковая ставка" value={r} set={setR} min={0} max={8} show={(v) => v + "%"} /></>}
      note="Раздвинь ветки: волатильность выше, опцион дороже. Вероятность роста нигде не спрашивают."
    >
      <Plot x={[0, 1]} y={[50, 150]} pad={{ l: 88, r: 128, t: 16, b: 16 }} h={0.5} alt={`Цена call ${f(c, 2)}`}>
        <Curve pts={[[0, S], [1, su]]} c="blue" /><Curve pts={[[0, S], [1, sd]]} c="red" />
        <Dot x={0} y={S} /><Dot x={1} y={su} c="blue" /><Dot x={1} y={sd} c="red" />
        <Lab x={0} y={S} s="акция 100" b dx={-10} dy={-4} a="end" /><Lab x={0} y={S} s={`call ${f(c, 2)}`} dx={-10} dy={15} a="end" />
        <Lab x={1} y={su} s={`акция ${f(su, 0)}`} b dx={12} dy={-2} /><Lab x={1} y={su} s={`call ${f(cu, 0)}`} dx={12} dy={16} />
        <Lab x={1} y={sd} s={`акция ${f(sd, 0)}`} b dx={12} dy={-2} /><Lab x={1} y={sd} s="call 0" dx={12} dy={16} />
        <Lab x={0.5} y={(S + su) / 2} s={`π = ${f(q, 2)}`} dy={-10} dx={-4} a="end" />
      </Plot>
    </Fig>
  );
}

export function Fees() {
  const [g, setG] = useState(20);
  const [h, setH] = useState(0);
  const mf = 2, pr = Math.max(0, g - mf - h) * 0.2, net = g - mf - pr;
  return (
    <Fig
      title="Фонд заработал. Сколько дойдёт до инвестора?"
      out={[["Management fee", f(mf) + "%", "red"], ["Performance fee", f(pr) + "%", "red"], ["Инвестору", f(net) + "%", net >= 0 ? "blue" : "red"]]}
      controls={<><Slider label="Доходность до комиссий" value={g} set={setG} min={-10} max={40} show={(v) => v + "%"} /><Slider label="Hard hurdle" value={h} set={setH} min={0} max={10} show={(v) => v + "%"} /></>}
      note={g < 0 ? "Даже в убыточный год management fee платят. Performance fee нет, а с high-water mark не будет и в следующем, пока не вернётся прежний максимум." : "Схема 2 и 20: 2% от начальных активов, 20% прибыли после management fee и сверх порога."}
    >
      <Plot x={[-10, 40]} y={[-14, 41]} xt={[-10, 0, 10, 20, 30, 40]} yt={[-10, 0, 10, 20, 30, 40]} fx={(v) => f(v, 0) + "%"} fy={(v) => f(v, 0) + "%"} xl="до комиссий" yl="инвестору" drag={(v) => setG(Math.round(v))} alt={`Инвестору ${f(net)}%`}>
        <Fill fn={(v) => v} base={(v) => v - mf - Math.max(0, v - mf - h) * 0.2} from={-10} to={40} c="red" o={0.3} />
        <Curve fn={(v) => v} d /><Curve fn={(v) => v - mf - Math.max(0, v - mf - h) * 0.2} c="blue" w={2.6} />
        <Lab x={33} y={33} s="без комиссий" dx={-8} dy={-6} a="end" /><Seg a={[g, g]} b={[g, net]} c="red" w={3} /><Dot x={g} y={net} c="blue" r={7} />
      </Plot>
    </Fig>
  );
}

export function Frontier() {
  const [A, setA] = useState(4);
  // граница: σ² = 10² + ((R − 6)/0,3)²
  const sg = (R) => Math.sqrt(100 + ((R - 6) / 0.3) ** 2), rf = 3;
  let T = 6;
  for (let R = 6; R < 14; R += 0.02) if ((R - rf) / sg(R) > (T - rf) / sg(T)) T = R;
  const ts = sg(T), sh = (T - rf) / ts, w = (T - rf) / 100 / (A * (ts / 100) ** 2), s = w * ts, e = rf + w * (T - rf);
  return (
    <Fig
      title="Рисковый портфель у всех один. Разная только доля"
      out={[["В рисковом портфеле", p(w, 0), w > 1 ? "red" : "blue"], ["Доходность", f(e) + "%"], ["Риск σ", f(s) + "%"]]}
      controls={<Slider label="Неприятие риска A" value={A} set={setA} min={1.5} max={10} step={0.5} show={(v) => f(v)} />}
      note={w > 1 ? "Доля больше 100%: инвестор занял под безрисковую ставку и купил ещё того же портфеля." : "Осторожный инвестор не ищет другой портфель, а кладёт больше денег в безрисковый актив."}
    >
      <Plot x={[0, 28]} y={[0, 15]} xt={[0, 5, 10, 15, 20, 25]} yt={[0, 3, 6, 9, 12, 15]} fx={(v) => f(v, 0) + "%"} fy={(v) => f(v, 0) + "%"} xl="риск, σ" yl="доходность" alt={`Доля рискового портфеля ${p(w, 0)}`}>
        <Curve pts={seq(60, (i) => { const R = 0.5 + i * 0.1; return [sg(R), R]; }).filter((q) => q[1] <= 6)} d w={1.5} />
        <Curve pts={seq(61, (i) => { const R = 6 + i * 0.13; return [sg(R), R]; }).filter((q) => q[0] <= 28)} c="ink" w={2.6} />
        <Curve fn={(v) => rf + sh * v} c="blue" />
        <Lab x={5} y={rf + sh * 5} s="CAL" b dx={-4} dy={-9} a="end" /><Lab x={28} y={6 + 0.3 * Math.sqrt(28 * 28 - 100)} s="frontier" dy={31} a="end" />
        <Dot x={ts} y={T} /><Lab x={ts} y={T} s="оптимальный" dx={6} dy={20} /><Dot x={10} y={6} r={4} /><Lab x={10} y={6} s="GMV" dx={-3} dy={19} a="end" />
        <Dot x={Math.min(28, s)} y={Math.min(15, e)} c="red" r={7} /><Lab x={Math.min(28, s)} y={Math.min(15, e)} s="ты" b dx={-4} dy={-12} a="end" />
      </Plot>
    </Fig>
  );
}

export function Var() {
  const [q, setQ] = useState(5);
  const [s, setS] = useState(2);
  const z = { 1: -2.326, 5: -1.645, 10: -1.282 }[q], v = z * s, g = (x) => phi(x / s) / s, es = (-s * phi(z)) / (q / 100);
  return (
    <Fig
      title="VaR — это порог плохих дней, а не худший случай"
      out={[[`${q}% VaR за день`, f(-v, 2) + "%"], ["Средний убыток за порогом, CVaR", f(-es, 2) + "%", "red"]]}
      controls={<><Pick label="Вероятность" value={q} set={setQ} opts={[[10, "10%"], [5, "5%"], [1, "1%"]]} /><Slider label="Дневная волатильность" value={s} set={setS} min={1} max={4} step={0.5} show={(x) => f(x) + "%"} /></>}
      note={`В ${q} днях из 100 убыток будет не меньше ${f(-v, 2)}%. Насколько больше, VaR не говорит: это показывает CVaR.`}
    >
      <Plot x={[-12, 12]} y={[0, 0.42]} xt={[-10, -5, 0, 5, 10]} fx={(x) => f(x, 0) + "%"} xl="результат за день" alt={`VaR ${f(-v, 2)}%`}>
        <Fill fn={g} from={-12} to={v} c="red" o={0.6} /><Curve fn={g} c="blue" />
        <V x={v} to={0.3} c="red" d={false} /><Lab x={v} y={0.3} s="VaR" b dx={-5} dy={2} a="end" />
      </Plot>
    </Fig>
  );
}

const Q = [
  ["Информация существенна? Она сдвинет цену, или разумный инвестор хотел бы её знать.", "material"],
  ["Она уже публична, то есть доступна всему рынку?", "public"],
  ["Это готовый факт из внутреннего источника? Или твой вывод из публичных и несущественных данных?", "source"],
];
export function Mnpi() {
  const [a, setA] = useState([]);
  const [m, pub, src] = a;
  const end = m === "no" ? ["Можно", "Несущественная информация. Её можно использовать, даже если она непублична."] : m && pub === "yes" ? ["Можно", "Публичная информация доступна всем."] : src === "mine" ? ["Можно", "Mosaic theory: вывод твой. Сохрани записи, из чего он сложился."] : src === "in" ? ["Нельзя", "Material nonpublic information. Не торгуй и не советуй другим. Сообщи в compliance."] : null;
  const i = a.length, opts = i === 2 ? [["in", "Факт изнутри"], ["mine", "Мой вывод"]] : [["yes", "Да"], ["no", "Нет"]];
  return (
    <Fig
      title="Можно ли торговать на этой информации?"
      out={end ? [["Ответ", end[0], end[0] === "Можно" ? "blue" : "red"]] : [["Вопрос", `${i + 1} из 3`]]}
      controls={end || i ? <button type="button" className="btn" onClick={() => setA([])}>Начать сначала</button> : null}
      note={end ? end[1] : "Представь кейс из вопроса и отвечай по порядку."}
    >
      <div className="ask">
        {!end && (
          <>
            <p>{Q[i][0]}</p>
            <div className="btns">
              {opts.map(([v, l]) => (
                <button key={v} type="button" className="btn" onClick={() => setA([...a, v])}>
                  {l}
                </button>
              ))}
            </div>
          </>
        )}
        {end && <p className="ask-end">{end[0]}</p>}
      </div>
    </Fig>
  );
}
