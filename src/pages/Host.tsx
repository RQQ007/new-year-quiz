import { useEffect, useState } from 'react';
import { Play, Pause, ChevronLeft, ChevronRight, Eye, EyeOff, Lightbulb, Image as Im, RotateCcw, Check, X, MonitorPlay, Trophy, Grid3x3, Lock, LockOpen, Replace, Undo2, PartyPopper, House, Flag, Pencil, Keyboard } from 'lucide-react';
import { tvAlive, useApp, useTv } from '../core/store';
import * as A from '../core/game';
import type { AppState, Question, Round } from '../core/types';
import { fmt, plural } from '../core/tools';
import { Stage, Timer } from '../tv/Stage';
import { Score } from '../tv/bits';
import { unlockAudio } from '../tv/sfx';
import { Btn, Modal, Num, confirm, toast } from '../ui/kit';
import { go, openTv } from '../ui/router';
import { HOTKEYS } from '../ui/hotkeys';
import { begin } from './Home';
import { Adjust } from './Scores';

export function Host() {
  const s = useApp((x) => x); const tv = useTv(); const g = s.game; const r = A.curRound(s); const f = A.curQ(s); const [keys, setKeys] = useState(false); const [clip, setClip] = useState({ s: 'idle', n: '' });
  useEffect(() => { addEventListener('pointerdown', unlockAudio, { once: true }); }, []);
  if (g.status === 'idle') return <div className="page"><div className="empty tall"><h1>Игра ещё не начата</h1><p>{s.teams.length ? `Готовы команды: ${s.teams.length}.` : 'Сначала соберите команды.'}</p><div className="row">{s.teams.length > 0 && <Btn kind="primary xl" icon={<Play size={20} />} onClick={() => begin(s.teams.length, false)}>Начать игру</Btn>}<Btn kind="xl" onClick={() => go(s.teams.length ? 'teams' : 'random')}>{s.teams.length ? 'Изменить команды' : 'Собрать команды'}</Btn></div></div></div>;
  const cs = tv ? { s: tv.clip, n: tv.note } : clip;
  return <div className="host"><nav className="rail" aria-label="Раунды">{s.quiz.rounds.map((x, i) => <button key={x.id} className={i === g.roundIdx && g.phase !== 'lobby' ? 'on' : i < g.roundIdx ? 'past' : ''} onClick={async () => { if (i === g.roundIdx && g.phase === 'intro') return; if (['question', 'board', 'blitz'].includes(g.phase) && !(await confirm(`Перейти к раунду «${x.title}»?`, 'Счёт сохранится.', 'Перейти', false))) return; A.gotoRound(i); }}><i>{i + 1}</i>{x.title}</button>)}</nav>
    <div className="host-main"><div className="host-left"><div className="host-screen"><Stage s={s} live={!tv} onStatus={(c, n) => setClip({ s: c, n })} /></div>
      <div className="host-under"><div className="tv-state">{tv ? <><span className="dot ok" />Телевизор подключён{!tv.unlocked && <b className="neg">Щёлкните по окну телевизора: без этого браузер не даст звук</b>}</> : <><span className="dot" />Окно телевизора не открыто, звук идёт отсюда<Btn kind="sm" icon={<MonitorPlay size={16} />} onClick={() => openTv() || toast('Разрешите всплывающие окна в браузере', 'bad')}>Открыть окно</Btn><Btn kind="sm ghost" onClick={() => go('tv')}>Показать здесь</Btn></>}</div><Btn kind="ghost sm" icon={<Keyboard size={16} />} onClick={() => setKeys(true)}>Клавиши</Btn></div>
      <HostScores s={s} /></div>
      <div className="host-right"><div className="navbar"><Btn icon={<ChevronLeft size={20} />} onClick={() => A.step(-1)}>Назад</Btn><Btn kind="primary" className="grow" onClick={() => A.step(1)}>{nextLabel(s, r)}<ChevronRight size={20} /></Btn></div>
        <div className="panel">{g.phase === 'question' && f ? <QPanel s={s} r={f.round} q={f.q} clip={cs} /> : g.phase === 'board' && r ? <BoardPanel s={s} r={r} /> : g.phase === 'blitz' && r ? <BlitzPanel s={s} r={r} /> : <Idle s={s} r={r} />}</div>
        <div className="row wrap host-foot"><Btn kind="sm ghost" icon={<House size={16} />} onClick={() => A.setPhase('lobby')}>Заставка</Btn><Btn kind="sm ghost" icon={<Trophy size={16} />} onClick={() => A.setPhase('scores')}>Показать счёт</Btn>{g.phase === 'scores' && g.qId && <Btn kind="sm ghost" icon={<Undo2 size={16} />} onClick={() => A.setPhase('question')}>К вопросу</Btn>}<Btn kind="sm ghost" icon={<PartyPopper size={16} />} onClick={async () => { if (await confirm('Завершить игру?', 'На экране появится победитель. Вернуться можно кнопкой «Назад».', 'Завершить', false)) A.setPhase('winner'); }}>Завершить игру</Btn></div></div></div>
    {keys && <Modal title="Горячие клавиши" onClose={() => setKeys(false)}><dl className="keys">{HOTKEYS.map(([k, d]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{d}</dd></div>)}</dl></Modal>}</div>;
}
function nextLabel(s: AppState, r?: Round) {
  const g = s.game; if (g.phase === 'welcome') return 'К жеребьёвке'; if (g.phase === 'lobby' || g.phase === 'draw') return 'Первый раунд'; if (g.phase === 'intro') return r?.type === 'jeopardy' ? 'Открыть поле' : r?.type === 'blitz' ? 'К блицу' : 'Первый вопрос';
  if (g.phase === 'scores') return s.quiz.rounds[g.roundIdx + 1] ? 'Следующий раунд' : 'Победитель'; if (g.phase === 'winner') return 'Игра окончена'; if (r?.type === 'jeopardy' && g.phase === 'question') return 'К полю'; if (g.phase === 'board' || g.phase === 'blitz') return 'Счёт';
  const l = r ? A.activeQs(r) : []; return l.findIndex((q) => q.id === g.qId) + 1 >= l.length ? 'Счёт' : 'Следующий вопрос';
}
function HostScores({ s }: { s: AppState }) {
  const [adj, setAdj] = useState<string | null>(null);
  return <div className="h-scores">{s.teams.map((t, i) => <div key={t.id} style={{ '--c': t.color } as React.CSSProperties}><button onClick={() => setAdj(adj === t.id ? null : t.id)} title="Исправить счёт"><kbd>{i + 1}</kbd><b>{t.name}</b><Score n={A.scoreOf(s.game, t.id)} /><Pencil size={14} /></button>{adj === t.id && <Adjust teamId={t.id} />}</div>)}</div>;
}
function Idle({ s, r }: { s: AppState; r?: Round }) {
  const g = s.game;
  if (g.phase === 'intro' && r) return <><h2>{r.title}</h2><p className="pre">{r.rules}</p>{r.type === 'jeopardy' && <Chooser s={s} label="Кто ходит первым" />}{r.type !== 'jeopardy' && !A.activeQs(r).length && <p className="neg">В раунде нет вопросов. Добавьте их в редакторе.</p>}</>;
  if (g.phase === 'welcome' || g.phase === 'draw') return <><h2>{g.phase === 'draw' ? 'Жеребьёвка' : 'Приветствие'}</h2><p className="muted">Имена и названия команд вводятся на самом показе.</p><Btn kind="primary" onClick={() => go('play')}>Открыть показ</Btn></>;
  if (g.phase === 'lobby') return <><h2>Заставка</h2><p className="muted">На телевизоре название квиза и составы команд. Когда все готовы, начинайте первый раунд.</p></>;
  if (g.phase === 'scores' && r) return <RoundTotals key={r.id} s={s} r={r} />;
  const rk = A.ranking(s); return <><h2>Победитель</h2><ol className="mini-rank">{rk.map((x) => <li key={x.team.id}><b>{x.team.name}</b><span>{fmt(x.score)}</span></li>)}</ol></>;
}
function RoundTotals({ s, r }: { s: AppState; r: Round }) {
  return <><h2>Баллы за этап «{r.title}»</h2><p className="muted">Впишите, сколько команда набрала в этом этапе. Если вы отмечали ответы по ходу игры, баллы уже посчитаны.</p>
    <div className="totals"><div className="totals-head"><span>Команда</span><span>За этап</span><span>Всего</span></div>{s.teams.map((t) => { const n = A.roundScore(s, t.id), all = A.scoreOf(s.game, t.id); return <div key={t.id} style={{ '--c': t.color } as React.CSSProperties}><b>{t.name}</b><Num value={n} min={-1e6} step={100} aria-label={`${t.name}: баллы за этап`} onChange={(v) => A.setRoundScore(t.id, v)} /><strong>{fmt(all)}</strong></div>; })}</div></>;
}
function Chooser({ s, label }: { s: AppState; label: string }) { return <div><span className="lbl">{label}</span><div className="team-btns">{s.teams.map((t) => <button key={t.id} className={s.game.chooserId === t.id ? 'on' : ''} style={{ '--c': t.color } as React.CSSProperties} onClick={() => A.setChooser(t.id)}>{t.name}</button>)}</div></div>; }

function TimerCtl({ s }: { s: AppState }) {
  const on = !!s.game.timer.endsAt;
  return <div className="timer-ctl"><Timer s={s} /><Btn kind={on ? '' : 'primary'} icon={on ? <Pause size={20} /> : <Play size={20} />} onClick={A.toggleTimer}>{on ? 'Пауза' : 'Пуск'}</Btn><Btn aria-label="Сбросить таймер" title="Сбросить таймер" icon={<RotateCcw size={18} />} onClick={() => A.resetTimer()} /><Btn onClick={() => A.addTime(-5)}>−5</Btn><Btn onClick={() => A.addTime(10)}>+10</Btn></div>;
}
function QPanel({ s, r, q, clip }: { s: AppState; r: Round; q: Question; clip: { s: string; n: string } }) {
  const g = s.game; const mech = A.mechanicOf(r, q); const fin = r.type === 'final'; const cm = s.media.find((m) => m.id === q.clip?.mediaId); const bz = s.teams.find((t) => t.id === g.buzz.teamId); const spare = r.type === 'standard' || fin ? r.questions.some((x) => x.reserve) : false;
  const val = A.valueOf(s, r, q), pen = A.penaltyOf(s, r, q);
  if (!g.special.shown) return <SpecialPanel s={s} r={r} q={q} />;
  return <><div className="h-answer"><small>Ответ, видите только вы</small><strong>{q.answer}</strong>{q.explanation && <p>{q.explanation}</p>}{q.note && <p className="note">Заметка: {q.note}</p>}</div>
    <TimerCtl s={s} />
    {cm && <div className="clip-ctl"><Btn kind={g.clip.playing && clip.s !== 'ended' ? '' : 'primary'} icon={g.clip.playing && clip.s !== 'ended' ? <Pause size={18} /> : <Play size={18} />} onClick={() => (clip.s === 'ended' || clip.s === 'error' ? A.playClip() : A.toggleClip())}>{g.clip.playing && clip.s !== 'ended' ? 'Пауза' : 'Включить фрагмент'}</Btn><Btn icon={<RotateCcw size={18} />} onClick={A.playClip}>Сначала</Btn>{cm.altUrl && <Btn kind={g.clip.alt ? 'on' : ''} onClick={() => A.setAlt(!g.clip.alt)}>{g.clip.alt ? 'Клип с YouTube' : 'Отрывок без рекламы'}</Btn>}<span className={clip.s === 'error' ? 'neg' : 'muted'}>{clip.s === 'error' || clip.s === 'warming' || (clip.s === 'loading' && clip.n) ? clip.n : ({ ready: 'Готов', loading: 'Загружается…', playing: 'Играет', ended: 'Закончился' } as Record<string, string>)[clip.s] ?? ''}</span></div>}
    <div className="row wrap">{q.image && s.media.find((m) => m.id === q.image!.mediaId) && q.image.reveal !== 'none' && <Btn icon={<Im size={18} />} disabled={g.revealStage >= A.REVEAL_STEPS} onClick={() => A.moreImage()}>Открыть картинку, {Math.min(g.revealStage, A.REVEAL_STEPS)} из {A.REVEAL_STEPS}</Btn>}{q.hints.length > 0 && <Btn icon={<Lightbulb size={18} />} disabled={g.hints >= q.hints.length} title={q.hints[g.hints]} onClick={() => A.moreHint()}>Подсказка, {g.hints} из {q.hints.length}</Btn>}{spare && !g.revealed && <Btn icon={<Replace size={18} />} onClick={() => { if (A.swapReserve()) toast('Взят запасной вопрос'); }}>Заменить запасным</Btn>}</div>
    {fin ? <FinalPanel s={s} r={r} q={q} /> : g.turn ? <TurnPanel s={s} val={val} pen={pen} /> : mech === 'first' ? <div className="buzz-zone"><span className="lbl">{bz ? 'Команда отвечает' : g.revealed ? 'Вопрос сыгран' : A.isSolo(q) ? 'Отвечает одна команда' : 'Кто первым подал сигнал?'}</span>
      {bz ? <div className="judge" style={{ '--c': bz.color } as React.CSSProperties}><b>{bz.name}</b><div className="row"><Btn kind="ok xl" icon={<Check size={24} />} onClick={() => A.judge(true)}>Верно, +{fmt(val)}</Btn><Btn kind="bad xl" icon={<X size={24} />} onClick={() => A.judge(false)}>Неверно{pen ? `, −${fmt(pen)}` : ''}</Btn></div>{!A.isSolo(q) && <Btn kind="ghost sm" onClick={A.cancelBuzz}>Ошибся командой</Btn>}</div>
        : <div className="buzz-btns">{s.teams.map((t, i) => <button key={t.id} disabled={g.revealed || g.buzz.blocked.includes(t.id)} className={g.marks[t.id] === true ? 'right' : g.marks[t.id] === false ? 'wrong' : ''} style={{ '--c': t.color } as React.CSSProperties} onClick={() => A.buzz(t.id)}><kbd>{i + 1}</kbd>{t.name}{g.marks[t.id] === false && <small>ошибка</small>}{g.marks[t.id] === true && <small>верно</small>}</button>)}</div>}</div>
      : <Marks s={s} val={val} pen={pen} />}
    <Btn kind={g.revealed ? '' : 'gold xl'} icon={g.revealed ? <EyeOff size={20} /> : <Eye size={20} />} onClick={A.reveal}>{g.revealed ? 'Скрыть ответ' : 'Показать ответ на телевизоре'}</Btn></>;
}
function TurnPanel({ s, val, pen }: { s: AppState; val: number; pen: number }) {
  const t = s.game.turn!; const team = s.teams.find((x) => x.id === t.teamId); const next = s.teams.find((x) => x.id === s.game.chooserId);
  return <div><span className="lbl">Отвечает команда</span><div className="team-btns turn-teams">{s.teams.map((x) => <button key={x.id} className={x.id === t.teamId ? 'on' : ''} style={{ '--c': x.color } as React.CSSProperties} onClick={() => A.setTurnTeam(x.id)}>{x.name}</button>)}</div>
    <div className="turn-btns"><button className={'plus' + (t.val === 1 ? ' on' : '')} aria-pressed={t.val === 1} onClick={() => A.judgeTurn(1)}>+{fmt(val)}<small>верно</small></button><button className={'minus' + (t.val === -1 ? ' on' : '')} aria-pressed={t.val === -1} onClick={() => A.judgeTurn(-1)}>{pen ? `−${fmt(pen)}` : '0'}<small>{pen ? 'неверно' : 'неверно, без штрафа'}</small></button><button className={t.val === 0 ? 'on' : ''} aria-pressed={t.val === 0} onClick={() => A.judgeTurn(0)}>0<small>без баллов</small></button></div>
    {t.val !== null && <p className="muted">Записано: {team?.name}. Нажали не то? Просто выберите другую кнопку. Следующий ход: {next?.name}.</p>}</div>;
}
function Marks({ s, val, pen }: { s: AppState; val?: number; pen?: number }) {
  const g = s.game;
  return <div><span className="lbl">Кто ответил верно{val !== undefined && ` (+${fmt(val)}${pen ? `, ошибка −${fmt(pen)}` : ''})`}</span><div className="marks">{s.teams.map((t) => { const m = g.marks[t.id]; return <div key={t.id} style={{ '--c': t.color } as React.CSSProperties}><b>{t.name}</b><button aria-label={`${t.name}: верно`} aria-pressed={m === true} className={m === true ? 'ok' : ''} onClick={() => A.mark(t.id, m === true ? null : true)}><Check size={20} /></button><button aria-label={`${t.name}: неверно`} aria-pressed={m === false} className={m === false ? 'no' : ''} onClick={() => A.mark(t.id, m === false ? null : false)}><X size={20} /></button></div>; })}</div></div>;
}
function FinalPanel({ s, r, q }: { s: AppState; r: Round; q: Question }) {
  const g = s.game; void q;
  return <><div><span className="lbl">Ставки{r.maxBet ? `, не больше ${fmt(r.maxBet)}` : ', не больше счёта команды (минимум 100)'}</span><div className="bet-list">{s.teams.map((t) => { const mx = A.maxBetFor(s, r, t.id); return <div key={t.id} style={{ '--c': t.color } as React.CSSProperties}><b>{t.name}</b><Num value={g.bets[t.id] ?? 0} max={mx} disabled={g.betsLocked} aria-label={`Ставка: ${t.name}`} onChange={(n) => A.setBet(t.id, n)} /><Btn kind="sm" disabled={g.betsLocked} onClick={() => A.setBet(t.id, mx)}>Всё, {fmt(mx)}</Btn></div>; })}</div><Btn icon={g.betsLocked ? <LockOpen size={18} /> : <Lock size={18} />} kind={g.betsLocked ? 'ghost sm' : 'primary'} disabled={g.betsLocked && Object.keys(g.marks).length > 0} onClick={() => A.lockBets(!g.betsLocked)}>{g.betsLocked ? 'Изменить ставки' : 'Зафиксировать ставки'}</Btn></div>{g.betsLocked && <Marks s={s} />}</>;
}
function SpecialPanel({ s, r, q }: { s: AppState; r: Round; q: Question }) {
  const sp = s.game.special; const base = q.points || r.points; const T = { cat: ['Кот в мешке', 'Кому передают вопрос?'], auction: ['Аукцион', 'Кто поставил больше?'], stake: ['Вопрос со ставкой', 'Кто отвечает?'], bonus: ['', ''], none: ['', ''] }[q.special];
  return <><h2>{T[0]}</h2><div><span className="lbl">{T[1]}</span><div className="team-btns">{s.teams.map((t) => <button key={t.id} className={sp.teamId === t.id ? 'on' : ''} style={{ '--c': t.color } as React.CSSProperties} onClick={() => A.setSpecial(t.id, sp.stake || base)}>{t.name}</button>)}</div></div>
    <div><span className="lbl">{q.special === 'cat' ? 'Стоимость' : 'Ставка'}</span><div className="row wrap"><Num value={sp.stake} step={100} onChange={(n) => A.setSpecial(sp.teamId, n)} aria-label="Ставка" />{[1, 2, 3].map((k) => <Btn key={k} onClick={() => A.setSpecial(sp.teamId, base * k)}>{fmt(base * k)}</Btn>)}</div></div><Btn kind="primary xl" disabled={!sp.teamId || !sp.stake} icon={<Eye size={20} />} onClick={A.showSpecial}>Открыть вопрос</Btn></>;
}
function BoardPanel({ s, r }: { s: AppState; r: Round }) {
  const names = { none: '', cat: 'кот', auction: 'аукцион', bonus: 'бонус', stake: 'ставка' }; const left = A.activeQs(r).filter((q) => !s.game.used[q.id]).length;
  return <><Chooser s={s} label={r.mechanic === 'turn' ? 'Чей ход: выбирает и отвечает' : 'Кто выбирает вопрос'} /><div className="h-board">{r.categories.map((c) => <div key={c.id}><b>{c.title}</b><div>{c.questions.map((q) => { const u = s.game.used[q.id]; return <button key={q.id} className={u ? 'used' : ''} title={u ? 'Открыть ещё раз' : q.text} onClick={async () => { if (u && !(await confirm('Открыть вопрос ещё раз?', 'Он уже сыгран. Прежние очки останутся, пока вы не отметите новый ответ.', 'Открыть', false))) return; A.openQ(q.id); }}>{fmt(q.points || r.points)}{q.special !== 'none' && <small>{names[q.special]}</small>}</button>; })}</div></div>)}</div><p className="muted"><Grid3x3 size={16} /> Осталось {left} {plural(left, 'вопрос', 'вопроса', 'вопросов')}. Подписи особых вопросов видите только вы.</p></>;
}
function BlitzPanel({ s, r }: { s: AppState; r: Round }) {
  const b = s.game.blitz; const t = s.teams.find((x) => x.id === b.teamId); const pack = t ? A.blitzPack(r, s.game, t.id) : []; const q = pack[b.idx]; const res = t && b.results[t.id]; const pool = r.questions.length, need = s.teams.length * r.blitz.count;
  return <><div><span className="lbl">Кто играет</span><div className="team-btns">{s.teams.map((x) => <button key={x.id} disabled={b.running} className={b.teamId === x.id ? 'on' : ''} style={{ '--c': x.color } as React.CSSProperties} onClick={() => A.pickBlitz(x.id)}>{x.name}{b.results[x.id] && <small>{b.results[x.id].filter(Boolean).length} из {r.blitz.count}</small>}</button>)}</div></div>
    {need > pool && <p className="neg">Вопросов {pool}, а нужно {need}: часть повторится. Добавьте ещё в редакторе.</p>}
    {t && !b.running && <><Btn kind="primary xl" icon={<Flag size={20} />} onClick={async () => { if (res && !(await confirm(`Сыграть заново за «${t.name}»?`, 'Прошлый результат команды обнулится.', 'Заново'))) return; A.startBlitz(); }}>{res ? 'Сыграть заново' : `Старт, ${r.blitz.time} секунд`}</Btn>{res && <p>Верных ответов: {res.filter(Boolean).length}. Выберите следующую команду или переходите к счёту.</p>}</>}
    {b.running && q && <><Timer s={s} /><div className="h-answer"><small>Вопрос {b.idx + 1} из {r.blitz.count}</small><p className="big">{q.text}</p><strong>{q.answer}</strong></div><div className="row"><Btn kind="ok xl" icon={<Check size={24} />} onClick={() => A.answerBlitz(true)}>Верно</Btn><Btn kind="bad xl" icon={<X size={24} />} onClick={() => A.answerBlitz(false)}>Неверно</Btn></div></>}</>;
}
