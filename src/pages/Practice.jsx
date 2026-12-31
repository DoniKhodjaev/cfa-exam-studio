import { useEffect, useMemo, useRef, useState } from "react";
import { MODULES, TOPICS, BASICS, ORDER, COURSE, topicOf, getQ, optionOrder, COUNTS, BANK, caseContext } from "../lib/content.js";
import { Block } from "./Lesson.jsx";
import { useStore, setTag, TAGS, errKey, set, setSettings, PASS } from "../lib/store.js";
import { skipBasics } from "../lib/plan.js";
import { startTraining, startExam, startNumeric, startMini, weakTopics, answerNum, numPlaces, pick, goTo, finishRun, tickRun, leftOf, runTitle, startModuleTest } from "../lib/session.js";
import { Calculator, Clock, Scale, Shuffle, TrendingDown, FileText } from "lucide-react";
import { VIDEOS } from "../lib/videos.js";
import { VideoRows } from "../ui/Player.jsx";
import { Options, Explain } from "../ui/Question.jsx";
import { T } from "../lib/inline.jsx";
import { Head, pct, mmss, plural, useClock, useKeys, ruDate } from "../ui/bits.jsx";

const SKIP = 0.8; // с таким результатом общего теста основы можно пропустить

export function Practice() {
  const s = useStore();
  const read = TOPICS.filter((t) => t.ids.some((id) => s.lessons[id]?.read)).map((t) => t.code);
  const [codes, setCodes] = useState(read.length ? read : ["QM"]);
  const [n, setN] = useState(20);
  const [timed, setTimed] = useState(false);
  const [filter, setFilter] = useState("all");
  const [msg, setMsg] = useState("");
  const toggle = (c) => setCodes((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));
  const go = () => {
    setMsg("");
    if (!codes.length) return setMsg("Выбери хотя бы одну тему.");
    if (filter === "num") return startNumeric({ codes, n });
    if (!startTraining({ codes, n, timed, filter }))
      setMsg(filter === "wrong" ? "В этих темах нет ошибок в журнале. Выбери другой набор вопросов." : "Для такого выбора вопросов нет. Добавь тему.");
  };
  const resume = s.run && !s.run.done && Object.keys(s.run.picks).length > 0;
  const all = TOPICS.map((t) => t.code);
  // пока курс не прочитан, быстрые тренировки берут пройденное
  const known = read.length > 0 && ORDER.some((id) => !s.lessons[id]?.read), from = known ? read : all;
  const weak = weakTopics(s, from);
  const quick = [
    [Calculator, "Расчёты без вариантов", "10 задач, ответ вводишь числом", () => startNumeric({ codes: from, n: 10, known })],
    [Shuffle, "Смешанная", known ? "20 вопросов из прочитанных тем" : "20 вопросов из всех тем", () => startTraining({ codes: from, n: 20, timed: false, filter: "all", known })],
    [TrendingDown, "Слабые темы", `20 вопросов: ${weak.map((t) => t.ru.toLowerCase()).join(", ")}`, () => startTraining({ codes: weak.map((t) => t.code), n: 20, timed: false, filter: "all", known })],
    [Clock, "Мини-пробный", "30 вопросов за 45 минут, веса как на экзамене", () => startMini(30)],
    [Scale, "Этика", "20 вопросов-ситуаций", () => startTraining({ codes: ["ET"], n: 20, timed: false, filter: "all" })],
    [FileText, "Отчётность", "20 вопросов по МСФО и US GAAP", () => startTraining({ codes: ["FS"], n: 20, timed: false, filter: "all" })],
  ];

  return (
    <div className="page">
      <Head title="Практика" sub={`${COUNTS.questions} вопросов с разбором и ${COUNTS.gens} видов расчётных задач, в которых числа каждый раз новые.`} />
      {!skipBasics(s) && BASICS.ids.some((id) => !s.lessons[id]?.passed) && (
        <p className="note">
          Вопросы на этой странице уровня экзамена и на английском. Пока проходишь основы, решай вопросы из них:{" "}
          <button type="button" className="link" onClick={() => startTraining({ codes: ["ST"], n: 10, timed: false, filter: "all", known: true })}>
            Тренировка по основам
          </button>
        </p>
      )}
      {resume && (
        <p className="note">
          Не закончено: {runTitle(s.run)}, {Object.keys(s.run.picks).length} из {s.run.ids.length}. <a href="#/run">Продолжить</a>
        </p>
      )}
      <section>
        <h2>Быстрый старт</h2>
        <div className="quick">
          {quick.map(([I, t, d, f]) => (
            <button key={t} type="button" onClick={f}>
              <I size={22} aria-hidden="true" />
              <b>{t}</b>
              <small>{d}</small>
            </button>
          ))}
        </div>
      </section>
      <div className="cols">
        <section className="card">
          <h2>Своя тренировка</h2>
          <fieldset>
            <legend>Темы</legend>
            <div className="chips">
              {TOPICS.map((t) => (
                <button key={t.code} type="button" className="chip" aria-pressed={codes.includes(t.code)} onClick={() => toggle(t.code)}>
                  {t.ru}
                </button>
              ))}
            </div>
            <button type="button" className="link" onClick={() => setCodes(codes.length === TOPICS.length ? [] : all)}>
              {codes.length === TOPICS.length ? "Снять все" : "Выбрать все"}
            </button>
          </fieldset>
          <fieldset>
            <legend>Вопросы</legend>
            <Radio name="f" value={filter} set={setFilter} opts={[["all", "Любые"], ["new", "Ещё не решал"], ["wrong", "Из журнала ошибок"], ["calc", "Только расчёты"], ["num", "Расчёты без вариантов"]]} />
          </fieldset>
          <fieldset>
            <legend>Сколько</legend>
            <Radio name="n" value={n} set={setN} opts={[[10, "10"], [20, "20"], [30, "30"], [60, "60"]]} />
          </fieldset>
          {filter !== "num" && (
            <fieldset>
              <legend>Режим</legend>
              <Radio name="t" value={timed} set={setTimed} opts={[[false, "Разбор после каждого ответа"], [true, "На время, 90 секунд на вопрос"]]} />
            </fieldset>
          )}
          {msg && (
            <p className="warn" role="alert">
              {msg}
            </p>
          )}
          <button className="btn main" onClick={go}>
            Начать тренировку
          </button>
        </section>
        <div className="col-stack">
          <Mocks s={s} />
          <section className="card">
            <h2>Разборы сделок</h2>
            <p>
              {BANK.length} сделок: DSCR, ковенанты, факторинг, гарантии, залог, валютный риск. Решено {BANK.filter((c) => c.qs.every((q) => s.bank[c.id]?.picks?.[q.id])).length}.
            </p>
            <a className="btn" href="#/bank">
              Открыть разборы
            </a>
          </section>
        </div>
      </div>
    </div>
  );
}

const Radio = ({ name, value, set: f, opts }) => (
  <div className="chips">
    {opts.map(([v, l]) => (
      <label key={String(v)} className="chip">
        <input type="radio" name={name} checked={value === v} onChange={() => f(v)} />
        {l}
      </label>
    ))}
  </div>
);

function Mocks({ s }) {
  const forms = [
    [1, "Пробный 1"],
    [2, "Пробный 2"],
    [3, "Пробный 3"],
    ["R", "Случайный вариант"],
  ];
  return (
    <section className="card">
      <h2>Пробный экзамен</h2>
      <p>
        180 вопросов, две сессии по 135 минут, веса тем как на экзамене 2027 года. Вопросы вариантов 1–3 не встречаются ни в уроках, ни друг у друга; расчётные задачи — с новыми числами. Случайный вариант составлен из того же запаса, поэтому вопросы в нём могут повторяться.
      </p>
      {s.exam && (
        <p className="note">
          Начат {s.exam.form === "R" ? "случайный вариант" : `пробный ${s.exam.form}`}
          {s.exam.phase === "break" ? ": первая сессия сдана, вторая ещё не начата" : `: сессия ${s.exam.sec}, осталось ${mmss(s.exam.left)}`}. <a href="#/exam">Продолжить</a>
        </p>
      )}
      <ul className="forms">
        {forms.map(([f, name]) => {
          const res = s.exams.map((x, i) => ({ ...x, i })).filter((x) => x.form === f);
          const last = res.at(-1);
          return (
            <li key={f}>
              <span>
                <b>{name}</b>
                <small>
                  {last ? (
                    <a href={`#/result/${last.i}`}>
                      {pct(last.ok / last.ids.length)}, {ruDate(last.ts)}
                    </a>
                  ) : (
                    "ещё не решал"
                  )}
                </small>
              </span>
              <button className="btn" onClick={() => (s.exam ? confirmNew(f) : startExam(f))}>
                {last ? "Решить ещё раз" : "Начать"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
const confirmNew = (f) => (location.hash = `#/exam-new/${f}`);

export function ExamNew({ form }) {
  const s = useStore();
  const f = form === "R" ? "R" : +form;
  return (
    <div className="page narrow">
      <Head back={{ href: "#/practice", label: "Практика" }} title="Начать новый пробный?" />
      <p>Начатый пробный экзамен будет удалён вместе с ответами ({s.exam ? Object.keys(s.exam.ans).length : 0} из 180). Вернуть его не получится.</p>
      <div className="btns">
        <button className="btn main" onClick={() => startExam(f)}>
          Удалить и начать новый
        </button>
        <a className="btn" href="#/exam">
          Продолжить начатый
        </a>
      </div>
    </div>
  );
}

// ---------- Прохождение набора ----------
export function Run() {
  const s = useStore();
  const { run } = s;
  const live = !!run && !run.done;
  useClock(live, tickRun);
  const q = useMemo(() => (run ? getQ(run.ids[Math.min(run.i, run.ids.length - 1)]) : null), [run?.ids, run?.i]);
  const order = useMemo(() => (q ? optionOrder(q, run.seed) : []), [q, run?.seed]);
  const leftSec = run?.limit ? leftOf(run) : 0;

  const cur = run?.picks[run.i];
  const now = run?.fb === "now";
  const lastQ = run && run.i === run.ids.length - 1;
  const forward = () => {
    if (lastQ) finishRun();
    else goTo(run.i + 1);
    window.scrollTo(0, 0);
  };
  const choose = (k) => {
    if (run.input || (now && cur)) return;
    pick(run.i, k);
  };
  useKeys((ev) => {
    if (!live) return;
    const k = { 1: 0, 2: 1, 3: 2, a: 0, b: 1, c: 2, ф: 0, и: 1, с: 2 }[ev.key.toLowerCase()];
    if (k !== undefined) choose(order[k]);
    if (ev.key === "Enter" && cur && ev.target.tagName !== "BUTTON" && ev.target.tagName !== "A") forward();
  });

  if (!run)
    return (
      <div className="page narrow">
        <Head title="Тренировка не начата" />
        <p>
          Выбери темы и число вопросов на странице <a href="#/practice">«Практика»</a>.
        </p>
      </div>
    );
  if (run.done) return <Summary run={run} s={s} />;

  const answered = Object.keys(run.picks).length;
  return (
    <div className="page quiz">
      <div className="quiz-top">
        <h1>{runTitle(run)}</h1>
        <span className="tnum">
          {run.i + 1} из {run.ids.length}
        </span>
        {run.limit > 0 && <span className={`tnum ${leftSec < 60 ? "warn" : ""}`}>{mmss(leftSec)}</span>}
      </div>
      <span className="steps" aria-hidden="true">
        {run.ids.map((_, i) => (
          <i key={i} className={i === run.i ? "cur" : run.picks[i] ? (now ? (run.picks[i].ok ? "ok" : "no") : "did") : ""} />
        ))}
      </span>
      {q.bank && <Context key={q.id} q={q} open />}
      <T as="p" className="q" s={q.q} />
      {run.input ? <NumAnswer key={q.id} q={q} i={run.i} cur={cur} /> : <Options q={q} order={order} picked={cur?.p} reveal={now && !!cur} onPick={choose} />}
      {now && cur && (
        <>
          <p className={cur.ok ? "verdict ok" : "verdict no"} role="status">
            {cur.ok ? "Верно" : "Неверно. Вопрос добавлен в журнал ошибок."}
          </p>
          <Explain key={q.id} q={q} picked={cur.p} typed={cur.x} />
          {!cur.ok && <Tags id={q.id} s={s} />}
        </>
      )}
      <div className="btns quiz-nav">
        {!now && run.i > 0 && (
          <button className="btn" onClick={() => goTo(run.i - 1)}>
            Назад
          </button>
        )}
        <button className="btn main" disabled={now && !cur} onClick={forward}>
          {lastQ ? (now ? "Показать результат" : "Завершить тест") : "Следующий вопрос"}
        </button>
        {!lastQ && answered > 0 && (
          <button className="link" onClick={finishRun}>
            Закончить сейчас
          </button>
        )}
      </div>
    </div>
  );
}

// Ответ числом, как на настоящем калькуляторе
function NumAnswer({ q, i, cur }) {
  const [v, setV] = useState("");
  const [msg, setMsg] = useState("");
  const box = useRef(null);
  useEffect(() => void box.current?.focus({ preventScroll: true }), []);
  const right = q.opts[q.ok];
  if (cur)
    return (
      <dl className="num-res">
        <div>
          <dt>Твой ответ</dt>
          <dd className={cur.ok ? "ok" : "no"}>{cur.x}</dd>
        </div>
        <div>
          <dt>Верный</dt>
          <dd>{right}</dd>
        </div>
      </dl>
    );
  const d = numPlaces(q);
  const send = (e) => {
    e.preventDefault();
    const r = answerNum(i, v);
    if (r === null) setMsg("Введи число.");
    if (r === "sign") setMsg("Число верное, проверь знак.");
  };
  return (
    <form className="num-form" onSubmit={send}>
      <label className="field">
        {right.includes("%") ? "Ответ в процентах" : right.includes("bps") ? "Ответ в базисных пунктах" : right.includes("USD") ? "Ответ в USD" : "Ответ"}
        <input ref={box} inputMode="text" autoComplete="off" value={v} onChange={(e) => (setV(e.target.value), setMsg(""))} />
        <small>{d ? `Округли до ${d} ${plural(d, "знака", "знаков", "знаков")} после запятой` : "Округли до целого"}</small>
      </label>
      <button className="btn main">Проверить</button>
      {msg && (
        <p className="warn" role="alert">
          {msg}
        </p>
      )}
    </form>
  );
}

// Вопрос из банковского разбора вне разбора: показываем условие
const Context = ({ q, open }) => (
  <details className="ctx" open={open}>
    <summary>Условие</summary>
    {caseContext(q).map((b, i) => (
      <Block key={i} b={b} />
    ))}
  </details>
);

export function Tags({ id, s }) {
  const cur = s.err[errKey(id)]?.tag;
  return (
    <fieldset className="tags">
      <legend>Почему ошибся?</legend>
      <div className="chips">
        {TAGS.map(([t, name]) => (
          <button key={t} type="button" className="chip" aria-pressed={cur === t} onClick={() => setTag(id, cur === t ? undefined : t)}>
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Summary({ run, s }) {
  const list = run.ids.map((id, i) => ({ q: getQ(id), i, p: run.picks[i] }));
  const ok = list.filter((x) => x.p?.ok).length;
  const pass = run.score >= PASS;
  const next = run.kind === "module" ? COURSE[COURSE.indexOf(run.m) + 1] : null;
  const basics = run.topic === "ST";
  const wrong = list.filter((x) => !x.p?.ok);
  return (
    <div className="page quiz">
      <Head title={`${pct(run.score)}: ${ok} из ${run.ids.length}`} sub={`${runTitle(run)}, ${mmss(run.spent)}`} />
      {run.kind === "module" && (
        <p>
          {pass
            ? "Урок засчитан и отмечен на карте курса."
            : "До зачёта нужно 70%. Прочитай разбор ниже, вернись к уроку и попробуй ещё раз: расчётные задачи будут с новыми числами."}
        </p>
      )}
      {basics && (
        <>
          <p>{run.score >= SKIP ? "Основы ты знаешь: можно сразу переходить к программе экзамена. Ошибки из теста посмотри ниже." : "До 80% не хватило. Пройди основы по порядку или хотя бы уроки, в которых были ошибки."}</p>
          {run.score >= SKIP && !skipBasics(s) && (
            <button className="btn main" onClick={() => (setSettings({ basics: false }), (location.hash = "#/learn"))}>
              Пропустить основы
            </button>
          )}
        </>
      )}
      {run.kind === "topic" && !basics && <p>{pass ? "Тему можно считать закрытой. Ошибки вернутся на повторение завтра." : "Ниже 70%. Начни с модулей, где ошибок больше всего, и повтори тест через неделю."}</p>}
      <div className="btns">
        {run.kind === "module" && pass && next && (
          <a className="btn main" href={`#/m/${next}`}>
            Следующий урок: {MODULES[next].ru}
          </a>
        )}
        {run.kind === "module" && (
          <button className={`btn ${pass ? "" : "main"}`} onClick={() => startModuleTest(run.m)}>
            Пройти ещё раз
          </button>
        )}
        <a className="btn" href={run.back} onClick={() => set({ run: null })}>
          {run.kind === "module" ? "К уроку" : run.kind === "topic" ? "К теме" : "Готово"}
        </a>
      </div>
      {run.kind === "module" && !pass && VIDEOS[run.m] && (
        <section className="card">
          <h2>Посмотри ещё раз</h2>
          <VideoRows m={run.m} list={VIDEOS[run.m]} />
        </section>
      )}
      {wrong.length > 0 && <h2>Разбор ошибок</h2>}
      {wrong.map(({ q, i, p }) => (
        <Reviewed key={i} q={q} n={i + 1} picked={p?.p} typed={p?.x} ok={false} seed={run.seed} s={s} />
      ))}
      {ok > 0 && (
        <details>
          <summary>
            Верные ответы: {ok}
          </summary>
          {list
            .filter((x) => x.p?.ok)
            .map(({ q, i, p }) => (
              <Reviewed key={i} q={q} n={i + 1} picked={p.p} typed={p.x} ok seed={run.seed} s={s} />
            ))}
        </details>
      )}
    </div>
  );
}

export function Reviewed({ q, n, picked, typed, ok, seed, s }) {
  return (
    <section className="reviewed">
      <p className="muted">
        Вопрос {n}, {topicOf(q.m).ru.toLowerCase()}
        {picked === undefined && typed === undefined && ", без ответа"}
      </p>
      {q.bank && <Context q={q} />}
      <T as="p" className="q" s={q.q} />
      {typed !== undefined && (
        <p>
          Твой ответ: <b>{typed}</b>
        </p>
      )}
      <Options q={q} order={optionOrder(q, seed)} picked={picked} reveal onPick={() => {}} />
      <Explain q={q} picked={picked} typed={typed} />
      {!ok && s.err[errKey(q.id)] && <Tags id={q.id} s={s} />}
    </section>
  );
}
