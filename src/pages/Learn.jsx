import { MODULES, TOPIC, ORDER, COUNTS } from "../lib/content.js";
import { useStore, moduleState, accuracy } from "../lib/store.js";
import { startTopicTest } from "../lib/session.js";
import { Head, Keypad, PadLegend, pct } from "../ui/bits.jsx";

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
