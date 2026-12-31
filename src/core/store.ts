import { produce, setAutoFreeze } from 'immer';
import { useSyncExternalStore } from 'react';
import type { AppState, Quiz, Question, MediaItem } from './types';
import { db } from './db';
import { defaultState, QUIZ_REV } from '../data/defaultQuiz';
import { uid } from './factory';

setAutoFreeze(false);
let state: AppState = defaultState();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export const getState = () => state;
export function useApp<T>(sel: (s: AppState) => T): T { return useSyncExternalStore(sub, () => sel(state)); }

/* ---------- индикатор сохранения ---------- */
export type SaveStatus = 'saved' | 'saving' | 'error';
let status: SaveStatus = 'saved'; let savedAt = Date.now();
const setStatus = (s: SaveStatus) => { status = s; if (s === 'saved') savedAt = Date.now(); emit(); };
export const useSaveStatus = () => useSyncExternalStore(sub, () => status);
export const lastSavedAt = () => savedAt;

/* ---------- синхронизация окон одного браузера ---------- */
const ME = uid();
const ch = 'BroadcastChannel' in window ? new BroadcastChannel('new-year-quiz') : null;
export interface TvInfo { at: number; clip: 'idle' | 'warming' | 'ready' | 'loading' | 'playing' | 'ended' | 'error'; note: string; unlocked: boolean }
let tv: TvInfo | null = null;
export const useTv = () => useSyncExternalStore(sub, () => tv);
export const tvAlive = () => !!tv && Date.now() - tv.at < 5000;
export const reportTv = (i: Omit<TvInfo, 'at'>) => { const m = { ...i, at: Date.now() }; tv = m; emit(); ch?.postMessage({ t: 'tv', from: ME, tv: m }); };
export const tvClosed = () => { tv = null; ch?.postMessage({ t: 'tv', from: ME, tv: null }); };
if (ch) ch.onmessage = (e) => {
  const m = e.data;
  if (m.from === ME) return;
  if (m.t === 'state') { state = m.state; undoStack = []; redoStack = []; emit(); }
  if (m.t === 'game') { state = { ...state, game: m.game, teams: m.teams, settings: m.settings, draw: m.draw }; emit(); }
  if (m.t === 'tv') { tv = m.tv; emit(); }
};
setInterval(() => { if (tv && !tvAlive()) { tv = null; emit(); } }, 2000);

/* ---------- сохранение ---------- */
let timer: ReturnType<typeof setTimeout> | undefined;
export async function saveNow() {
  clearTimeout(timer); timer = undefined;
  try { setStatus('saving'); await db.set('state', 'current', state); setStatus('saved'); }
  catch (e) { console.error(e); setStatus('error'); }
}
function persist() { if (status !== 'saving') { status = 'saving'; } clearTimeout(timer); timer = setTimeout(saveNow, 250); }
document.addEventListener('visibilitychange', () => { if (document.hidden && timer) void saveNow(); });
window.addEventListener('pagehide', () => { if (timer) void saveNow(); });

/** Набор 2 → 3: «Своя игра» по очереди. Команды, счёт и правки вопросов не трогаем. */
export function migrate(s: AppState): AppState {
  if (s.quiz.rev !== 2) return s; // дальше набор 4: его целиком ставит load()
  const old = 'Команда выбирает категорию и стоимость.\nОтвечает тот, кто первым подал сигнал.\nВерно — баллы ваши, ошибка — минус столько же.\nКто ответил верно, выбирает следующий вопрос.', now = 'Команды ходят по очереди.\nКоманда выбирает категорию и стоимость и сама отвечает.\nВерно — баллы ваши, ошибка — минус столько же.\nДальше выбирает следующая команда.';
  return { ...s, quiz: { ...s.quiz, rev: 3, rounds: s.quiz.rounds.map((r) => (r.type === 'jeopardy' && r.mechanic === 'first' ? { ...r, mechanic: 'turn' as const, rules: r.rules === old ? now : r.rules } : r)) } };
}
export async function load() {
  try {
    const s = await db.get<AppState>('state', 'current');
    if (s?.v === 1 && (s.quiz.rev ?? 1) < QUIZ_REV) { // старый набор вопросов уходит в резервную копию
      await db.set('saves', 'before-update', { id: 'before-update', name: 'Квиз до обновления', at: Date.now(), auto: true, state: s });
      state = { ...defaultState(), settings: s.settings }; await db.set('state', 'current', state);
    } else if (s?.v === 1) state = migrate(s); else await db.set('state', 'current', state);
  } catch (e) { console.error(e); status = 'error'; }
  emit();
}

export function update(fn: (s: AppState) => void) {
  const prev = state;
  state = produce(state, (d) => { fn(d as AppState); });
  if (prev === state) return;
  const onlyGame = prev.quiz === state.quiz && prev.media === state.media;
  ch?.postMessage(onlyGame ? { t: 'game', from: ME, game: state.game, teams: state.teams, settings: state.settings, draw: state.draw } : { t: 'state', from: ME, state });
  persist(); emit();
}
export function replaceState(s: AppState) {
  state = migrate(s); undoStack = []; redoStack = [];
  ch?.postMessage({ t: 'state', from: ME, state }); emit(); return saveNow();
}

/* ---------- редактор: отмена, повтор, версии ---------- */
interface Snap { quiz: Quiz; media: MediaItem[]; label: string; at: number; key: string }
let undoStack: Snap[] = []; let redoStack: Snap[] = [];
export const useUndo = () => { useApp((s) => s); return { undo: undoStack, redo: redoStack }; };

export const allQuestions = (q: Quiz): Question[] => q.rounds.flatMap((r) => [...r.questions, ...r.categories.flatMap((c) => c.questions)]);
export const findQ = (q: Quiz, id: string | null) => {
  if (id) for (const round of q.rounds) {
    const a = round.questions.find((x) => x.id === id); if (a) return { round, q: a, cat: undefined };
    for (const cat of round.categories) { const b = cat.questions.find((x) => x.id === id); if (b) return { round, q: b, cat }; }
  }
  return null;
};

/** Правка квиза. Правки одного поля подряд (key) склеиваются в один шаг отмены. */
export function edit(label: string, fn: (s: AppState) => void, key = '') {
  const last = undoStack[undoStack.length - 1];
  const now = Date.now();
  const merge = !!key && last?.key === key && now - last.at < 1500;
  if (merge) last.at = now;
  else { undoStack.push({ quiz: state.quiz, media: state.media, label, at: now, key }); if (undoStack.length > 150) undoStack.shift(); }
  redoStack = [];
  const before = state.quiz;
  update((s) => { fn(s); if (!merge) { s.log.unshift({ at: now, label }); s.log.length = Math.min(s.log.length, 200); } });
  if (!merge) recordVersions(before, state.quiz, now);
}
function recordVersions(a: Quiz, b: Quiz, at: number) {
  if (a === b) return;
  const old = new Map(allQuestions(a).map((q) => [q.id, q]));
  const changed = allQuestions(b).filter((q) => old.has(q.id) && old.get(q.id) !== q);
  if (changed.length && changed.length < 5) update((s) => {
    for (const q of changed) s.versions[q.id] = [{ at, q: old.get(q.id)! }, ...(s.versions[q.id] ?? [])].slice(0, 25);
  });
}
function swap(from: Snap[], to: Snap[], word: string) {
  const s = from.pop(); if (!s) return;
  to.push({ quiz: state.quiz, media: state.media, label: s.label, at: Date.now(), key: '' });
  update((d) => { d.quiz = s.quiz; d.media = s.media; d.log.unshift({ at: Date.now(), label: `${word}: ${s.label}` }); });
}
export const undo = () => swap(undoStack, redoStack, 'Отменено');
export const redo = () => swap(redoStack, undoStack, 'Возвращено');
export const undoTo = (i: number) => { while (undoStack.length > i) undo(); };
