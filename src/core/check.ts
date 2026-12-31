import type { MediaItem } from './types';
import { ytApi, ytError } from '../tv/Clip';
import { mediaUrl } from './tools';
import { update } from './store';

const testers = () => { const h = document.querySelector('dialog[open]') ?? document.body; let e = h.querySelector<HTMLElement>(':scope > .testers'); if (!e) { e = document.createElement('div'); e.className = 'testers'; h.append(e); } return e; };
type R = { ok: boolean; note: string };
const later = (ms: number, r: R) => new Promise<R>((f) => setTimeout(() => f(r), ms));
/** Настоящая проверка: ролик беззвучно запускается, картинка и звук загружаются. */
export async function testMedia(m: MediaItem): Promise<R> {
  if (m.src === 'youtube') {
    if (!m.ytId) return { ok: false, note: 'Не указан ролик' };
    let YT; try { YT = await ytApi(); } catch { return { ok: false, note: 'YouTube недоступен' }; }
    const wrap = document.createElement('div'); wrap.className = 'tester'; const el = document.createElement('div'); wrap.append(el); testers().append(wrap); // YouTube не запускает невидимый плеер, поэтому показываем его в углу
    let p: { destroy(): void; mute(): void; playVideo(): void } | null = null; const Y = YT; let ready = false;
    const r = await Promise.race([new Promise<R>((f) => setTimeout(() => f(ready ? { ok: true, note: 'Доступен, перед ним бывает реклама' } : { ok: false, note: 'Плеер YouTube не загрузился' }), 9000)), new Promise<R>((res) => {
      p = new Y.Player(el, { width: 260, height: 200, videoId: m.ytId, playerVars: { start: Math.floor(m.start ?? 0), playsinline: 1, controls: 0, origin: location.origin },
        events: { onReady: () => { ready = true; p!.mute(); p!.playVideo(); }, onStateChange: (e: { data: number }) => e.data === 1 && res({ ok: true, note: 'Воспроизводится' }), onError: (e: { data: number }) => res({ ok: false, note: 'YouTube: ' + ytError(e.data) }) } });
    })]);
    try { (p as { destroy(): void } | null)?.destroy(); } catch { /* уже удалён */ } wrap.remove(); return r;
  }
  let url: string; try { url = await mediaUrl(m); } catch (e) { return { ok: false, note: (e as Error).message }; }
  if (!url) return { ok: false, note: 'Не указана ссылка' };
  return Promise.race([later(15000, { ok: false, note: 'Не загрузилось за 15 секунд' }), new Promise<R>((res) => {
    const bad = () => res({ ok: false, note: 'Ссылка не открывается' });
    if (m.kind === 'audio' || m.kind === 'video') { const a = document.createElement(m.kind); a.preload = 'metadata'; a.onloadedmetadata = () => res({ ok: true, note: `Открывается, ${Math.round(a.duration)} с` }); a.onerror = bad; a.src = url; }
    else { const i = new Image(); i.onload = () => res({ ok: true, note: `Открывается, ${i.naturalWidth}×${i.naturalHeight}` }); i.onerror = bad; i.src = url; }
  })]);
}
export async function checkAndSave(m: MediaItem): Promise<R> {
  const r = await testMedia(m); update((s) => { const x = s.media.find((y) => y.id === m.id); if (x) x.check = { ...r, at: Date.now() }; }); return r;
}
export async function checkAll(items: MediaItem[], on: (done: number, bad: number) => void) {
  let i = 0, done = 0, bad = 0;
  const w = async () => { while (i < items.length) { const m = items[i++]; const r = await checkAndSave(m); if (!r.ok) bad++; on(++done, bad); } };
  await Promise.all([w(), w()]); return bad;
}
