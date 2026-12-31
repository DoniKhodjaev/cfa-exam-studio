import { MODULES, TOPICS, topicOf, placeOf, ORDER } from "../lib/content.js";
import { VIDEOS, VIDEO_COUNT } from "../lib/videos.js";
import { useStore } from "../lib/store.js";
import { nextLesson } from "../lib/plan.js";
import { Player, VideoRows, Marks, share } from "../ui/Player.jsx";
import { Head, TopicIcon, dec } from "../ui/bits.jsx";

export function Videos({ m, vid, seek }) {
  const s = useStore();
  // без адреса открываем последнее начатое видео или следующий урок, у которого оно есть
  const recent = Object.entries(s.videos).sort((a, b) => b[1].ts - a[1].ts)[0];
  const id = [m, recent?.[1].m, nextLesson(s), ...ORDER].find((x) => VIDEOS[x]);
  const hours = Object.values(s.videos).reduce((a, x) => a + (x.done ? x.d || x.t : x.t), 0) / 3600;
  const list = VIDEOS[id];
  const v = list.find((x) => x.id === (vid || (!m && recent?.[0]))) || list[0];
  const t = topicOf(id);
  const marks = s.marks.filter((k) => k.v === v.id);
  const others = s.marks.filter((k) => k.v !== v.id);
  const nextM = ORDER.slice(ORDER.indexOf(id) + 1).find((x) => VIDEOS[x]);

  return (
    <div className="page dash">
      <div className="dash-main">
        <Head title="Видео" sub={`${VIDEO_COUNT} роликов YouTube к ${ORDER.length} модулям программы, все на английском. Это дополнение к урокам, смотреть их не обязательно.${hours ? ` Просмотрено ${dec(hours)} ч.` : ""}`} />
        <section className="card hero">
          <Player key={v.id + (seek || "")} m={id} v={v} seek={seek === undefined ? undefined : +seek || 0} />
          <div className="hero-b">
            <div>
              <p className="muted">{placeOf(id)}</p>
              <h2>{MODULES[id].ru}</h2>
              <p>{MODULES[id].simple}</p>
            </div>
            <div className="btns">
              <a className="btn main" href={`#/m/${id}`}>
                Открыть урок
              </a>
              {nextM && (
                <a className="btn" href={`#/videos/${nextM}`}>
                  Следующий модуль
                </a>
              )}
            </div>
          </div>
        </section>
        <section className="card">
          <h2>Закладки</h2>
          {s.marks.length === 0 && <p className="muted">Во время просмотра нажми «Закладка»: момент сохранится здесь, к нему можно добавить заметку.</p>}
          <Marks list={marks} />
          {others.length > 0 && marks.length > 0 && <h3>В других видео</h3>}
          <Marks list={others} showTitle />
        </section>
        <section>
          <h2>Темы</h2>
          <ul className="topics">
            {TOPICS.map((x) => {
              const all = x.ids.flatMap((k) => VIDEOS[k]);
              return (
                <li key={x.code}>
                  <a href={`#/videos/${x.ids[0]}`} aria-current={x.code === t.code ? "true" : undefined}>
                    <TopicIcon code={x.code} />
                    <b>{x.ru}</b>
                    <small>
                      {all.filter((y) => share(s.videos[y.id], y) === 1).length} из {all.length}
                    </small>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <aside className="dash-side">
        <section className="card">
          <h2>К этому модулю</h2>
          <VideoRows m={id} list={list} cur={v.id} />
        </section>
        <section className="card">
          <h2>{t.ru}</h2>
          <ul className="path">
            {t.ids.map((k) => (
              <li key={k} className={k === id ? "cur" : ""}>
                <a href={`#/videos/${k}`}>
                  <span className={`mark ${VIDEOS[k].some((y) => s.videos[y.id]?.done) ? "k-passed" : "k-new"}`} aria-hidden="true">
                    {k.slice(2)}
                  </span>
                  <span>
                    <b>{MODULES[k].ru}</b>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
}
