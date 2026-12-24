import { useMemo } from "react";
import { MODULES, TOPICS, ORDER, COUNTS, weight, topicOf } from "../lib/content.js";
import { useStore, dayKey, addDays, daysBetween, dueErrors, accuracy, moduleState, PASS } from "../lib/store.js";
import { buildPlan, currentWeek } from "../lib/plan.js";
import { startErrorReview, startTraining } from "../lib/session.js";
import { stepsOf } from "../lib/steps.js";
import { dueCards } from "../lib/cards.js";
import { usePush, support, nextLesson } from "../lib/push.js";
import { Seg, Keypad, PadLegend, Bar, pct, plural, ruDate } from "../ui/bits.jsx";

const GOAL = 10; // вопросов в день в тренировке

export default function Home() {
  const s = useStore();
  const today = dayKey();
  const plan = useMemo(() => buildPlan(s.settings), [s.settings.start, s.settings.exam]);
  const cw = currentWeek(plan);
  const week = plan[Math.max(0, cw)];
  const left = daysBetween(today, s.settings.exam);
  const passed = ORDER.filter((id) => s.lessons[id]?.passed).length;

  // урок: сначала начатый, потом первый несданный по порядку
  const started = ORDER.filter((id) => s.lessons[id]?.step && !s.lessons[id].passed).at(-1);
  const next = nextLesson(s);
  const push = usePush();
  const lesson = next && s.lessons[next];
  const lessonToday = ORDER.filter((id) => s.lessons[id]?.passed && dayKey(new Date(s.lessons[id].passed)) === today).at(-1);

  const errs = dueErrors(s).length;
  const cards = dueCards(s).length;
  const cardsToday = Object.keys(s.cardLog).includes(today);
  const byDay = useMemo(() => {
    const m = {};
    for (const [ts] of s.hist) {
      const k = dayKey(new Date(ts));
      m[k] = (m[k] || 0) + 1;
    }
    return m;
  }, [s.hist]);
  const doneN = byDay[today] || 0;
  const read = TOPICS.filter((t) => t.ids.some((id) => s.lessons[id]?.read)).map((t) => t.code);

  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const max = Math.max(GOAL, ...days.map((d) => byDay[d] || 0));
  let streak = 0;
  for (let d = byDay[today] ? today : addDays(today, -1); byDay[d]; d = addDays(d, -1)) streak++;

  const acc = TOPICS.map((t) => ({ t, ...accuracy(s, t.code) }));
  const known = acc.filter((a) => a.n >= 10);
  const W = known.reduce((a, x) => a + weight(x.t), 0);
  const ready = W ? known.reduce((a, x) => a + weight(x.t) * x.p, 0) / W : null;

  const reviewDone = errs + cards === 0 && (cardsToday || Object.keys(s.err).length > 0 || Object.keys(s.cards).length > 0);
  const noReview = errs + cards === 0 && !reviewDone;
  const late = plan.slice(0, Math.max(0, cw)).flatMap((w) => w.ids).filter((id) => !s.lessons[id]?.passed).length;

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
            <dt>Точность</dt>
            <dd>{ready === null ? "нет данных" : pct(ready)}</dd>
          </div>
          <div>
            <dt>Дней подряд</dt>
            <dd>{streak}</dd>
          </div>
        </dl>
      </section>

      <div className="cols wide-left">
        <section>
          <h2>Сегодня</h2>
          <ol className="day">
            <li className={reviewDone ? "done" : ""}>
              <div>
                <h3>Повторить</h3>
                <p>
                  {errs + cards > 0
                    ? [errs && `${errs} ${plural(errs, "ошибка", "ошибки", "ошибок")}`, cards && `${cards} ${plural(cards, "карточка", "карточки", "карточек")}`].filter(Boolean).join(", ")
                    : noReview
                      ? "Появится после первого урока"
                      : "На сегодня всё повторено"}
                </p>
              </div>
              {errs > 0 ? (
                <button className="btn" onClick={startErrorReview}>
                  Разобрать ошибки
                </button>
              ) : (
                cards > 0 && (
                  <a className="btn" href="#/cards">
                    Открыть карточки
                  </a>
                )
              )}
            </li>
            <li className={lessonToday ? "done" : ""}>
              <div>
                <h3>{lessonToday && !started ? "Урок сдан" : lesson?.step ? "Продолжить урок" : "Новый урок"}</h3>
                {next ? (
                  <p>
                    <b>{MODULES[next].ru}</b>
                    <br />
                    <span className="muted">
                      {topicOf(next).ru}, {lesson?.step ? `шаг ${lesson.step + 1} из ${stepsOf(next).length}` : `около ${MODULES[next].min} минут`}
                    </span>
                  </p>
                ) : (
                  <p>Все 102 урока сданы</p>
                )}
              </div>
              {next && (
                <a className="btn main" href={`#/m/${next}`}>
                  {lesson?.step ? "Продолжить" : lessonToday ? "Ещё один урок" : "Начать урок"}
                </a>
              )}
            </li>
            <li className={doneN >= GOAL ? "done" : ""}>
              <div>
                <h3>Решить {GOAL} вопросов</h3>
                <p>{doneN ? `Сегодня уже ${doneN}` : read.length ? "Из тем, которые уже прочитал" : "Откроется после первого урока"}</p>
              </div>
              {read.length > 0 && (
                <button className="btn" onClick={() => startTraining({ codes: read, n: GOAL, timed: false, filter: "all" })}>
                  Решать
                </button>
              )}
            </li>
          </ol>
        </section>

        <section>
          <h2>Две недели</h2>
          <div className="act" role="img" aria-label={`Ответов по дням за две недели: ${days.map((d) => byDay[d] || 0).join(", ")}`}>
            {days.map((d) => (
              <span key={d} className={`${d === today ? "now" : ""} ${byDay[d] ? "" : "zero"}`} title={`${ruDate(d + "T12:00")}: ${byDay[d] || 0}`}>
                <i style={{ height: `${(100 * (byDay[d] || 0)) / max}%` }} />
                <small>{d.slice(8).replace(/^0/, "")}</small>
              </span>
            ))}
          </div>
          <p className="muted">
            Ответов на вопросы в день. {cw < 0 ? `По плану старт ${ruDate(plan[0].from + "T12:00")}, но начать можно сегодня.` : `Неделя ${week.n} из ${plan.length}: ${week.title.toLowerCase()}.`}
            {late > 0 && ` Отстаёшь от плана на ${late} ${plural(late, "урок", "урока", "уроков")}.`} <a href="#/plan">Весь план</a>
          </p>
          {(push || support() !== "no") && (
            <p className="muted">
              {push ? `Напомню в ${push.hour}:00, если за день не позанимаешься. ` : "Телефон может напомнить, если за день не занимался. "}
              <a href="#/settings">{push ? "Изменить" : "Включить"}</a>
            </p>
          )}
          {week.items && cw >= 0 && (
            <ul className="todo">
              {week.items.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <h2>Карта курса</h2>
        <PadLegend />
        <Keypad />
      </section>

      {known.length > 0 && (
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
              {acc.filter((a) => a.n > 0).map(({ t, n, p }) => (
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
      )}
    </div>
  );
}
