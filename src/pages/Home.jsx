import { useMemo } from "react";
import { MODULES, TOPICS, ORDER, COUNTS, weight } from "../lib/content.js";
import { useStore, dayKey, daysBetween, dueErrors, accuracy, moduleState, PASS } from "../lib/store.js";
import { buildPlan, currentWeek } from "../lib/plan.js";
import { startErrorReview } from "../lib/session.js";
import { dueCards } from "../lib/cards.js";
import { Seg, Keypad, PadLegend, Bar, pct, plural, ruDate } from "../ui/bits.jsx";

export default function Home() {
  const s = useStore();
  const today = dayKey();
  const plan = useMemo(() => buildPlan(s.settings), [s.settings.start, s.settings.exam]);
  const cw = currentWeek(plan);
  const week = plan[Math.max(0, cw)];
  const left = daysBetween(today, s.settings.exam);
  const passed = ORDER.filter((id) => s.lessons[id]?.passed).length;
  const late = plan.slice(0, Math.max(0, cw)).flatMap((w) => w.ids).filter((id) => !s.lessons[id]?.passed);
  const list = [...late, ...week.ids.filter((id) => !s.lessons[id]?.passed)];
  const shown = list.length ? list.slice(0, 5) : ORDER.filter((id) => !s.lessons[id]?.passed).slice(0, 3);
  const errs = dueErrors(s).length;
  const cards = dueCards(s).length;

  // прогноз: точность по темам с весами экзамена
  const acc = TOPICS.map((t) => ({ t, ...accuracy(s, t.code) }));
  const known = acc.filter((a) => a.n >= 10);
  const W = known.reduce((a, x) => a + weight(x.t), 0);
  const ready = W ? known.reduce((a, x) => a + weight(x.t) * x.p, 0) / W : null;
  const todayN = s.hist.filter((h) => dayKey(new Date(h[0])) === today).length;

  return (
    <div className="page">
      <section className="lcd" aria-label="Состояние подготовки">
        <div className="lcd-main">
          <Seg value={Math.max(0, left)} pad={3} size={104} label={`${left} ${plural(left, "день", "дня", "дней")} до экзамена`} />
          <p>
            {plural(left, "день", "дня", "дней")} до экзамена
            <br />
            {ruDate(s.settings.exam + "T12:00", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <dl>
          <div>
            <dt>Модулей сдано</dt>
            <dd>
              {passed} из {COUNTS.modules}
            </dd>
          </div>
          <div>
            <dt>Средняя точность</dt>
            <dd>{ready === null ? "нужно 10 ответов" : pct(ready)}</dd>
          </div>
          <div>
            <dt>Сегодня решено</dt>
            <dd>{todayN}</dd>
          </div>
        </dl>
      </section>

      <div className="cols">
        <section>
          <h2>{cw < 0 ? "С чего начать" : `Неделя ${week.n}: ${week.title}`}</h2>
          {cw < 0 && <p className="muted">По плану старт {ruDate(plan[0].from + "T12:00")}. Можно начать раньше: порядок уроков тот же.</p>}
          {week.items && (
            <ul className="todo">
              {week.items.map((x) => (
                <li key={x}>{x}</li>
              ))}
              {week.mock && (
                <li>
                  <a href="#/practice">Открыть пробные экзамены</a>
                </li>
              )}
            </ul>
          )}
          <ul className="mods">
            {shown.map((id) => (
              <li key={id}>
                <a href={`#/m/${id}`}>
                  <span className={`key k-${moduleState(s, id)}`}>{id}</span>
                  <span className="mods-t">
                    <b>{MODULES[id].ru}</b>
                    <small>{MODULES[id].en}</small>
                  </span>
                  <span className="mods-m">{late.includes(id) ? "отстаёт от плана" : `${MODULES[id].min} мин`}</span>
                </a>
              </li>
            ))}
          </ul>
          {list.length > 5 && (
            <p>
              <a href="#/plan">Ещё {list.length - 5} в плане</a>
            </p>
          )}
        </section>

        <section>
          <h2>Повторить сегодня</h2>
          <div className="rev">
            <div>
              <b>{errs}</b>
              <span>{plural(errs, "ошибка", "ошибки", "ошибок")}</span>
              {errs > 0 ? (
                <button className="btn main" onClick={startErrorReview}>
                  Разобрать ошибки
                </button>
              ) : (
                <small>Неверные ответы вернутся сюда на следующий день.</small>
              )}
            </div>
            <div>
              <b>{cards}</b>
              <span>{plural(cards, "карточка", "карточки", "карточек")}</span>
              {cards > 0 ? (
                <a className="btn" href="#/cards">
                  Повторить карточки
                </a>
              ) : (
                <small>Формулы и термины появятся после первого прочитанного урока.</small>
              )}
            </div>
          </div>
        </section>
      </div>

      <section>
        <h2>Карта курса</h2>
        <PadLegend />
        <Keypad />
      </section>

      <section>
        <h2>Готовность по темам</h2>
        <p className="muted">Точность по последним 60 ответам в теме. Черта на шкале — 70%: такой запас стоит набрать до экзамена. Проходной балл CFA Institute не публикует.</p>
        <table className="tbl ready">
          <thead>
            <tr>
              <th>Тема</th>
              <th>Вес</th>
              <th>Точность</th>
              <th className="num">Ответов</th>
            </tr>
          </thead>
          <tbody>
            {acc.map(({ t, n, p }) => (
              <tr key={t.code}>
                <td>
                  <a href={`#/learn/${t.code}`}>{t.ru}</a>
                </td>
                <td className="nowrap">
                  {t.w[0]}–{t.w[1]}%
                </td>
                <td>
                  <span className="bar-cell">
                    <Bar value={p || 0} mark={PASS} label={p === null ? "нет ответов" : pct(p)} />
                    <span>{p === null ? "–" : pct(p)}</span>
                  </span>
                </td>
                <td className="num">{n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
