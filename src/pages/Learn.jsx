import { useEffect, useMemo } from "react";
import { MODULES, TOPICS, TOPIC, ORDER, topicOf, testQs, gensOf, videoLinks, COUNTS } from "../lib/content.js";
import { useStore, set, get, moduleState, accuracy } from "../lib/store.js";
import { startModuleTest, startTopicTest } from "../lib/session.js";
import { T, Tex } from "../lib/inline.jsx";
import { Head, Keypad, PadLegend, pct, Chevron, plural } from "../ui/bits.jsx";

export function Learn() {
  const min = ORDER.reduce((a, id) => a + MODULES[id].min, 0);
  return (
    <div className="page">
      <Head title="Уроки" sub={`${COUNTS.modules} модуля программы 2027 года, около ${Math.round(min / 60)} часов чтения. Порядок рассчитан на старт с нуля: каждая тема опирается на предыдущие.`} />
      <PadLegend />
      <Keypad />
    </div>
  );
}

export function Topic({ code }) {
  const s = useStore();
  const t = TOPIC[code];
  const a = accuracy(s, code);
  const tt = s.topicTests[code];
  const passed = t.ids.filter((id) => s.lessons[id]?.passed).length;
  return (
    <div className="page">
      <Head back={{ href: "#/learn", label: "Все темы" }} title={t.ru} sub={`${t.en}. Вес на экзамене ${t.w[0]}–${t.w[1]}%, сессия ${t.s}.`} />
      <ul className="mods big">
        {t.ids.map((id) => {
          const m = MODULES[id];
          const l = s.lessons[id];
          return (
            <li key={id}>
              <a href={`#/m/${id}`}>
                <span className={`key k-${moduleState(s, id)}`}>{id.slice(2)}</span>
                <span className="mods-t">
                  <b>{m.ru}</b>
                  <small>{m.en}</small>
                </span>
                <span className="mods-m">{l?.best ? `тест ${pct(l.best)}` : `${m.min} мин`}</span>
              </a>
            </li>
          );
        })}
      </ul>
      <section className="callout">
        <h2>Тест по теме</h2>
        <p>
          {Math.min(30, Math.max(20, t.n * 2))} вопросов из всех модулей, 90 секунд на вопрос. Ответы и разбор — в конце.
          {passed < t.n && ` Сейчас сдано ${passed} из ${t.n} уроков, лучше сначала закончить их.`}
          {tt && ` Лучший результат: ${pct(tt.best)}.`}
          {a.n > 0 && ` Точность в теме: ${pct(a.p)}.`}
        </p>
        <button className="btn main" onClick={() => startTopicTest(code)}>
          Начать тест темы
        </button>
      </section>
    </div>
  );
}

function Block({ b, i }) {
  if (b.t === "h") return <h2 id={`s${i}`}>{<T s={b.s} />}</h2>;
  if (b.t === "p") return <T as="p" s={b.s} />;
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
  if (b.t === "table")
    return (
      <div className="scroll">
        <table className="tbl">
          <thead>
            <tr>
              {b.rows[0].map((c, k) => (
                <T key={k} as="th" s={c} />
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.slice(1).map((r, k) => (
              <tr key={k}>
                {r.map((c, j) => (
                  <T key={j} as="td" s={c} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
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
  return null;
}

export function Lesson({ id }) {
  const s = useStore();
  const m = MODULES[id];
  const t = topicOf(id);
  const l = s.lessons[id];
  const k = ORDER.indexOf(id);
  const next = ORDER[k + 1];
  const prev = ORDER[k - 1];
  const heads = useMemo(() => m.blocks.map((b, i) => ({ ...b, i })).filter((b) => b.t === "h"), [m]);

  useEffect(() => {
    if (!get().lessons[id]) set((x) => ({ lessons: { ...x.lessons, [id]: { open: Date.now() } } }));
  }, [id]);
  const markRead = () => set((x) => ({ lessons: { ...x.lessons, [id]: { ...x.lessons[id], read: Date.now() } } }));
  const jump = (h) => document.getElementById(h)?.scrollIntoView({ block: "start" });
  const nq = testQs(id).length + Math.min(2, gensOf(id).length);

  return (
    <div className="page lesson">
      <Head back={{ href: `#/learn/${t.code}`, label: t.ru }} title={m.ru} sub={`Модуль ${id.slice(2)} из ${t.n}. ${m.en}. Около ${m.min} минут.`} />
      <div className="lesson-grid">
        <article>
          <T as="p" className="why" s={m.why} />
          {m.blocks.map((b, i) => (
            <Block key={i} b={b} i={i} />
          ))}

          {m.formulas.length > 0 && (
            <>
              <h2 id="formulas">Формулы модуля</h2>
              <dl className="formulas">
                {m.formulas.map((f) => (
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
            </>
          )}

          <h2 id="terms">Термины</h2>
          <dl className="terms">
            {m.terms.map((x) => (
              <div key={x.en}>
                <dt>{x.en}</dt>
                <dd>{x.ru}</dd>
              </div>
            ))}
          </dl>

          <h2 id="video">Послушать на английском</h2>
          <ul>
            {videoLinks(id).map((v) => (
              <li key={v.url}>
                <a href={v.url} target="_blank" rel="noreferrer">
                  {v.label}
                </a>
              </li>
            ))}
          </ul>

          <section className="callout" id="test">
            <h2>Тест урока</h2>
            <p>
              {nq} {plural(nq, "вопрос", "вопроса", "вопросов")} на английском, как на экзамене. Разбор сразу после ответа. Урок засчитан от 70%.
              {l?.best ? ` Лучший результат: ${pct(l.best)}.` : ""}
            </p>
            <div className="btns">
              <button className="btn main" onClick={() => startModuleTest(id)}>
                {l?.tries ? "Пройти тест ещё раз" : "Пройти тест"}
              </button>
              {!l?.read && (
                <button className="btn" onClick={markRead}>
                  Отметить прочитанным
                </button>
              )}
            </div>
          </section>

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
          {m.formulas.length > 0 && (
            <button type="button" onClick={() => jump("formulas")}>
              Формулы модуля
            </button>
          )}
          <button type="button" onClick={() => jump("terms")}>
            Термины
          </button>
          <button type="button" onClick={() => jump("test")}>
            Тест урока
          </button>
        </aside>
      </div>
    </div>
  );
}
