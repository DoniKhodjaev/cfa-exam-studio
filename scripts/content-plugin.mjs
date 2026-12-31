// Делит тексты уроков на две части. «файл.txt?core» — заголовки, цели, формулы, термины и вопросы: они нужны
// на всех страницах. «файл.txt?theory» — сама теория: её много, и она загружается, когда открывают урок.
import { existsSync, readFileSync } from "node:fs";
import { hash } from "../src/lib/t.js";

export function splitText(text) {
  const core = [];
  const theory = [];
  let mode = "theory";
  for (const line of text.split("\n")) {
    if (line.startsWith("@@ ")) {
      mode = "theory";
      core.push(line);
      theory.push(line);
    } else if (line.startsWith("== ")) {
      mode = line.slice(3).trim();
      core.push(line);
    } else if (line.startsWith("#= ")) (mode === "theory" ? theory : core).push(""); // пустая строка: примеры до и после не должны слипнуться
    else if (mode !== "theory" || /^(%%|%\+|<<) /.test(line)) core.push(line);
    else {
      if (/^(##|@fig) /.test(line)) core.push(line);
      theory.push(line);
    }
  }
  return { core: core.join("\n"), theory: theory.join("\n") };
}

// Строки словаря «ключ|перевод», которые нужны каждой части. Переводы удалённых строк никуда не попадают
export function splitDict(dict, text) {
  const lines = dict.split("\n").filter(Boolean);
  const pick = (part) => {
    const keys = new Set(part.split("\n").map((l) => hash(l.trimEnd())));
    return lines.filter((l) => keys.has(l.slice(0, l.indexOf("|")))).join("\n");
  };
  const { core, theory } = splitText(text);
  return { core: pick(core), theory: pick(theory) };
}

export default () => ({
  name: "content",
  enforce: "pre",
  load(id) {
    const [file, part] = id.split("?");
    if (!/\/content\/.+\.txt$/.test(file) || !/^(core|theory)$/.test(part)) return;
    const text = readFileSync(file, "utf8");
    const en = file.includes("/content/en/");
    const src = file.replace("/content/en/", "/content/");
    // вопросы, разборы и вступления лежат в своих папках, теории в них нет
    const parts = !en ? splitText(text) : existsSync(src) ? splitDict(text, readFileSync(src, "utf8")) : { core: text, theory: "" };
    if (en && existsSync(src)) this.addWatchFile(src);
    return `export default ${JSON.stringify(parts[part])}`;
  },
});
