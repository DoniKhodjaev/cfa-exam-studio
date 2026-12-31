import { useState } from "react";
import { MODULES, TOPIC } from "../lib/content.js";
import { Head } from "../ui/bits.jsx";
import { Fig } from "../ui/Fig.jsx";

// Первый урок, где встречается график
const LIST = Object.values(TOPIC).map((t) => ({ t, items: t.ids.flatMap((id) => MODULES[id].blocks.filter((b) => b.t === "fig").map((b) => ({ id, name: b.s }))) })).filter((g) => g.items.length);

export default function Figures() {
  const [code, setCode] = useState(LIST[0].t.code);
  const g = LIST.find((x) => x.t.code === code);
  return (
    <div className="page stepper">
      <Head title="Графики" sub="Все интерактивные графики из уроков. Удобно, чтобы освежить тему за минуту." />
      <div className="chips">
        {LIST.map(({ t }) => (
          <button key={t.code} type="button" className="chip" aria-pressed={t.code === code} onClick={() => setCode(t.code)}>
            {t.ru}
          </button>
        ))}
      </div>
      {g.items.map(({ id, name }) => (
        <div key={id + name}>
          <Fig name={name} />
          <p>
            <a href={`#/m/${id}`}>Урок: {MODULES[id].ru}</a>
          </p>
        </div>
      ))}
    </div>
  );
}
