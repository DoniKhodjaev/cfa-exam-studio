import { useMemo, useState } from "react";
import { MODULES, TOPIC, topicOf } from "../lib/content.js";
import { useStore, dueErrors, TAGS } from "../lib/store.js";
import { startErrorReview, startTraining } from "../lib/session.js";
import { dueCards, card, grade, CARD_COUNT } from "../lib/cards.js";
import { T, Tex } from "../lib/inline.jsx";
import { Head, plural, useKeys } from "../ui/bits.jsx";

export function Review() {
  const s = useStore();
  const due = dueErrors(s).length;
  const all = Object.values(s.err);
  const cards = dueCards(s).length;
  const learned = Object.keys(s.cards).length;
  const tags = TAGS.map(([t, name]) => [name, all.filter((e) => e.tag === t).length]).filter(([, n]) => n);
  const byTopic = Object.values(TOPIC).map((t) => [t, all.filter((e) => e.m.startsWith(t.code)).length]).filter(([, n]) => n);
  return (
    <div className="page">
      <Head title="Повторение" sub="Ошибки и карточки возвращаются сами, с растущими паузами. 10–20 минут в день." />
      <div className="cols">
        <section className="card">
          <h2>Журнал ошибок</h2>
          <p>
            Неверный ответ из любого теста попадает сюда и возвращается на следующий день, потом через 3, 7 и 21 день. После четырёх верных повторений подряд вопрос уходит. Расчётные задачи приходят с новыми числами.
          </p>
          <p className="big-n">
            <b>{due}</b> на сегодня, всего в журнале {all.length}
          </p>
          <div className="btns">
            <button className="btn main" disabled={!due} onClick={startErrorReview}>
              Разобрать ошибки
            </button>
            {all.length > 0 && (
              <button className="btn" onClick={() => startTraining({ codes: Object.keys(TOPIC), n: 30, timed: false, filter: "wrong" })}>
                Решить любые 30
              </button>
            )}
          </div>
          {tags.length > 0 && (
            <>
              <h3>Почему ошибаюсь</h3>
              <Counts rows={tags} />
            </>
          )}
          {byTopic.length > 0 && (
            <>
              <h3>Где ошибаюсь</h3>
              <Counts rows={byTopic.map(([t, n]) => [t.ru, n, `#/learn/${t.code}`])} />
            </>
          )}
        </section>
        <section className="card">
          <h2>Карточки</h2>
          <p>
            Формулы и термины из прочитанных уроков, до {s.settings.newCards} новых в день. Всего в курсе {CARD_COUNT}.
          </p>
          <p className="big-n">
            <b>{cards}</b> на сегодня, изучено {learned}
          </p>
          {cards > 0 ? (
            <a className="btn main" href="#/cards">
              Повторить карточки
            </a>
          ) : (
            <p className="muted">{learned ? "На сегодня всё." : "Карточки появятся, когда отметишь урок прочитанным или сдашь его тест."}</p>
          )}
        </section>
      </div>
    </div>
  );
}

function Counts({ rows }) {
  const max = Math.max(...rows.map((r) => r[1]));
  return (
    <ul className="counts">
      {rows.map(([l, n, href]) => (
        <li key={l}>
          {href ? <a href={href}>{l}</a> : <span>{l}</span>}
          <span className="bar">
            <i style={{ width: `${(100 * n) / max}%` }} />
          </span>
          <span className="num">{n}</span>
        </li>
      ))}
    </ul>
  );
}

export function Cards() {
  const s = useStore();
  const [queue, setQueue] = useState(() => dueCards(s));
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(0);
  const total = useMemo(() => queue.length, []);
  const id = queue[0];
  const c = id && card(id);
  const rate = (g) => {
    if (!open) return;
    grade(id, g);
    setQueue((q) => (g === 0 ? [...q.slice(1), id] : q.slice(1)));
    if (g > 0) setDone(done + 1);
    setOpen(false);
  };
  useKeys((ev) => {
    if (!c) return;
    if (!open && (ev.key === " " || ev.key === "Enter") && ev.target.tagName !== "BUTTON") {
      ev.preventDefault();
      setOpen(true);
    } else if (open && "123".includes(ev.key)) rate(+ev.key - 1);
  });
  if (!c)
    return (
      <div className="page narrow">
        <Head title={total ? "На сегодня всё" : "Карточек на сегодня нет"} sub={total ? `Повторено ${done} ${plural(done, "карточка", "карточки", "карточек")}.` : "Новые появятся после следующего прочитанного урока."} />
        <a className="btn main" href="#/">
          На главную
        </a>
      </div>
    );
  return (
    <div className="page narrow">
      <Head back={{ href: "#/review", label: "Повторение" }} title="Карточки">
        <span className="tnum muted">осталось {queue.length}</span>
      </Head>
      <div className="card flash">
        <p className="muted">
          {topicOf(c.m).ru}: {MODULES[c.m].ru}
        </p>
        <p className="card-front">{c.front}</p>
        {open ? (
          c.kind === "f" ? (
            <div className="card-back">
              <div className="math">
                <Tex t={c.back.tex} display />
              </div>
              {c.back.note && <T as="p" s={c.back.note} />}
            </div>
          ) : (
            <T as="p" className="card-back" s={c.back.ru} />
          )
        ) : (
          <p className="muted">{c.kind === "f" ? "Напиши формулу на бумаге, потом проверь." : "Скажи определение вслух, потом проверь."}</p>
        )}
      </div>
      {open ? (
        <div className="btns three">
          <button className="btn" onClick={() => rate(0)}>
            Не помню
          </button>
          <button className="btn" onClick={() => rate(1)}>
            С трудом
          </button>
          <button className="btn main" onClick={() => rate(2)}>
            Помню
          </button>
        </div>
      ) : (
        <button className="btn main" onClick={() => setOpen(true)}>
          Показать ответ
        </button>
      )}
    </div>
  );
}
