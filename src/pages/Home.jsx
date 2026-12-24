import { useMemo } from "react";
import { BookOpen, Calculator, Check, RotateCcw, Target } from "lucide-react";
import { MODULES, TOPICS, ORDER, COUNTS, weight, topicOf } from "../lib/content.js";
import { VIDEOS } from "../lib/videos.js";
import { useStore, dayKey, addDays, daysBetween, dueErrors, accuracy, moduleState, PASS } from "../lib/store.js";
import { buildPlan, currentWeek } from "../lib/plan.js";
import { startErrorReview, startNumeric, startTraining } from "../lib/session.js";
import { stepsOf } from "../lib/steps.js";
import { dueCards } from "../lib/cards.js";
import { usePush, support, nextLesson } from "../lib/push.js";
import { Player, Cover } from "../ui/Player.jsx";
import { Bar, Head, Ring, State, STATE_TXT, TopicIcon, pct, plural, ruDate, dec } from "../ui/bits.jsx";

const GOAL = 10; // вопросов в день
const NUMS = 3; // задач с ответом числом

export const lessonShare = (s, id) => {
  const l = s.lessons[id];
  if (!l) return 0;
  if (l.passed) return 1;
  return Math.min(0.95, l.read ? 0.9 : (l.max || 0) / (stepsOf(id).length - 1));
};

export default function Home() {
  const s = useStore();
  const today = dayKey();
  const plan = useMemo(() => buildPlan(s.settings), [s.settings.start, s.settings.exam]);
  const cw = currentWeek(plan);
  const week = plan[Math.max(0, cw)];
  const left = daysBetween(today, s.settings.exam);
  const passed = ORDER.filter((id) => s.lessons[id]?.passed).length;

  const started = ORDER.filter((id) => s.lessons[id]?.step && !s.lessons[id].passed).at(-1);
  const next = nextLesson(s);
  const push = usePush();
  const lesson = next && s.lessons[next];
  const lessonToday = ORDER.some((id) => s.lessons[id]?.passed && dayKey(new Date(s.lessons[id].passed)) === today);

  const errs = dueErrors(s).length;
  const cards = dueCards(s).length;
  const cardsToday = Object.keys(s.cardLog).includes(today);
  const { byDay, nums } = useMemo(() => {
    const m = {};
    let k = 0;
    for (const [ts, , , num] of s.hist) {
      const d = dayKey(new Date(ts));
      m[d] = (m[d] || 0) + 1;
      if (num && d === today) k++;
    }
    return { byDay: m, nums: k };
  }, [s.hist, today]);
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
  const late = plan.slice(0, Math.max(0, cw)).flatMap((w) => w.ids).filter((id) => !s.lessons[id]?.passed).length;

  const seenVideos = Object.values(s.videos);
  const hours = seenVideos.reduce((a, v) => a + (v.done ? v.d || v.t : v.t), 0) / 3600;
  const topic = next ? topicOf(next) : TOPICS[0];
  const k = next ? topic.ids.indexOf(next) : 0;
  const path = topic.ids.slice(Math.max(0, Math.min(k - 2, topic.n - 6)), Math.max(0, Math.min(k - 2, topic.n - 6)) + 6);

  // недавние уроки, а пока их мало — ближайшие по программе
  const last = (id) => Math.max(s.lessons[id].ts || 0, s.lessons[id].open || 0, s.lessons[id].read || 0, s.lessons[id].passed || 0);
  const recent = Object.keys(s.lessons).filter((id) => MODULES[id] && id !== next).sort((a, b) => last(b) - last(a)).slice(0, 4);
  const ahead = ORDER.slice(ORDER.indexOf(next) + 1).filter((id) => !s.lessons[id]).slice(0, 4 - recent.length);

  const task = (done, I, title, text, action) => (
    <li className={done ? "done" : ""}>
      <span className="day-i">{done ? <Check size={18} strokeWidth={3} aria-label="Сделано" /> : <I size={18} aria-hidden="true" />}</span>
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
      {action}
    </li>
  );

  return (
    <div className="page dash">
      <div className="dash-main">
        <Head title="Сегодня" sub={`${left > 0 ? `${left} ${plural(left, "день", "дня", "дней")} до экзамена` : "День экзамена"}, ${ruDate(s.settings.exam + "T12:00", { day: "numeric", month: "long", year: "numeric" })}`} />

        {next ? (
          <section className="card hero">
            <Player key={next} m={next} v={VIDEOS[next][0]} />
            <div className="hero-b">
              <div>
                <p className="muted">
                  {topicOf(next).ru}, модуль {next.slice(2)}
                </p>
                <h2>{MODULES[next].ru}</h2>
                <p className="muted">
                  {lesson?.step ? `Шаг ${lesson.step + 1} из ${stepsOf(next).length}` : `${stepsOf(next).length} ${plural(stepsOf(next).length, "шаг", "шага", "шагов")}, около ${MODULES[next].min} минут`}
                </p>
              </div>
              <a className="btn main" href={`#/m/${next}`}>
                {lesson?.step ? "Продолжить урок" : "Начать урок"}
              </a>
            </div>
          </section>
        ) : (
          <section className="card hero-b">
            <h2>Все {COUNTS.modules} урока сданы</h2>
            <a className="btn main" href="#/practice">
              К пробным экзаменам
            </a>
          </section>
        )}

        <section className="card">
          <div className="card-h">
            <h2>План на сегодня</h2>
            <a href="#/plan">Весь план</a>
          </div>
          <ol className="day">
            {task(
              reviewDone,
              RotateCcw,
              "Повторить",
              errs + cards > 0
                ? [errs && `${errs} ${plural(errs, "ошибка", "ошибки", "ошибок")}`, cards && `${cards} ${plural(cards, "карточка", "карточки", "карточек")}`].filter(Boolean).join(", ")
                : reviewDone
                  ? "На сегодня всё повторено"
                  : "Появится после первого урока",
              errs > 0 ? (
                <button className="btn" onClick={startErrorReview}>
                  Разобрать ошибки
                </button>
              ) : (
                cards > 0 && (
                  <a className="btn" href="#/cards">
                    Открыть карточки
                  </a>
                )
              )
            )}
            {next &&
              task(
                lessonToday,
                BookOpen,
                lessonToday ? "Урок сдан" : "Сдать один урок",
                MODULES[next].ru,
                <a className="btn" href={`#/m/${next}`}>
                  {started ? "Продолжить" : lessonToday ? "Ещё один" : "Начать"}
                </a>
              )}
            {task(
              doneN >= GOAL,
              Target,
              `Решить ${GOAL} вопросов`,
              doneN ? `Сегодня уже ${doneN}` : read.length ? "Из тем, которые уже прочитал" : "Начни с первой темы, это поможет запомнить урок",
              <button className="btn" onClick={() => startTraining({ codes: read.length ? read : [topic.code], n: GOAL, timed: false, filter: "all" })}>
                Решать
              </button>
            )}
            {task(
              nums >= NUMS,
              Calculator,
              `Посчитать ${NUMS} задачи без вариантов`,
              nums ? `Сегодня уже ${nums}` : "Ответ вводишь числом: так тренируется калькулятор",
              <button className="btn" onClick={() => startNumeric({ codes: read.length ? read : [topic.code], n: NUMS })}>
                Считать
              </button>
            )}
          </ol>
        </section>

        <section>
          <div className="card-h">
            <h2>Темы экзамена</h2>
            <a href="#/learn">Карта курса</a>
          </div>
          <ul className="topics">
            {TOPICS.map((t) => (
              <li key={t.code}>
                <a href={`#/learn/${t.code}`}>
                  <TopicIcon code={t.code} />
                  <b>{t.ru}</b>
                  <small>
                    {t.ids.filter((id) => s.lessons[id]?.passed).length} из {t.n}
                  </small>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <div className="card-h">
            <h2>{recent.length ? "Недавние уроки" : "Дальше по программе"}</h2>
            <a href={`#/learn/${topic.code}`}>Вся тема</a>
          </div>
          <LessonRows ids={[...recent, ...ahead]} s={s} />
        </section>

        {known.length > 0 && <Ready acc={acc} />}
      </div>

      <aside className="dash-side">
        <section className="card">
          <h2>Путь по курсу</h2>
          <div className="path-top">
            <Ring value={passed / COUNTS.modules}>{pct(passed / COUNTS.modules)}</Ring>
            <p>
              <b>
                {passed} из {COUNTS.modules}
              </b>
              <br />
              модулей сдано
            </p>
          </div>
          {cw >= 0 ? (
            <p className="muted">
              Неделя {week.n} из {plan.length}.{late > 0 ? ` Отстаёшь от плана на ${late} ${plural(late, "урок", "урока", "уроков")}.` : " Идёшь по плану."}
            </p>
          ) : (
            <p className="muted">По плану старт {ruDate(plan[0].from + "T12:00")}, но начать можно сегодня.</p>
          )}
          <h3>{topic.ru}</h3>
          <ul className="path">
            {path.map((id) => {
              const st = moduleState(s, id);
              return (
                <li key={id} className={id === next ? "cur" : ""}>
                  <a href={`#/m/${id}`}>
                    <State st={st} n={id.slice(2)} />
                    <span>
                      <b>{MODULES[id].ru}</b>
                      <small>{id === next && st === "new" ? "следующий" : STATE_TXT[st]}</small>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card">
          <h2>Статистика</h2>
          <dl className="stats">
            <div>
              <dt>Дней подряд</dt>
              <dd>{streak}</dd>
            </div>
            <div>
              <dt>Точность</dt>
              <dd>{ready === null ? "–" : pct(ready)}</dd>
            </div>
            <div>
              <dt>Ответов</dt>
              <dd>{s.hist.length}</dd>
            </div>
            <div>
              <dt>Видео, часов</dt>
              <dd>{dec(hours)}</dd>
            </div>
          </dl>
          <div className="act" role="img" aria-label={`Ответов по дням за две недели: ${days.map((d) => byDay[d] || 0).join(", ")}`}>
            {days.map((d) => (
              <span key={d} className={`${d === today ? "now" : ""} ${byDay[d] ? "" : "zero"}`} title={`${ruDate(d + "T12:00")}: ${byDay[d] || 0}`}>
                <i style={{ height: `${(100 * (byDay[d] || 0)) / max}%` }} />
                <small>{d.slice(8).replace(/^0/, "")}</small>
              </span>
            ))}
          </div>
          <p className="muted">Ответов в день за две недели</p>
        </section>

        {(push || support() !== "no") && (
          <section className="card">
            <h2>Напоминание</h2>
            <p className="muted">{push ? `Напомню в ${push.hour}:00, если за день не позанимаешься.` : "Телефон может напомнить, если за день не занимался."}</p>
            <a className="btn" href="#/settings">
              {push ? "Изменить" : "Включить"}
            </a>
          </section>
        )}
        {week.items && cw >= 0 && (
          <section className="card">
            <h2>На этой неделе</h2>
            <ul className="todo">
              {week.items.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}

export function LessonRows({ ids, s }) {
  return (
    <ul className="lrows">
      {ids.map((id) => {
        const p = lessonShare(s, id);
        const best = s.lessons[id]?.best;
        return (
          <li key={id}>
            <a href={`#/m/${id}`}>
              <Cover v={VIDEOS[id][0]} m={id} />
              <span className="lrows-t">
                <b>{MODULES[id].ru}</b>
                <small>
                  {topicOf(id).ru}, {best ? `тест ${pct(best)}` : `${MODULES[id].min} мин`}
                </small>
              </span>
              <span className="lrows-p">
                <Bar value={p} label={pct(p)} />
                <small>{pct(p)}</small>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function Ready({ acc }) {
  return (
    <section className="card">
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
          {acc
            .filter((a) => a.n > 0)
            .map(({ t, n, p }) => (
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
  );
}
