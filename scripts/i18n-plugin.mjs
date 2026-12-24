// Babel: строки с кириллицей в src/ → __t("ключ", "строка", …аргументы).
// Комментарий /* raw */ перед строкой оставляет её как есть.
import { hash } from "../src/lib/t.js";

const CY = /[А-Яа-яЁё]/;
const jsxText = (v) => {
  // те же правила пробелов, что и в JSX
  const L = v.split(/\r\n|\n|\r/);
  let last = 0;
  L.forEach((l, i) => /[^ \t]/.test(l) && (last = i));
  let out = "";
  L.forEach((l, i) => {
    let s = l.replace(/\t/g, " ");
    if (i > 0) s = s.replace(/^ +/, "");
    if (i < L.length - 1) s = s.replace(/ +$/, "");
    if (s) out += s + (i !== last ? " " : "");
  });
  return out;
};

export default function plugin(found) {
  return ({ types: t }) => {
    const raw = (p) => (p.node.leadingComments || []).some((c) => c.value.trim() === "raw");
    const call = (state, s, args = []) => {
      const key = hash(s);
      found?.(key, s, state.filename || state.file?.opts?.filename, args);
      state.need = true;
      const n = t.callExpression(t.identifier("__t"), [Object.assign(t.stringLiteral(key), { done: true }), Object.assign(t.stringLiteral(s), { done: true }), ...args]);
      return n;
    };
    return {
      name: "cfa-i18n",
      visitor: {
        Program: {
          exit(p, state) {
            if (state.need) p.node.body.unshift(t.importDeclaration([t.importSpecifier(t.identifier("__t"), t.identifier("__t"))], t.stringLiteral("@/lib/t.js")));
          },
        },
        StringLiteral(p, state) {
          if (p.node.done || !CY.test(p.node.value) || raw(p)) return;
          const P = p.parent;
          if (t.isImportDeclaration(P) || (t.isObjectProperty(P) && P.key === p.node && !P.computed)) return;
          const c = call(state, p.node.value);
          p.replaceWith(t.isJSXAttribute(P) ? t.jsxExpressionContainer(c) : c);
          p.skip();
        },
        TemplateLiteral(p, state) {
          if (!p.node.quasis.some((q) => CY.test(q.value.cooked)) || raw(p) || t.isTaggedTemplateExpression(p.parent)) return;
          const s = p.node.quasis.map((q, i) => q.value.cooked + (i < p.node.expressions.length ? `‹${i}›` : "")).join("");
          p.replaceWith(call(state, s, p.node.expressions));
        },
        JSXText(p, state) {
          if (!CY.test(p.node.value)) return;
          p.replaceWith(t.jsxExpressionContainer(call(state, jsxText(p.node.value))));
        },
      },
    };
  };
}
