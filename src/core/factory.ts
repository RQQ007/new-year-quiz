import type { AppState, Game, Question, Quiz, Round, Team, MediaItem } from './types';
export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const TEAM_COLORS = ['#e9c46a', '#e0523d', '#5fb3e6', '#7fcf8e', '#c79bf2', '#f29a5b', '#5fd4c8', '#f08fb4'];

export const newQuestion = (p: Partial<Question> = {}): Question => ({
  id: uid(), text: '', answer: '', options: [], explanation: '', theme: '', difficulty: 2,
  points: 0, timer: 0, answerTimer: 0, penalty: null, attempts: 0, mechanic: 'default', special: 'none',
  hints: [], note: '', reserve: false, ...p,
});
export const newRound = (p: Partial<Round> = {}): Round => ({
  id: uid(), type: 'standard', title: 'Новый раунд', description: '', rules: '', accent: '#e9c46a',
  mechanic: 'all', timer: 20, answerTimer: 10, points: 1, penalty: 0, intercept: true, attempts: 0,
  multiplier: 1, limit: 0, questions: [], categories: [], blitz: { count: 5, time: 30, bonus: 2 }, maxBet: 0, ...p,
});
export const newTeam = (n: number, p: Partial<Team> = {}): Team => ({
  id: uid(), name: `Команда ${n + 1}`, color: TEAM_COLORS[n % TEAM_COLORS.length], members: [], ...p,
});
export const newGame = (): Game => ({
  status: 'idle', startedAt: 0, phase: 'lobby', roundIdx: 0, qId: null,
  timer: { dur: 20, left: 20, endsAt: null }, open: false, revealed: false, revealStage: 0, hints: 0,
  buzz: { teamId: null, blocked: [], wrong: 0, resume: 0 }, marks: {}, used: {}, chooserId: null, starterId: null,
  special: { teamId: null, stake: 0, shown: false }, clip: { playId: 0, playing: false, alt: false },
  blitz: { teamId: null, idx: 0, running: false, results: {}, bonusGiven: false },
  bets: {}, betsLocked: false, history: [],
});
export const newState = (quiz: Quiz, media: MediaItem[]): AppState => ({
  v: 1, quiz, media, teams: [], game: newGame(),
  settings: { sound: true, snow: true, volume: 90, optionsLetters: true, showScoresBar: true },
  versions: {}, trash: [], draw: { names: '', count: 2, result: null }, log: [],
});
/** копия вопроса с новым id */
export const cloneQ = (q: Question): Question => ({ ...structuredClone(q), id: uid() });
export const cloneRound = (r: Round): Round => {
  const c = structuredClone(r);
  return { ...c, id: uid(), title: r.title + ' (копия)', questions: c.questions.map(cloneQ),
    categories: c.categories.map((k) => ({ ...k, id: uid(), questions: k.questions.map(cloneQ) })) };
};
