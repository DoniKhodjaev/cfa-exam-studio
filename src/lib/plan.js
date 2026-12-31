// Что учить дальше и недельный план от даты старта до экзамена. План пересчитывается при смене дат.
import { ORDER, COURSE, BASICS, MODULES, topicOf } from "./content.js";
import { addDays, daysBetween, parseDay, dayKey } from "./store.js";
import { LOCALE, nb } from "./t.js";

// Основы пропускаем, если ученик так решил. Пока не решал — если темы экзамена он дочитал раньше, чем основы.
// Урок, который только полистали, не считается
const since = (s, ids) => Math.min(...ids.map((id) => s.lessons[id]?.read || s.lessons[id]?.passed).filter(Boolean));
export const skipBasics = (s) => (s.settings.basics === null ? since(s, ORDER) < since(s, BASICS.ids) : !s.settings.basics);
export const knowsBasics = (s) => BASICS.ids.every((id) => s.lessons[id]?.passed);

// Урок, который открывал последним и не сдал. Если таких нет или после него сдал другой — первый не сданный
export function nextLesson(s) {
  const basic = (id) => BASICS.ids.includes(id);
  const left = COURSE.filter((id) => !s.lessons[id]?.passed && !(s.settings.basics === false && basic(id)));
  const at = (id) => s.lessons[id].ts || 0;
  const now = left.filter((id) => s.lessons[id]?.step).sort((a, b) => at(b) - at(a))[0];
  if (now && at(now) >= Math.max(0, ...Object.values(s.lessons).map((l) => l.passed || 0))) return now;
  const skip = skipBasics(s);
  return left.find((id) => !(skip && basic(id)));
}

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

export function buildPlan({ start, exam }, skip = false) {
  const s = monday(start);
  // неделя экзамена входит в план, если до него остаётся хотя бы три дня
  const examDay = (parseDay(exam).getDay() + 6) % 7;
  const total = Math.max(1, Math.round(daysBetween(s, monday(exam)) / 7) + (examDay >= 3 ? 1 : 0));
  const fin = Math.min(FINAL.length, Math.max(1, Math.floor(total * 0.25)));
  const learn = Math.max(1, total - fin);
  const ids = skip ? ORDER : [...BASICS.ids, ...ORDER];
  const sum = ids.reduce((a, id) => a + MODULES[id].min, 0);
  const weeks = Array.from({ length: learn }, (_, i) => ({ from: addDays(s, i * 7), ids: [], min: 0 }));
  let acc = 0;
  for (const id of ids) {
    const mid = acc + MODULES[id].min / 2;
    const w = Math.min(learn - 1, Math.floor((mid / sum) * learn));
    weeks[w].ids.push(id);
    weeks[w].min += MODULES[id].min;
    acc += MODULES[id].min;
  }
  const tail = FINAL.slice(FINAL.length - fin).map((f, i) => ({ from: addDays(s, (learn + i) * 7), ids: [], min: 0, ...f }));
  const plan = [...weeks, ...tail].map((w, i) => ({
    ...w,
    n: i + 1,
    to: addDays(w.from, 6),
    title: w.title || [...new Set(w.ids.map((id) => topicOf(id).ru))].join(", "),
  }));
  // уроки об экзамене — к тому времени, когда они нужны
  const put = (w, ...list) => list.forEach((id) => (w.ids.push(id), (w.min += MODULES[id].min)));
  put(plan[0], "EX1"); // регистрация
  put(plan[learn - 1], "EX2"); // практический модуль
  put(plan[learn], "EX3", "EX4"); // техника ответов и пробные
  put(plan.at(-1), "EX5", "EX6"); // день экзамена и результат
  return plan;
}

// ---------- Дела до экзамена ----------
// Сроки Level I со страницы Dates and Fees сайта CFA Institute, 31 декабря 2026 года
const WINDOWS = {
  "2027-05": { open: "2026-08-12", early: "2026-10-14", close: "2027-02-10", place: "2027-02-16" },
  "2027-08": { open: "2026-11-03", early: "2027-01-20", close: "2027-04-29", place: "2027-05-06" },
  "2027-11": { open: "2027-02-09", early: "2027-04-13", close: "2027-08-03", place: "2027-08-10" },
};
const windowOf = (exam) => WINDOWS[exam.slice(0, 7)];
const say = (d) => parseDay(d).toLocaleDateString(LOCALE, { day: "numeric", month: "long" }).replace(/ /g, "\u00a0");
// отметки хранятся отдельно для каждого окна: новую попытку оформляют заново
export const todoKey = (exam, id) => `${exam.slice(0, 7)}:${id}`;

function register(w, today) {
  if (!w) return "Зарегистрироваться на сайте CFA Institute: у каждого окна свои сроки, ранняя регистрация дешевле.";
  if (today < w.open) return `Зарегистрироваться на экзамен: регистрация откроется ${say(w.open)}. До ${say(w.early)} она стоит 1 140 USD, потом 1 490 USD.`;
  if (today <= w.early) return `Зарегистрироваться на экзамен до ${say(w.early)}: ранняя цена 1 140 USD вместо 1 490 USD.`;
  if (today <= w.close) return `Зарегистрироваться на экзамен до ${say(w.close)}. Цена 1 490 USD, ранняя закончилась ${say(w.early)}.`;
  return `Регистрация закончилась ${say(w.close)}. Если не успел, поставь в настройках дату следующего окна.`;
}

export function todo(exam, today = dayKey()) {
  const w = windowOf(exam);
  return [
    { id: "calc", text: "Купить калькулятор BA II Plus или HP 12C и решать задачи на нём: с другим на экзамен не пустят." },
    { id: "passport", text: "Проверить загранпаспорт: на экзамен пускают только по нему, имя должно совпадать с регистрацией буква в букву." },
    { id: "register", text: register(w, today) },
    { id: "place", text: w && today <= w.place ? `Выбрать день и центр Prometric сразу после оплаты, крайний срок — ${say(w.place)}.` : "Выбрать день и центр Prometric сразу после оплаты." },
    { id: "module", text: "Пройти один Practical Skills Module в кабинете CFA Institute: без него не выдадут результат. Удобно за два месяца до экзамена." },
    { id: "mocks", text: "Решить официальные mock-экзамены CFA Institute в последний месяц: они ближе всего к настоящим вопросам." },
  ].map((x) => ({ ...x, text: nb(x.text) }));
}

// Ближайший срок: напоминаем за месяц, пока дело не отмечено. at — урок, где рассказано, как это сделать
export function nextDue(s, today = dayKey()) {
  const { exam } = s.settings;
  const w = windowOf(exam);
  const open = (id) => !s.todo[todoKey(exam, id)];
  const near = (d, before = 30, after = 0) => today >= addDays(d, -before) && today <= addDays(d, after);
  const due = (id, at, title, text) => ({ id, at, title, text: nb(text) });
  if (w && open("register")) {
    const title = "Зарегистрироваться на экзамен";
    if (near(w.early)) return due("register", "EX1", title, `До ${say(w.early)} это стоит 1 140 USD, потом 1 490 USD.`);
    if (near(w.close)) return due("register", "EX1", title, `Последний день — ${say(w.close)}, цена 1 490 USD.`);
  } else if (w && open("place") && near(w.place)) return due("place", "EX1", "Выбрать день и центр", `Последний день — ${say(w.place)}.`);
  // результаты объявляют через 5–9 недель после экзамена
  if (open("module") && near(exam, 60, 35)) return due("module", "EX2", "Пройти Practical Skills Module", "Без него не выдадут результат. Займёт 10–20 часов.");
  return null;
}

export function currentWeek(plan, today = dayKey()) {
  if (today < plan[0].from) return -1;
  const i = plan.findIndex((w) => today <= w.to);
  return i === -1 ? plan.length - 1 : i;
}
