import { memo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { MODULES } from "./content.js";
import { EN, nb } from "./t.js";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cache = new Map();

// Названия из нескольких букв (ModDur, NPV) — прямым шрифтом, а не как произведение переменных
const upright = (t) =>
  t.replace(/\\(?:text|mathrm|operatorname|begin|end)\{[^{}]*\}|\\[a-zA-Z]+|[A-Za-z]{3,}|[A-Z]{2,}/g, (w) => (w[0] === "\\" ? w : `\\mathrm{${w}}`));

export function tex(t, display = false) {
  const k = (display ? "D" : "I") + t;
  if (!cache.has(k)) cache.set(k, katex.renderToString(upright(t), { displayMode: display, throwOnError: false, strict: false }));
  return cache.get(k);
}

// [[QM2]] → ссылка с названием урока
const lesson = (id) => {
  const t = esc(MODULES[id]?.ru || id);
  return `<a href="#/m/${id}">${EN ? `“${t}”` : `«${t}»`}</a>`;
};

// Формула — это плитки .katex-base, клавиша — тоже плитка. У края плитки браузер разрешает перенос даже перед точкой и тире,
// поэтому последнюю плитку и знак после неё держим в одной неразрывной обёртке. Остальную формулу можно переносить, как раньше.
const TILE = '<span class="katex-base">';
// Короткую формулу не переносим совсем: «1 +» в конце строки и «R» в начале следующей читать трудно
const seen = (html) => html.slice(html.lastIndexOf("katex-html")).replace(/^[^>]*>|<[^>]*>|\u200b/g, "").replace(/&\w+;/g, "-");
const whole = (html) => html.lastIndexOf(TILE) > html.indexOf(TILE) && seen(html).length <= 12;
function glue(html, end, mark) {
  const i = html.lastIndexOf(TILE), many = i > html.indexOf(TILE) && !whole(html);
  const head = many ? html.slice(0, i) + "</span></span>" : "";
  const tail = many ? '<span class="katex"><span class="katex-html" aria-hidden="true">' + html.slice(i) : html;
  return `${head}${end}<span class="nowrap">${end.replace("/", "")}${tail}${end}${mark}</span>`;
}

export function inlineHtml(s) {
  // формулы, клавиши и ссылки прячем за метками, чтобы жирный и курсив могли идти поверх них
  const kept = [];
  const keep = (p) => {
    const inner = p.slice(1, -1);
    kept.push(p[0] === "$" ? tex(inner) : p[0] === "[" ? lesson(p.slice(2, -2)) : `<kbd>${esc(inner)}</kbd>`);
    return `\0${kept.length - 1}\0`;
  };
  return esc(nb(s.replace(/\$[^$]+\$|`[^`]+`|\[\[\w+\]\]/g, keep)))
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/(^|[^A-Za-zА-Яа-я_])([A-Za-zσβρ]{1,3})_([A-Za-z0-9ε]{1,5})(?![A-Za-z_])/g, "$1$2<sub>$3</sub>")
    .replace(/\*(?=\S)([^*]+?)\*/g, "<em>$1</em>")
    .replace(/\0(\d+)\0(<\/b>|)([.,;:!?)»”%]+|\u00a0—)/g, (m, i, end, mark) => (kept[i][1] === "a" ? m : glue(kept[i], end, mark)))
    .replace(/\0(\d+)\0/g, (_, i) => (whole(kept[i]) ? `<span class="whole">${kept[i]}</span>` : kept[i]));
}

export const T = memo(function T({ s, as: Tag = "span", ...rest }) {
  return <Tag {...rest} dangerouslySetInnerHTML={{ __html: inlineHtml(s) }} />;
});
export const Tex = memo(function Tex({ t, display }) {
  return <span className={display ? "tex-block" : undefined} dangerouslySetInnerHTML={{ __html: tex(t, display) }} />;
});
