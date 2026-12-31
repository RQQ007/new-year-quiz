/** turn — вопрос достаётся команде, чей сейчас ход */
export type Mechanic = 'all' | 'first' | 'turn';
export type RoundType = 'standard' | 'jeopardy' | 'blitz' | 'final';
export type Special = 'none' | 'cat' | 'auction' | 'bonus' | 'stake';
export type Reveal = 'none' | 'blur' | 'zoom' | 'tiles';
export type MediaKind = 'image' | 'video' | 'audio' | 'illustration' | 'other';

export interface MediaItem {
  id: string; kind: MediaKind; title: string;
  src: 'youtube' | 'url' | 'file';
  url?: string; ytId?: string; blobId?: string; mime?: string;
  /** запасной источник (для музыки — превью) */
  altUrl?: string;
  artist?: string; license?: string; source?: string;
  start?: number; end?: number;
  check?: { ok: boolean; at: number; note: string };
}
export interface QImage { mediaId: string; reveal: Reveal; x: number; y: number }
export interface QClip { mediaId: string; start: number; end: number; audioOnly: boolean }
export interface Question {
  id: string; text: string; answer: string; options: string[]; explanation: string;
  theme: string; difficulty: number; points: number; timer: number; answerTimer: number;
  penalty: number | null; attempts: number; mechanic: 'default' | Mechanic; special: Special;
  hints: string[]; note: string; reserve: boolean;
  image?: QImage; clip?: QClip;
  /** картинка, которая появляется вместе с ответом */
  answerImage?: { mediaId: string };
}
export interface Category { id: string; title: string; questions: Question[] }
export interface Round {
  id: string; type: RoundType; title: string; description: string; rules: string;
  accent: string; mechanic: Mechanic; timer: number; answerTimer: number; points: number;
  penalty: number; intercept: boolean; attempts: number; multiplier: number; limit: number;
  questions: Question[]; categories: Category[];
  blitz: { count: number; time: number; bonus: number };
  maxBet: number;
  /** ответы на листках: сначала все вопросы, потом проверка и ввод баллов */
  paper?: boolean;
}
export interface Quiz { id: string; title: string; subtitle: string; rounds: Round[]; rev?: number; /** текст приветствия */ welcome?: string }
export interface Team { id: string; name: string; color: string; members: { id: string; name: string }[] }
export interface ScoreEvent { id: string; key: string; teamId: string; delta: number; reason: string; at: number; undone: boolean; roundId?: string }
export type Phase = 'welcome' | 'draw' | 'order' | 'check' | 'lobby' | 'intro' | 'question' | 'board' | 'blitz' | 'scores' | 'winner';
export interface Game {
  status: 'idle' | 'running' | 'finished'; startedAt: number;
  phase: Phase; roundIdx: number; qId: string | null;
  timer: { dur: number; left: number; endsAt: number | null };
  open: boolean; revealed: boolean; revealStage: number; hints: number;
  buzz: { teamId: string | null; blocked: string[]; wrong: number; resume: number };
  marks: Record<string, boolean>;
  used: Record<string, true>; chooserId: string | null; starterId: string | null;
  special: { teamId: string | null; stake: number; shown: boolean };
  clip: { playId: number; playing: boolean; alt: boolean };
  blitz: { teamId: string | null; idx: number; running: boolean; results: Record<string, boolean[]>; bonusGiven: boolean };
  bets: Record<string, number>; betsLocked: boolean;
  /** вопрос по очереди: кто отвечает, чей был ход и что отметил ведущий (1, −1, 0) */
  turn?: { teamId: string; from: string; val: 1 | -1 | 0 | null } | null;
  /** проверка листков */ review?: boolean;
  /** таймер ждёт, пока зазвучит фрагмент */ autoT?: boolean;
  /** очередь команд в «Своей игре» */ order?: string[]; orderAt?: number;
  history: ScoreEvent[];
}
export interface Settings { sound: boolean; snow: boolean; volume: number; optionsLetters: boolean; showScoresBar: boolean; /** музыка из отрывков без рекламы */ cleanMusic?: boolean }
export interface Trash { id: string; at: number; roundId: string; catId?: string; question?: Question; round?: Round; index: number }
export interface Draw { names: string; count: number; result: string[][] | null; /** когда запущена жеребьёвка; пусто — идёт ввод имён */ at?: number | null }
export interface AppState {
  v: 1; quiz: Quiz; media: MediaItem[]; teams: Team[]; game: Game; settings: Settings;
  versions: Record<string, { at: number; q: Question }[]>; trash: Trash[]; draw: Draw;
  log: { at: number; label: string }[];
}
