import { useEffect, useRef, useState } from 'react';
import { Music2, Play, TriangleAlert, Film } from 'lucide-react';
import type { MediaItem, QClip } from '../core/types';
import { mediaUrl } from '../core/tools';

interface YTPlayer { playVideo(): void; pauseVideo(): void; seekTo(s: number, a: boolean): void; getCurrentTime(): number; getPlayerState(): number; mute(): void; unMute(): void; setVolume(n: number): void; destroy(): void }
type YTNs = { Player: new (el: HTMLElement, o: unknown) => YTPlayer };
let api: Promise<YTNs> | null = null;
export function ytApi(): Promise<YTNs> {
  return (api ??= new Promise((res, rej) => {
    const w = window as unknown as { YT?: YTNs & { Player?: unknown }; onYouTubeIframeAPIReady?: () => void };
    if (w.YT?.Player) return res(w.YT);
    w.onYouTubeIframeAPIReady = () => res(w.YT!);
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { api = null; rej(new Error('YouTube недоступен')); }; document.head.append(s);
  }));
}
export const ytError = (c: number) => ({ 2: 'неверный номер ролика', 5: 'ошибка плеера', 100: 'ролик удалён или скрыт', 101: 'автор запретил встраивание', 150: 'автор запретил встраивание', 153: 'YouTube не принял источник страницы' } as Record<number, string>)[c] ?? `ошибка ${c}`;

export type ClipStatus = 'idle' | 'warming' | 'ready' | 'loading' | 'playing' | 'ended' | 'error';
interface Props { media: MediaItem; clip: QClip; playId: number; playing: boolean; alt: boolean; live: boolean; revealed: boolean; volume: number; active?: boolean; onStatus?: (s: ClipStatus, note: string) => void }

export function Clip(p: Props) {
  const { media, clip, live, revealed } = p;
  const [st, setSt] = useState<ClipStatus>('idle'); const [note, setNote] = useState('');
  const cb = useRef(p.onStatus); cb.current = p.onStatus;
  const set = (s: ClipStatus, n = '') => { setSt(s); setNote(n); cb.current?.(s, n); };
  useEffect(() => { if (p.active === false) return; const t = setTimeout(() => cb.current?.(st, note), 0); return () => clearTimeout(t); }, [p.active]);
  const yt = media.src === 'youtube' && !p.alt;
  const isVideo = !clip.audioOnly || (yt && revealed);
  const show = live && isVideo && (st === 'playing' || (revealed && (st === 'loading' || st === 'ended'))) && (yt || media.kind === 'video');
  const Icon = clip.audioOnly ? Music2 : Film;
  return (
    <div className={`clip ${show ? 'is-open' : ''} ${p.active === false ? 'is-warm' : ''}`} data-status={st}>
      {live && (yt ? <YtEngine key={media.id} {...p} set={set} /> : <FileEngine key={media.id + p.alt} {...p} set={set} />)}
      <div className="clip-cover">
        {st === 'error' ? <><TriangleAlert size={96} /><p>Материал не загрузился</p><small>{note}</small></>
          : st === 'playing' || (!live && p.playing) ? <><div className="eq">{Array.from({ length: 21 }, (_, i) => <i key={i} style={{ animationDelay: `${-((i * 37) % 100) / 70}s`, animationDuration: `${0.7 + ((i * 13) % 7) / 10}s` }} />)}</div><p>{clip.audioOnly ? 'Слушаем' : 'Фрагмент играет'}</p></>
          : st === 'loading' ? <><div className="spinner" /><p>Приготовьтесь</p></>
          : st === 'ended' ? <><Icon size={96} /><p>Фрагмент закончился</p></>
          : <><Play size={96} /><p>{clip.audioOnly ? 'Сейчас прозвучит фрагмент' : 'Сейчас будет фрагмент'}</p></>}
      </div>
    </div>
  );
}

type EP = Props & { set: (s: ClipStatus, n?: string) => void };
function YtEngine({ media, clip, playId, playing, volume, set }: EP) {
  const box = useRef<HTMLDivElement>(null); const pl = useRef<YTPlayer | null>(null); const [ready, setReady] = useState(false);
  const started = useRef(0); const failed = useRef(false);
  useEffect(() => {
    let dead = false; const el = document.createElement('div'); box.current!.append(el);
    ytApi().then((YT) => {
      if (dead) return;
      pl.current = new YT.Player(el, {
        width: '100%', height: '100%', videoId: media.ytId,
        playerVars: { controls: 0, disablekb: 1, rel: 0, iv_load_policy: 3, playsinline: 1, fs: 0, modestbranding: 1, start: Math.floor(clip.start), origin: location.origin },
        events: { onReady: () => !dead && setReady(true), onError: (e: { data: number }) => { failed.current = true; if (!dead) set('error', 'YouTube: ' + ytError(e.data)); } },
      });
    }).catch((e) => { failed.current = true; if (!dead) set('error', e.message); });
    return () => { dead = true; try { pl.current?.destroy(); } catch { /* плеер ещё не создан */ } box.current?.replaceChildren(); };
  }, []);
  const lead = clip.audioOnly ? 0 : Math.min(2, clip.start); const [warm, setWarm] = useState(false);
  // Разогрев: беззвучно запускаем ролик, пропускаем рекламу и встаём на паузу в начале фрагмента.
  useEffect(() => {
    const y = pl.current; if (!ready || !y || warm || failed.current) return;
    y.mute(); y.playVideo(); set('warming', 'YouTube готовит ролик, возможна реклама'); const t0 = Date.now(); let kicked = 0;
    const iv = setInterval(() => {
      if (failed.current) return clearInterval(iv);
      if (y.getPlayerState() === 1 && y.getCurrentTime() > 0) { clearInterval(iv); y.pauseVideo(); y.seekTo(clip.start - lead, true); setWarm(true); set('ready'); return; }
      const el = Date.now() - t0; if (el > 4000 * (kicked + 1) && kicked < 3) { kicked++; if (y.getPlayerState() === 2 || y.getPlayerState() === 5) y.playVideo(); }
      if (el > 100000) { clearInterval(iv); failed.current = true; set('error', 'YouTube не начал воспроизведение. Возьмите запасной вопрос'); }
    }, 100);
    return () => clearInterval(iv);
  }, [ready]);
  useEffect(() => {
    const y = pl.current; if (failed.current) return;
    if (!ready || !warm || !y) { if (playing) set('loading', 'Идёт реклама YouTube, фрагмент начнётся сам'); return; }
    if (!playing) { if (started.current) { y.pauseVideo(); set('idle'); } return; }
    const fresh = started.current !== playId; y.setVolume(volume);
    if (fresh) { started.current = playId; if (lead) y.mute(); else y.unMute(); y.seekTo(clip.start - lead, true); } else y.unMute();
    y.playVideo(); set('loading'); const t0 = Date.now(); let on = false;
    const iv = setInterval(() => {
      const t = y.getCurrentTime(), run = y.getPlayerState() === 1;
      if (!on && run && t >= clip.start - 0.05) { on = true; y.unMute(); set('playing'); }
      if (on && t >= clip.end) { clearInterval(iv); y.pauseVideo(); set('ended'); }
      if (!on && Date.now() - t0 > 60000) { clearInterval(iv); y.pauseVideo(); set('error', 'Ролик завис. Нажмите «Сначала» или щёлкните по окну телевизора'); }
    }, 100);
    return () => clearInterval(iv);
  }, [ready, warm, playId, playing]);
  useEffect(() => { pl.current?.setVolume?.(volume); }, [volume]);
  return <div className="clip-yt" ref={box} />;
}

function FileEngine({ media, clip, playId, playing, alt, volume, set }: EP) {
  const ref = useRef<HTMLVideoElement>(null); const [url, setUrl] = useState(''); const started = useRef(0);
  useEffect(() => { let dead = false; mediaUrl(media, alt).then((u) => !dead && setUrl(u)).catch((e) => !dead && set('error', e.message)); return () => { dead = true; }; }, []);
  const start = alt ? 0 : clip.start; const len = clip.end - clip.start;
  useEffect(() => {
    const v = ref.current; if (!v || !url) return;
    v.volume = volume / 100;
    if (!playing) { if (started.current) { v.pause(); set('idle'); } return; }
    if (started.current !== playId) { started.current = playId; v.currentTime = start; }
    set('loading');
    v.play().then(() => set('playing')).catch((e: Error) => { if (e.name !== 'AbortError') set('error', e.name === 'NotAllowedError' ? 'Щёлкните по окну телевизора, чтобы разрешить звук' : 'Файл не воспроизводится'); });
    const iv = setInterval(() => { if (v.ended || v.currentTime >= start + len) { clearInterval(iv); v.pause(); set('ended'); } }, 100);
    return () => clearInterval(iv);
  }, [url, playId, playing]);
  useEffect(() => { if (ref.current) ref.current.volume = volume / 100; }, [volume]);
  return <video ref={ref} className="clip-file" src={url || undefined} playsInline preload="auto" onError={() => url && set('error', 'Файл не загрузился')} />;
}
