import * as A from "./a.jsx";
import * as B from "./b.jsx";
import * as C from "./c.jsx";
import { FIG_NAMES } from "../lib/fig-names.js";

const all = { ...A, ...B, ...C };
export const FIGS = Object.fromEntries(FIG_NAMES.map((n) => [n, all[n[0].toUpperCase() + n.slice(1)]]));
export default function Figure({ name }) {
  const Chart = FIGS[name];
  return Chart ? <Chart /> : null;
}
