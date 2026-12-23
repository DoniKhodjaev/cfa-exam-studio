import { memo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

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

export function inlineHtml(s) {
  return s
    .split(/(\$[^$]+\$|`[^`]+`)/)
    .map((p) => {
      if (p.length > 2 && p[0] === "$" && p.at(-1) === "$") return tex(p.slice(1, -1));
      if (p.length > 2 && p[0] === "`" && p.at(-1) === "`") return `<kbd>${esc(p.slice(1, -1))}</kbd>`;
      return esc(p)
        .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
        .replace(/(^|[^A-Za-zА-Яа-я_])([A-Za-zσβρ]{1,3})_([A-Za-z0-9ε]{1,5})(?![A-Za-z_])/g, "$1$2<sub>$3</sub>")
        .replace(/\*(?=\S)([^*]+?)\*/g, "<em>$1</em>");
    })
    .join("");
}

export const T = memo(function T({ s, as: Tag = "span", ...rest }) {
  return <Tag {...rest} dangerouslySetInnerHTML={{ __html: inlineHtml(s) }} />;
});
export const Tex = memo(function Tex({ t, display }) {
  return <span className={display ? "tex-block" : undefined} dangerouslySetInnerHTML={{ __html: tex(t, display) }} />;
});
