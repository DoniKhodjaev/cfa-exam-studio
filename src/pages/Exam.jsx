import { useEffect, useMemo, useRef, useState } from "react";
import { TOPICS, getQ, optionOrder } from "../lib/content.js";
import { useStore, set, get, PASS } from "../lib/store.js";
import { finishExam, SECTION_TIME } from "../lib/session.js";
import { Options } from "../ui/Question.jsx";
import { Reviewed } from "./Practice.jsx";
import { T } from "../lib/inline.jsx";
import { Head, Seg, Bar, pct, mmss, useKeys, ruDate, plural } from "../ui/bits.jsx";

const upd = (p) => set((s) => (s.exam ? { exam: { ...s.exam, ...(typeof p === "function" ? p(s.exam) : p) } } : {}));

export function Exam() {
  const { exam } = useStore();
  const [nav, setNav] = useState(false);
  const [ask, setAsk] = useState(false);
  const last = useRef(Date.now());
  const running = exam?.phase === "run";

  // время идёт, только пока открыта страница экзамена
  useEffect(() => {
    if (!running) return;
    last.current = Date.now();
    const t = setInterval(() => {
      const d = (Date.now() - last.current) / 1000;
      last.current = Date.now();
      const x = get().exam;
      if (!x) return;
      const left = x.left - d;
      if (left <= 0) endSection();
      else upd({ left });
    }, 1000);
    return () => clearInterval(t);
  }, [running, exam?.sec]);

  const q = useMemo(() => (exam ? getQ(exam.ids[exam.i]) : null), [exam?.ids, exam?.i]);
  const order = useMemo(() => (q ? optionOrder(q, 5) : []), [q]);
  const base = exam?.sec === 2 ? 90 : 0;
  const go = (i) => {
    if (i >= base && i < base + 90) upd({ i });
    setNav(false);
    window.scrollTo(0, 0);
  };
  const choose = (k) => upd((x) => ({ ans: { ...x.ans, [x.i]: k } }));
  const flag = () => upd((x) => ({ flag: { ...x.flag, [x.i]: x.flag[x.i] ? 0 : 1 } }));
  useKeys((ev) => {
    if (!running || ask) return;
    const k = { 1: 0, 2: 1, 3: 2, a: 0, b: 1, c: 2, ф: 0, и: 1, с: 2 }[ev.key.toLowerCase()];
    if (k !== undefined) choose(order[k]);
    if (ev.key === "ArrowRight") go(exam.i + 1);
    if (ev.key === "ArrowLeft") go(exam.i - 1);
  });

  if (!exam)
    return (
      <div className="page narrow">
        <Head title="Пробный экзамен не начат" />
        <p>
          Выбери вариант на странице <a href="#/practice">«Практика»</a>.
        </p>
      </div>
    );

  if (exam.phase === "break")
    return (
      <div className="page narrow">
        <Head title="Перерыв" sub="Первая сессия сдана. На экзамене здесь положен необязательный перерыв до 30 минут." />
        <p>Во второй сессии 90 вопросов: акции, облигации, деривативы, альтернативы, портфель. Вернуться к первой сессии уже нельзя. Можно закрыть сайт и продолжить позже: ответы сохранены.</p>
        <button className="btn main" onClick={() => upd({ phase: "run", sec: 2, i: 90, left: SECTION_TIME })}>
          Начать вторую сессию
        </button>
      </div>
    );

  const idx = Array.from({ length: 90 }, (_, k) => base + k);
  const done = idx.filter((i) => exam.ans[i] !== undefined).length;
  const flags = idx.filter((i) => exam.flag[i]).length;

  if (ask)
    return (
      <div className="page narrow">
        <Head title={exam.sec === 1 ? "Сдать первую сессию?" : "Завершить экзамен?"} />
        <p>
          Отвечено {done} из 90{flags ? `, отмечено флагом ${flags}` : ""}. Осталось {mmss(exam.left)}. За неверный ответ баллы не снимают, поэтому пустых вопросов быть не должно.
        </p>
        <div className="btns">
          <button className="btn main" onClick={() => (setAsk(false), endSection())}>
            {exam.sec === 1 ? "Сдать сессию" : "Завершить и посмотреть результат"}
          </button>
          <button className="btn" onClick={() => setAsk(false)}>
            Вернуться к вопросам
          </button>
        </div>
      </div>
    );

  return (
    <div className="page exam">
      <div className="exam-top">
        <span>
          Сессия {exam.sec}, вопрос {exam.i - base + 1} из 90
        </span>
        <span className={`exam-clock ${exam.left < 600 ? "low" : ""}`}>
          <Seg value={mmss(exam.left)} size={26} label={`Осталось ${mmss(exam.left)}`} />
        </span>
      </div>
      <T as="p" className="q" s={q.q} />
      <Options q={q} order={order} picked={exam.ans[exam.i]} onPick={choose} />
      <div className="btns quiz-nav">
        <button className="btn" disabled={exam.i === base} onClick={() => go(exam.i - 1)}>
          Назад
        </button>
        {exam.i < base + 89 ? (
          <button className="btn main" onClick={() => go(exam.i + 1)}>
            Дальше
          </button>
        ) : (
          <button className="btn main" onClick={() => setAsk(true)}>
            {exam.sec === 1 ? "Сдать сессию" : "Завершить экзамен"}
          </button>
        )}
        <button className="btn" aria-pressed={!!exam.flag[exam.i]} onClick={flag}>
          {exam.flag[exam.i] ? "Снять флаг" : "Поставить флаг"}
        </button>
        <button className="btn" aria-expanded={nav} onClick={() => setNav(!nav)}>
          Все вопросы
        </button>
      </div>
      {nav && (
        <section className="navgrid">
          <p className="muted">
            Отвечено {done} из 90. Флагов: {flags}.
          </p>
          <div>
            {idx.map((i) => (
              <button key={i} className={`key ${exam.ans[i] !== undefined ? "k-read" : "k-new"} ${exam.flag[i] ? "flag" : ""} ${i === exam.i ? "cur" : ""}`} onClick={() => go(i)} aria-label={`Вопрос ${i - base + 1}${exam.flag[i] ? ", с флагом" : ""}${exam.ans[i] !== undefined ? ", отвечен" : ""}`}>
                {i - base + 1}
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => setAsk(true)}>
            {exam.sec === 1 ? "Сдать сессию" : "Завершить экзамен"}
          </button>
        </section>
      )}
      <p className="muted small">Время останавливается, если уйти с этой страницы.</p>
    </div>
  );
}

function endSection() {
  const x = get().exam;
  if (!x) return;
  if (x.sec === 1) upd({ phase: "break", left: SECTION_TIME });
  else finishExam();
  window.scrollTo(0, 0);
}

export function Result({ n }) {
  const s = useStore();
  const r = s.exams[+n];
  const [only, setOnly] = useState("wrong");
  if (!r)
    return (
      <div className="page narrow">
        <Head title="Результат не найден" />
        <p>
          <a href="#/practice">К пробным экзаменам</a>
        </p>
      </div>
    );
  const score = r.ok / r.ids.length;
  const rows = TOPICS.filter((t) => r.topics[t.code]).map((t) => ({ t, ok: r.topics[t.code][0], n: r.topics[t.code][1] }));
  const weak = [...rows].sort((a, b) => a.ok / a.n - b.ok / b.n).slice(0, 3);
  const list = r.ids.map((id, i) => ({ id, i, p: r.ans[i] }));
  const shown = list.filter((x) => (only === "wrong" ? getQ(x.id).ok !== x.p : only === "flag" ? r.flag[x.i] : true));
  return (
    <div className="page">
      <Head back={{ href: "#/practice", label: "Практика" }} title={`${pct(score)}: ${r.ok} из ${r.ids.length}`} sub={`${r.form === "R" ? "Случайный вариант" : `Пробный ${r.form}`}, ${ruDate(r.ts, { day: "numeric", month: "long", year: "numeric" })}`} />
      <p>
        {score >= 0.7 ? "Выше 70%: хороший запас. " : "Ниже 70%: запаса пока нет. "}
        Слабее всего: {weak.map((w) => w.t.ru.toLowerCase()).join(", ")}. CFA Institute не публикует проходной балл, поэтому 70% — ориентир, а не граница.
      </p>
      <table className="tbl ready">
        <thead>
          <tr>
            <th>Тема</th>
            <th className="num">Верно</th>
            <th>Доля</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ t, ok, n: k }) => (
            <tr key={t.code}>
              <td>
                <a href={`#/learn/${t.code}`}>{t.ru}</a>
              </td>
              <td className="num nowrap">
                {ok} из {k}
              </td>
              <td>
                <span className="bar-cell">
                  <Bar value={ok / k} mark={PASS} label={pct(ok / k)} />
                  <span>{pct(ok / k)}</span>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Разбор</h2>
      <div className="chips">
        {[
          ["wrong", "Ошибки"],
          ["flag", "С флагом"],
          ["all", "Все"],
        ].map(([v, l]) => (
          <button key={v} className="chip" aria-pressed={only === v} onClick={() => setOnly(v)}>
            {l}
          </button>
        ))}
      </div>
      <p className="muted">
        {shown.length} {plural(shown.length, "вопрос", "вопроса", "вопросов")}
      </p>
      {shown.map(({ id, i, p }) => (
        <Reviewed key={i} q={getQ(id)} n={i + 1} picked={p} seed={5} s={s} />
      ))}
    </div>
  );
}
