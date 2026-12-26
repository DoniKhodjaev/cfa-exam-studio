import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, BookOpen, Briefcase, Calculator, CalendarDays, ChartLine, CirclePlay, GraduationCap, House, Menu, Moon, RotateCcw, Search as Glass, Settings as Gear, Sigma, Sun, Target } from "lucide-react";
import { MODULES, TOPIC, CASE } from "./lib/content.js";
import { VIDEOS } from "./lib/videos.js";
import { EN } from "./lib/t.js";
import { useStore, dueErrors, useSaveFailed, setLang, setSettings } from "./lib/store.js";
import { dueCards } from "./lib/cards.js";
import { nextLesson } from "./lib/push.js";
import { stepsOf } from "./lib/steps.js";
import { find, KINDS } from "./lib/search.js";
import { Bar, pct } from "./ui/bits.jsx";
import { Cover, share, titleOf } from "./ui/Player.jsx";
import { Guard } from "./ui/Guard.jsx";
import Home from "./pages/Home.jsx";
import { Learn, Topic } from "./pages/Learn.jsx";
import { Lesson } from "./pages/Lesson.jsx";
import { Videos } from "./pages/Videos.jsx";
import { Practice, Run, ExamNew } from "./pages/Practice.jsx";
import { Exam, Result } from "./pages/Exam.jsx";
import { Review, Cards } from "./pages/Review.jsx";
import { Bank, Case } from "./pages/Bank.jsx";
import Figures from "./pages/Figures.jsx";
import { Formulas, Calc, Plan, Courses, Settings, More } from "./pages/Reference.jsx";

const NAV = [
  ["#/", "Сегодня", House],
  ["#/learn", "Уроки", BookOpen],
  ["#/videos", "Видео", CirclePlay],
  ["#/practice", "Практика", Target],
  ["#/review", "Повторение", RotateCcw],
];
const REF = [
  ["#/bank", "Разборы сделок", Briefcase],
  ["#/formulas", "Формулы", Sigma],
  ["#/figures", "Графики", ChartLine],
  ["#/calc", "Калькулятор", Calculator],
  ["#/plan", "План", CalendarDays],
  ["#/courses", "Курсы", GraduationCap],
  ["#/settings", "Настройки", Gear],
];

const part = (x) => {
  try {
    return decodeURIComponent(x);
  } catch {
    return x;
  }
};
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
  return h.replace(/^#\/?/, "").split("/").map(part);
}

function page([a, b, c, d]) {
  if (!a) return <Home />;
  if (a === "learn") return TOPIC[b] ? <Topic key={b} code={b} /> : <Learn />;
  if (a === "m" && MODULES[b]) return <Lesson key={b} id={b} at={c} />;
  if (a === "videos") return <Videos m={MODULES[b] ? b : undefined} vid={c} seek={d} />;
  if (a === "search") return <Found q={b || ""} />;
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

const Hits = ({ list, onGo }) => (
  <ul className="hits">
    {list.map((e, i) => (
      <li key={i}>
        <a href={e.href} onClick={onGo}>
          <span>
            <b>{e.t}</b>
            <small>{e.sub}</small>
          </span>
          <em>{KINDS[e.k]}</em>
        </a>
      </li>
    ))}
  </ul>
);

// Поиск в шапке: подсказки сразу, Enter — все результаты
function SearchBox() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const list = useMemo(() => (q.trim().length > 1 ? find(q, 7) : []), [q]);
  useEffect(() => {
    const away = (e) => !box.current?.contains(e.target) && setOpen(false);
    const key = (e) => {
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
        e.preventDefault();
        box.current?.querySelector("input").focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, []);
  const go = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    location.hash = `#/search/${encodeURIComponent(q.trim())}`;
    setOpen(false);
  };
  return (
    <form className="find" role="search" ref={box} onSubmit={go} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <Glass size={18} aria-hidden="true" />
      <input type="search" value={q} placeholder="Найти урок, термин, формулу, видео" aria-label="Поиск" onFocus={() => setOpen(true)} onChange={(e) => (setQ(e.target.value), setOpen(true))} />
      {open && q.trim().length > 1 && (
        <div className="find-pop">{list.length ? <Hits list={list} onGo={() => setOpen(false)} /> : <p className="muted">Ничего не найдено. Попробуй английское слово.</p>}</div>
      )}
    </form>
  );
}

function Found({ q }) {
  const [v, setV] = useState(q);
  useEffect(() => setV(q), [q]);
  const list = useMemo(() => find(v), [v]);
  // запрос остаётся в адресе, чтобы «Назад» из результата вернул тот же список
  const type = (t) => {
    setV(t);
    history.replaceState(null, "", "#/search" + (t.trim() ? "/" + encodeURIComponent(t.trim()) : ""));
  };
  return (
    <div className="page narrow">
      <h1>Поиск</h1>
      <input type="search" value={v} autoFocus aria-label="Поиск" placeholder="Например, duration" onChange={(e) => type(e.target.value)} />
      {v.trim() && !list.length && <p className="muted">Ничего не найдено. Попробуй английское слово.</p>}
      {list.length > 0 && (
        <div className="card">
          <Hits list={list} />
        </div>
      )}
    </div>
  );
}

const Lang = () => (
  <div className="lang" role="group" aria-label="Язык">
    {[
      ["ru", "RU"],
      ["en", "EN"],
    ].map(([k, l]) => (
      <button key={k} type="button" aria-pressed={(k === "en") === EN} onClick={() => setLang(k)}>
        {l}
      </button>
    ))}
  </div>
);

// Карточка в меню: недосмотренное видео или следующий урок
function Resume({ s }) {
  const v = Object.entries(s.videos)
    .filter(([, x]) => !x.done && x.t > 30)
    .sort((a, b) => b[1].ts - a[1].ts)[0];
  const next = nextLesson(s);
  let head, m, vid, p, title, href;
  if (v && VIDEOS[v[1].m]) {
    m = v[1].m;
    vid = VIDEOS[m].find((x) => x.id === v[0]);
    if (vid) [head, p, title, href] = ["Досмотреть", share(v[1], vid), titleOf(vid, m), `#/videos/${m}/${vid.id}`];
  }
  if (!vid && next) {
    m = next;
    vid = VIDEOS[m][0];
    [head, p, title, href] = ["Дальше по курсу", (s.lessons[m]?.step || 0) / (stepsOf(m).length - 1), MODULES[m].ru, `#/m/${m}`];
  }
  if (!vid) return null;
  return (
    <section className="resume">
      <h2>{head}</h2>
      <Cover v={vid} m={m} />
      <b>{title}</b>
      <span className="bar-cell">
        <Bar value={p} label={pct(p)} />
        <small>{pct(p)}</small>
      </span>
      <a className="btn main" href={href}>
        {p > 0 ? "Продолжить" : "Начать"}
      </a>
    </section>
  );
}

// Внешний Guard ловит ошибку в самом меню, внутренний — на странице
export default function App() {
  return (
    <Guard>
      <Shell />
    </Guard>
  );
}

function Shell() {
  const s = useStore();
  const saveFailed = useSaveFailed();
  const r = useRoute();
  const at = "#/" + (PARENT[r[0]] || r[0]);
  const due = dueErrors(s).length + dueCards(s).length;
  const stepping = (r[0] === "bank" && !!CASE[r[1]]) || (r[0] === "m" && r[2] !== "all" && !(r[2] === undefined && s.settings.view === "all"));
  const inExam = r[0] === "exam" && s.exam?.phase === "run";
  const [dark, setDark] = useState(document.documentElement.dataset.theme === "dark");

  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const f = () => {
      const t = s.settings.theme === "auto" ? (mq.matches ? "dark" : "light") : s.settings.theme;
      document.documentElement.dataset.theme = t;
      // строка браузера и рамка приложения — в цвет фона, как в index.html
      document.querySelector('meta[name="theme-color"]').content = t === "dark" ? "#171513" : "#FBF9F7";
      setDark(t === "dark");
    };
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [s.settings.theme]);

  // вкладка и история браузера называют страницу её заголовком
  useEffect(() => {
    const h = r[0] && document.querySelector("main h1")?.textContent;
    document.title = (h ? `${h} | ` : "") + "CFA Level I Studio";
  });

  const link = ([href, label, I]) => (
    <a key={href} href={href} aria-current={at === href ? "page" : undefined}>
      <I size={20} strokeWidth={1.9} aria-hidden="true" />
      <span>{label}</span>
      {href === "#/review" && due > 0 && <span className="badge">{due}</span>}
    </a>
  );

  return (
    <div className={`app ${inExam ? "focus" : ""} ${stepping ? "stepping" : ""}`}>
      {!inExam && (
        <nav className="side" aria-label="Разделы">
          <a className="brand" href="#/">
            CFA Level I Studio
          </a>
          {NAV.map(link)}
          <hr />
          {REF.map(link)}
          {r[0] && <Resume s={s} />}
        </nav>
      )}
      <div className="body">
        {!inExam && (
          <header className="top">
            <a className="btn small icon top-menu" href="#/more" aria-label="Все разделы">
              <Menu size={20} />
            </a>
            <a className="brand top-menu" href="#/">
              CFA Studio
            </a>
            <SearchBox />
            <a className="btn small icon top-find" href="#/search" aria-label="Поиск">
              <Glass size={19} />
            </a>
            <Lang />
            <button type="button" className="btn small icon top-theme" onClick={() => setSettings({ theme: dark ? "light" : "dark" })} aria-label={dark ? "Светлая тема" : "Тёмная тема"} title={dark ? "Светлая тема" : "Тёмная тема"}>
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <a className="btn small icon top-bell" href="#/review" aria-label={`На повторение сегодня: ${due}`} title={`На повторение сегодня: ${due}`}>
              <Bell size={19} />
              {due > 0 && <span className="badge">{due}</span>}
            </a>
          </header>
        )}
        <main>
          {saveFailed && (
            <p className="warn page" role="alert">
              Браузер не сохраняет прогресс: закончилось место или включён приватный режим. Скачай копию в настройках.
            </p>
          )}
          <Guard at={r.join("/")}>{page(r)}</Guard>
        </main>
      </div>
      {!inExam && (
        <nav className="tabs" aria-label="Разделы">
          {NAV.map((n) => link(n[0] === "#/review" ? [n[0], "Повтор", n[2]] : n))}
        </nav>
      )}
    </div>
  );
}
