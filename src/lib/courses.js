// Курсы и материалы. Цены на 24 декабря 2026 года.
// Пункт: [название, адрес, цена, описание]
export const CHECKED = "24 декабря 2026 года";

export const GROUPS = [
  {
    h: "Весь экзамен, бесплатно",
    items: [
      ["Ryan O'Connell, CFA", "https://ryanoconnellfinance.com/cfa/exam-2027/level-1/?guide=2027", "", "115 видео на 17 часов, разложены по модулям 2027 года. Это выборка, а не вся программа. Ссылка на нужное место есть в конце каждого урока."],
      ["FinQuiz, полный курс", "https://www.finquiz.com/cfa-level-1-full-course-playlist/", "", "Плейлист лекций на YouTube по всем десяти темам, обновлён под 2027 год."],
      ["FreeFellow", "https://freefellow.org/free/cfa-level-1/", "", "2 796 вопросов с решениями и 105 уроков. Нужен аккаунт, есть лимит вопросов в неделю. Хорош, когда здешние вопросы закончатся."],
      ["300Hours, пробный экзамен", "https://300hours.com/free-cfa-level-1-mock-exam/", "", "90 вопросов на 2 часа 15 минут, как одна сессия экзамена. Результат приходит на почту. Составлен по программе 2026 года, поэтому пара тем может не совпасть."],
      ["Kaplan Schweser, вебинары", "https://schweser.com/cfa/webinars", "", "Отдельные записи по этике, отложенным налогам и процентным деривативам."],
      ["IFT World", "https://ift.world", "один раздел бесплатно", "После регистрации открывают курс по одной теме. Объясняют просто, удобно для первого знакомства."],
      ["Официальный план тем 2027 года", "https://www.cfainstitute.org/sites/default/files/2027levelitopicoutline_online.pdf", "", "Все 102 модуля и цели обучения. По нему построены уроки здесь."],
      ["Калькулятор на экзамене", "https://www.cfainstitute.org/sites/default/files/docs/programs/cfa-program/candidate-resources/mastering-your-calculator-for-the-cfa-exam.pdf", "", "Памятка CFA Institute по BA II Plus и HP 12C: какие функции нужны и как их включать."],
    ],
  },
  {
    h: "С преподавателем и на русском",
    items: [
      ["ВШЭ, подготовка к CFA Level 1", "https://www.hse.ru/edu/dpo/486194552", "259 000 ₽, онлайн 233 100 ₽", "Старт 3 февраля 2027 года, 5 месяцев, 216 часов занятий: суббота и один вечер в неделю по Москве. Преподают на русском, учебники на английском. Заканчивается до августовского экзамена."],
      ["IBS Tashkent", "https://www.ibs-tashkent.uz/cfa_ru.php", "1 500 USD", "Ташкент, очно или онлайн. 25 занятий по 3 часа, 4–6 месяцев. Дату старта и язык уточни по телефону +998 97 170-09-41."],
      ["SF Education через Lerna", "https://sf-education.lerna.uz/cfa/", "1 021 387 сум в месяц, 18 месяцев", "Онлайн, 4 месяца, 14 модулей, 2 пробных экзамена. Всего около 18,4 млн сум со скидкой."],
      ["SF Education, мини-курс", "https://sf.education/freecourse/cfafree-new", "бесплатно", "Доступ на 48 часов к части курса. Удобно, чтобы понять, подходит ли подача, до оплаты полного."],
      ["EY Academy Eurasia", "https://eyacademyeurasia.com/international-certifications/tproduct/792003619-382653346942-cfa-level-i", "540 000 тенге", "Среди городов есть Ташкент. Даты и формат на сайте не указаны, нужно спрашивать."],
    ],
  },
  {
    h: "Входит в регистрацию на экзамен",
    items: [
      ["CFA Institute Learning Ecosystem", "https://www.cfainstitute.org/programs/cfa-program", "в цене экзамена", "Учебники, больше 1 000 официальных вопросов и 2 пробных экзамена. Начинай с этих вопросов сразу после регистрации."],
    ],
  },
  {
    h: "Платно, если не хватит",
    note: "От дешёвых к дорогим. Полный курс нужен только один.",
    items: [
      ["Salt Solutions, Focus Express", "https://saltsolutions.com", "169 USD", "Повторение за 45 дней: обзоры тем, тесты, пробные экзамены. Для последних недель перед экзаменом."],
      ["IFT, High-Yield", "https://ift.world/product-category/2026-lev1", "199 USD", "Короткий курс по самому важному: видео, конспект, вопросы. Тоже для повторения."],
      ["PrepNuggets, Essentials", "https://prepnuggets.com/cfa-level-i", "279 USD", "Анимированные уроки примерно по 15 минут, больше 800 вопросов, 1 пробный экзамен."],
      ["IFT, Basic", "https://ift.world/product/l1-basic-package-2027/", "299 USD", "Больше 140 часов видео и около 1 000 вопросов. Пробных экзаменов в пакете нет."],
      ["CFA Institute, Practice Pack", "https://www.cfainstitute.org/programs/cfa-program/candidate-resources/practice-pack/cfa-program-practice-pack-level-i-august-2027", "299 USD", "Ещё 1 000 официальных вопросов и 5 пробных экзаменов для августа 2027 года. Ближе всего к настоящему экзамену."],
      ["AnalystPrep", "https://analystprep.com/cfa-level-1-video-lessons", "349–599 USD", "Дешёвый пакет — вопросы и 5 пробных экзаменов, дорогой — ещё 60 часов видео и конспекты."],
      ["UWorld", "https://finance.uworld.com/cfa/video-lectures/", "399–999 USD", "Больше 2 300 вопросов с подробным разбором. Видео — с пакета за 699 USD. Пробный период 7 дней."],
      ["Kaplan Schweser", "https://www.schweser.com/cfa/level-1/study-packages/essential", "429–1 499 USD", "Классика. В Basic видео, вопросы и 2 пробных экзамена, в Essential за 799 USD ещё конспекты SchweserNotes."],
      ["Mark Meldrum", "https://markmeldrum.com", "440 USD", "Подробные лекции, вопросы, пробные экзамены и лист формул. Много расчётов."],
      ["Salt Solutions, Complete", "https://saltsolutions.com", "599 USD", "Короткие видео, конспекты и пробные экзамены, доступ к уровню бессрочный. Пробный период 14 дней."],
    ],
  },
  {
    h: "Для работы и резюме",
    note: "К экзамену не обязательны. Бери по одному и после того, как втянешься в план.",
    items: [
      ["Credit Risk Analysis and Underwriting", "https://www.coursera.org/learn/credit-risk-analysis-and-underwriting", "Coursera", "6 часов: как разобрать корпоративного заёмщика и прийти к рейтингу. Продолжает «Разборы сделок»."],
      ["Foundations of Corporate Credit Risk Analysis", "https://www.futurelearn.com/courses/foundations-of-corporate-credit-risk-analysis", "FutureLearn", "2 недели по 2 часа. Начальный уровень, того же автора."],
      ["Corporate Finance Institute", "https://corporatefinanceinstitute.com/courses/", "подписка", "Модели в Excel, оценка, банковский кредит. Здесь же сертификат FMVA. Часто бывают скидки."],
      ["Математика для финансов, MIT 18.642", "https://ocw.mit.edu/courses/18-642-topics-in-mathematics-with-applications-in-finance-fall-2024/", "бесплатно", "Вероятность, случайные процессы, модели риска. Нужна высшая математика. Проверка для тех, кто думает о работе кванта."],
    ],
  },
];

// По одному курсу на тему экзамена. num — вопросов по теме во FreeFellow
const FF = "https://freefellow.org/free/cfa-level-1/";
export const BY_TOPIC = {
  QM: { ff: "quantitative-methods/", num: 328, items: [["Khan Academy, статистика и вероятность", "https://www.khanacademy.org/math/statistics-probability", "Если распределения и проверка гипотез даются тяжело."]] },
  EC: { ff: "economics/", num: 205, items: [["Khan Academy, макроэкономика", "https://www.khanacademy.org/economics-finance-domain/macroeconomics", "Короткие видео про ВВП, инфляцию, денежную и бюджетную политику."]] },
  CF: { ff: "corporate-issuers/", num: 190, items: [["Дамодаран, Corporate Finance", "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/webcastcfonline.htm", "36 видео по 12–20 минут, к каждому слайды и тест с ответами."]] },
  FS: { ff: "financial-statement-analysis/", num: 328, items: [["Wharton, Introduction to Financial Accounting", "https://www.coursera.org/learn/wharton-accounting", "Учёт с нуля до отчёта о движении денег. На Coursera бесплатный просмотр бывает не всегда, тогда есть пробный период."]] },
  EQ: { ff: "equity-investments/", num: 358, items: [["Дамодаран, Valuation", "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/webcastvalonline.htm", "Оценка компаний: DCF, мультипликаторы, рост. Глубже, чем нужно для Level I."]] },
  FI: { ff: "fixed-income/", num: 394, items: [["MIT 15.401, Fixed-Income Securities", "https://ocw.mit.edu/courses/15-401-finance-theory-i-fall-2008/resources", "Лекции Эндрю Ло об облигациях и задачи с решениями."]] },
  DE: { ff: "derivatives/", num: 235, items: [["Khan Academy, деривативы", "https://www.khanacademy.org/economics-finance-domain/core-finance/derivative-securities", "Опционы, фьючерсы и свопы на простых примерах."]] },
  AL: { ff: "alternative-investments/", num: 186, items: [] },
  PC: {
    ff: "portfolio-management/",
    num: 241,
    items: [
      ["Йель, Financial Markets", "https://online.yale.edu/courses/financial-markets", "Роберт Шиллер, 33 часа, есть русские субтитры. Общая картина рынков. Бесплатно или до 49 USD, зависит от страны."],
      ["MIT 15.401, Portfolio Theory", "https://ocw.mit.edu/courses/15-401-finance-theory-i-fall-2008/pages/video-lectures-and-slides/portfolio-theory", "Три лекции о портфеле, дальше CAPM."],
    ],
  },
  ET: {
    ff: "ethical-and-professional-standards/",
    num: 331,
    items: [
      ["Standards of Practice Handbook", "https://cfainstitute.org/standards/professionals/code-ethics-standards", "Первоисточник по этике, 12-е издание. Примеры оттуда стоит прочитать все."],
      ["Ethics in Practice Casebook", "https://www.cfainstitute.org/insights/professional-learning/ethics-resources", "Больше 100 ситуаций с разбором от CFA Institute."],
    ],
  },
};
export const ffLink = (code) => FF + BY_TOPIC[code].ff;
