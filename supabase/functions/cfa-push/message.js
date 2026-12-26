// Текст напоминания. Отдельным языком в базе не хранится: сайт присылает название следующего урока
// на языке интерфейса, а в каждом русском названии есть русские буквы (tests/push.test.mjs).
export const diff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const plural = (n, one, few, many) => {
  const a = n % 100, b = n % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many;
};

export function message(s, today, test = false) {
  const gap = s.last_active ? diff(s.last_active, today) : 1;
  const left = s.exam ? diff(today, s.exam) : 0;
  if (s.next && !/[а-яё]/i.test(s.next)) {
    const days = (n) => `${n} ${n === 1 ? "day" : "days"}`;
    if (test) return { title: "The reminder is on", body: `It will come at ${s.hour}:00 on days when you have not studied.` };
    return {
      title: gap >= 2 ? `${days(gap)} without studying` : "You have not studied today",
      body: [`Next: “${s.next}”.`, "15 minutes is enough.", left > 0 && `${days(left)} until the exam.`].filter(Boolean).join(" "),
    };
  }
  const days = (n) => `${n} ${plural(n, "день", "дня", "дней")}`;
  if (test) return { title: "Напоминания включены", body: `Придёт в ${s.hour}:00, если за день не было ни одного занятия.` };
  return {
    title: gap >= 2 ? `Перерыв уже ${days(gap)}` : "Сегодня ещё не занимался",
    body: [s.next ? `Дальше: «${s.next}».` : "Реши десять вопросов.", "Хватит и 15 минут.", left > 0 && `До экзамена ${days(left)}.`].filter(Boolean).join(" "),
  };
}
