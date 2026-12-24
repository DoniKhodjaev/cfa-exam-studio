import { useEffect, useMemo, useRef } from "react";
import { BANK, CASE, COUNTS, MODULES, topicOf, optionOrder } from "../lib/content.js";
import { useStore, set, record } from "../lib/store.js";
import { T } from "../lib/inline.jsx";
import { Block } from "./Lesson.jsx";
import { Tags } from "./Practice.jsx";
import { Options, Explain } from "../ui/Question.jsx";
import { Head, Chevron, plural, useKeys } from "../ui/bits.jsx";

const score = (c, x) => c.qs.filter((q) => x?.picks?.[q.id]?.ok).length;
const answered = (c, x) => c.qs.filter((q) => x?.picks?.[q.id]).length;
const status = (c, x) => {
  const n = answered(c, x);
  if (!n) return `${c.min} мин`;
  return n === c.qs.length ? `верно ${score(c, x)} из ${n}` : `решено ${n} из ${c.qs.length}`;
};
const topics = (c) => [...new Set(c.qs.map((q) => topicOf(q.m).ru))].join(", ");

export function Bank() {
  const s = useStore();
  return (
    <div className="page">
      <Head title="Разборы сделок" sub={`${BANK.length} сделок из корпоративного банка и ${COUNTS.bank} вопросов в формате экзамена. Ответы идут в точность по темам и в журнал ошибок. Компании и цифры вымышлены.`} />
      <ul className="mods card">
        {BANK.map((c) => {
          const x = s.bank[c.id];
          const done = answered(c, x) === c.qs.length;
          return (
            <li key={c.id}>
              <a href={`#/bank/${c.id}`}>
                <span className={`mark ${done ? "k-passed" : answered(c, x) ? "k-read" : "k-new"}`}>{c.id.slice(1)}</span>
                <span className="mods-t">
                  <b>{c.title}</b>
                  <small>
                    {c.sum}. {topics(c)}
                  </small>
                </span>
                <span className="mods-m">{status(c, x)}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Ask({ c, q, s }) {
  const cur = s.bank[c.id]?.picks?.[q.id];
  const order = useMemo(() => optionOrder(q), [q]);
  const pick = (k) => {
    if (cur) return;
    const ok = k === q.ok;
    record([{ id: q.id, m: q.m, ok }]);
    set((x) => {
      const o = x.bank[c.id] || {};
      return { bank: { ...x.bank, [c.id]: { ...o, ts: Date.now(), picks: { ...o.picks, [q.id]: { p: k, ok } } } } };
    });
  };
  return (
    <section className="ask">
      <T as="p" className="q" s={q.q} />
      <Options q={q} order={order} picked={cur?.p} reveal={!!cur} onPick={pick} />
      {cur && (
        <>
          <p className={cur.ok ? "verdict ok" : "verdict no"} role="status">
            {cur.ok ? "Верно" : "Неверно. Вопрос добавлен в журнал ошибок."}
          </p>
          <Explain q={q} picked={cur.p} inCase />
          {!cur.ok && s.err[q.id] && <Tags id={q.id} s={s} />}
        </>
      )}
    </section>
  );
}

export function Case({ id, at }) {
  const s = useStore();
  const c = CASE[id];
  const x = s.bank[id];
  const last = c.steps.length - 1;
  const n = answered(c, x);
  const i = Math.min(last, Math.max(0, at === undefined ? (n === c.qs.length ? 0 : x?.step || 0) : +at || 0));
  const st = c.steps[i];
  const top = useRef(null);
  const next = BANK[BANK.indexOf(c) + 1];
  const go = (k) => (location.hash = `#/bank/${id}/${k}`);

  useEffect(() => {
    set((y) => ({ bank: { ...y.bank, [id]: { ...y.bank[id], step: i } } }));
    top.current?.focus({ preventScroll: true });
  }, [id, i]);
  useKeys((ev) => {
    if (ev.key === "ArrowRight" && i < last) go(i + 1);
    if (ev.key === "ArrowLeft" && i > 0) go(i - 1);
  });
  const did = (k) => {
    const qs = c.steps[k].items.filter((y) => y.q);
    return qs.length ? qs.every((y) => x?.picks?.[y.q.id]) : n === c.qs.length;
  };
  const again = () => {
    set((y) => ({ bank: { ...y.bank, [id]: { step: 0 } } }));
    go(0);
  };

  return (
    <div className="page stepper">
      <header className="step-head">
        <div className="step-top">
          <a className="back" href="#/bank">
            <Chevron left /> Разборы
          </a>
          <span className="muted right">{c.title}</span>
        </div>
        <nav className="step-bar" aria-label="Шаги разбора">
          {c.steps.map((y, k) => (
            <a key={k} href={`#/bank/${id}/${k}`} className={k === i ? "cur" : did(k) ? "did" : ""} aria-current={k === i ? "step" : undefined} aria-label={`Шаг ${k + 1}: ${y.title}`} title={y.title} />
          ))}
        </nav>
        <h1 ref={top} tabIndex={-1}>
          <T s={st.title} />
        </h1>
      </header>

      <article key={i} className="card">
        {i === 0 && <p className="simple">{c.why}</p>}
        {st.items.map((y, k) => (y.q ? <Ask key={y.q.id} c={c} q={y.q} s={s} /> : y.blocks.map((b, j) => <Block key={`${k}.${j}`} b={b} />)))}
        {i === last && (
          <section className="sum">
            <h2>{n === c.qs.length ? `Верно ${score(c, x)} из ${n}` : `Решено ${n} из ${c.qs.length} ${plural(c.qs.length, "вопроса", "вопросов", "вопросов")}`}</h2>
            <p>
              Уроки, на которых держится разбор:{" "}
              {[...new Set(c.qs.map((q) => q.m))].map((m, k) => (
                <span key={m}>
                  {k > 0 && ", "}
                  <a href={`#/m/${m}`}>{MODULES[m].ru}</a>
                </span>
              ))}
              .
            </p>
            {n > 0 && (
              <button className="btn" onClick={again}>
                Решить заново
              </button>
            )}
          </section>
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
          {i + 1} из {c.steps.length}
        </span>
        {i < last ? (
          <button className="btn main" onClick={() => go(i + 1)}>
            Дальше
          </button>
        ) : (
          <a className="btn main" href={next ? `#/bank/${next.id}` : "#/bank"}>
            {next ? "Следующий разбор" : "Все разборы"}
          </a>
        )}
      </nav>
    </div>
  );
}
