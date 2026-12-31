import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { AppState, MediaItem, Question, Round } from '../core/types';
import { activeQs, blitzPack, curQ, curRound, isSolo, nextVideo, openQ, ranking, fallbackAlt, timerLeft, valueOf } from '../core/game';
import { fmt, plural } from '../core/tools';
import { Clip, type ClipStatus } from './Clip';
import { Confetti, Picture, Score, ScoreBar, Snow, useMediaUrl } from './bits';
import { sfx } from './sfx';
import { DrawScene, Welcome } from './Show';
import { CheckScene, EntryScene, OrderScene } from './Rounds';
import { Gifts, Ground, Santa, Tree } from '../ui/Decor';

export const useTick = (on: boolean) => { const [, f] = useState(0); useEffect(() => { if (!on) return; const i = setInterval(() => f((n) => n + 1), 100); return () => clearInterval(i); }, [on]); };
const SPECIAL = { none: '', cat: 'Кот в мешке', auction: 'Аукцион', bonus: 'Бонусный вопрос', stake: 'Вопрос со ставкой' };
const SPECIAL_TXT = { none: '', cat: 'Вопрос достаётся одной команде. Кому — решает команда, выбравшая ячейку', auction: 'Команды торгуются: отвечает та, что поставит больше', bonus: 'Двойные баллы и никакого штрафа', stake: 'Команда сама назначает цену этому вопросу' };

/** Сцена 1920×1080, которая масштабируется под любое окно. */
/** ctl — сцена в руках ведущего: на ней можно вводить имена и нажимать ячейки. */
export function Stage({ s, live = false, ctl = false, onStatus }: { s: AppState; live?: boolean; ctl?: boolean; onStatus?: (c: ClipStatus, n: string) => void }) {
  const box = useRef<HTMLDivElement>(null); const [k, setK] = useState(0);
  useLayoutEffect(() => {
    const el = box.current!; const f = () => setK(Math.min(el.clientWidth / 1920, el.clientHeight / 1080));
    f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect();
  }, []);
  const g = s.game; const r = curRound(s); useSounds(s, live);
  const bar = s.settings.showScoresBar && s.teams.length > 0 && !['welcome', 'draw', 'lobby', 'winner'].includes(g.phase);
  return (
    <div className="stage-box" ref={box}>
      <div className={`stage phase-${g.phase}`} style={{ transform: `translate(-50%,-50%) scale(${k})`, '--accent': r?.accent ?? '#e9c46a' } as React.CSSProperties}>
        <div className="garland" aria-hidden>{Array.from({ length: 32 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 5) * 0.7}s`, top: 8 + Math.sin((i / 31) * Math.PI * 4) ** 2 * 18 }} />)}</div>
        {s.settings.snow && <Snow />}
        <Scenery phase={g.phase} />
        <div className="stage-in" key={g.phase + g.roundIdx}>{body(s, r, live, ctl, onStatus)}</div>
        <Clips s={s} live={live} onStatus={onStatus} />
        {bar && <ScoreBar s={s} />}
      </div>
    </div>
  );
}
function body(s: AppState, r: Round | undefined, live: boolean, ctl: boolean, onStatus?: (c: ClipStatus, n: string) => void) {
  switch (s.game.phase) {
    case 'welcome': return <Welcome s={s} />;
    case 'draw': return <DrawScene s={s} live={live} ctl={ctl} />;
    case 'lobby': return <Lobby s={s} />;
    case 'check': return r && <CheckScene r={r} />;
    case 'order': return <OrderScene s={s} live={live} ctl={ctl} />;
    case 'scores': return r?.paper ? <EntryScene s={s} r={r} ctl={ctl} /> : <Scores s={s} />;
    case 'winner': return <Winner s={s} />;
    case 'intro': return r && <Intro s={s} r={r} />;
    case 'board': return r && <Board s={s} r={r} ctl={ctl} />;
    case 'blitz': return r && <Blitz s={s} r={r} />;
    case 'question': return <Quest key={s.game.qId} s={s} live={live} onStatus={onStatus} />;
  }
}

/** Плееры живут отдельно от вопросов: следующий ролик готовится, пока идёт текущий вопрос. */
function Clips({ s, live, onStatus }: { s: AppState; live: boolean; onStatus?: (c: ClipStatus, n: string) => void }) {
  const g = s.game; const cur = g.phase === 'question' && g.special.shown ? curQ(s)?.q : undefined; const next = live && onStatus ? nextVideo(s) : undefined;
  const list = [cur, next].filter((q, i, a): q is Question => !!q?.clip && a.indexOf(q) === i); if (!list.length) return null;
  return <div className="clip-layer">{list.map((q) => { const m = s.media.find((x) => x.id === q.clip!.mediaId); if (!m) return null; const on = q === cur;
    return <Clip key={q.id + m.id + q.clip!.start} media={m} clip={q.clip!} active={on} playId={on ? g.clip.playId : 0} playing={on && g.clip.playing} alt={on ? g.clip.alt : false} live={live} revealed={on && g.revealed} volume={s.settings.volume}
      onStatus={on ? (c, n) => { onStatus?.(c, n); if (live && c === 'error' && m.altUrl && !g.clip.alt && q.clip!.audioOnly && onStatus) fallbackAlt(); } : undefined} />; })}</div>;
}
/** Зимний фон: на заставках полный, у вопросов только сугроб и ёлочка в углу. */
function Scenery({ phase }: { phase: string }) {
  const calm = ['question', 'board', 'blitz'].includes(phase);
  return <div className={`scenery ${calm ? 'calm' : ''} sc-${phase}`} aria-hidden><Ground forest={!calm} />{phase === 'winner' ? <><Tree className="t-left" /><Tree className="t-right" /><Santa className="s-win" /><Gifts className="g-win" /></> : phase === 'intro' ? <Santa className="s-intro" /> : calm && phase !== 'board' ? <Tree className="t-mini" /> : null}</div>;
}
function Lobby({ s }: { s: AppState }) {
  return <div className="lobby"><p className="kicker">{s.quiz.subtitle}</p><h1>{s.quiz.title}</h1>
    {s.teams.length > 0 && <div className="lobby-teams" data-n={Math.min(4, s.teams.length)}>{s.teams.map((t) => <div key={t.id} style={{ '--c': t.color } as React.CSSProperties}><h3>{t.name}</h3><p>{t.members.map((m) => m.name).join(', ')}</p></div>)}</div>}</div>;
}
function Intro({ s, r }: { s: AppState; r: Round }) {
  return <div className="intro"><div className="intro-num">{s.game.roundIdx + 1}</div><div><p className="kicker">Раунд {s.game.roundIdx + 1} из {s.quiz.rounds.length}</p><h1 className={r.title.length > 13 ? 'long' : ''}>{r.title}</h1><p className="lead">{r.description}</p><ul>{r.rules.split('\n').filter(Boolean).map((x, i) => <li key={i}>{x}</li>)}</ul></div></div>;
}
export function Timer({ s, big }: { s: AppState; big?: boolean }) {
  const t = s.game.timer; useTick(!!t.endsAt); const left = timerLeft(s.game); const p = t.dur ? left / t.dur : 0; const R = 52, C = 2 * Math.PI * R;
  return <div className={`timer ${big ? 'big' : ''} ${t.endsAt && left <= 5 ? 'hot' : ''} ${!t.endsAt ? 'still' : ''}`}><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r={R} /><circle className="arc" cx="60" cy="60" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - p)} /></svg><b>{Math.ceil(left)}</b></div>;
}
const sizeFor = (t: string, media: boolean) => { const n = t.length; const w = Math.max(...t.split(/\s+/).map((x) => x.length)); return media ? Math.min(n < 45 ? 56 : n < 90 ? 46 : 38, Math.floor(700 / w)) : n < 60 ? 88 : n < 110 ? 72 : n < 170 ? 60 : 50; };

function Quest({ s, live, onStatus }: { s: AppState; live: boolean; onStatus?: (c: ClipStatus, n: string) => void }) {
  useTick(!!s.game.timer.endsAt); const f = curQ(s); const g = s.game; if (!f) return <div className="lobby"><h1>Вопрос не найден</h1></div>;
  const { round: r, q, cat } = f; const list = activeQs(r); const no = list.findIndex((x) => x.id === q.id) + 1;
  const im = q.image && s.media.find((m) => m.id === q.image!.mediaId); const cl = q.clip && s.media.find((m) => m.id === q.clip!.mediaId);
  const val = valueOf(s, r, q); const buzzT = s.teams.find((t) => t.id === g.buzz.teamId);
  if (!g.special.shown) { const t = s.teams.find((x) => x.id === g.special.teamId);
    return <div className="special"><p className="kicker">{cat?.title ?? r.title}</p><h1>{SPECIAL[q.special]}</h1><p className="lead">{SPECIAL_TXT[q.special]}</p>{t && <div className="special-who" style={{ '--c': t.color } as React.CSSProperties}><b>{t.name}</b>{g.special.stake > 0 && <span>{fmt(g.special.stake)}</span>}</div>}</div>; }
  const hasMedia = !!(im || cl); const fin = r.type === 'final'; const ans = g.revealed && s.media.find((m) => m.id === q.answerImage?.mediaId);
  // на листках картинка открывается сама, но не до конца
  const auto = r.paper && !g.review && im ? Math.floor((1 - timerLeft(g) / Math.max(1, g.timer.dur)) * 3.99) : 0; const over = r.paper && !g.review && !g.autoT && !g.timer.endsAt && g.timer.left === 0;
  return (
    <div className={`quest ${hasMedia ? 'has-media' : ''}`}>
      <header><div>{r.paper ? <span className="count big">{g.review ? 'Ответ' : 'Вопрос'} {no} <small>из {list.length}</small></span> : <span className="pill">{cat?.title ?? r.title}</span>}{q.special === 'bonus' && <span className="pill gold">Бонус: ×2 без штрафа</span>}{!fin && !r.paper && <span className="cost">{fmt(val)} {plural(val, 'балл', 'балла', 'баллов')}</span>}</div>{!g.review && <div className="t-wrap">{over && <b>Время!</b>}<Timer s={s} /></div>}</header>
      <main>
        {hasMedia && <div className="media-frame">
          {im && q.image && <div className={cl ? 'pic-side' : 'pic-full'}><Picture media={im} img={q.image} stage={Math.max(g.revealStage, auto)} /></div>}
        </div>}
        <div className="q-text">
          <h2 style={{ fontSize: sizeFor(q.text, hasMedia) }}>{q.text}</h2>
          {q.options.length > 0 && !(g.revealed && hasMedia) && <div className="options">{q.options.map((o, i) => <div key={i} className={g.revealed ? (o === q.answer || q.answer.startsWith(o) || q.answer.toLowerCase().includes(o.toLowerCase()) ? 'right' : 'dim') : ''}>{s.settings.optionsLetters && <b>{'АБВГДЕЖЗ'[i]}</b>}{o}</div>)}</div>}
          {g.hints > 0 && !g.revealed && <ol className="hints">{q.hints.slice(0, g.hints).map((h, i) => <li key={i}>{h}</li>)}</ol>}
          {g.revealed && <div className="answer"><small>Ответ</small><strong style={{ fontSize: q.answer.length > 45 ? 46 : q.answer.length > 26 || hasMedia ? 54 : 76 }}>{q.answer}</strong>{ans && <AnswerPic m={ans} />}{q.explanation && <p className={q.explanation.length > 170 ? 'fine' : ''}>{q.explanation}</p>}</div>}
          {fin && !g.revealed && <div className="bets">{s.teams.map((t) => <span key={t.id} className={g.bets[t.id] !== undefined ? 'set' : ''} style={{ '--c': t.color } as React.CSSProperties}>{t.name}: {g.betsLocked ? fmt(g.bets[t.id] ?? 0) : g.bets[t.id] !== undefined ? 'ставка сделана' : 'думает'}</span>)}</div>}
        </div>
      </main>
      {buzzT && !g.revealed && <div className="buzzed" style={{ '--c': buzzT.color } as React.CSSProperties}>Отвечает <b>{buzzT.name}</b></div>}
    </div>
  );
}

function AnswerPic({ m }: { m: MediaItem }) { const { url } = useMediaUrl(m); return url ? <img className="answer-pic" src={url} alt={m.title} /> : null; }
function Board({ s, r, ctl }: { s: AppState; r: Round; ctl: boolean }) {
  const rows = Math.max(1, ...r.categories.map((c) => c.questions.length)); const ch = s.teams.find((t) => t.id === s.game.chooserId);
  return <div className="board-wrap"><header><h2>{r.title}</h2>{ch && <p>{r.mechanic === 'turn' ? 'Ходит ' : 'Выбирает '}<b style={{ color: ch.color }}>{ch.name}</b></p>}</header>
    <div className="board" style={{ gridTemplateColumns: `1.7fr repeat(${rows}, 1fr)`, fontSize: r.categories.length > 6 ? 28 : 34 }}>{r.categories.map((c) => [<div className="b-cat" key={c.id}>{c.title}</div>, ...Array.from({ length: rows }, (_, i) => { const q: Question | undefined = c.questions[i]; const can = ctl && q && !s.game.used[q.id]; return <div key={c.id + i} role={can ? 'button' : undefined} onClick={can ? () => openQ(q.id) : undefined} className={`b-cell ${!q ? 'none' : s.game.used[q.id] ? 'used' : ''} ${can ? 'can' : ''}`}>{q && !s.game.used[q.id] ? fmt(q.points || r.points) : ''}</div>; })])}</div></div>;
}
function Blitz({ s, r }: { s: AppState; r: Round }) {
  const b = s.game.blitz; const t = s.teams.find((x) => x.id === b.teamId);
  if (!t) return <div className="lobby"><p className="kicker">{r.title}</p><h1>Кто первый?</h1><p className="lead">{r.blitz.count} {plural(r.blitz.count, 'вопрос', 'вопроса', 'вопросов')} за {r.blitz.time} {plural(r.blitz.time, 'секунду', 'секунды', 'секунд')}</p></div>;
  const res = b.results[t.id]; const pack = blitzPack(r, s.game, t.id); const q = pack[b.idx]; const n = res?.filter(Boolean).length ?? 0;
  return <div className="blitz" style={{ '--c': t.color } as React.CSSProperties}><header><h3>{t.name}</h3><div className="dots">{Array.from({ length: r.blitz.count }, (_, i) => <i key={i} className={res?.[i] === true ? 'ok' : res?.[i] === false ? 'no' : b.running && i === b.idx ? 'cur' : ''} />)}</div></header>
    <Timer s={s} big />{b.running && q ? <h2 key={q.id} style={{ fontSize: sizeFor(q.text, false) }}>{q.text}</h2> : res && !b.running ? <h2>Верных ответов: {n}</h2> : <h2>Приготовьтесь</h2>}</div>;
}
function Scores({ s }: { s: AppState }) {
  const rk = ranking(s); const max = Math.max(1, ...rk.map((x) => x.score)); const h = Math.min(130, 760 / Math.max(1, rk.length));
  return <div className="scores"><h2>{s.game.roundIdx + 1 >= s.quiz.rounds.length ? 'Итоговый счёт' : `Счёт после раунда ${s.game.roundIdx + 1}`}</h2><div className="score-list" style={{ height: h * rk.length }}>{s.teams.map((t) => { const i = rk.findIndex((x) => x.team.id === t.id); const x = rk[i]; return <div key={t.id} className="score-row" style={{ '--c': t.color, transform: `translateY(${i * h}px)`, height: h - 16 } as React.CSSProperties}><span>{x.place}</span><b>{t.name}</b><i><u style={{ width: `${Math.max(1, (x.score / max) * 100)}%` }} /></i><Score n={x.score} /></div>; })}</div></div>;
}
function Winner({ s }: { s: AppState }) {
  const rk = ranking(s); const w = rk.filter((x) => x.place === 1);
  return <div className="winner"><Confetti /><p className="kicker">{w.length > 1 ? 'Ничья! Победу делят' : 'Победитель'}</p><h1>{w.map((x) => x.team.name).join(' и ') || '—'}</h1>{w[0] && <p className="win-score">{fmt(w[0].score)} {plural(w[0].score, 'балл', 'балла', 'баллов')}</p>}<p className="lead">{w.flatMap((x) => x.team.members.map((m) => m.name)).join(', ')}</p><div className="rest">{rk.filter((x) => x.place > 1).map((x) => <span key={x.team.id}>{x.place}. {x.team.name} — {fmt(x.score)}</span>)}</div><p className="ny">С Новым годом!</p></div>;
}

function useSounds(s: AppState, live: boolean) {
  const g = s.game; const on = live && s.settings.sound; const prev = useRef(g); const sec = useRef(-1);
  useEffect(() => {
    if (!on || !g.timer.endsAt) { sec.current = -1; return; }
    const i = setInterval(() => { const l = Math.ceil(timerLeft(g)); if (l !== sec.current) { sec.current = l; if (l <= 5 && l > 0) sfx.tick(); } }, 100); return () => clearInterval(i);
  }, [on, g.timer.endsAt]);
  useEffect(() => {
    const p = prev.current; prev.current = g; if (!on || p === g) return;
    if (g.phase === 'winner' && p.phase !== 'winner') return sfx.win();
    if (g.buzz.teamId && g.buzz.teamId !== p.buzz.teamId) return sfx.buzz();
    if (g.qId === p.qId && p.buzz.teamId && !g.buzz.teamId) { const m = g.marks[p.buzz.teamId]; if (m !== undefined) return m ? sfx.ok() : sfx.bad(); }
    if (g.blitz.running && g.blitz.idx > p.blitz.idx && g.blitz.teamId) return g.blitz.results[g.blitz.teamId].at(-1) ? sfx.open() : sfx.bad();
    if (p.timer.endsAt && !g.timer.endsAt && g.timer.left === 0) return sfx.end();
    if (g.revealed && !p.revealed) return sfx.ok();
    if (g.phase !== p.phase || g.qId !== p.qId) sfx.open();
  }, [g, on]);
}
export { isSolo };
