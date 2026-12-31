import { useEffect, useMemo, useRef, useState } from "react";
import { MODULES, COURSE, topicOf, placeOf, gensOf, genId, newSeed, getQ, optionOrder, casesOf, loadTheory } from "../lib/content.js";
import { useStore, set, get, setSettings, dayKey, moduleState } from "../lib/store.js";
import { startModuleTest, testSize } from "../lib/session.js";
import { stepsOf, recallOptions } from "../lib/steps.js";
import { T, Tex } from "../lib/inline.jsx";
import { Options } from "../ui/Question.jsx";
import { LessonVideo, VideoRows } from "../ui/Player.jsx";
import { VIDEOS } from "../lib/videos.js";
import { EN } from "../lib/t.js";
import { Head, pct, Chevron, plural, useKeys, State, STATE_TXT, Sub } from "../ui/bits.jsx";
import { Fig } from "../ui/Fig.jsx";
import { Check } from "lucide-react";

export function Block({ b }) {
  if (b.t === "p") return <T as="p" s={b.s} />;
  if (b.t === "fig") return <Fig name={b.s} />;
  if (b.t === "math")
    return (
      <div className="math-row">
        {b.s.split(/,?\s*\\qquad\s*/).map((t) => (
          <div className="math" key={t}>
            <Tex t={t} display />
          </div>
        ))}
      </div>
    );
  if (b.t === "ul" || b.t === "ol") {
    const L = b.t;
    return (
      <L>
        {b.li.map((x, k) => (
          <T key={k} as="li" s={x} />
        ))}
      </L>
    );
  }
  if (b.t === "table") {
    const num = b.rows[0].map((_, j) => j > 0 && b.rows.slice(1).every((r) => /^[−-]?\d[\d\s.,]*%?$/.test(r[j])));
    return (
      <div className="scroll">
        <table className="tbl">
          <thead>
            <tr>
              {b.rows[0].map((c, k) => (
                <T key={k} as="th" s={c} className={num[k] ? "num" : undefined} />
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.slice(1).map((r, k) => (
              <tr key={k}>
                {r.map((c, j) => (
                  <T key={j} as="td" s={c} className={num[j] ? "num" : undefined} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (b.t === "ex")
    return (
      <div className="ex">
        <b>Пример</b>
        {b.p.map((x, k) => (
          <T key={k} as="p" s={x} />
        ))}
      </div>
    );
  if (b.t === "trap")
    return (
      <div className="trap">
        <b>Ловушка</b>
        <T as="p" s={b.s} />
      </div>
    );
  if (b.t === "keys")
    return (
      <div className="ex">
        <b>На калькуляторе</b>
        <T as="p" s={b.s} />
      </div>
    );
  if (b.t === "ask") return <SelfCheck b={b} />;
  return null;
}

// Вопрос с решением, которое скрыто, пока его не попросят
function SelfCheck({ b }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="self">
      <b>Реши сам</b>
      <T as="p" s={b.q} />
      {open && (
        <div className="self-a">
          {b.a.map((x, k) => (
            <T key={k} as="p" s={x} />
          ))}
        </div>
      )}
      <button type="button" className="btn small" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Скрыть ответ" : "Показать ответ"}
      </button>
    </section>
  );
}

// Что будет уметь ученик, зачем это и какие уроки нужны до этого
function Aims({ m, s }) {
  return (
    <>
      <h2>После урока ты сможешь</h2>
      <ul className="goals">
        {m.goals.map((g) => (
          <T key={g} as="li" s={g} />
        ))}
      </ul>
      <h2>Зачем это нужно</h2>
      <T as="p" s={m.why} />
      {m.need.length > 0 && (
        <>
          <h2>Что пройти до этого</h2>
          <ul className="path need">
            {m.need.map((id) => (
              <li key={id}>
                <a href={`#/m/${id}`}>
                  <State st={moduleState(s, id)} n={id.slice(2)} />
                  <span>
                    <b>{MODULES[id].ru}</b>
                    <small>
                      {placeOf(id)}, {STATE_TXT[moduleState(s, id)]}
                    </small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

const Main = ({ m }) => (
  <ul className="main-points">
    {m.main.map((x) => (
      <T key={x} as="li" s={x} />
    ))}
  </ul>
);

const Video = ({ id }) =>
  VIDEOS[id] ? (
    <section className="card">
      <h2>Видео к уроку</h2>
      <p className="muted">На английском. Это дополнение: тест решается и без него.</p>
      <LessonVideo id={id} />
    </section>
  ) : null;

// Вопрос на память: определение → термин. В статистику не идёт.
function Recall({ id, term }) {
  const [p, setP] = useState(null);
  const opts = useMemo(() => recallOptions(id, term), [id, term]);
  return (
    <section className="recall">
      <h2>Вспомни термин</h2>
      <T as="p" s={term.ru[0].toUpperCase() + term.ru.slice(1)} />
      <div className="recall-opts">
        {opts.map((o) => {
          const ok = o.en === term.en;
          return (
            <button key={o.en} type="button" disabled={!!p} className={`chip ${p ? (ok ? "right" : p === o.en ? "wrong" : "") : ""}`} onClick={() => setP(o.en)}>
              {o.en}
            </button>
          );
        })}
      </div>
      {p && p !== term.en && (
        <p role="status">
          Это <b>{term.en}</b>, а {p}: <T s={opts.find((o) => o.en === p).ru + "."} />
        </p>
      )}
      {p === term.en && <p role="status">Верно.</p>}
    </section>
  );
}

function TrySelf({ id }) {
  const g = gensOf(id);
  const [n, setN] = useState(0);
  const [seed, setSeed] = useState(newSeed);
  const [p, setP] = useState(undefined);
  const q = useMemo(() => getQ(genId(g[n % g.length], seed)), [n, seed]);
  const again = () => {
    setN(n + 1);
    setSeed(newSeed());
    setP(undefined);
  };
  return (
    <>
      <p className="muted">Числа каждый раз новые. Возьми калькулятор, реши на бумаге и только потом выбирай.</p>
      <T as="p" className="q" s={q.q} />
      <Options q={q} order={optionOrder(q)} picked={p} reveal={p !== undefined} onPick={setP} />
      {p !== undefined && (
        <>
          <p className={`verdict ${p === q.ok ? "ok" : "no"}`} role="status">
            {p === q.ok ? "Верно" : "Неверно. Сравни ход решения:"}
          </p>
          <T as="p" s={q.exp} />
        </>
      )}
      <button className="btn" onClick={again}>
        {p === undefined ? "Другая задача" : "Ещё одна"}
      </button>
    </>
  );
}

function Formulas({ m }) {
  return (
    <>
      {m.formulas.length > 0 && (
        <dl className="formulas">
          {m.formulas.map((x) => (
            <div key={x.name}>
              <dt>{x.name}</dt>
              <dd>
                <div className="math">
                  <Tex t={x.tex} display />
                </div>
                {x.note && <T as="small" s={x.note} />}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <dl className="terms">
        {m.terms.map((x) => (
          <div key={x.en}>
            <dt>{x.en}</dt>
            <T as="dd" s={x.ru} />
          </div>
        ))}
      </dl>
    </>
  );
}

function Cases({ id }) {
  const L = casesOf(id);
  if (!L.length) return null;
  return (
    <>
      <h2>То же на сделке из банка</h2>
      <ul>
        {L.map((c) => (
          <li key={c.id}>
            <a href={`#/bank/${c.id}`}>{c.title}</a>
          </li>
        ))}
      </ul>
    </>
  );
}

function TestCall({ id, l }) {
  const n = testSize(id);
  return (
    <>
      <p>
        {n} {plural(n, "вопрос", "вопроса", "вопросов")}
        {topicOf(id).w && " на английском, как на экзамене"}. Разбор сразу после ответа. Урок засчитан от 70%.
        {l?.best ? ` Лучший результат: ${pct(l.best)}.` : ""}
      </p>
      <button className="btn main" onClick={() => startModuleTest(id)}>
        {l?.tries ? "Пройти тест ещё раз" : "Пройти тест"}
      </button>
    </>
  );
}

// Теория лежит отдельным файлом: load — ещё идёт, err — не пришла, ok — на месте
function useTheory(id) {
  const [st, setSt] = useState("load");
  useEffect(() => {
    loadTheory(id).then(() => setSt("ok"), () => setSt("err"));
  }, [id]);
  return MODULES[id].ready ? "ok" : st;
}
const NoTheory = ({ st }) => (st === "err" ? <p className="warn" role="alert">Текст урока не загрузился. Проверь интернет и обнови страницу.</p> : <div className="fig-wait" />);

export function Lesson({ id, at }) {
  const s = useStore();
  if (at === "all" || (at === undefined && s.settings.view === "all")) return <Whole id={id} />;
  return <Steps id={id} at={at} />;
}

function Steps({ id, at }) {
  const s = useStore();
  const m = MODULES[id];
  const t = topicOf(id);
  const l = s.lessons[id];
  const theory = useTheory(id);
  const steps = stepsOf(id);
  const last = steps.length - 1;
  const i = Math.min(last, Math.max(0, at === undefined ? (l?.passed ? 0 : l?.step || 0) : +at || 0));
  const st = steps[i];
  const top = useRef(null);
  const entry = useRef(i); // шаг, на котором урок открыли

  useEffect(() => {
    // из поиска попадают сразу в середину: это ещё не чтение, место в уроке не меняем
    if (i !== entry.current) entry.current = null;
    const was = get().lessons[id];
    const peek = i === entry.current && i > Math.max(was?.max || 0, was?.step || 0) + 1 && i < last;
    set((x) => {
      const o = x.lessons[id] || { open: Date.now() };
      if (peek) return { active: dayKey(), lessons: { ...x.lessons, [id]: o } };
      return { ...(i > 0 && { active: dayKey() }), lessons: { ...x.lessons, [id]: { ...o, ts: Date.now(), step: i, max: Math.max(o.max || 0, i), read: o.read || (i === last ? Date.now() : 0) } } };
    });
    top.current?.focus({ preventScroll: true });
  }, [id, i]);

  const go = (k) => (location.hash = `#/m/${id}/${k}`);
  useKeys((ev) => {
    if (ev.key === "ArrowRight" && i < last) go(i + 1);
    if (ev.key === "ArrowLeft" && i > 0) go(i - 1);
  });
  const next = COURSE[COURSE.indexOf(id) + 1];
  const name = (x) => (x.kind === "intro" ? "О чём урок" : x.title.replace(/[*$`]/g, ""));

  return (
    <div className="page lesson-cols">
    <div className="stepper">
      <header className="step-head">
        <div className="step-top">
          <a className="back" href={`#/learn/${t.code}`}>
            <Chevron left /> {placeOf(id)}
          </a>
          <a href={`#/m/${id}/all`} className="nowrap" onClick={() => setSettings({ view: "all" })}>
            Весь урок
          </a>
        </div>
        <nav className="step-bar" aria-label="Шаги урока">
          {steps.map((x, k) => (
            <a key={k} href={`#/m/${id}/${k}`} className={k === i ? "cur" : k <= (l?.max ?? -1) ? "did" : ""} aria-current={k === i ? "step" : undefined} aria-label={`Шаг ${k + 1}: ${x.title.replace(/[*$`]/g, "")}`} title={x.title.replace(/[*$`]/g, "")} />
          ))}
        </nav>
        <h1 ref={top} tabIndex={-1}>
          {st.kind === "intro" ? m.ru : <T s={st.title} />}
        </h1>
        {st.kind === "intro" && <Sub m={m} as="p" />}
      </header>

      <article key={i} className="card">
        {st.kind === "intro" && (
          <>
            <p className="simple">{m.simple}</p>
            <Aims m={m} s={s} />
            <p className="muted">
              {steps.length} {plural(steps.length, "шаг", "шага", "шагов")}, около {m.min} минут. Можно прерваться: место запомнится. Тема уже знакома? <a href={`#/m/${id}/${last}`}>Сразу к тесту</a>
            </p>
            <ol className="outline">
              {steps.slice(1).map((x, k) => (
                <li key={k}>
                  <a href={`#/m/${id}/${k + 1}`}>
                    <T s={x.title} />
                  </a>
                </li>
              ))}
            </ol>
          </>
        )}
        {st.kind === "sec" && theory !== "ok" && <NoTheory st={theory} />}
        {st.kind === "sec" && theory === "ok" && (
          <>
            {st.blocks.map((b, k) => (
              <Block key={k} b={b} />
            ))}
            {st.recall && <Recall key={st.recall.en} id={id} term={st.recall} />}
          </>
        )}
        {st.kind === "try" && <TrySelf id={id} />}
        {st.kind === "sum" && (
          <>
            <h2>Главное</h2>
            <Main m={m} />
            <h2>{m.formulas.length ? "Формулы и термины" : "Термины"}</h2>
            <p className="muted">Закрой правую часть рукой и вспомни.{t.code !== "EX" && " Всё это уже добавлено в карточки."}</p>
            <Formulas m={m} />
          </>
        )}
        {st.kind === "test" && (
          <>
            <TestCall id={id} l={l} />
            <Cases id={id} />
          </>
        )}
      </article>

      <nav className="step-nav" aria-label="Переход по шагам">
        {i > 0 ? (
          <button className="btn" onClick={() => go(i - 1)}>
            Назад
          </button>
        ) : (
          <span />
        )}
        <span className="tnum muted">
          {i + 1} из {steps.length}
        </span>
        {i < last ? (
          <button className="btn main" onClick={() => go(i + 1)}>
            {i === 0 ? "Начать" : "Дальше"}
          </button>
        ) : next ? (
          <a className="btn" href={`#/m/${next}`}>
            Следующий урок
          </a>
        ) : (
          <span />
        )}
      </nav>
      {i === 0 && <Video id={id} />}
    </div>
      <aside className="rail" aria-label="Содержание урока">
        <section className="card">
          <h2>Шаги урока</h2>
          <ol className="path">
            {steps.map((x, k) => {
              const did = k !== i && k <= (l?.max || 0);
              return (
                <li key={k} className={k === i ? "cur" : ""}>
                  <a href={`#/m/${id}/${k}`}>
                    <span className={`mark ${did ? "k-passed" : k === i ? "k-read" : "k-new"}`} aria-hidden="true">
                      {did ? <Check size={14} strokeWidth={3} /> : k + 1}
                    </span>
                    <span>
                      <b>{x.kind === "intro" ? name(x) : <T s={x.title} />}</b>
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </section>
        {i > 0 && VIDEOS[id] && (
          <section className="card">
            <h2>Видео к уроку</h2>
            <VideoRows m={id} list={VIDEOS[id]} />
          </section>
        )}
      </aside>
    </div>
  );
}

function Whole({ id }) {
  const s = useStore();
  const m = MODULES[id];
  const t = topicOf(id);
  const l = s.lessons[id];
  const k = COURSE.indexOf(id);
  const next = COURSE[k + 1];
  const prev = COURSE[k - 1];
  const theory = useTheory(id);
  const heads = m.blocks.map((b, i) => ({ ...b, i })).filter((b) => b.t === "h");
  useEffect(() => {
    if (!get().lessons[id]) set((x) => ({ lessons: { ...x.lessons, [id]: { open: Date.now() } } }));
  }, [id]);
  const markRead = () => set((x) => ({ active: dayKey(), lessons: { ...x.lessons, [id]: { ...x.lessons[id], read: Date.now() } } }));
  const jump = (h) => document.getElementById(h)?.scrollIntoView({ block: "start" });

  return (
    <div className="page lesson">
      <Head back={{ href: `#/learn/${t.code}`, label: t.ru }} title={m.ru} sub={`${t.w ? `Модуль ${id.slice(2)} из ${t.n}.` : `Урок ${id.slice(2)} из ${t.n}.`} ${EN ? "" : m.en + ". "}Около ${m.min} минут.`}>
        <a href={`#/m/${id}/0`} className="nowrap" onClick={() => setSettings({ view: "steps" })}>
          По шагам
        </a>
      </Head>
      <div className="lesson-grid">
        <article>
          <p className="simple">{m.simple}</p>
          <Aims m={m} s={s} />
          {theory !== "ok" && <NoTheory st={theory} />}
          {theory === "ok" && m.blocks.map((b, i) =>
            b.t === "h" ? (
              <h2 key={i} id={`s${i}`}>
                <T s={b.s} />
              </h2>
            ) : (
              <Block key={i} b={b} />
            )
          )}
          <h2 id="main">Главное</h2>
          <Main m={m} />
          <h2 id="formulas">{m.formulas.length ? "Формулы и термины" : "Термины"}</h2>
          <Formulas m={m} />
          <Cases id={id} />
          <section className="card" id="test">
            <h2>Тест урока</h2>
            <TestCall id={id} l={l} />
            {!l?.read && (
              <button className="btn" onClick={markRead}>
                Отметить прочитанным
              </button>
            )}
          </section>
          <Video id={id} />
          <nav className="pager" aria-label="Соседние уроки">
            {prev ? (
              <a href={`#/m/${prev}`}>
                <Chevron left /> {MODULES[prev].ru}
              </a>
            ) : (
              <span />
            )}
            {next && (
              <a href={`#/m/${next}`}>
                {MODULES[next].ru} <Chevron />
              </a>
            )}
          </nav>
        </article>
        <aside className="toc" aria-label="Содержание урока">
          {heads.map((h) => (
            <button key={h.i} type="button" onClick={() => jump(`s${h.i}`)}>
              <T s={h.s} />
            </button>
          ))}
          <button type="button" onClick={() => jump("main")}>
            Главное
          </button>
          <button type="button" onClick={() => jump("formulas")}>
            {m.formulas.length ? "Формулы и термины" : "Термины"}
          </button>
          <button type="button" onClick={() => jump("test")}>
            Тест урока
          </button>
        </aside>
      </div>
    </div>
  );
}
