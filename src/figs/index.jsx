import * as A from "./a.jsx";
import * as B from "./b.jsx";
import { FIG_NAMES } from "../lib/fig-names.js";

const all = { ...A, ...B };
export const FIGS = Object.fromEntries(FIG_NAMES.map((n) => [n, all[n[0].toUpperCase() + n.slice(1)]]));
export default function Figure({ name }) {
  const C = FIGS[name];
  return C ? <C /> : null;
}
