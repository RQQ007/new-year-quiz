import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Shuffle, X, ArrowRight, Users, RotateCcw } from 'lucide-react';
import type { AppState } from '../core/types';
import { activeQs, deal, drawNames, gotoRound } from '../core/game';
import { update } from '../core/store';
import { plural } from '../core/tools';
import { newTeam } from '../core/factory';
import { WELCOME } from '../data/defaultQuiz';
import { Tree } from '../ui/Decor';
import { sfx, unlockAudio } from './sfx';

export function Welcome({ s }: { s: AppState }) {
  const [first, ...rest] = (s.quiz.welcome ?? WELCOME).split('\n').filter(Boolean);
  return <div className="welcome"><div><p className="kicker">{s.quiz.subtitle}</p><h1>{s.quiz.title}</h1><p className="w-first">{first}</p>{rest.map((x, i) => <p key={i} className="w-rest">{x}</p>)}</div>
    <ol>{s.quiz.rounds.map((r, i) => { const n = activeQs(r).length; return <li key={r.id} style={{ '--a': r.accent, animationDelay: `${0.35 + i * 0.11}s` } as React.CSSProperties}><i>{i + 1}</i><b>{r.title}</b><span>{r.type === 'final' ? 'решает всё' : `${n} ${plural(n, 'вопрос', 'вопроса', 'вопросов')}`}</span></li>; })}</ol></div>;
}

export function DrawScene({ s, live, ctl }: { s: AppState; live: boolean; ctl: boolean }) {
  return s.draw.at && s.teams.length ? <Drum key={s.draw.at} s={s} live={live} ctl={ctl} /> : <Names s={s} ctl={ctl} />;
}

/* ---------- ввод имён ---------- */
function Names({ s, ctl }: { s: AppState; ctl: boolean }) {
  const names = drawNames(s); const n = s.draw.count; const [v, setV] = useState(''); const inp = useRef<HTMLInputElement>(null); const list = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ctl) inp.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { list.current?.scrollTo({ top: 1e6, behavior: 'smooth' }); }, [names.length]);
  const add = (t: string) => { const l = t.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean); if (!l.length) return; update((d) => { const have = drawNames(d); for (const x of l) { let y = x, k = 2; while (have.some((h) => h.toLowerCase() === y.toLowerCase())) y = `${x} ${k++}`; have.push(y); } d.draw.names = have.join('\n'); }); setV(''); };
  const few = names.length < n;
  return <div className="d-names"><header><h1>Жеребьёвка</h1><p className="lead">{ctl ? 'Впишите всех, кто играет' : 'Собираем участников'}</p></header>
    <Tree className="t-names" /><div className="d-list" ref={list}>{names.map((x, i) => <span key={x} className="d-chip">{x}{ctl && <button aria-label={`Убрать ${x}`} onClick={() => update((d) => { d.draw.names = drawNames(d).filter((_, k) => k !== i).join('\n'); })}><X size={24} /></button>}</span>)}{!names.length && <p className="d-empty">{ctl ? 'Имена появятся здесь' : 'Скоро начнём'}</p>}</div>
    {ctl && <form onSubmit={(e) => { e.preventDefault(); add(v); }}><input ref={inp} value={v} placeholder="Имя и Enter" aria-label="Имя участника" onChange={(e) => (/[,;]/.test(e.target.value) ? add(e.target.value) : setV(e.target.value))} onPaste={(e) => { const t = e.clipboardData.getData('text'); if (/[\n,;]/.test(t)) { e.preventDefault(); add(v + t); } }} /><button type="submit" className="d-btn" disabled={!v.trim()}>Добавить</button></form>}
    <aside><div className="d-stat"><Users size={44} /><b>{names.length}</b><span>{plural(names.length, 'участник', 'участника', 'участников')}</span></div>
      <div className="d-count"><span>Сколько команд</span><div>{ctl && <button aria-label="Меньше команд" disabled={n <= 2} onClick={() => update((d) => { d.draw.count = Math.max(2, n - 1); })}><Minus size={40} /></button>}<b>{n}</b>{ctl && <button aria-label="Больше команд" disabled={n >= 10} onClick={() => update((d) => { d.draw.count = Math.min(10, n + 1); })}><Plus size={40} /></button>}</div>{!few && <small>{split(names.length, n)}</small>}</div>
      {ctl && <><button className="d-go" disabled={few} onClick={() => { unlockAudio(); deal(); }}><Shuffle size={40} />Бросить жребий</button>{few && <small>Нужно хотя бы {n} {plural(n, 'участник', 'участника', 'участников')}</small>}</>}</aside></div>;
}
const split = (a: number, n: number) => { const lo = Math.floor(a / n), x = a % n; return x ? `по ${lo}–${lo + 1} человека в команде` : `по ${lo} ${plural(lo, 'человеку', 'человека', 'человек')} в команде`; };

/* ---------- жеребьёвка ----------
   Действие 1: имена взлетают и закручиваются в галактику. 2: она схлопывается и взрывается.
   3: из звезды по одному выходят участники и кометами летят в команды. 4: золотой финал.
   Всё считается от времени запуска, поэтому ноутбук и телевизор показывают одно и то же. */
const SQUEEZE = 4300, BURST = 4900, FLY = 720, CX = 960, CY = 560, SX = 960, SY = 112;
interface Tok { id: string; name: string; team: number; go: number; land: number; x: number; y: number; big: number }
const clamp = (v: number) => Math.max(0, Math.min(1, v)); const out3 = (p: number) => 1 - (1 - p) ** 3; const io = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const hash = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function layout(s: AppState) {
  const n = s.teams.length, cols = n <= 4 ? n : n <= 6 ? 3 : n <= 8 ? 4 : 5, rows = Math.ceil(n / cols), gap = 30, area = 690;
  const w = Math.min(600, (1740 - gap * (cols - 1)) / cols), most = Math.max(1, ...s.teams.map((t) => t.members.length)), head = rows > 1 ? 92 : 124;
  const maxH = (area - gap * (rows - 1)) / rows, row = Math.min(78, (maxH - head - 24) / most), h = Math.min(maxH, head + row * Math.max(most, rows > 1 ? 1 : 3) + 30), top = 215 + (area - (h * rows + gap * (rows - 1))) / 2;
  const cards = s.teams.map((_, i) => { const r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols); return { x: 960 - (inRow * w + (inRow - 1) * gap) / 2 + (i % cols) * (w + gap), y: top + r * (h + gap), w, h }; });
  const all = s.teams.flatMap((t, i) => t.members.map((m, j) => ({ m, i, j }))).sort((a, b) => a.j - b.j || a.i - b.i);
  const step = Math.max(260, Math.min(980, 11000 / Math.max(1, all.length))), hold = Math.min(620, step * 0.62), font = Math.min(36, row * 0.5);
  const toks: Tok[] = all.map(({ m, i, j }, k) => { const show = BURST + 900 + k * step; return { id: m.id, name: m.name, team: i, go: show + hold, land: show + hold + FLY, x: cards[i].x + w / 2, y: cards[i].y + head + row * (j + 0.5), big: Math.min(76, 1100 / Math.max(6, m.name.length)) / font }; });
  return { cards, toks, head, font, hold, end: (toks.at(-1)?.land ?? BURST) + 700 };
}
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const path = (q: Tok, p: number) => { const e = io(p), side = q.x >= SX ? 1 : -1, bend = Math.sin(p * Math.PI) * 130 * side; return { x: SX + (q.x - SX) * e + bend, y: SY + (q.y - SY) * e - Math.sin(p * Math.PI) * 30 }; };
const COL = ['255,226,160', '255,255,255', '233,196,106', '240,120,95', '190,214,255'];
const DUST = Array.from({ length: 1500 }, (_, i) => ({ r: 60 + 860 * hash(i) ** 0.75, a: hash(i + 1e3) * 6.283, s: 0.9 + hash(i + 2e3) * 3, c: COL[Math.floor(hash(i + 3e3) ** 1.6 * 5)], o: 0.25 + hash(i + 4e3) * 0.7, z: hash(i + 5e3) - 0.5, v: 0.35 + hash(i + 6e3) * 1.3 }));

function paint(x: CanvasRenderingContext2D, t: number, L: ReturnType<typeof layout>, rgb: string[]) {
  x.clearRect(0, 0, 1920, 1080); x.globalCompositeOperation = 'lighter'; const u = t / 1000;
  const glow = (gx: number, gy: number, r: number, c: string, o: number) => { if (r <= 0 || o <= 0) return; const g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, `rgba(${c},${o})`); g.addColorStop(0.35, `rgba(${c},${o * 0.35})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(gx - r, gy - r, r * 2, r * 2); };
  if (t < BURST) {
    const come = out3(clamp(t / 1900)), sq = clamp((t - SQUEEZE) / (BURST - SQUEEZE)), keep = 1 - sq ** 2.2; glow(CX, CY, 260 + 330 * come + 120 * Math.sin(u * 3) * sq, '255,205,120', 0.42 * come + 0.58 * sq); glow(CX, CY, 760 * keep, '224,82,61', 0.24 * come);
    x.lineCap = 'round';
    for (const d of DUST) { const r = (d.r + (1 - come) * 1500 * d.v) * keep, w = (0.55 * u + 0.42 * u * u + sq * 5) * (330 / (d.r + 170)), a = d.a + w, tail = Math.min(0.5, (0.02 + 0.035 * u) * (330 / (d.r + 170)) * 2.4); const y = (k: number) => CY + Math.sin(k) * r * 0.43 + d.z * 150 * keep * (1 - d.r / 1100);
      x.strokeStyle = `rgba(${d.c},${d.o * come * (0.55 + 0.45 * Math.sin(a))})`; x.lineWidth = d.s * (1 + 0.35 * Math.sin(a)); x.beginPath(); x.moveTo(CX + Math.cos(a - tail) * r, y(a - tail)); x.lineTo(CX + Math.cos(a) * r, y(a)); x.stroke(); }
    return;
  }
  const b = (t - BURST) / 1000;
  if (b < 2.6) { // взрыв
    x.fillStyle = `rgba(255,244,214,${0.85 * (1 - clamp(b / 0.45)) ** 2})`; x.fillRect(0, 0, 1920, 1080); glow(CX, CY, 900, '255,205,120', 0.7 * (1 - clamp(b / 1.1)));
    for (const k of [0, 0.16]) { const p = clamp((b - k) / 1.1); if (p > 0 && p < 1) { x.strokeStyle = `rgba(255,230,170,${0.7 * (1 - p)})`; x.lineWidth = 26 * (1 - p) + 1; x.beginPath(); x.ellipse(CX, CY, 1250 * out3(p), 1250 * out3(p) * 0.62, 0, 0, 7); x.stroke(); } }
    for (const d of DUST) { const f = out3(clamp(b / 2.4)), r = 1350 * d.v * f, o = d.o * (1 - clamp(b / 2.5)); if (o <= 0) continue; const px = CX + Math.cos(d.a) * r, py = CY + Math.sin(d.a) * r * 0.75 + 190 * b * b * 0.35; x.strokeStyle = `rgba(${d.c},${o})`; x.lineWidth = d.s * 1.5; const l = 70 * d.v * (1 - f); x.beginPath(); x.moveTo(px - Math.cos(d.a) * l, py - Math.sin(d.a) * l * 0.75); x.lineTo(px, py); x.stroke(); }
  }
  const last = L.toks.at(-1)?.go ?? BURST; const rise = io(clamp((b - 0.15) / 0.7)), fade = 1 - clamp((t - last - 200) / 500);
  if (fade > 0) { // звезда, из которой выходят имена
    const y = CY + (SY - CY) * rise; let beat = 0; for (const q of L.toks) { const s0 = q.go - L.hold; if (t > s0 && t < s0 + 420) beat = Math.max(beat, 1 - (t - s0) / 420); }
    glow(SX, y, 330 + 170 * beat, '255,215,140', (0.42 + 0.4 * beat) * fade); x.save(); x.translate(SX, y); x.rotate(u * 0.35); x.globalAlpha = fade; x.lineCap = 'round';
    for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); const R = 170 + 60 * beat; const g = x.createLinearGradient(0, 0, R, 0); g.addColorStop(0, 'rgba(255,240,205,.55)'); g.addColorStop(1, 'rgba(255,215,140,0)'); x.strokeStyle = g; x.lineWidth = 4; x.beginPath(); x.moveTo(20, 0); x.lineTo(R, 0); for (const m of [0.42, 0.66]) { x.moveTo(R * m, 0); x.lineTo(R * m + 28, 24); x.moveTo(R * m, 0); x.lineTo(R * m + 28, -24); } x.stroke(); } x.restore();
  }
  L.toks.forEach((q, k) => { // кометы и искры
    const c = rgb[q.team] ?? COL[0], p = (t - q.go) / FLY;
    if (p > 0 && p < 1.25) for (let i = 0; i < 26; i++) { const pp = p - i * 0.017; if (pp < 0 || pp > 1) continue; const at = path(q, pp), j = (hash(k * 50 + i) - 0.5) * i * 1.6; glow(at.x + j, at.y + j, 54 - i * 1.5, i % 4 ? c : '255,240,205', 0.42 * (1 - i / 26)); }
    const h = (t - q.land) / 800; if (h > 0 && h < 1) { glow(q.x, q.y, 260 * out3(h), c, 0.5 * (1 - h)); for (let i = 0; i < 30; i++) { const a = hash(k * 97 + i) * 6.283, v = 70 + 210 * hash(k * 31 + i * 7), r = v * out3(h); x.fillStyle = `rgba(${i % 3 ? c : '255,244,214'},${1 - h})`; x.beginPath(); x.arc(q.x + Math.cos(a) * r * 1.5, q.y + Math.sin(a) * r * 0.8 + 120 * h * h, 4.5 * (1 - h) + 0.6, 0, 7); x.fill(); } }
  });
  const e = (t - L.end + 500) / 1000; if (e > 0 && e < 7) for (let i = 0; i < 230; i++) { // золотой дождь
    const v = 130 + 230 * hash(i + 9e3), y = -60 - 900 * hash(i + 8e3) + v * e * 1.7, px = 1920 * hash(i + 7e3) + Math.sin(e * 2 + i) * 26, tw = Math.abs(Math.sin(e * 5 + i)); if (y < -20 || y > 1100) continue; x.fillStyle = `rgba(${i % 5 ? COL[i % 3] : rgb[i % rgb.length]},${(0.25 + 0.75 * tw) * (1 - clamp((e - 5) / 2))})`; x.save(); x.translate(px, y); x.rotate(e * 2 + i); const z = 3 + 6 * hash(i + 6e3); x.fillRect(-z, -z * tw * 0.5, z * 2, Math.max(1, z * tw)); x.restore(); }
}
function Drum({ s, live, ctl }: { s: AppState; live: boolean; ctl: boolean }) {
  const at = s.draw.at!; const [L] = useState(() => layout(s)); const [done, setDone] = useState(() => still() || Date.now() - at > L.end); const box = useRef<HTMLDivElement>(null); const cv = useRef<HTMLCanvasElement>(null); const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (done) return; const x = cv.current!.getContext('2d')!; const els = [...box.current!.querySelectorAll<HTMLElement>('.tok')], cs = [...box.current!.querySelectorAll<HTMLElement>('.d-card')]; const n = L.toks.length; let id = 0, over = false; const snd = live && s.settings.sound; const fired = new Set<string>();
    const rgb = s.teams.map((t) => [1, 3, 5].map((i) => parseInt(t.color.slice(i, i + 2), 16)).join(',')); const once = (k: string, fn: () => void) => { if (!fired.has(k)) { fired.add(k); fn(); } };
    // имена на трёх наклонных кольцах, ближние крупнее и ярче
    const orbit = (k: number, t: number) => { const u = t / 1000, ring = k % 3, come = out3(clamp((t - k * Math.min(60, 900 / n)) / 1500)), sq = clamp((t - SQUEEZE) / (BURST - SQUEEZE)), keep = 1 - sq ** 2; const rings = n > 5 ? 3 : 1, lane = rings === 3 ? ring : 1, per = Math.ceil(n / rings); const a = (Math.floor(k / rings) / per) * 6.283 + (lane / 3) * (6.283 / per) + 0.55 * u + 0.3 * u * u + sq * 3, R = (400 + lane * 215) * keep, z = Math.sin(a); return { x: CX + Math.cos(a) * R, y: CY + z * R * 0.36 + (lane - 1) * 45 * keep + (1 - come) * 900, z, sc: (0.95 + 0.45 * z) * come * (1 - sq * 0.85), o: come * (0.62 + 0.38 * z) * (1 - sq ** 6) }; };
    const f = () => {
      const t = Date.now() - at; paint(x, t, L, rgb);
      if (snd) { if (t < 700) once('rise', () => sfx.rise((BURST - t) / 1000)); if (t >= BURST && t < BURST + 400) once('burst', sfx.burst); }
      if (t >= BURST && t < BURST + 500) box.current!.style.transform = `translate(${(hash(t) - 0.5) * 22 * (1 - (t - BURST) / 500)}px,${(hash(t + 9) - 0.5) * 22 * (1 - (t - BURST) / 500)}px)`; else if (box.current!.style.transform) box.current!.style.transform = '';
      if (t >= BURST - 60) once('cards', () => box.current!.classList.add('burst'));
      if (!over) L.toks.forEach((q, k) => { const el = els[k]; if (!el) return; const show = q.go - L.hold;
        const put = (px: number, py: number, sc: number, o: number, zi: number) => { el.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%) scale(${sc})`; el.style.opacity = String(o); el.style.zIndex = String(zi); };
        if (t < BURST) { const o = orbit(k, t); put(o.x, o.y, o.sc, o.o, o.z > 0 ? 4 : 1); }
        else if (t < show) put(SX, SY, 0, 0, 1);
        else if (t < q.go) { const p = clamp((t - show) / 260), pop = 1 + 0.18 * Math.sin(p * Math.PI); el.classList.add('star'); put(SX, SY, q.big * out3(p) * pop, p, 7); }
        else { el.classList.remove('star'); el.classList.add('home'); const p = clamp((t - q.go) / FLY), pt = path(q, p), hit = clamp((t - q.land) / 350); put(pt.x, pt.y, q.big + (1 - q.big) * io(p) + (p >= 1 ? 0.28 * Math.sin(hit * Math.PI) : 0), 1, p < 1 ? 7 : 2); if (p >= 1) once('l' + k, () => { if (snd) sfx.land(k); cs[q.team]?.animate([{ transform: 'translateY(9px) scale(1.018)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.8,.4,1)' }); }); } });
      if (t > L.end && !over) { over = true; if (snd) sfx.win(); setDone(true); } if (t < L.end + 7000) id = requestAnimationFrame(f); else x.clearRect(0, 0, 1920, 1080);
    };
    f(); const safe = setTimeout(() => { over = true; setDone(true); }, Math.max(0, at + L.end + 500 - Date.now())); return () => { cancelAnimationFrame(id); clearTimeout(safe); };
  }, []);
  useEffect(() => { if (done && ctl) { first.current?.focus({ preventScroll: true }); first.current?.select(); } }, [done]);
  return <div className={`drum ${done ? 'done' : ''}`} ref={box}><canvas ref={cv} width={1920} height={1080} aria-hidden /><header><h1>{done ? 'Команды собраны' : 'Судьба решает'}</h1>{done && ctl && <p>Впишите названия, которые придумали команды</p>}</header>
    {L.cards.map((c, i) => { const t = s.teams[i]; if (!t) return null; return <section key={t.id} className="d-card" style={{ left: c.x, top: c.y, width: c.w, height: c.h, '--c': t.color, '--dx': `${CX - c.x - c.w / 2}px`, '--dy': `${CY - c.y - c.h / 2}px`, animationDelay: `${i * 0.07}s` } as React.CSSProperties}><div style={{ height: L.head }}>{done && ctl
      ? <input ref={i ? undefined : first} value={t.name} maxLength={28} aria-label={`Название команды ${i + 1}`} style={{ fontSize: fit(t.name, c.w) }} onFocus={(e) => e.target.select()} onChange={(e) => update((d) => { d.teams[i].name = e.target.value; })} onBlur={() => { if (!t.name.trim()) update((d) => { d.teams[i].name = newTeam(i).name; }); }} onKeyDown={(e) => { if (e.key === 'Enter') { const all = [...box.current!.querySelectorAll<HTMLInputElement>('.d-card input')]; const nx = all[all.indexOf(e.currentTarget) + 1]; if (nx) nx.focus(); else e.currentTarget.blur(); } }} />
      : <h2 style={{ fontSize: fit(t.name, c.w) }}>{t.name}</h2>}</div></section>; })}
    {L.toks.map((q) => <span key={q.id} className={`tok ${done ? 'home' : ''}`} style={{ fontSize: L.font, '--c': s.teams[q.team]?.color, ...(done ? { transform: `translate(${q.x}px,${q.y}px) translate(-50%,-50%)`, opacity: 1 } : {}) } as React.CSSProperties}>{q.name}</span>)}
    {!done && ctl && <button className="d-skip" onClick={() => update((d) => { d.draw.at = at - 1e7; })}>Пропустить</button>}
    {done && ctl && <footer><button className="d-btn" onClick={() => update((d) => { d.draw.at = null; })}><Users size={30} />Изменить список</button><button className="d-btn" onClick={() => { unlockAudio(); deal(); }}><RotateCcw size={30} />Перебросить жребий</button>{s.game.status === 'running' && <button className="d-go" onClick={() => gotoRound(0)}>Далее<ArrowRight size={36} /></button>}</footer>}</div>;
}
const fit = (t: string, w: number) => Math.max(22, Math.min(46, (w - 60) / Math.max(1, t.length) / 0.74));
