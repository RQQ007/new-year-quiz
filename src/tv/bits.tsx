import { useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, MediaItem, QImage, Team } from '../core/types';
import { mediaUrl, fmt, signed } from '../core/tools';
import { scoreOf } from '../core/game';

/** Число, которое «докручивается», и всплывающая дельта. */
export function Score({ n }: { n: number }) {
  const [v, setV] = useState(n); const [d, setD] = useState<{ d: number; k: number } | null>(null); const prev = useRef(n);
  useEffect(() => {
    const a = prev.current; if (a === n) return; prev.current = n; setD({ d: n - a, k: Date.now() });
    const t0 = performance.now(); let id = 0;
    const f = (t: number) => { const k = Math.min(1, (t - t0) / 900); setV(k === 1 ? n : Math.round(a + (n - a) * (1 - (1 - k) ** 3))); if (k < 1) id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f); const c = setTimeout(() => setD(null), 1900); const z = setTimeout(() => setV(n), 1000);
    return () => { cancelAnimationFrame(id); clearTimeout(c); clearTimeout(z); };
  }, [n]);
  return <span className="score">{fmt(v)}{d && <em key={d.k} className={d.d > 0 ? 'up' : 'down'}>{signed(d.d)}</em>}</span>;
}

export function useMediaUrl(m?: MediaItem) {
  const [r, setR] = useState<{ url: string; err: boolean }>({ url: '', err: false });
  useEffect(() => { let dead = false; setR({ url: '', err: false }); if (m && m.src !== 'youtube') mediaUrl(m).then((url) => !dead && setR({ url, err: false })).catch(() => !dead && setR({ url: '', err: true })); return () => { dead = true; }; }, [m?.id, m?.url, m?.blobId]);
  return r;
}
const ZOOM = [6, 4.2, 3, 2.1, 1.45, 1], BLUR = [48, 32, 20, 11, 5, 0], COLS = 8, ROWS = 5;
export function Picture({ media, img, stage }: { media: MediaItem; img: QImage; stage: number }) {
  const { url, err } = useMediaUrl(media); const [bad, setBad] = useState(false); const st = Math.min(5, stage);
  useEffect(() => setBad(false), [url]);
  const order = useMemo(() => { const seed = [...media.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); return Array.from({ length: COLS * ROWS }, (_, i) => i).sort((a, b) => ((a * 7919 + seed) % 101) - ((b * 7919 + seed) % 101)); }, [media.id]);
  if (err || bad) return <div className="pic pic-err"><p>Изображение не загрузилось</p><small>{media.title}</small></div>;
  const style = img.reveal === 'zoom' ? { transform: `scale(${ZOOM[st]})`, transformOrigin: `${img.x}% ${img.y}%` } : img.reveal === 'blur' ? { filter: `blur(${BLUR[st]}px)` } : undefined;
  const open = st >= 5 ? COLS * ROWS : Math.round((COLS * ROWS * (st + 0.4)) / 5.4 * 0.8);
  return (
    <div className="pic">
      {url && <><img className="pic-bg" src={url} alt="" style={{ opacity: st >= 5 || img.reveal === 'none' ? 0.35 : 0 }} /><img className="pic-main" src={url} alt="" style={style} onError={() => setBad(true)} /></>}
      {img.reveal === 'tiles' && <div className="tiles">{order.map((_, i) => <i key={i} className={order.indexOf(i) < open ? 'off' : ''} />)}</div>}
    </div>
  );
}

export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, x = c.getContext('2d')!; let id = 0;
    const fl = Array.from({ length: 70 }, () => ({ x: Math.random() * 960, y: Math.random() * 540, r: 0.5 + Math.random() * 1.6, v: 0.12 + Math.random() * 0.35, p: Math.random() * 9 }));
    const f = () => { x.clearRect(0, 0, 960, 540); for (const s of fl) { s.y += s.v; s.p += 0.008; if (s.y > 545) { s.y = -5; s.x = Math.random() * 960; } x.globalAlpha = 0.15 + s.r * 0.2; x.fillStyle = '#fff'; x.beginPath(); x.arc(s.x + Math.sin(s.p) * 12, s.y, s.r, 0, 7); x.fill(); } id = requestAnimationFrame(f); };
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) f(); return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={ref} className="snow" width={960} height={540} />;
}
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, x = c.getContext('2d')!; let id = 0; const col = ['#e9c46a', '#fff4d6', '#d8432f', '#f2efe6'];
    const ps = Array.from({ length: 160 }, () => ({ x: Math.random() * 1920, y: -Math.random() * 1400, w: 8 + Math.random() * 12, v: 3 + Math.random() * 4, a: Math.random() * 6, s: (Math.random() - 0.5) * 0.2, c: col[Math.floor(Math.random() * 4)] }));
    const f = () => { x.clearRect(0, 0, 1920, 1080); for (const p of ps) { p.y += p.v; p.a += p.s; if (p.y > 1100) p.y = -40; x.save(); x.translate(p.x + Math.sin(p.a) * 20, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.w / 4, p.w, (p.w / 2) * Math.abs(Math.cos(p.a * 2))); x.restore(); } id = requestAnimationFrame(f); };
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) f(); return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={ref} className="confetti" width={1920} height={1080} />;
}

export function ScoreBar({ s }: { s: AppState }) {
  const g = s.game; const q = g.phase === 'question';
  const cls = (t: Team) => q && g.buzz.teamId === t.id ? 'active' : q && g.buzz.blocked.includes(t.id) ? 'blocked' : q && g.revealed && g.marks[t.id] === true ? 'right' : q && g.revealed && g.marks[t.id] === false ? 'blocked' : (g.phase === 'board' && g.chooserId === t.id) || (g.phase === 'blitz' && g.blitz.teamId === t.id) ? 'active' : '';
  return <div className={`tv-bar ${s.teams.length > 6 ? 'dense' : ''}`}>{s.teams.map((t) => <div key={t.id} className={`tv-chip ${cls(t)}`} style={{ '--c': t.color } as React.CSSProperties}><b>{t.name}</b><Score n={scoreOf(g, t.id)} /></div>)}</div>;
}
