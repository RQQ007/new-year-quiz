import type { AppState, MediaItem } from './types';
import { db } from './db';
import { getState, replaceState } from './store';
import { uid } from './factory';
import { defaultState } from '../data/defaultQuiz';

export const shuffle = <T,>(a: T[]): T[] => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = rnd(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
};
export const rnd = (n: number) => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % n; };
/** Поровну: разница между командами не больше одного человека. */
export function distribute(names: string[], count: number): string[][] {
  const out: string[][] = Array.from({ length: count }, () => []);
  const extra = shuffle(out.map((_, i) => i));
  shuffle(names).forEach((n, i) => out[extra[i % count]].push(n));
  return out;
}
/** Склонение: plural(5, 'балл', 'балла', 'баллов') */
export const plural = (n: number, a: string, b: string, c: string) => {
  const x = Math.abs(n) % 100, y = x % 10;
  return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c;
};
export const fmt = (n: number) => (Math.round(n * 100) / 100).toLocaleString('ru-RU').replace('-', '−');
export const signed = (n: number) => (n > 0 ? '+' : '') + fmt(n);
export const time = (t: number) => new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export const parseYt = (s: string): { id: string; start?: number } | null => {
  const m = s.trim().match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/) ?? s.trim().match(/^([\w-]{11})$/);
  if (!m) return null; const t = s.match(/[?&](?:t|start)=(\d+)/); return { id: m[1], start: t ? +t[1] : undefined };
};

/* ---------- файлы ---------- */
const urls = new Map<string, Promise<string>>();
export function blobUrl(id: string): Promise<string> {
  if (!urls.has(id)) urls.set(id, db.get<Blob>('blobs', id).then((b) => { if (!b) { urls.delete(id); throw new Error('Файл не найден'); } return URL.createObjectURL(b); }));
  return urls.get(id)!;
}
export async function saveBlob(b: Blob) { const id = uid(); await db.set('blobs', id, b); return id; }
/** Адрес для показа: сначала сохранённая на этом компьютере копия, затем сеть. */
export async function mediaUrl(m: MediaItem, alt = false): Promise<string> {
  if (alt) return (await cached('alt:' + m.id)) ?? m.altUrl ?? '';
  if (m.src === 'file') return blobUrl(m.blobId!);
  return (await cached(m.url!)) ?? m.url!;
}
const cached = async (key: string) => { try { return await blobUrl('cache:' + key); } catch { return null; } };
/** Скачать картинки и запасные отрывки музыки в память браузера, чтобы не зависеть от интернета. */
export async function cacheMedia(items: MediaItem[], on: (done: number, all: number) => void) {
  const jobs: [string, string][] = [];
  for (const m of items) { if (m.src === 'url' && m.url) jobs.push([m.url, m.url]); if (m.altUrl) jobs.push(['alt:' + m.id, m.altUrl]); }
  let done = 0; let failed = 0;
  for (const [key, url] of jobs) {
    try { if (!(await cached(key))) { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); await db.set('blobs', 'cache:' + key, await r.blob()); } }
    catch { failed++; }
    on(++done, jobs.length);
  }
  return { ok: jobs.length - failed, failed };
}

/* ---------- экспорт, импорт, копии ---------- */
const toB64 = (b: Blob) => new Promise<string>((r) => { const f = new FileReader(); f.onload = () => r(f.result as string); f.readAsDataURL(b); });
export async function exportJson(): Promise<Blob> {
  const s = getState(); const blobs: Record<string, string> = {};
  for (const m of s.media) if (m.blobId) { const b = await db.get<Blob>('blobs', m.blobId); if (b) blobs[m.blobId] = await toB64(b); }
  return new Blob([JSON.stringify({ app: 'new-year-quiz', version: 1, exportedAt: new Date().toISOString(), state: s, blobs })], { type: 'application/json' });
}
export function validState(s: unknown): s is AppState {
  const x = s as AppState;
  return !!x && x.v === 1 && Array.isArray(x.quiz?.rounds) && x.quiz.rounds.every((r) => Array.isArray(r.questions) && Array.isArray(r.categories)) && Array.isArray(x.media) && Array.isArray(x.teams) && Array.isArray(x.game?.history);
}
export async function importJson(text: string) {
  let d; try { d = JSON.parse(text); } catch { throw new Error('Это не файл JSON или он повреждён'); }
  if (d?.app !== 'new-year-quiz' || !validState(d.state)) throw new Error('Файл не похож на экспорт этого квиза');
  await saveSlot('Резервная копия перед импортом', true);
  for (const [id, b] of Object.entries((d.blobs ?? {}) as Record<string, string>)) if (b.startsWith('data:')) { await db.set('blobs', id, await (await fetch(b)).blob()); urls.delete(id); }
  await replaceState(d.state);
}
export interface Slot { id: string; name: string; at: number; auto: boolean; state: AppState }
export const listSlots = async () => (await db.all<Slot>('saves')).sort((a, b) => b.at - a.at);
export async function saveSlot(name: string, auto = false, id = uid()) {
  await db.set('saves', id, { id, name, at: Date.now(), auto, state: getState() } satisfies Slot);
  if (auto) { const old = (await listSlots()).filter((x) => x.auto).slice(8); for (const o of old) await db.del('saves', o.id); }
}
export const delSlot = (id: string) => db.del('saves', id);
export async function loadSlot(s: Slot) { await saveSlot('Резервная копия перед загрузкой', true); await replaceState(s.state); }
export async function resetAll() { await saveSlot('Резервная копия перед сбросом', true); await replaceState(defaultState()); }
/** Новый набор вопросов: команды и настройки остаются, старый квиз уходит в резервную копию. */
export async function updateQuiz() {
  await saveSlot('Резервная копия перед обновлением вопросов', true);
  const s = getState(); const d = defaultState(); const own = s.media.filter((m) => !d.media.some((x) => x.id === m.id));
  await replaceState({ ...d, teams: s.teams, settings: s.settings, draw: s.draw, media: [...own, ...d.media] });
}
export function download(b: Blob, name: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

/* ---------- поиск материалов ---------- */
export type Found = Omit<MediaItem, 'id'> & { thumb?: string };
export async function searchPhotos(q: string): Promise<Found[]> {
  const u = 'https://commons.wikimedia.org/w/api.php?origin=*&action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=18&gsrsearch=' + encodeURIComponent(q + ' filetype:bitmap|drawing') + '&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280';
  const j = await (await fetch(u)).json();
  type P = { index: number; title: string; imageinfo: { thumburl?: string; url: string; descriptionurl: string; extmetadata: Record<string, { value: string }> }[] };
  const strip = (h = '') => new DOMParser().parseFromString(h, 'text/html').body.textContent!.trim().slice(0, 80);
  return (Object.values(j.query?.pages ?? {}) as P[]).sort((a, b) => a.index - b.index).map((p) => {
    const i = p.imageinfo[0]; const url = (i.thumburl ?? i.url).split('?')[0];
    return { kind: 'image', src: 'url', title: p.title.replace(/^File:|\.\w+$/g, ''), url, thumb: url, artist: strip(i.extmetadata.Artist?.value), license: i.extmetadata.LicenseShortName?.value, source: i.descriptionurl } as Found;
  });
}
export async function searchMusic(q: string): Promise<Found[]> {
  const j = await (await fetch('https://itunes.apple.com/search?media=music&entity=song&limit=18&term=' + encodeURIComponent(q))).json();
  return j.results.filter((t: { previewUrl?: string }) => t.previewUrl).map((t: Record<string, string>) => ({
    kind: 'audio', src: 'url', title: t.trackName, artist: t.artistName, url: t.previewUrl, thumb: t.artworkUrl100, license: 'Отрывок iTunes, 30 с', source: t.trackViewUrl, start: 0, end: 25,
  } as Found));
}
export async function ytInfo(id: string): Promise<{ title: string; author: string } | null> {
  const j = await (await fetch('https://noembed.com/embed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id))).json();
  return j.error ? null : { title: j.title, author: j.author_name };
}
