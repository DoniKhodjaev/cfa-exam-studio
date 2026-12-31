import { useMemo } from "react";
import { BookOpen, Calculator, CalendarDays, Check, RotateCcw, Target } from "lucide-react";
import { MODULES, TOPIC, TOPICS, BASICS, EXAM, ORDER, COURSE, weight, topicOf, placeOf, gensOf } from "../lib/content.js";
import { useStore, dayKey, addDays, daysBetween, dueErrors, accuracy, moduleState, setSettings, setTodo, PASS } from "../lib/store.js";
import { buildPlan, currentWeek, knowsBasics, nextDue, nextLesson, skipBasics, todoKey } from "../lib/plan.js";
import { startErrorReview, startNumeric, startTraining } from "../lib/session.js";
import { stepsOf } from "../lib/steps.js";
import { dueCards } from "../lib/cards.js";
import { usePush, support } from "../lib/push.js";
import { Bar, Head, Ring, State, STATE_TXT, TopicIcon, pct, plural, ruDate } from "../ui/bits.jsx";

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
  const skip = skipBasics(s);
  const plan = useMemo(() => buildPlan(s.settings, skip), [s.settings.start, s.settings.exam, skip]);
  const cw = currentWeek(plan);
  const week = plan[Math.max(0, cw)];
  const left = daysBetween(today, s.settings.exam);
  // пропущенные основы в путь не входят, но если их сдал все — считаем
  const course = skip && !knowsBasics(s) ? COURSE.slice(BASICS.n) : COURSE;
  const passed = course.filter((id) => s.lessons[id]?.passed).length;

  const next = nextLesson(s);
  const push = usePush();
  const lesson = next && s.lessons[next];
  const lessonToday = COURSE.some((id) => s.lessons[id]?.passed && dayKey(new Date(s.lessons[id].passed)) === today);

  const errs = dueErrors(s).length;
  const cards = dueCards(s).length;
  const cardsToday = Object.keys(s.cardLog).includes(today);
  const byDay = s.days;
  const nums = useMemo(() => s.hist.filter(([ts, , , num]) => num && dayKey(new Date(ts)) === today).length, [s.hist, today]);
  const doneN = byDay[today] || 0;
  // тренируемся на прочитанных темах экзамена, а пока их нет — на том, что изучаем сейчас
  const read = TOPICS.filter((t) => t.ids.some((id) => s.lessons[id]?.read)).map((t) => t.code);
  const now = topicOf(next || ORDER[0]);
  const train = read.length ? read : [now === EXAM ? (skip ? TOPICS[0] : BASICS).code : now.code];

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

  const at = Math.max(0, Math.min(now.ids.indexOf(next) - 2, now.n - 6));
  const path = now.ids.slice(at, at + 6);

  // недавние уроки, а пока их мало — ближайшие по курсу
  const last = (id) => Math.max(s.lessons[id].ts || 0, s.lessons[id].open || 0, s.lessons[id].read || 0, s.lessons[id].passed || 0);
  const recent = Object.keys(s.lessons).filter((id) => MODULES[id] && id !== next).sort((a, b) => last(b) - last(a)).slice(0, 4);
  const ahead = course.slice(course.indexOf(next) + 1).filter((id) => !s.lessons[id]).slice(0, 4 - recent.length);

  // в первый день о деньгах и сроках не говорим
  const due = Object.keys(s.lessons).length > 0 && nextDue(s, today);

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
        <Head title="Сегодня" sub={`${left > 0 ? `${left} ${plural(left, "день", "дня", "дней")} до экзамена` : left === 0 ? "День экзамена" : "Экзамен прошёл"}, ${ruDate(s.settings.exam + "T12:00", { day: "numeric", month: "long", year: "numeric" })}`} />

        {!Object.keys(s.lessons).length && s.settings.basics === null && <Welcome />}

        {next ? (
          <section className="card hero lead">
            <p className="muted">{placeOf(next)}</p>
            <h2>{MODULES[next].ru}</h2>
            <p className="simple">{MODULES[next].simple}</p>
            <div className="hero-b">
              <div>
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
            <h2>Все уроки курса сданы</h2>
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
            {due &&
              task(
                false,
                CalendarDays,
                due.title,
                <>
                  {due.text} <a href={`#/m/${due.at}`}>Как это сделать</a>
                </>,
                <button className="btn" onClick={() => setTodo(todoKey(s.settings.exam, due.id), 1)}>
                  Готово
                </button>
              )}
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
                lessonToday ? `Следующий: ${MODULES[next].ru}` : MODULES[next].ru,
                <a className="btn" href={`#/m/${next}`}>
                  {lesson?.step ? "Продолжить" : lessonToday ? "Ещё один" : "Начать"}
                </a>
              )}
            {task(
              doneN >= GOAL,
              Target,
              `Решить ${GOAL} вопросов`,
              doneN ? `Сегодня уже ${doneN}` : read.length ? "Из тем, которые уже прочитал" : train[0] === "ST" ? "Из основ, на русском. Не знаешь ответа — прочитай разбор" : "Начни с первой темы, это поможет запомнить урок",
              <button className="btn" onClick={() => startTraining({ codes: train, n: GOAL, timed: false, filter: "all", known: true })}>
                Решать
              </button>
            )}
            {train.some((c) => TOPIC[c].ids.some((id) => s.lessons[id]?.read && gensOf(id).length)) &&
              task(
                nums >= NUMS,
                Calculator,
                `Посчитать ${NUMS} задачи без вариантов`,
                nums ? `Сегодня уже ${nums}` : "Ответ вводишь числом: так тренируется калькулятор",
                <button className="btn" onClick={() => startNumeric({ codes: train, n: NUMS, known: true })}>
                  Считать
                </button>
              )}
          </ol>
        </section>

        <section>
          <div className="card-h">
            <h2>Весь курс</h2>
            <a href="#/learn">Карта курса</a>
          </div>
          <ul className="topics by4">
            {Object.values(TOPIC).map((t) => (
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
            <h2>{recent.length ? "Недавние уроки" : "Дальше по курсу"}</h2>
            <a href={`#/learn/${now.code}`}>Вся тема</a>
          </div>
          <LessonRows ids={[...recent, ...ahead]} s={s} />
        </section>

        {known.length > 0 && <Ready acc={acc} />}
      </div>

      <aside className="dash-side">
        <section className="card">
          <h2>Путь по курсу</h2>
          <div className="path-top">
            <Ring value={passed / course.length}>{pct(passed / course.length)}</Ring>
            <p>
              <b>
                {passed} из {course.length}
              </b>
              <br />
              уроков сдано
            </p>
          </div>
          {cw >= 0 ? (
            <p className="muted">
              Неделя {week.n} из {plan.length}.{late > 0 ? ` Отстаёшь от плана на ${late} ${plural(late, "урок", "урока", "уроков")}.` : " Идёшь по плану."}
            </p>
          ) : (
            <p className="muted">По плану старт {ruDate(plan[0].from + "T12:00")}, но начать можно сегодня.</p>
          )}
          <h3>{now.ru}</h3>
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
              <dd>{Object.values(s.days).reduce((a, n) => a + n, 0)}</dd>
            </div>
            <div>
              <dt>Карточек</dt>
              <dd>{Object.keys(s.cards).length}</dd>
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

// Первое открытие: из чего состоит курс и с чего начать
function Welcome() {
  const hours = (ids) => Math.round(ids.reduce((a, id) => a + MODULES[id].min, 0) / 60);
  const parts = [
    [BASICS, `${BASICS.n} уроков, около ${hours(BASICS.ids)} часов`, "Проценты, графики, калькулятор, рынки, отчётность и английский экзамена. Финансы раньше учить не нужно."],
    [{ ru: "Программа экзамена" }, `${ORDER.length} урока, около ${hours(ORDER)} часов чтения`, "Десять тем 2027 года: объяснение, примеры, тест каждого урока, задачи и три пробных экзамена."],
    [EXAM, `${EXAM.n} уроков, около ${hours(EXAM.ids)} часов`, "Как зарегистрироваться, как отвечать на вопросы, что делать в последние недели и в сам день."],
  ];
  return (
    <section className="card welcome">
      <h2>Курс CFA Level I с нуля</h2>
      <ol>
        {parts.map(([t, size, text]) => (
          <li key={t.ru}>
            <h3>{t.ru}</h3>
            <small>{size}</small>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <p>
        Уже работал с финансами? <a href="#/learn/ST">Проверь себя тестом по основам</a> или сразу начни с программы.
      </p>
      <button type="button" className="btn" onClick={() => setSettings({ basics: false })}>
        Основы я знаю
      </button>
    </section>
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
              <TopicIcon code={id.slice(0, 2)} />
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
      <p className="muted">Точность по последним 60 ответам в теме. Черта на шкале — 70%: такой запас стоит набрать до экзамена. Сколько верных ответов нужно на самом экзамене, CFA Institute не говорит.</p>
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
