import type { AppState, Game, Mechanic, Phase, Question, Round } from './types';
import { edit, findQ, getState, update } from './store';
import { newGame, newTeam, uid } from './factory';
import { distribute, shuffle } from './tools';

/* ---------- чтение ---------- */
export const activeQs = (r: Round): Question[] => {
  if (r.type === 'jeopardy') return r.categories.flatMap((c) => c.questions);
  const list = r.questions.filter((q) => !q.reserve);
  return r.limit > 0 && r.type !== 'blitz' ? list.slice(0, r.limit) : list;
};
export const curRound = (s: AppState): Round | undefined => s.quiz.rounds[s.game.roundIdx];
export const curQ = (s: AppState) => findQ(s.quiz, s.game.qId);
export const scoreOf = (g: Game, teamId: string) => g.history.reduce((a, e) => (e.teamId === teamId && !e.undone ? a + e.delta : a), 0);
export const ranking = (s: AppState) => {
  const l = s.teams.map((t) => ({ team: t, score: scoreOf(s.game, t.id) })).sort((a, b) => b.score - a.score);
  return l.map((x) => ({ ...x, place: l.findIndex((y) => y.score === x.score) + 1 }));
};
export const mechanicOf = (r: Round, q: Question): Mechanic => (r.type === 'final' ? 'all' : q.mechanic === 'default' ? r.mechanic : q.mechanic);
export const isSolo = (q: Question) => q.special === 'cat' || q.special === 'auction' || q.special === 'stake';
export function valueOf(s: AppState, r: Round, q: Question) {
  const base = q.points || r.points;
  if (r.type !== 'final' && isSolo(q) && s.game.special.stake > 0) return s.game.special.stake * r.multiplier;
  return base * (q.special === 'bonus' ? 2 : 1) * r.multiplier;
}
export function penaltyOf(s: AppState, r: Round, q: Question) {
  if (q.special === 'bonus') return 0;
  if (q.penalty !== null) return q.penalty * r.multiplier;
  return r.type === 'jeopardy' ? valueOf(s, r, q) * r.penalty : r.penalty * r.multiplier;
}
export const maxBetFor = (s: AppState, r: Round, teamId: string) => r.maxBet > 0 ? r.maxBet : Math.max(scoreOf(s.game, teamId), 100);
export const timerLeft = (g: Game) => (g.timer.endsAt ? Math.max(0, (g.timer.endsAt - Date.now()) / 1000) : g.timer.left);
export const blitzPack = (r: Round, g: Game, teamId: string): Question[] => {
  // когда основных вопросов не хватает на все команды, берём из запаса
  const pool = [...activeQs(r), ...r.questions.filter((q) => q.reserve)]; const n = r.blitz.count;
  const order = Object.keys(g.blitz.results); const i = Math.max(0, order.includes(teamId) ? order.indexOf(teamId) : order.length);
  return pool.length ? Array.from({ length: n }, (_, k) => pool[(i * n + k) % pool.length]) : [];
};

/* ---------- служебное ---------- */
const G = (fn: (g: Game, s: AppState) => void) => update((s) => fn(s.game, s));
const setTimer = (g: Game, dur: number) => { g.timer = { dur, left: dur, endsAt: null }; };
const pause = (g: Game) => { g.timer.left = timerLeft(g); g.timer.endsAt = null; };
const run = (g: Game) => { if (g.timer.left <= 0) g.timer.left = g.timer.dur; g.timer.endsAt = Date.now() + g.timer.left * 1000; };
function put(g: Game, key: string, teamId: string, delta: number, reason: string) {
  g.history = g.history.filter((e) => e.key !== key || e.teamId !== teamId);
  if (delta) g.history.push({ id: uid(), key, teamId, delta, reason, at: Date.now(), undone: false, roundId: getState().quiz.rounds[g.roundIdx]?.id });
}
function resetQ(g: Game) {
  g.open = false; g.revealed = false; g.revealStage = 0; g.hints = 0; g.marks = {};
  g.buzz = { teamId: null, blocked: [], wrong: 0, resume: 0 }; g.special = { teamId: null, stake: 0, shown: false };
  g.turn = null; g.clip = { playId: g.clip.playId, playing: false, alt: false }; g.bets = {}; g.betsLocked = false; g.timer.endsAt = null;
}

/* ---------- ход игры ---------- */
export const startGame = () => update((s) => {
  s.game = { ...newGame(), status: 'running', startedAt: Date.now(), starterId: s.game.starterId, chooserId: s.game.starterId };
});
/** Новая сессия: чистый лист, сразу к вводу участников. */
export const startShow = () => update((s) => {
  s.teams = []; s.draw = { names: '', count: 2, result: null, at: null };
  s.game = { ...newGame(), status: 'running', startedAt: Date.now(), phase: 'draw' };
});
export const drawNames = (s: AppState) => s.draw.names.split('\n').map((x) => x.trim()).filter(Boolean);
/** Раздать участников. Названия и цвета команд при повторной жеребьёвке остаются. */
export const deal = () => update((s) => {
  const names = drawNames(s); const n = s.draw.count; if (names.length < n) return;
  while (s.teams.length < n) s.teams.push(newTeam(s.teams.length));
  for (const t of s.teams.splice(n)) { s.game.history = s.game.history.filter((e) => e.teamId !== t.id); if (s.game.chooserId === t.id) s.game.chooserId = null; if (s.game.starterId === t.id) s.game.starterId = null; }
  distribute(names, n).forEach((l, i) => { s.teams[i].members = l.map((name) => ({ id: uid(), name })); });
  s.draw.at = Date.now();
});
export const setPhase = (p: Phase) => G((g, s) => { pause(g); g.clip.playing = false; g.phase = p; if (p === 'winner') g.status = 'finished'; else if (g.status === 'finished') g.status = 'running'; if (p === 'board' && !s.teams.some((t) => t.id === g.chooserId)) g.chooserId = g.starterId ?? s.teams[0]?.id ?? null; });
export const gotoRound = (i: number) => G((g, s) => {
  if (!s.quiz.rounds[i]) return;
  resetQ(g); g.roundIdx = i; g.qId = null; g.phase = 'intro'; g.status = 'running';
  g.blitz = { teamId: null, idx: 0, running: false, results: {}, bonusGiven: false };
});
export function enterRound() {
  const s = getState(); const r = curRound(s); if (!r) return;
  if (r.type === 'jeopardy') setPhase('board');
  else if (r.type === 'blitz') setPhase('blitz');
  else { const q = activeQs(r)[0]; if (q) openQ(q.id); }
}
function startTurn(g: Game, s: AppState, id: string | undefined) {
  if (!id) return; g.turn = { teamId: id, from: g.chooserId ?? s.teams[0].id, val: null }; g.buzz.teamId = id; g.buzz.resume = g.timer.left;
}
export const openQ = (id: string, review = false) => G((g, s) => {
  const f = findQ(s.quiz, id); if (!f) return;
  const { round: r, q } = f;
  resetQ(g); g.qId = id; g.phase = 'question'; g.roundIdx = s.quiz.rounds.findIndex((x) => x.id === r.id);
  g.review = review; g.autoT = false; setTimer(g, q.timer || r.timer);
  g.clip.alt = s.settings.cleanMusic !== false && !!q.clip?.audioOnly && !!s.media.find((m) => m.id === q.clip!.mediaId)?.altUrl;
  if (r.type === 'jeopardy') { g.used[id] = true; g.special.teamId = q.special === 'stake' ? g.chooserId : null; g.special.stake = isSolo(q) ? q.points || r.points : 0; }
  g.special.shown = q.special === 'none' || q.special === 'bonus' || r.type === 'final';
  g.open = g.special.shown || r.type === 'final';
  if (review) { g.revealed = true; g.revealStage = 99; return; }
  if (r.type === 'jeopardy' && mechanicOf(r, q) === 'turn' && g.special.shown) { startTurn(g, s, g.chooserId ?? s.teams[0]?.id); run(g); }
  // на листках всё идёт само: фрагмент включается, время пошло
  if (r.paper) { if (q.clip) { g.clip.playId++; g.clip.playing = true; g.autoT = true; } else run(g); }
});
/** Фрагмент зазвучал (или не смог) — пора запускать время. */
export const clipStarted = () => { const g = getState().game; if (g.autoT && g.phase === 'question') G((x) => { x.autoT = false; if (!x.timer.endsAt) run(x); }); };
/** Жребий: кто первым ходит в «Своей игре». */
export const dealOrder = () => G((g, s) => { g.order = shuffle(s.teams.map((t) => t.id)); g.orderAt = Date.now(); g.chooserId = g.order[0] ?? null; g.phase = 'order'; });
/** Выход: сессия стирается целиком — команды, имена, очки. Вопросы остаются. */
export const endSession = () => update((s) => { s.teams = []; s.draw = { names: '', count: 2, result: null, at: null }; s.game = newGame(); });
const nextTeam = (g: Game, s: AppState, from: string) => { const l = g.order?.filter((id) => s.teams.some((t) => t.id === id)); const o = l?.length === s.teams.length ? l : s.teams.map((t) => t.id); return o[(o.indexOf(from) + 1) % o.length] ?? null; };
export function step(d: 1 | -1) {
  const s = getState(); const r = curRound(s); if (!r) return; const g = s.game;
  if (g.phase === 'welcome') { if (d > 0) setPhase('draw'); return; }
  if (g.phase === 'draw') { if (d > 0) { if (s.draw.at && s.teams.length) gotoRound(0); } else if (s.draw.at) update((x) => { x.draw.at = null; }); return; }
  if (g.phase === 'lobby') { if (d > 0) gotoRound(0); return; }
  if (g.phase === 'intro') { if (d > 0) { if (r.type === 'jeopardy' && r.mechanic === 'turn' && s.teams.length > 1) { if (g.order) setPhase('order'); else dealOrder(); } else enterRound(); } else if (g.roundIdx > 0) gotoRound(g.roundIdx - 1); else if (s.draw.at) setPhase('draw'); return; }
  if (g.phase === 'order') { setPhase(d > 0 ? 'board' : 'intro'); return; }
  const list = activeQs(r);
  if (g.phase === 'check') { const q = d > 0 ? list[0] : list.at(-1); if (q) openQ(q.id, d > 0); return; }
  if (g.phase === 'scores') { if (d > 0) (s.quiz.rounds[g.roundIdx + 1] ? gotoRound(g.roundIdx + 1) : setPhase('winner')); else if (r.paper && list.length) openQ(list.at(-1)!.id, true); else if (r.type === 'jeopardy') setPhase('board'); else if (g.qId) setPhase('question'); else setPhase('intro'); return; }
  if (g.phase === 'winner') { if (d < 0) setPhase('scores'); return; }
  if (r.type === 'jeopardy') { if (g.phase === 'question') setPhase('board'); else if (d > 0) setPhase('scores'); else setPhase('intro'); return; }
  if (g.phase === 'blitz') { if (g.blitz.running) return; setPhase(d > 0 ? 'scores' : 'intro'); return; }
  const i = list.findIndex((q) => q.id === g.qId); const n = list[i + d];
  if (n) openQ(n.id, !!g.review); else if (r.paper) setPhase(g.review ? (d > 0 ? 'scores' : 'check') : d > 0 ? 'check' : 'intro'); else setPhase(d > 0 ? 'scores' : 'intro');
}
export const toggleTimer = () => G((g) => {
  if (g.phase === 'blitz') return;
  if (g.phase !== 'question') return;
  g.autoT = false; if (g.timer.endsAt) pause(g); else run(g);
});
export const resetTimer = (dur?: number) => G((g) => setTimer(g, dur ?? g.timer.dur));
export const addTime = (n: number) => G((g) => { g.timer.left = Math.max(0, timerLeft(g) + n); g.timer.dur = Math.max(g.timer.dur, g.timer.left); if (g.timer.endsAt) g.timer.endsAt = Date.now() + g.timer.left * 1000; });
/** вызывается, когда время вышло */
export function expire() {
  const g = getState().game;
  if (!g.timer.endsAt || g.timer.endsAt > Date.now()) return;
  update((s) => { s.game.timer.endsAt = null; s.game.timer.left = 0;
    // в «Своей игре» время вышло — ответ открывается сам
    if (s.game.phase === 'question' && curRound(s)?.type === 'jeopardy' && s.game.special.shown) { s.game.revealed = true; s.game.revealStage = 99; } });
  if (g.phase === 'blitz' && g.blitz.running) finishBlitz();
}
export const reveal = () => G((g, s) => { if (curRound(s)?.paper) return; g.revealed = !g.revealed; if (g.revealed) { pause(g); g.revealStage = 99; g.betsLocked = true; } else g.revealStage = 0; });
export const REVEAL_STEPS = 5;
export const moreImage = (d = 1) => G((g) => { g.revealStage = Math.max(0, Math.min(REVEAL_STEPS, g.revealStage + d)); });
export const moreHint = (d = 1) => G((g, s) => { const q = findQ(s.quiz, g.qId)?.q; g.hints = Math.max(0, Math.min(q?.hints.length ?? 0, g.hints + d)); });

/* ---------- ответы ---------- */
export const buzz = (teamId: string) => G((g, s) => {
  const f = findQ(s.quiz, g.qId);
  if (g.phase !== 'question' || !f || g.revealed || g.buzz.teamId || g.buzz.blocked.includes(teamId) || !g.special.shown) return;
  if (mechanicOf(f.round, f.q) !== 'first') return; // по очереди и для всех сразу сигналов нет
  pause(g); g.buzz.resume = g.timer.left; g.buzz.teamId = teamId; g.clip.playing = false;
  setTimer(g, f.q.answerTimer || f.round.answerTimer); run(g);
});
export const cancelBuzz = () => G((g) => { g.buzz.teamId = null; setTimer(g, g.buzz.resume || g.timer.dur); });
function applyTurn(g: Game, s: AppState) {
  const f = findQ(s.quiz, g.qId); const t = g.turn; if (!f || !t || t.val === null) return; const { round: r, q } = f;
  const d = t.val === 1 ? valueOf(s, r, q) : t.val === -1 ? -penaltyOf(s, r, q) : 0;
  g.marks = {}; if (t.val) g.marks[t.teamId] = t.val === 1;
  put(g, q.id, t.teamId, d, `${r.title}: ${f.cat?.title}, ${q.points} — ${t.val === 1 ? 'верно' : 'ошибка'}`);
}
/** Плюс, минус или без баллов. Можно нажать другую кнопку и исправиться: начисление заменится. */
export const judgeTurn = (val: 1 | -1 | 0) => G((g, s) => {
  if (!g.turn) return; pause(g); g.turn.val = val; g.buzz.teamId = null; g.revealed = true; g.revealStage = 99; g.clip.playing = false; applyTurn(g, s);
  g.chooserId = nextTeam(g, s, g.turn.from);
});
export const setTurnTeam = (id: string) => G((g, s) => {
  if (!g.turn || !g.qId || g.turn.teamId === id) return; put(g, g.qId, g.turn.teamId, 0, ''); g.turn.teamId = id;
  if (g.turn.val === null) g.buzz.teamId = id; else applyTurn(g, s);
});
export const judge = (ok: boolean) => getState().game.turn ? judgeTurn(ok ? 1 : -1) : G((g, s) => {
  const f = findQ(s.quiz, g.qId); const t = g.buzz.teamId; if (!f || !t) return;
  const { round: r, q } = f;
  const why = `${r.title}: ${r.type === 'jeopardy' ? `${f.cat?.title}, ${q.points}` : `вопрос ${activeQs(r).findIndex((x) => x.id === q.id) + 1}`}`;
  put(g, q.id, t, ok ? valueOf(s, r, q) : -penaltyOf(s, r, q), `${why} — ${ok ? 'верно' : 'ошибка'}`);
  g.marks[t] = ok; g.buzz.teamId = null;
  if (ok) { g.revealed = true; g.revealStage = 99; if (r.type === 'jeopardy') g.chooserId = t; pause(g); return; }
  g.buzz.blocked.push(t); g.buzz.wrong++;
  const max = q.attempts || r.attempts;
  if (isSolo(q) || !r.intercept || (max && g.buzz.wrong >= max) || s.teams.every((x) => g.buzz.blocked.includes(x.id))) { g.revealed = true; g.revealStage = 99; pause(g); }
  else { setTimer(g, Math.max(g.buzz.resume, f.q.answerTimer || r.answerTimer)); run(g); }
});
export const mark = (teamId: string, ok: boolean | null) => G((g, s) => {
  const f = findQ(s.quiz, g.qId); if (!f) return; const { round: r, q } = f;
  if (ok === null) { delete g.marks[teamId]; put(g, q.id, teamId, 0, ''); return; }
  g.marks[teamId] = ok;
  const fin = r.type === 'final';
  const d = fin ? (g.bets[teamId] ?? 0) * (ok ? 1 : -1) : ok ? valueOf(s, r, q) : -penaltyOf(s, r, q);
  put(g, q.id, teamId, d, `${r.title}: ${fin ? 'ставка' : `вопрос ${activeQs(r).findIndex((x) => x.id === q.id) + 1}`} — ${ok ? 'верно' : 'ошибка'}`);
});
export const addScore = (teamId: string, delta: number, reason: string) => G((g) => put(g, uid(), teamId, delta, reason || 'Ручная корректировка'));
const sumOf = (g: Game, teamId: string, roundId: string | undefined, skip = '') => g.history.reduce((a, e) => (e.teamId === teamId && e.roundId === roundId && !e.undone && e.key !== skip ? a + e.delta : a), 0);
/** Сколько команда набрала в текущем этапе. */
export const roundScore = (s: AppState, teamId: string) => sumOf(s.game, teamId, curRound(s)?.id);
/** Ведущий вписывает баллы за этап: программа добавляет разницу с уже отмеченными ответами. */
export const setRoundScore = (teamId: string, n: number) => G((g, s) => { const r = curRound(s); if (!r) return; const key = 'manual:' + r.id; put(g, key, teamId, n - sumOf(g, teamId, r.id, key), `${r.title}: баллы вписал ведущий`); });
export const toggleEvent = (id: string) => G((g) => { const e = g.history.find((x) => x.id === id); if (e) e.undone = !e.undone; });

/* ---------- особые вопросы ---------- */
export const setSpecial = (teamId: string | null, stake: number) => G((g) => { g.special.teamId = teamId; g.special.stake = Math.max(0, stake); });
export const showSpecial = () => G((g, s) => {
  if (!g.special.teamId) return;
  g.special.shown = true; g.open = true; g.buzz.teamId = g.special.teamId;
  const f = findQ(s.quiz, g.qId)!; setTimer(g, f.q.timer || f.round.timer); g.buzz.resume = g.timer.left;
  if (mechanicOf(f.round, f.q) === 'turn') { startTurn(g, s, g.special.teamId); run(g); }
});
export const setChooser = (id: string | null) => G((g) => { g.chooserId = id; });
export const toggleUsed = (id: string) => G((g) => { if (g.used[id]) delete g.used[id]; else g.used[id] = true; });

/* ---------- медиа ---------- */
/** Следующий ролик YouTube: плеер готовится заранее, чтобы реклама прошла до вопроса. */
export function nextVideo(s: AppState): Question | undefined {
  const r = curRound(s); const g = s.game; if (!r || r.type === 'jeopardy' || r.type === 'blitz' || !['intro', 'question'].includes(g.phase)) return;
  const l = activeQs(r); const i = g.phase === 'intro' ? -1 : l.findIndex((q) => q.id === g.qId);
  return l.slice(i + 1, i + 4).find((q) => { const m = q.clip && s.media.find((x) => x.id === q.clip!.mediaId); return m?.src === 'youtube' && !(q.clip!.audioOnly && m.altUrl && s.settings.cleanMusic !== false); });
}
export const playClip = () => G((g) => { g.clip.playId++; g.clip.playing = true; });
export const toggleClip = () => G((g) => { if (!g.clip.playId) g.clip.playId++; g.clip.playing = !g.clip.playing; });
export const stopClip = () => G((g) => { g.clip.playing = false; });
export const setAlt = (alt: boolean) => G((g) => { g.clip.alt = alt; g.clip.playId++; g.clip.playing = true; });

/** Основной источник не ответил: переключаемся сами, но звук включаем, только если ведущий уже нажал пуск. */
export const fallbackAlt = () => G((g) => { if (g.clip.alt) return; g.clip.alt = true; if (g.clip.playing) g.clip.playId++; });

/* ---------- финал ---------- */
export const setBet = (teamId: string, n: number) => G((g, s) => { if (g.betsLocked) return; const r = curRound(s)!; g.bets[teamId] = Math.max(0, Math.min(maxBetFor(s, r, teamId), Math.round(n) || 0)); });
export const lockBets = (v: boolean) => G((g) => { g.betsLocked = v; if (v && !g.revealed) run(g); else pause(g); });

/* ---------- блиц ---------- */
export const pickBlitz = (teamId: string) => G((g, s) => { const r = curRound(s)!; if (g.blitz.running) return; g.blitz.teamId = teamId; g.blitz.idx = 0; setTimer(g, r.blitz.time); });
export const startBlitz = () => G((g, s) => {
  const r = curRound(s)!; const t = g.blitz.teamId; if (!t || g.blitz.running) return;
  put(g, 'blitz:' + r.id, t, 0, ''); g.blitz.results[t] = []; g.blitz.idx = 0; g.blitz.running = true; setTimer(g, r.blitz.time); run(g);
});
export function answerBlitz(ok: boolean) {
  G((g) => { const t = g.blitz.teamId; if (!t || !g.blitz.running) return; g.blitz.results[t].push(ok); g.blitz.idx++; });
  const s = getState(); if (s.game.blitz.running && s.game.blitz.idx >= curRound(s)!.blitz.count) finishBlitz();
}
export const finishBlitz = () => G((g, s) => {
  const r = curRound(s); const t = g.blitz.teamId; if (!r || !t || !g.blitz.running) return;
  pause(g); g.blitz.running = false;
  const n = g.blitz.results[t].filter(Boolean).length;
  put(g, 'blitz:' + r.id, t, n * r.points * r.multiplier, `${r.title}: верных ответов — ${n}`);
  for (const x of s.teams) put(g, 'blitz-bonus:' + r.id, x.id, 0, '');
  g.blitz.bonusGiven = false;
  if (s.teams.every((x) => g.blitz.results[x.id])) {
    const cnt = (id: string) => g.blitz.results[id].filter(Boolean).length;
    const top = Math.max(...s.teams.map((x) => cnt(x.id)));
    if (top > 0 && r.blitz.bonus) for (const x of s.teams) if (cnt(x.id) === top) put(g, 'blitz-bonus:' + r.id, x.id, r.blitz.bonus * r.multiplier, `${r.title}: лучший результат`);
    g.blitz.bonusGiven = true;
  }
});

/** Заменить текущий вопрос запасным: они меняются местами. */
export function swapReserve() {
  const s = getState(); const f = curQ(s); if (!f || f.cat) return false;
  const spare = f.round.questions.find((q) => q.reserve); if (!spare) return false;
  edit('Вопрос заменён запасным', (d) => {
    const r = d.quiz.rounds.find((x) => x.id === f.round.id)!;
    const a = r.questions.findIndex((q) => q.id === f.q.id), b = r.questions.findIndex((q) => q.id === spare.id);
    const x = r.questions[a], y = r.questions[b]; x.reserve = true; y.reserve = false; r.questions[a] = y; r.questions[b] = x;
  });
  openQ(spare.id); return true;
}
