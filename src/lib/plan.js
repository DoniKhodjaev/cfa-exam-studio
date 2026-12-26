// Недельный план от даты старта до экзамена. Пересчитывается при смене дат.
import { ORDER, MODULES, topicOf } from "./content.js";
import { addDays, daysBetween, parseDay, dayKey } from "./store.js";

const monday = (s) => {
  const d = parseDay(s);
  const k = (d.getDay() + 6) % 7;
  return addDays(s, -k);
};

const FINAL = [
  { title: "Повторение и первый пробный", items: ["Пробный экзамен 1 за один день", "Разбор всех ошибок пробного"], mock: 1 },
  { title: "Слабые темы", items: ["Тесты трёх самых слабых тем", "Карточки и ошибки каждый день"] },
  { title: "Второй пробный", items: ["Пробный экзамен 2", "Разбор ошибок, формулы на память"], mock: 2 },
  { title: "Слабые темы и этика", items: ["Повторить этику целиком", "Тренировка на время: 60 вопросов"] },
  { title: "Третий пробный", items: ["Пробный экзамен 3", "Официальные mock-экзамены CFA Institute"], mock: 3 },
  { title: "Последняя неделя перед экзаменом", items: ["Только ошибки, формулы и этика", "Паспорт, калькулятор, дорога до центра"] },
];

export function buildPlan({ start, exam }) {
  const s = monday(start);
  // неделя экзамена входит в план, если до него остаётся хотя бы три дня
  const examDay = (parseDay(exam).getDay() + 6) % 7;
  const total = Math.max(1, Math.round(daysBetween(s, monday(exam)) / 7) + (examDay >= 3 ? 1 : 0));
  const fin = Math.min(FINAL.length, Math.max(1, Math.floor(total * 0.25)));
  const learn = Math.max(1, total - fin);
  const sum = ORDER.reduce((a, id) => a + MODULES[id].min, 0);
  const weeks = Array.from({ length: learn }, (_, i) => ({ from: addDays(s, i * 7), ids: [], min: 0 }));
  let acc = 0;
  for (const id of ORDER) {
    const mid = acc + MODULES[id].min / 2;
    const w = Math.min(learn - 1, Math.floor((mid / sum) * learn));
    weeks[w].ids.push(id);
    weeks[w].min += MODULES[id].min;
    acc += MODULES[id].min;
  }
  const tail = FINAL.slice(FINAL.length - fin).map((f, i) => ({ from: addDays(s, (learn + i) * 7), ids: [], min: 0, ...f }));
  return [...weeks, ...tail].map((w, i) => ({
    ...w,
    n: i + 1,
    to: addDays(w.from, 6),
    title: w.title || [...new Set(w.ids.map((id) => topicOf(id).ru))].join(", "),
  }));
}

// Что сделать кроме уроков. Сроки и цены регистрации известны только для окна августа 2027 года
export function todo(exam, today = dayKey()) {
  return [
    "Проверить загранпаспорт: на экзамен пускают только по нему, имя должно совпадать с регистрацией буква в букву.",
    !exam.startsWith("2027-08")
      ? "Зарегистрироваться на сайте CFA Institute: у каждого окна свои сроки, ранняя регистрация дешевле."
      : today <= "2027-01-20"
        ? "Зарегистрироваться до 20 января 2027 года: ранняя цена 1 140 USD вместо 1 490 USD."
        : "Зарегистрироваться: 1 490 USD, ранняя цена закончилась 20 января 2027 года. Последний день регистрации смотри на сайте CFA Institute.",
    "Выбрать день и центр Prometric сразу после оплаты.",
    "Пройти один Practical Skills Module в кабинете CFA Institute: без него не выдадут результат. Удобно за два месяца до экзамена.",
    "Решить официальные mock-экзамены CFA Institute в последний месяц: они ближе всего к настоящим вопросам.",
  ];
}

export function currentWeek(plan, today = dayKey()) {
  if (today < plan[0].from) return -1;
  const i = plan.findIndex((w) => today <= w.to);
  return i === -1 ? plan.length - 1 : i;
}
