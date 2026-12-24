import { useEffect, useState } from "react";
import { MODULES, TOPIC, CASE } from "./lib/content.js";
import { useStore, dueErrors, saveFailed } from "./lib/store.js";
import { dueCards } from "./lib/cards.js";
import Home from "./pages/Home.jsx";
import { Learn, Topic } from "./pages/Learn.jsx";
import { Lesson } from "./pages/Lesson.jsx";
import { Practice, Run, ExamNew } from "./pages/Practice.jsx";
import { Exam, Result } from "./pages/Exam.jsx";
import { Review, Cards } from "./pages/Review.jsx";
import { Bank, Case } from "./pages/Bank.jsx";
import Figures from "./pages/Figures.jsx";
import { Formulas, Calc, Plan, Courses, Settings, More } from "./pages/Reference.jsx";

const NAV = [
  ["#/", "Сегодня"],
  ["#/learn", "Уроки"],
  ["#/practice", "Практика"],
  ["#/review", "Повторение"],
];
const REF = [
  ["#/bank", "Разборы сделок"],
  ["#/formulas", "Формулы"],
  ["#/figures", "Графики"],
  ["#/calc", "Калькулятор"],
  ["#/plan", "План"],
  ["#/courses", "Курсы"],
  ["#/settings", "Настройки"],
];

function useRoute() {
  const [h, setH] = useState(location.hash || "#/");
  useEffect(() => {
    const f = () => {
      setH(location.hash || "#/");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return h.replace(/^#\/?/, "").split("/");
}

function page([a, b, c]) {
  if (!a) return <Home />;
  if (a === "learn") return TOPIC[b] ? <Topic key={b} code={b} /> : <Learn />;
  if (a === "m" && MODULES[b]) return <Lesson key={b} id={b} at={c} />;
  if (a === "practice") return <Practice />;
  if (a === "bank") return CASE[b] ? <Case key={b} id={b} at={c} /> : <Bank />;
  if (a === "run") return <Run />;
  if (a === "exam") return <Exam />;
  if (a === "exam-new") return <ExamNew form={b} />;
  if (a === "result") return <Result key={b} n={b} />;
  if (a === "review") return <Review />;
  if (a === "cards") return <Cards />;
  if (a === "formulas") return <Formulas />;
  if (a === "figures") return <Figures />;
  if (a === "calc") return <Calc />;
  if (a === "plan") return <Plan />;
  if (a === "courses") return <Courses />;
  if (a === "settings") return <Settings />;
  if (a === "more") return <More />;
  return (
    <div className="page narrow">
      <h1>Такой страницы нет</h1>
      <p>
        <a href="#/">Вернуться на главную</a>
      </p>
    </div>
  );
}

const PARENT = { m: "learn", run: "practice", exam: "practice", "exam-new": "practice", result: "practice", cards: "review" };

export default function App() {
  const s = useStore();
  const r = useRoute();
  const at = "#/" + (PARENT[r[0]] || r[0]);
  const due = dueErrors(s).length + dueCards(s).length;
  const stepping = (r[0] === "bank" && !!CASE[r[1]]) || (r[0] === "m" && r[2] !== "all" && !(r[2] === undefined && s.settings.view === "all"));
  const inExam = r[0] === "exam" && s.exam?.phase === "run";

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const f = () => (document.documentElement.dataset.theme = s.settings.theme === "auto" ? (mq.matches ? "dark" : "light") : s.settings.theme);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [s.settings.theme]);

  const link = ([href, label], extra) => (
    <a key={href} href={href} aria-current={at === href ? "page" : undefined}>
      {label}
      {extra}
    </a>
  );
  const badge = (href) => href === "#/review" && due > 0 && <span className="badge">{due}</span>;

  return (
    <div className={`app ${inExam ? "focus" : ""} ${stepping ? "stepping" : ""}`}>
      {!inExam && (
        <nav className="side" aria-label="Разделы">
          <a className="brand" href="#/">
            CFA Level I <span>Studio</span>
          </a>
          {NAV.map((n) => link(n, badge(n[0])))}
          <hr />
          {REF.map((n) => link(n))}
        </nav>
      )}
      <main>
        {saveFailed && (
          <p className="warn page" role="alert">
            Браузер не сохраняет прогресс: закончилось место или включён приватный режим. Скачай копию в настройках.
          </p>
        )}
        {page(r)}
      </main>
      {!inExam && (
        <nav className="tabs" aria-label="Разделы">
          {NAV.map((n) => link(n[0] === "#/review" ? [n[0], "Повтор"] : n, badge(n[0])))}
          <a href="#/more" aria-current={REF.some((x) => x[0] === at) || at === "#/more" ? "page" : undefined}>
            Справка
          </a>
        </nav>
      )}
    </div>
  );
}
