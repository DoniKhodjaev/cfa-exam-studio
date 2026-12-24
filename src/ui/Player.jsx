// Видео YouTube внутри платформы: обложка → плеер, место просмотра и закладки сохраняются.
import { useEffect, useRef, useState } from "react";
import { Bookmark, Check, ExternalLink, Play, Trash2 } from "lucide-react";
import { MODULES } from "../lib/content.js";
import { VIDEOS, thumb } from "../lib/videos.js";
import { LANG } from "../lib/t.js";
import { get, useStore, saveVideo, setWatched, addMark, noteMark, dropMark } from "../lib/store.js";
import { mmss, Bar } from "./bits.jsx";

let api = null;
function loadApi() {
  return (api ||= new Promise((ok, no) => {
    if (window.YT?.Player) return ok(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      ok(window.YT);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = no;
    document.head.append(s);
    setTimeout(no, 10000);
  }).catch((e) => {
    api = null;
    throw e;
  }));
}

export const titleOf = (v, m) => v.title || MODULES[m].en;
export const share = (x, v) => (!x ? 0 : x.done ? 1 : Math.min(0.99, x.t / (x.d || v?.sec || 1)));

export function Cover({ v, m, big }) {
  const s = useStore();
  const p = share(s.videos[v.id], v);
  return (
    <span className="cover">
      <img src={thumb(v.id, big)} alt="" loading="lazy" onError={(e) => (e.target.style.visibility = "hidden")} />
      {v.sec > 0 && <small>{mmss(v.sec)}</small>}
      {p > 0 && <i style={{ width: `${p * 100}%` }} />}
      {p === 1 && (
        <b className="tick">
          <Check size={13} strokeWidth={3} aria-label="Просмотрено" />
        </b>
      )}
    </span>
  );
}

// Экран с роликом. seek — секунда, с которой открыть (из закладки)
export function Player({ m, v, seek }) {
  const s = useStore();
  const [st, setSt] = useState(seek !== undefined ? "load" : "idle"); // idle, load, on, plain
  const [code, setCode] = useState(0); // ответ YouTube, если ролик не пошёл
  const box = useRef(null);
  const yt = useRef(null);
  const saved = s.videos[v.id];
  const title = titleOf(v, m);

  useEffect(() => {
    if (st === "idle") return;
    let dead = false;
    let timer = 0;
    const el = document.createElement("div");
    box.current.replaceChildren(el);
    const start = Math.floor(seek ?? (saved && !saved.done && saved.t > 10 ? saved.t - 3 : 0));
    const tick = () => {
      const p = yt.current;
      if (!p?.getCurrentTime) return;
      const t = p.getCurrentTime() || 0;
      const d = p.getDuration() || 0;
      if (t > 0) saveVideo(v.id, m, t, d, d > 0 && t / d > 0.93);
    };
    // обычная вставка: место просмотра не запоминает, зато не зависит от скрипта YouTube
    const plain = (host) => {
      const f = document.createElement("iframe");
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.title = title;
      f.src = `https://www.${host}/embed/${v.id}?autoplay=1&playsinline=1&rel=0&start=${start}&hl=${LANG}`;
      box.current?.replaceChildren(f);
      setSt("plain");
    };
    loadApi()
      .then((YT) => {
        if (dead) return;
        yt.current = new YT.Player(el, {
          host: "https://www.youtube-nocookie.com",
          videoId: v.id,
          width: "100%",
          height: "100%",
          playerVars: { autoplay: 1, playsinline: 1, rel: 0, start, hl: LANG },
          events: {
            onReady: (e) => {
              if (dead) return;
              setSt("on");
              e.target.playVideo?.();
            },
            onStateChange: (e) => {
              clearInterval(timer);
              if (e.data === 1) timer = setInterval(tick, 4000);
              else if (e.data === 2) tick();
              else if (e.data === 0) saveVideo(v.id, m, v.sec || saved?.d || 0, v.sec || saved?.d || 0, true);
            },
            onError: (e) => {
              if (dead) return;
              clearInterval(timer);
              yt.current = null;
              setCode(e.data);
              plain("youtube.com");
            },
          },
        });
      })
      .catch(() => !dead && plain("youtube-nocookie.com"));
    return () => {
      dead = true;
      clearInterval(timer);
      tick();
      yt.current?.destroy?.();
      yt.current = null;
    };
  }, [st === "idle", v.id, seek]);

  const bookmark = () => addMark(v.id, m, yt.current?.getCurrentTime?.() || get().videos[v.id]?.t || 0);

  return (
    <div className="player">
      <div className="screen">
        <div ref={box} className="screen-box" />
        {st === "idle" && (
          <button type="button" className="screen-start" onClick={() => setSt("load")} aria-label={`Смотреть: ${title}`}>
            <img src={thumb(v.id, true)} alt="" onError={(e) => (e.target.style.visibility = "hidden")} />
            <span className="screen-play">
              <Play size={30} fill="currentColor" strokeWidth={0} />
            </span>
            {saved?.t > 10 && !saved.done && <span className="screen-from">Продолжить с {mmss(saved.t)}</span>}
          </button>
        )}
      </div>
      {code > 0 && (
        <p className="muted">
          Если ролик не запускается, <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer">открой его на YouTube</a>. Код ответа: {code}.
        </p>
      )}
      <div className="player-row">
        <div>
          <b>{title}</b>
          <small>
            {v.by}
            {v.year ? `, программа ${v.year} года` : ""}
            {v.sec > 0 && `, ${mmss(v.sec)}`}
          </small>
        </div>
        <div className="player-btns">
          {st !== "idle" && st !== "plain" && (
            <button type="button" className="btn small" onClick={bookmark}>
              <Bookmark size={16} /> Закладка
            </button>
          )}
          <button type="button" className="btn small" aria-pressed={!!saved?.done} onClick={() => setWatched(v.id, m, !saved?.done)}>
            <Check size={16} /> {saved?.done ? "Просмотрено" : "Отметить"}
          </button>
          <a className="btn small icon" href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer" aria-label="Открыть на YouTube" title="Открыть на YouTube">
            <ExternalLink size={16} />
          </a>
        </div>
      </div>
    </div>
  );
}

export function VideoRows({ m, list, cur, onPick }) {
  const s = useStore();
  return (
    <ul className="vrows">
      {list.map((v) => {
        const p = share(s.videos[v.id], v);
        return (
          <li key={v.id}>
            <a href={`#/videos/${m}/${v.id}`} aria-current={cur === v.id ? "true" : undefined} onClick={onPick && ((e) => (e.preventDefault(), onPick(v)))}>
              <Cover v={v} m={m} />
              <span className="vrows-t">
                <b>{titleOf(v, m)}</b>
                <small>
                  {v.by}
                  {p > 0 && p < 1 && `, ${Math.round(p * 100)}%`}
                </small>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

// Плеер и другие ролики модуля прямо в уроке
export function LessonVideo({ id }) {
  const list = VIDEOS[id] || [];
  const [cur, setCur] = useState(list[0]);
  if (!cur) return null;
  return (
    <section className="lesson-video">
      <Player key={cur.id} m={id} v={cur} />
      {list.length > 1 && <VideoRows m={id} list={list} cur={cur.id} onPick={setCur} />}
    </section>
  );
}

export function Marks({ list, showTitle }) {
  if (!list.length) return null;
  return (
    <ul className="marks">
      {[...list]
        .sort((a, b) => (showTitle ? b.ts - a.ts : a.t - b.t))
        .map((k) => {
          const v = VIDEOS[k.m]?.find((x) => x.id === k.v);
          return (
            <li key={k.ts}>
              <a className="tnum" href={`#/videos/${k.m}/${k.v}/${k.t}`}>
                {mmss(k.t)}
              </a>
              <span>
                <label>
                  <span className="vh">Заметка к закладке {mmss(k.t)}</span>
                  <input value={k.note} placeholder="О чём этот момент" onChange={(e) => noteMark(k.ts, e.target.value)} />
                </label>
                {showTitle && v && <small>{titleOf(v, k.m)}</small>}
              </span>
              <button type="button" className="btn small icon" onClick={() => dropMark(k.ts)} aria-label={`Удалить закладку ${mmss(k.t)}`}>
                <Trash2 size={16} />
              </button>
            </li>
          );
        })}
    </ul>
  );
}

export const VideoBar = ({ x, v }) => <Bar value={share(x, v)} label={`${Math.round(share(x, v) * 100)}%`} />;
