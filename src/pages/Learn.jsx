import { MODULES, TOPIC, TOPICS, ORDER, COUNTS, gensOf } from "../lib/content.js";
import { VIDEOS } from "../lib/videos.js";
import { useStore, moduleState, accuracy } from "../lib/store.js";
import { startTopicTest, startTraining, startNumeric } from "../lib/session.js";
import { Cover } from "../ui/Player.jsx";
import { Bar, Head, Keys, KeysLegend, State, Sub, TopicIcon, pct } from "../ui/bits.jsx";
import { EN } from "../lib/t.js";
import { lessonShare } from "./Home.jsx";

export function Learn() {
  const s = useStore();
  const min = ORDER.reduce((a, id) => a + MODULES[id].min, 0);
  return (
    <div className="page">
      <Head title="Уроки" sub={`${COUNTS.modules} модуля программы 2027 года, около ${Math.round(min / 60)} часов чтения. Порядок рассчитан на старт с нуля: каждая тема опирается на предыдущие.`} />
      <KeysLegend />
      <div className="tgrid">
        {TOPICS.map((t) => {
          const done = t.ids.filter((id) => s.lessons[id]?.passed).length;
          return (
            <section className="card" key={t.code}>
              <a className="tgrid-h" href={`#/learn/${t.code}`}>
                <TopicIcon code={t.code} />
                <span>
                  <b>{t.ru}</b>
                  <small>
                    {done} из {t.n}, вес {t.w[0]}–{t.w[1]}%
                  </small>
                </span>
              </a>
              <Bar value={done / t.n} label={pct(done / t.n)} />
              <Keys code={t.code} />
            </section>
          );
        })}
      </div>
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
      <Head back={{ href: "#/learn", label: "Все темы" }} title={t.ru} sub={`${EN ? "" : t.en + ". "}Вес на экзамене ${t.w[0]}–${t.w[1]}%, сессия ${t.s}.`} />
      <section className="card">
        <ul className="lrows">
          {t.ids.map((id) => {
            const m = MODULES[id];
            const l = s.lessons[id];
            const p = lessonShare(s, id);
            return (
              <li key={id}>
                <a href={`#/m/${id}`}>
                  <Cover v={VIDEOS[id][0]} m={id} />
                  <State st={moduleState(s, id)} n={id.slice(2)} />
                  <span className="lrows-t">
                    <b>{m.ru}</b>
                    <Sub m={m} />
                  </span>
                  <span className="lrows-p">
                    <Bar value={p} label={pct(p)} />
                    <small>{l?.best ? `тест ${pct(l.best)}` : `${m.min} мин`}</small>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="tiles">
        <section className="card">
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
        <section className="card">
          <h2>Практика по теме</h2>
          <p>Разбор сразу после каждого ответа. Сначала идут вопросы, которые ты ещё не решал.</p>
          <div className="btns">
            <button className="btn" onClick={() => startTraining({ codes: [code], n: 20, timed: false, filter: "all" })}>
              20 вопросов
            </button>
            {t.ids.some((id) => gensOf(id).length) && (
              <button className="btn" onClick={() => startNumeric({ codes: [code], n: 10 })}>
                10 расчётов
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
