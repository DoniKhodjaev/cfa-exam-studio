// Вписывает в dist/sw.js список файлов сборки и саму страницу: по ним работает офлайн-копия сайта.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PLACE = /^const BUILD = .*$/m;

export function stamp(dir) {
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(join(dir, "/").length).replaceAll("\\", "/"))
    .filter((f) => !/\.(woff|ttf)$|^sw\.js$|^index\.html$/.test(f)) // браузеры с service worker берут woff2
    .sort();
  const page = readFileSync(join(dir, "index.html"), "utf8");
  const hash = createHash("sha256").update(page);
  for (const f of files) hash.update(f).update(readFileSync(join(dir, f)));
  const sw = join(dir, "sw.js");
  const code = readFileSync(sw, "utf8");
  if (!PLACE.test(code)) throw new Error("В sw.js нет строки const BUILD");
  writeFileSync(sw, code.replace(PLACE, () => `const BUILD = ${JSON.stringify({ version: hash.digest("hex").slice(0, 8), files, page })};`));
}

export default () => ({ name: "offline", apply: "build", writeBundle: ({ dir }) => stamp(dir) });
