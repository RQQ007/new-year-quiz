import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Play as PlayI, Pause, Eye, EyeOff, Check, X, Lightbulb, Image as Im, RotateCcw, Replace, Maximize, LogOut, Lock, LockOpen } from 'lucide-react';
import { useApp, useTv } from '../core/store';
import * as A from '../core/game';
import type { AppState, Question, Round, Team } from '../core/types';
import { cacheMedia, fmt } from '../core/tools';
import { Stage } from '../tv/Stage';
import { unlockAudio } from '../tv/sfx';
import { Btn, Num, confirm } from '../ui/kit';
import { toggleFs } from '../ui/hotkeys';
import { go } from '../ui/router';

const C = (t: Team) => ({ '--c': t.color } as React.CSSProperties);
/** Вся игра одним показом. Без второго окна это и есть экран для гостей, с ним — пульт с ответами. */
export function Play() {
  const s = useApp((x) => x); const tv = useTv(); const g = s.game; const [idle, setIdle] = useState(false); const [clip, setClip] = useState({ s: 'idle', n: '' }); const f = A.curQ(s); const r = A.curRound(s);
  useEffect(() => { if (g.status === 'idle') go('home'); }, [g.status]);
  useEffect(() => { let t = 0; const w = () => { unlockAudio(); setIdle(false); clearTimeout(t); t = window.setTimeout(() => setIdle(true), 3500); }; w(); const ev = ['pointermove', 'pointerdown', 'focusin'] as const; ev.forEach((e) => addEventListener(e, w)); return () => { clearTimeout(t); ev.forEach((e) => removeEventListener(e, w)); }; }, []);
  const cs = tv ? { s: tv.clip, n: tv.note } : clip; const priv = !!tv; const own = g.phase === 'draw' || g.phase === 'order' || (g.phase === 'scores' && !!r?.paper);
  useEffect(() => { if (['playing', 'error', 'ended'].includes(cs.s)) A.clipStarted(); }, [cs.s, g.qId]);
  useEffect(() => { void cacheMedia(s.media, () => {}).catch(() => {}); }, []); // картинки и песни — в память браузера
  return <div className={`play ${priv ? 'priv' : ''} ${idle && !priv && g.phase !== 'board' ? 'idle' : ''} at-${g.phase}`}><div className="play-stage"><Stage s={s} live={!tv} ctl onStatus={(c, n) => setClip({ s: c, n })} /></div>
    <div className="play-top"><Btn kind="sm" icon={<LogOut size={17} />} onClick={async () => { if (!(await confirm('Выйти из игры?', 'Команды, имена и баллы сотрутся. Следующая игра начнётся с чистого листа.', 'Выйти и сбросить'))) return; quit(); }}>Выйти</Btn><Btn kind="sm" aria-label="Полный экран" title="Полный экран" icon={<Maximize size={17} />} onClick={toggleFs} /></div>
    {!own && <div className="dock">{priv && f && g.phase === 'question' && <div className="dock-answer"><span>Ответ, видите только вы:</span><b>{f.q.answer}</b>{f.q.explanation && <small>{f.q.explanation}</small>}</div>}
      <div className="dock-row"><Btn aria-label="Назад" icon={<ChevronLeft size={22} />} onClick={() => A.step(-1)} /><div className="dock-mid">{g.phase === 'question' && f ? <Quest s={s} r={f.round} q={f.q} clip={cs} priv={priv} /> : g.phase === 'board' ? <Teams s={s} label="Ходит" on={g.chooserId} pick={A.setChooser} /> : g.phase === 'blitz' && r ? <Blitz s={s} r={r} priv={priv} /> : g.phase === 'scores' && r ? <Totals s={s} r={r} /> : null}</div>
        {g.phase === 'winner' ? <Btn kind="primary" onClick={quit}>Закончить</Btn> : <Btn kind="primary" onClick={() => A.step(1)}>{label(s, r)}<ChevronRight size={20} /></Btn>}</div></div>}</div>;
}
const quit = () => { if (document.fullscreenElement) void document.exitFullscreen(); A.endSession(); go('home'); };
function label(s: AppState, r?: Round) {
  const p = s.game.phase; if (p === 'welcome') return 'К жеребьёвке'; if (p === 'intro') return 'Начать раунд'; if (p === 'check') return 'Показать ответы'; if (p === 'lobby') return 'Первый раунд'; if (p === 'scores') return s.quiz.rounds[s.game.roundIdx + 1] ? 'Следующий раунд' : 'Кто победил?';
  if (p === 'board' || p === 'blitz') return 'Итоги раунда'; if (r?.type === 'jeopardy') return 'К полю'; const l = r ? A.activeQs(r) : []; const end = l.at(-1)?.id === s.game.qId; if (r?.paper) return s.game.review ? (end ? 'Ввести баллы' : 'Следующий ответ') : end ? 'К проверке' : 'Следующий вопрос'; return end ? 'Итоги раунда' : 'Дальше';
}
function Teams({ s, label, on, pick, off }: { s: AppState; label: string; on: string | null; pick: (id: string) => void; off?: (t: Team) => boolean }) {
  return <><span className="dock-lbl">{label}</span>{s.teams.map((t) => <button key={t.id} className={`dt ${on === t.id ? 'on' : ''}`} style={C(t)} disabled={off?.(t)} onClick={() => pick(t.id)}>{t.name}</button>)}</>;
}
function Quest({ s, r, q, clip, priv }: { s: AppState; r: Round; q: Question; clip: { s: string; n: string }; priv: boolean }) {
  const g = s.game; const run = !!g.timer.endsAt; const mech = A.mechanicOf(r, q); const fin = r.type === 'final'; const val = A.valueOf(s, r, q), pen = A.penaltyOf(s, r, q); const cm = s.media.find((m) => m.id === q.clip?.mediaId); const on = g.clip.playing && !['ended', 'error'].includes(clip.s); const base = q.points || r.points; const bz = s.teams.find((t) => t.id === g.buzz.teamId);
  if (!g.special.shown) return <><Teams s={s} label={q.special === 'cat' ? 'Кому отдают' : 'Кто отвечает'} on={g.special.teamId} pick={(id) => A.setSpecial(id, g.special.stake || base)} /><span className="dock-lbl">Ставка</span><Num value={g.special.stake} step={100} aria-label="Ставка" onChange={(n) => A.setSpecial(g.special.teamId, n)} /><Btn kind="on" disabled={!g.special.teamId || !g.special.stake} onClick={A.showSpecial}>Открыть вопрос</Btn></>;
  if (fin && !g.betsLocked) return <><span className="dock-lbl">Ставки</span>{s.teams.map((t) => <label key={t.id} className="dock-num" style={C(t)}>{t.name}<Num value={g.bets[t.id] ?? 0} step={100} max={A.maxBetFor(s, r, t.id)} aria-label={`Ставка: ${t.name}`} onChange={(n) => A.setBet(t.id, n)} /></label>)}<Btn kind="on" icon={<Lock size={18} />} onClick={() => A.lockBets(true)}>Ставки сделаны</Btn></>;
  const again = cm && <><Btn icon={on ? <Pause size={18} /> : <PlayI size={18} />} onClick={() => (clip.s === 'ended' || clip.s === 'error' || !g.clip.playId ? A.playClip() : A.toggleClip())}>{on ? 'Пауза' : g.review ? 'Включить ещё раз' : 'Включить'}</Btn>{(clip.s === 'error' || clip.s === 'warming' || (clip.s === 'loading' && clip.n)) && <small>{clip.n}</small>}</>;
  if (r.paper) return g.review ? <>{again}</> : <><Btn icon={run ? <Pause size={18} /> : <PlayI size={18} />} onClick={A.toggleTimer}>{run ? 'Стоп' : 'Время'}</Btn><Btn onClick={() => A.addTime(10)}>+10 с</Btn>{again}{(!run || (cm && clip.s === 'error')) && r.questions.some((x) => x.reserve) && <Btn icon={<Replace size={18} />} onClick={() => A.swapReserve()}>Заменить вопрос</Btn>}</>;
  return <>{!g.revealed && <Btn icon={run ? <Pause size={18} /> : <PlayI size={18} />} onClick={A.toggleTimer}>Таймер</Btn>}
    {cm && <><Btn kind={on ? '' : 'on'} icon={on ? <Pause size={18} /> : <PlayI size={18} />} onClick={() => (clip.s === 'ended' || clip.s === 'error' ? A.playClip() : A.toggleClip())}>{on ? 'Пауза' : cm.kind === 'audio' ? 'Включить музыку' : 'Включить видео'}</Btn><Btn aria-label="Фрагмент сначала" title="Сначала" icon={<RotateCcw size={18} />} onClick={A.playClip} />{(clip.s === 'error' || clip.s === 'warming' || (clip.s === 'loading' && clip.n)) && <small>{clip.n}</small>}</>}
    {q.image && q.image.reveal !== 'none' && !g.revealed && <Btn icon={<Im size={18} />} disabled={g.revealStage >= A.REVEAL_STEPS} onClick={() => A.moreImage()}>Открыть сильнее</Btn>}{q.hints.length > g.hints && !g.revealed && <Btn icon={<Lightbulb size={18} />} onClick={() => A.moreHint()}>Подсказка</Btn>}
    {r.type !== 'jeopardy' && !g.revealed && r.questions.some((x) => x.reserve) && !Object.keys(g.marks).length && !fin && <Btn aria-label="Заменить запасным вопросом" title="Заменить запасным вопросом" icon={<Replace size={18} />} onClick={() => A.swapReserve()} />}
    {fin && !g.revealed && !Object.keys(g.marks).length && <Btn icon={<LockOpen size={18} />} onClick={() => A.lockBets(false)}>Изменить ставки</Btn>}
    {g.turn ? <><i className="dock-sep" /><Teams s={s} label="Отвечает" on={g.turn.teamId} pick={A.setTurnTeam} /><button className={`dv plus ${g.turn.val === 1 ? 'on' : ''}`} onClick={() => A.judgeTurn(1)}>+{fmt(val)}</button><button className={`dv minus ${g.turn.val === -1 ? 'on' : ''}`} onClick={() => A.judgeTurn(-1)}>{pen ? `−${fmt(pen)}` : 'Неверно'}</button><button className={`dv ${g.turn.val === 0 ? 'on' : ''}`} onClick={() => A.judgeTurn(0)}>0</button></>
      : mech === 'first' ? <><i className="dock-sep" />{bz ? <><span className="dock-lbl">{bz.name}</span><button className="dv plus" onClick={() => A.judge(true)}>+{fmt(val)}</button><button className="dv minus" onClick={() => A.judge(false)}>{pen ? `−${fmt(pen)}` : 'Неверно'}</button><Btn aria-label="Не та команда" title="Не та команда" icon={<X size={18} />} onClick={A.cancelBuzz} /></> : !g.revealed && <Teams s={s} label="Кто первый?" on={null} pick={A.buzz} off={(t) => g.buzz.blocked.includes(t.id)} />}</>
      : (g.revealed || priv) && <><i className="dock-sep" /><span className="dock-lbl">{fin ? 'Ответ верный?' : `Кому +${fmt(val)}`}</span>{s.teams.map((t) => <span key={t.id} className="dock-mark" style={C(t)}><button className={`dt ${g.marks[t.id] ? 'yes' : ''}`} aria-pressed={g.marks[t.id] === true} onClick={() => A.mark(t.id, g.marks[t.id] === true ? null : true)}>{g.marks[t.id] && <Check size={18} />}{t.name}</button>{(fin || pen > 0) && <button className={`dt x ${g.marks[t.id] === false ? 'no' : ''}`} aria-label={`${t.name}: неверно`} onClick={() => A.mark(t.id, g.marks[t.id] === false ? null : false)}><X size={18} /></button>}</span>)}</>}
    {(!g.revealed || (!g.turn && mech !== 'first')) && <Btn kind={g.revealed ? '' : 'on'} icon={g.revealed ? <EyeOff size={18} /> : <Eye size={18} />} onClick={A.reveal}>{g.revealed ? 'Скрыть ответ' : 'Показать ответ'}</Btn>}</>;
}
function Blitz({ s, r, priv }: { s: AppState; r: Round; priv: boolean }) {
  const b = s.game.blitz; const q = b.teamId ? A.blitzPack(r, s.game, b.teamId)[b.idx] : undefined; const played = b.teamId && b.results[b.teamId];
  if (b.running && q) return <>{priv && <span className="dock-ans">{q.answer}</span>}<button className="dv plus" onClick={() => A.answerBlitz(true)}><Check size={24} />Верно</button><button className="dv minus" onClick={() => A.answerBlitz(false)}><X size={24} />Неверно</button></>;
  return <><Teams s={s} label="Кто играет" on={b.teamId} pick={A.pickBlitz} />{b.teamId && !played && <Btn kind="on" icon={<PlayI size={18} />} onClick={A.startBlitz}>Старт</Btn>}{played && <small>Сыграли. Выберите следующую команду.</small>}</>;
}
function Totals({ s, r }: { s: AppState; r: Round }) {
  return <><span className="dock-lbl">Баллы за раунд</span>{s.teams.map((t) => <label key={r.id + t.id} className="dock-num" style={C(t)}>{t.name}<Num value={A.roundScore(s, t.id)} min={-1e6} step={100} aria-label={`${t.name}: баллы за раунд`} onChange={(n) => A.setRoundScore(t.id, n)} /></label>)}</>;
}
