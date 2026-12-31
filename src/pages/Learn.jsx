import { MODULES, TOPIC, TOPICS, BASICS, EXAM, ORDER, gensOf } from "../lib/content.js";
import { useStore, moduleState, accuracy, setSettings } from "../lib/store.js";
import { startTopicTest, startTraining, startNumeric, topicTestSize } from "../lib/session.js";
import { knowsBasics, skipBasics } from "../lib/plan.js";
import { Bar, Head, Keys, KeysLegend, State, Sub, TopicIcon, pct } from "../ui/bits.jsx";
import { EN } from "../lib/t.js";
import { lessonShare } from "./Home.jsx";

const hours = (ids) => Math.round(ids.reduce((a, id) => a + MODULES[id].min, 0) / 60);

function TopicCard({ t, title = t.ru, children }) {
  const s = useStore();
  const done = t.ids.filter((id) => s.lessons[id]?.passed).length;
  return (
    <section className="card">
      <a className="tgrid-h" href={`#/learn/${t.code}`}>
        <TopicIcon code={t.code} />
        <span>
          <b>{title}</b>
          <small>
            {done} из {t.n}
            {t.w && `, вес ${t.w[0]}–${t.w[1]}%`}
          </small>
        </span>
      </a>
      <Bar value={done / t.n} label={pct(done / t.n)} />
      <Keys code={t.code} />
      {children}
    </section>
  );
}

const Stage = ({ title, text, children }) => (
  <section className="stage">
    <h2>{title}</h2>
    <p>{text}</p>
    {children}
  </section>
);

export function Learn() {
  const s = useStore();
  const skip = skipBasics(s);
  return (
    <div className="page">
      <Head title="Уроки" sub="Курс идёт от первых слов о финансах до дня экзамена. Каждый урок опирается на предыдущие, поэтому лучше идти по порядку." />
      <KeysLegend />
      <Stage title={BASICS.ru} text={`${BASICS.n} уроков, около ${hours(BASICS.ids)} часов. Всё, что программа CFA считает уже известным: проценты, графики, калькулятор, рынки, отчётность и английский экзамена.`}>
        <TopicCard t={BASICS} title="Все вводные уроки">
          {knowsBasics(s) ? null : skip ? (
            <p>
              Основы пропущены, в план они не входят.{" "}
              <button type="button" className="link" onClick={() => setSettings({ basics: true })}>
                Вернуть основы в план
              </button>
            </p>
          ) : (
            <p>
              Уже знаешь это?{" "}
              <button type="button" className="link" onClick={() => setSettings({ basics: false })}>
                Пропустить основы
              </button>
            </p>
          )}
        </TopicCard>
      </Stage>
      <Stage title="Программа экзамена" text={`${ORDER.length} модуля по десяти темам 2027 года, около ${hours(ORDER)} часов чтения. После каждого — тест на английском, как на экзамене.`}>
        <div className="tgrid">
          {TOPICS.map((t) => (
            <TopicCard key={t.code} t={t} />
          ))}
        </div>
      </Stage>
      <Stage title={EXAM.ru} text={`${EXAM.n} уроков о самом экзамене. Первый, о регистрации, прочитай сразу: у неё свои сроки.`}>
        <TopicCard t={EXAM} title="Все уроки об экзамене" />
      </Stage>
    </div>
  );
}

const ABOUT = {
  ST: "Для тех, кто не учил финансы. Вопросы после уроков на русском, к английскому готовит последний урок.",
  EX: "Регистрация, техника ответов, последние недели и день экзамена.",
};

export function Topic({ code }) {
  const s = useStore();
  const t = TOPIC[code];
  return (
    <div className="page">
      <Head back={{ href: "#/learn", label: "Все темы" }} title={t.ru} sub={ABOUT[code] || `${EN ? "" : t.en + ". "}Вес на экзамене ${t.w[0]}–${t.w[1]}%, сессия ${t.s}.`} />
      <section className="card">
        <ul className="lrows">
          {t.ids.map((id) => {
            const m = MODULES[id];
            const l = s.lessons[id];
            const p = lessonShare(s, id);
            return (
              <li key={id}>
                <a href={`#/m/${id}`}>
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
      {t !== EXAM && <TopicPractice t={t} s={s} />}
    </div>
  );
}

function TopicPractice({ t, s }) {
  const { code } = t;
  const a = accuracy(s, code);
  const tt = s.topicTests[code];
  const passed = t.ids.filter((id) => s.lessons[id]?.passed).length;
  const basics = t === BASICS;
  return (
    <div className="tiles">
      <section className="card">
        <h2>{basics ? "Тест по основам" : "Тест по теме"}</h2>
        <p>
          {topicTestSize(t)} вопросов из всех уроков, 90 секунд на вопрос. Ответы и разбор — в конце.
          {basics
            ? " Если основы тебе знакомы, начни с него: от 80% их можно пропустить."
            : passed < t.n && ` Сейчас сдано ${passed} из ${t.n} уроков, лучше сначала закончить их.`}
          {tt && ` Лучший результат: ${pct(tt.best)}.`}
          {a.n > 0 && ` Точность в теме: ${pct(a.p)}.`}
        </p>
        <button className="btn main" onClick={() => startTopicTest(code)}>
          {basics ? "Начать тест по основам" : "Начать тест темы"}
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
  );
}
