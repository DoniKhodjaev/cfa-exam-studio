import { useMemo, useState } from "react";
import { MODULES, TOPICS, TOPIC, placeOf } from "../lib/content.js";
import { useStore, setSettings, setTodo, setLang, exportData, importData, resetAll, getAiKey, setAiKey, dayKey, moduleState } from "../lib/store.js";
import { buildPlan, currentWeek, skipBasics, todo, todoKey } from "../lib/plan.js";
import { solveTVM, npv, irr, readNum, readFlows, writeNum } from "../lib/finance.js";
import { fold } from "../lib/search.js";
import { MODELS } from "../lib/ai.js";
import { T, Tex } from "../lib/inline.jsx";
import { Head, KeysLegend, ruDate, plural, dec } from "../ui/bits.jsx";
import { Reminder } from "../ui/Reminder.jsx";
import { GROUPS, BY_TOPIC, CHECKED, ffLink } from "../lib/courses.js";
import { EN } from "../lib/t.js";

// ---------- Формулы и словарь ----------
export function Formulas() {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("f");
  const [code, setCode] = useState("all");
  const t = fold(q.trim());
  const groups = useMemo(
    () =>
      Object.values(TOPIC)
        .filter((x) => code === "all" || x.code === code)
        .map((x) => ({
          x,
          mods: x.ids
            .map((id) => {
              const m = MODULES[id];
              const hit = !t || fold(m.ru + m.en).includes(t);
              const list = tab === "f" ? m.formulas.filter((f) => hit || fold(f.name + f.note).includes(t)) : m.terms.filter((w) => hit || fold(w.en + w.ru).includes(t));
              return { id, m, list };
            })
            .filter((g) => g.list.length),
        }))
        .filter((g) => g.mods.length),
    [t, tab, code]
  );
  const n = groups.reduce((a, g) => a + g.mods.reduce((b, m) => b + m.list.length, 0), 0);
  return (
    <div className="page">
      <Head title="Формулы и термины" sub="На экзамене листа с формулами нет: всё нужно помнить." />
      <div className="filters">
        <div className="chips">
          <button className="chip" aria-pressed={tab === "f"} onClick={() => setTab("f")}>
            Формулы
          </button>
          <button className="chip" aria-pressed={tab === "t"} onClick={() => setTab("t")}>
            Термины
          </button>
        </div>
        <label>
          <span className="vh">Поиск</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === "f" ? "Например, duration" : "Например, covenant"} />
        </label>
        <label>
          <span className="vh">Тема</span>
          <select value={code} onChange={(e) => setCode(e.target.value)}>
            <option value="all">Все темы</option>
            {Object.values(TOPIC).map((x) => (
              <option key={x.code} value={x.code}>
                {x.ru}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted">
        {n ? `${n} ${tab === "f" ? plural(n, "формула", "формулы", "формул") : plural(n, "термин", "термина", "терминов")}` : "Ничего не найдено. Попробуй английское слово или другую тему."}
      </p>
      {groups.map(({ x, mods }) => (
        <section key={x.code}>
          <h2>{x.ru}</h2>
          {mods.map(({ id, m, list }) => (
            <div key={id} className="ref-mod">
              <h3>
                <a href={`#/m/${id}`}>{m.ru}</a>
              </h3>
              {tab === "f" ? (
                <dl className="formulas">
                  {list.map((f) => (
                    <div key={f.name}>
                      <dt>{f.name}</dt>
                      <dd>
                        <div className="math">
                          <Tex t={f.tex} display />
                        </div>
                        {f.note && <T as="small" s={f.note} />}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <dl className="terms">
                  {list.map((w) => (
                    <div key={w.en}>
                      <dt>{w.en}</dt>
                      <T as="dd" s={w.ru} />
                    </div>
                  ))}
                </dl>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

// ---------- Калькулятор ----------
const cm = (s) => (EN ? s : s.replace(",", "\u00a0").replace(".", ","));
const parse = (s) => readNum(s, EN);
const show = (x, d = 4) => (x === null || !Number.isFinite(x) ? "" : writeNum(x, EN, d).replace("-", "−"));

export function Calc() {
  const [v, setV] = useState({ n: "10", iy: "6", pv: "-1000", pmt: "50", fv: "1000" });
  const [bgn, setBgn] = useState(false);
  const [out, setOut] = useState(null);
  const [flows, setFlows] = useState("-1000, 400, 500, 400");
  const [k, setK] = useState("10");
  const F = [
    ["n", "N", "периодов"],
    ["iy", "I/Y", "% за период"],
    ["pv", "PV", "сегодня"],
    ["pmt", "PMT", "платёж"],
    ["fv", "FV", "в конце"],
  ];
  const compute = (key) => {
    const x = Object.fromEntries(F.map(([a]) => [a, parse(v[a])]));
    const miss = F.filter(([a]) => a !== key && x[a] === null).map(([, l]) => l);
    if (miss.length) return setOut({ err: `Заполни ${miss.join(", ")}.` });
    const r = solveTVM(key, x, bgn);
    if (r === null || !Number.isFinite(r)) return setOut({ err: "Решения нет. Проверь знаки: вложенные деньги — с минусом, полученные — с плюсом." });
    // все поля переписываем одинаково: видно, как прочитаны введённые числа
    setV(Object.fromEntries(F.map(([a]) => [a, writeNum(a === key ? r : x[a], EN)])));
    setOut({ key, r });
  };
  const cf = readFlows(flows, EN);
  const N = cf.length > 1 && parse(k) !== null ? npv(parse(k) / 100, cf) : null;
  const I = cf.length > 1 ? irr(cf) : null;
  return (
    <div className="page">
      <Head title="Калькулятор BA II Plus" sub="На экзамен пускают только с BA II Plus или HP 12C. Решай на настоящем калькуляторе, а здесь проверяй ответ." />
      <div className="cols">
        <section className="card">
          <h2>Стоимость денег во времени</h2>
          <p>Заполни четыре поля и нажми клавишу пятого. Одно из PV, PMT, FV должно быть со знаком минус.</p>
          <div className="tvm">
            {F.map(([a, l, h]) => (
              <div key={a} className={out?.key === a ? "hit" : ""}>
                <label>
                  <span>
                    {l} <small>{h}</small>
                  </span>
                  <input inputMode="decimal" value={v[a]} onChange={(e) => (setV({ ...v, [a]: e.target.value }), setOut(null))} />
                </label>
                <button className="key k-passed" onClick={() => compute(a)} aria-label={`Вычислить ${l}`}>
                  {l}
                </button>
              </div>
            ))}
          </div>
          <label className="check">
            <input type="checkbox" checked={bgn} onChange={(e) => setBgn(e.target.checked)} /> Платежи в начале периода (BGN)
          </label>
          {out && (
            <p className={out.err ? "warn" : "lcd-line"} role="status">
              {out.err || `${F.find((f) => f[0] === out.key)[1]} = ${show(out.r)}`}
            </p>
          )}
        </section>
        <section className="card">
          <h2>NPV и IRR</h2>
          <label className="field">
            Потоки через запятую, начиная с сегодняшнего
            <input value={flows} onChange={(e) => setFlows(e.target.value)} />
            {cf.length > 0 && <small>Прочитано: {cf.map((x) => show(x)).join("; ")}</small>}
          </label>
          <label className="field">
            Ставка, %
            <input inputMode="decimal" value={k} onChange={(e) => setK(e.target.value)} />
          </label>
          <p className="lcd-line" role="status">
            NPV = {show(N, 2) || "–"}
            <br />
            IRR = {I === null ? "–" : `${show(I * 100, 2)}%`}
          </p>
        </section>
      </div>
      <h2>Настройка в первый день</h2>
      <ul>
        <T as="li" s="Один платёж в год: `2ND` `P/Y` `1` `ENTER` `2ND` `QUIT`. На части калькуляторов с завода стоит 12, и тогда все ответы неверны." />
        <T as="li" s="Четыре знака после запятой: `2ND` `FORMAT` `4` `ENTER`." />
        <T as="li" s="Порядок действий AOS: `2ND` `FORMAT`, стрелка вниз до Chn, `2ND` `SET`. Тогда 2 + 3 × 4 = 14." />
        <T as="li" s="Перед каждой задачей: `2ND` `CLR TVM`, для потоков — `CF` `2ND` `CLR WORK`." />
      </ul>
      <h2>Последовательности, которые нужны на экзамене</h2>
      <div className="scroll">
        <table className="tbl">
          <thead>
            <tr>
              <th>Задача</th>
              <th>Клавиши</th>
              <th>Ответ</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Цена облигации: 10 лет, купон 6% дважды в год, доходность 5%", "`20` `N` `2.5` `I/Y` `3` `PMT` `100` `FV` `CPT` `PV`", cm("−107.79")],
              ["YTM: 5 лет, купон 4 в год, цена 96", "`5` `N` `96 +/-` `PV` `4` `PMT` `100` `FV` `CPT` `I/Y`", cm("4.92%")],
              ["Платёж по кредиту 100 000 на 30 лет под 6%, ежемесячно", "`360` `N` `0.5` `I/Y` `100000` `PV` `0` `FV` `CPT` `PMT`", cm("−599.55")],
              ["Остаток того же кредита через 12 платежей", "`2ND` `AMORT` `1` `ENTER` `↓` `12` `ENTER` `↓`", cm("BAL 98,771.99")],
              ["Эффективная ставка: 8% с ежеквартальным начислением", "`2ND` `ICONV` `8` `ENTER` `↓↓` `4` `ENTER` `↓↓` `CPT`", cm("8.24%")],
              ["Степень: 1,08 в пятой", "`1.08` `yˣ` `5` `=`", cm("1.4693")],
              ["Непрерывная доходность: ln(110/100)", "`1.1` `LN`", cm("0.0953")],
              ["Запомнить и вызвать число", "`STO` `1`, затем `RCL` `1`", ""],
            ].map((r) => (
              <tr key={r[0]}>
                <td>{r[0]}</td>
                <T as="td" s={r[1]} />
                <td className="nowrap">{r[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- План ----------
export function Plan() {
  const s = useStore();
  const skip = skipBasics(s);
  const plan = useMemo(() => buildPlan(s.settings, skip), [s.settings.start, s.settings.exam, skip]);
  const cw = currentWeek(plan);
  const f = (d) => ruDate(d + "T12:00", { day: "numeric", month: "short" });
  return (
    <div className="page">
      <Head title="План до экзамена" sub={`${plan.length} ${plural(plan.length, "неделя", "недели", "недель")}, около 10–12 часов в неделю: чтение урока, тест, тренировка и повторение. Даты меняются в настройках.`} />
      <section className="card errands">
        <h2>Дела до экзамена</h2>
        {todo(s.settings.exam).map((x) => {
          const key = todoKey(s.settings.exam, x.id);
          return (
            <label key={x.id} className="check">
              <input type="checkbox" checked={!!s.todo[key]} onChange={(e) => setTodo(key, e.target.checked ? 1 : 0)} />
              <span>{x.text}</span>
            </label>
          );
        })}
      </section>
      <KeysLegend />
      <table className="tbl plan">
        <thead>
          <tr>
            <th>Неделя</th>
            <th>Что пройти</th>
            <th className="num">Чтение</th>
          </tr>
        </thead>
        <tbody>
          {plan.map((w, i) => (
            <tr key={w.n} className={i === cw ? "now" : ""}>
              <td className="nowrap">
                <b>{w.n}</b>
                <small>
                  {f(w.from)} – {f(w.to)}
                  {i === cw && ", сейчас"}
                </small>
              </td>
              <td>
                {w.title}
                {w.ids.length > 0 && (
                  <span className="keys small">
                    {w.ids.map((id) => (
                      <a key={id} href={`#/m/${id}`} className={`key k-${moduleState(s, id)}`} title={MODULES[id].ru} aria-label={`${placeOf(id)}: ${MODULES[id].ru}`}>
                        {id}
                      </a>
                    ))}
                  </span>
                )}
                {w.items && (
                  <ul>
                    {w.items.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                )}
              </td>
              <td className="num nowrap">{w.min ? `${dec(w.min / 60)} ч` : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- Курсы ----------
const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);
export function Courses() {
  return (
    <div className="page">
      <Head title="Курсы и материалы" sub="Эта платформа закрывает теорию и тесты. Видео помогает привыкнуть к английскому, официальные вопросы — к стилю экзамена." />
      <section className="card">
        <h2>Если брать только три</h2>
        <p>Видео в уроках, курс по теме, которая не идёт, и официальные вопросы CFA Institute после регистрации. Остальное — запас.</p>
      </section>
      <section>
        <h2>По темам экзамена, бесплатно</h2>
        <ul className="bytopic">
          {TOPICS.map((t) => (
            <li key={t.code}>
              <b>{t.ru}</b>
              <ul className="links">
                {BY_TOPIC[t.code].items.map(([n, u, d]) => (
                  <li key={u}>
                    <Out href={u}>{n}</Out>
                    <span>{d}</span>
                  </li>
                ))}
                <li>
                  <Out href={ffLink(t.code)}>FreeFellow, {BY_TOPIC[t.code].num} {plural(BY_TOPIC[t.code].num, "вопрос", "вопроса", "вопросов")}</Out>
                </li>
              </ul>
            </li>
          ))}
        </ul>
      </section>
      {GROUPS.map((g) => (
        <section key={g.h}>
          <h2>{g.h}</h2>
          {g.note && <p>{g.note}</p>}
          <ul className="links">
            {g.items.map(([n, u, price, d]) => (
              <li key={n}>
                <Out href={u}>{n}</Out>
                {price && <em>{price}</em>}
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="muted">Цены на {CHECKED}, перед оплатой проверь на сайте. Покупать курс до марта не нужно: сначала проверь, хватает ли уроков здесь и бесплатных видео. Исключение — группа с преподавателем: места и старт ограничены.</p>
    </div>
  );
}

// ---------- Настройки ----------
export function Settings() {
  const s = useStore();
  const st = s.settings;
  const [key, setKey] = useState(getAiKey());
  const [msg, setMsg] = useState(null);
  const [sure, setSure] = useState(false);
  const save = () => {
    const url = URL.createObjectURL(new Blob([exportData()], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `cfa-studio-${dayKey()}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const load = async (ev) => {
    const f = ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    try {
      const undo = importData(await f.text());
      setMsg({ ok: true, t: "Прогресс загружен.", undo });
    } catch (e) {
      setMsg({ t: `Не получилось загрузить: ${e instanceof SyntaxError ? "файл повреждён" : e.message}.` });
    }
  };
  const date = (k) => (ev) => ev.target.value && setSettings({ [k]: ev.target.value });
  return (
    <div className="page narrow">
      <Head title="Настройки" />
      <section className="card">
        <h2>Даты</h2>
        <label className="field">
          День экзамена
          <input type="date" value={st.exam} min={st.start} onChange={date("exam")} />
          <small>Level I в 2027 году проводят 11–17 мая, 15–22 августа и 13–19 ноября.</small>
        </label>
        <label className="field">
          Начало подготовки
          <input type="date" value={st.start} max={st.exam} onChange={date("start")} />
        </label>
      </section>
      <Reminder />
      <section className="card">
        <h2>Язык, вид и карточки</h2>
        <label className="field">
          Язык
          <select value={st.lang} onChange={(e) => setLang(e.target.value)}>
            <option value="ru">Русский</option>
            <option value="en">English</option>
          </select>
          <small>Вопросы на английском в обеих версиях, как на экзамене.</small>
        </label>
        <label className="field">
          Тема оформления
          <select
            value={st.theme}
            onChange={(e) => setSettings({ theme: e.target.value })}
          >
            <option value="auto">Как в системе</option>
            <option value="light">Светлая</option>
            <option value="dark">Тёмная</option>
          </select>
        </label>
        <label className="field">
          Новых карточек в день
          <select value={st.newCards} onChange={(e) => setSettings({ newCards: +e.target.value })}>
            {[5, 10, 15, 20, 30].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </section>
      <section className="card">
        <h2>Перенос на другое устройство</h2>
        <p>Прогресс хранится в этом браузере. Чтобы продолжить на телефоне, скачай файл здесь и загрузи его там. Делай копию раз в неделю.</p>
        <div className="btns">
          <button className="btn main" onClick={save}>
            Скачать прогресс
          </button>
          <label className="btn">
            Загрузить прогресс
            <input type="file" accept="application/json,.json" className="vh" onChange={load} />
          </label>
        </div>
        {msg && (
          <p className={msg.ok ? "okmsg" : "warn"} role="status">
            {msg.t}{" "}
            {msg.undo && (
              <button type="button" className="link" onClick={() => (msg.undo(), setMsg({ ok: true, t: "Прежний прогресс на месте." }))}>
                Вернуть прежний
              </button>
            )}
          </p>
        )}
      </section>
      <section className="card">
        <h2>Объяснения от Claude</h2>
        <p>Необязательно. Со своим ключом Anthropic API под разбором появится кнопка «Объяснить иначе». Ключ остаётся в этом браузере, в файл прогресса не попадает; запросы оплачиваются с твоего счёта Anthropic.</p>
        <label className="field">
          Ключ API
          <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="sk-ant-…" />
        </label>
        <label className="field">
          Модель
          <select value={st.model} onChange={(e) => setSettings({ model: e.target.value })}>
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <button
          className="btn"
          onClick={() => {
            setAiKey(key.trim());
            setMsg({ ok: true, t: key.trim() ? "Ключ сохранён в этом браузере." : "Ключ удалён." });
          }}
        >
          Сохранить ключ
        </button>
      </section>
      <section className="card">
        <h2>Начать заново</h2>
        {sure ? (
          <>
            <p>Удалятся все ответы, журнал ошибок, карточки и результаты пробных. Вернуть их можно только из скачанного файла.</p>
            <div className="btns">
              <button className="btn danger" onClick={() => (resetAll(), setSure(false), setMsg({ ok: true, t: "Прогресс удалён." }))}>
                Удалить прогресс
              </button>
              <button className="btn" onClick={() => setSure(false)}>
                Не удалять
              </button>
            </div>
          </>
        ) : (
          <button className="btn" onClick={() => setSure(true)}>
            Удалить прогресс…
          </button>
        )}
      </section>
      <p className="muted small">CFA Level I Studio — самостоятельное учебное пособие. CFA Institute его не создавал, не проверял и не рекомендует. Все вопросы и тексты написаны заново по открытому плану тем. CFA® и Chartered Financial Analyst® — товарные знаки CFA Institute.</p>
    </div>
  );
}

export function More() {
  const L = [
    ["#/review", "Повторение", "Журнал ошибок и карточки"],
    ["#/bank", "Разборы сделок", "DSCR, ковенанты, факторинг и другое из банка"],
    ["#/formulas", "Формулы и термины", "Поиск по всему курсу"],
    ["#/figures", "Графики", "Все интерактивные графики из уроков"],
    ["#/calc", "Калькулятор BA II Plus", "Проверка ответов и нужные клавиши"],
    ["#/plan", "План до экзамена", "Недели, модули и дедлайны"],
    ["#/courses", "Курсы и материалы", "По темам, бесплатные, на русском и платные"],
    ["#/settings", "Настройки", "Даты, напоминание, перенос прогресса"],
  ];
  return (
    <div className="page narrow">
      <Head title="Все разделы" />
      <ul className="links card">
        {L.map(([h, n, d]) => (
          <li key={h}>
            <a href={h}>{n}</a>
            <span>{d}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
