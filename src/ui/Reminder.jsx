import { useState } from "react";
import { usePush, support, enable, changeHour, disable, test } from "../lib/push.js";

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

export function Reminder() {
  const on = usePush();
  const [hour, setHour] = useState(on?.hour || 20);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const can = support();

  const run = async (f, ok) => {
    setBusy(true);
    setMsg(null);
    try {
      await f();
      setMsg(ok && { ok: true, t: ok });
    } catch (e) {
      setMsg({ t: e.message });
      if (on) setHour(on.hour);
    } finally {
      setBusy(false);
    }
  };
  const pickHour = (ev) => {
    const h = +ev.target.value;
    setHour(h);
    if (on) run(() => changeHour(h), `Теперь в ${h}:00.`);
  };

  return (
    <section id="reminder" className="card">
      <h2>Напоминание</h2>
      <p>Уведомление придёт, только если за день не было ни одного ответа, карточки или шага урока.</p>
      {can === "install" && !on && (
        <>
          <p>На iPhone уведомления работают в приложении с экрана «Домой»:</p>
          <ol>
            <li>Открой этот сайт в Safari, нажми «Поделиться», затем «На экран „Домой“».</li>
            <li>Открой CFA Studio с экрана «Домой».</li>
            <li>Там открой меню, «Настройки» и включи напоминание.</li>
          </ol>
          <p className="muted">Приложение хранит прогресс отдельно от Safari. Если уже занимался здесь, скачай файл прогресса ниже и загрузи его в приложении.</p>
        </>
      )}
      {can === "no" && !on && <p className="warn">Этот браузер не умеет показывать уведомления. Подойдёт Chrome на Android или на компьютере, а на iPhone — приложение с экрана «Домой».</p>}
      {can === "denied" && !on && <p className="warn">Уведомления для этого сайта запрещены. Разреши их в настройках телефона или браузера и вернись сюда.</p>}
      {(can === "ok" || on) && (
        <>
          <label className="field">
            Во сколько
            <select value={hour} onChange={pickHour} disabled={busy}>
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {h}:00
                </option>
              ))}
            </select>
            <small>{on ? "Напоминание на этом устройстве включено." : "Напоминание на этом устройстве выключено."}</small>
          </label>
          <div className="btns">
            {on ? (
              <>
                <button className="btn" disabled={busy} onClick={() => run(test, "Отправлено. Уведомление должно появиться в течение минуты.")}>
                  Прислать пробное
                </button>
                <button className="btn" disabled={busy} onClick={() => run(disable, "Напоминание выключено.")}>
                  Выключить
                </button>
              </>
            ) : (
              <button className="btn main" disabled={busy} onClick={() => run(() => enable(hour), `Включено. Пришлю в ${hour}:00, если за день не позанимаешься.`)}>
                {busy ? "Включаю…" : "Включить"}
              </button>
            )}
          </div>
        </>
      )}
      {msg && (
        <p className={msg.ok ? "okmsg" : "warn"} role="status">
          {msg.t}
        </p>
      )}
      <p className="muted">Занимаешься ещё и на компьютере? Загрузи туда файл прогресса с этого устройства: тогда занятие на компьютере тоже засчитается. Серверу уходят адрес для уведомлений, день последнего занятия, название следующего урока и дата экзамена.</p>
    </section>
  );
}
