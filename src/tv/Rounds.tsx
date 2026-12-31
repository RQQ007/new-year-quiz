import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import type { AppState, Round } from '../core/types';
import { activeQs, dealOrder, roundScore, scoreOf, setRoundScore, step } from '../core/game';
import { fmt } from '../core/tools';
import { Num } from '../ui/kit';
import { Gifts, Santa } from '../ui/Decor';
import { sfx } from './sfx';

/** Перерыв перед проверкой листков. */
export function CheckScene({ r }: { r: Round }) {
  return <div className="check"><Santa /><div><p className="kicker">{r.title}</p><h1>Проверяем ответы</h1><p className="lead">Листки в руки: сейчас откроем все {activeQs(r).length} по порядку. За каждый верный — 100 баллов.</p></div></div>;
}

/** Ввод баллов: сразу попадают в счёт сверху. */
export function EntryScene({ s, r, ctl }: { s: AppState; r: Round; ctl: boolean }) {
  const n = s.teams.length, rowH = Math.min(118, 590 / Math.max(1, n)), one = r.points * r.multiplier; const last = s.game.roundIdx + 1 >= s.quiz.rounds.length;
  return <div className="entry"><header><h1>{ctl ? 'Введите баллы' : 'Считаем баллы'}</h1><p className="lead">Раунд «{r.title}». Максимум {fmt(activeQs(r).length * one)}</p></header><Gifts />
    <div className="entry-rows">{s.teams.map((t) => { const v = roundScore(s, t.id); return <div key={t.id} style={{ '--c': t.color, height: rowH - 14 } as React.CSSProperties}><b>{t.name}</b>{ctl ? <span className="entry-in"><button aria-label={`${t.name}: минус ${one}`} onClick={() => setRoundScore(t.id, Math.max(0, v - one))}><Minus size={34} /></button><Num value={v} min={-1e6} step={one} aria-label={`${t.name}: баллы за раунд`} onChange={(x) => setRoundScore(t.id, x)} /><button aria-label={`${t.name}: плюс ${one}`} onClick={() => setRoundScore(t.id, v + one)}><Plus size={34} /></button></span> : <span className="entry-in"><strong>+{fmt(v)}</strong></span>}<em>всего {fmt(scoreOf(s.game, t.id))}</em></div>; })}</div>
    {ctl && <footer><button className="d-btn" onClick={() => step(-1)}><ArrowLeft size={30} />К ответам</button><button className="d-go" onClick={() => step(1)}>{last ? 'Кто победил?' : 'Следующий раунд'}<ArrowRight size={36} /></button></footer>}</div>;
}

const FIRST = 1700, EACH = 1300;
/** Жребий очереди: имена крутятся в барабанах и останавливаются по одному. */
export function OrderScene({ s, live, ctl }: { s: AppState; live: boolean; ctl: boolean }) { return <Reels key={s.game.orderAt} s={s} live={live} ctl={ctl} />; }
function Reels({ s, live, ctl }: { s: AppState; live: boolean; ctl: boolean }) {
  const at = s.game.orderAt ?? 0; const order = (s.game.order ?? []).map((id) => s.teams.find((t) => t.id === id)).filter((t) => !!t); const n = order.length; const end = FIRST + EACH * Math.max(0, n - 1) + 500;
  const [, tick] = useState(0); const t = Date.now() - at, done = t > end; const hit = useRef(done ? n : 0); const beat = useRef(0);
  useEffect(() => { if (done) return; let id = 0; const f = () => { tick((x) => x + 1); const now = Date.now() - at; const stopped = Math.max(0, Math.min(n, Math.floor((now - FIRST) / EACH) + 1)); if (live && s.settings.sound) { if (stopped > hit.current) sfx.land(stopped * 2); else if (now - beat.current > 95 && stopped < n) { beat.current = now; sfx.tick(); } if (now > end) sfx.ok(); } hit.current = stopped; if (now <= end) id = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(id); }, []);
  const rowH = Math.min(140, 620 / Math.max(1, n));
  return <div className="order"><header><h1>{done ? 'Очередь решена' : 'Кто ходит первым?'}</h1></header><div className="reels">{order.map((team, i) => { const stop = t >= FIRST + EACH * i; const left = s.teams.filter((x) => !order.slice(0, i).includes(x)); const speed = 14 + 5 * i; const pos = (t / 1000) * speed; const k = Math.floor(pos), fr = pos - k; const show = (j: number) => left[((j % left.length) + left.length) % left.length];
    return <div key={team.id} className={`reel ${stop ? 'stop' : ''}`} style={{ '--c': stop ? team.color : '#8fa3d1', height: rowH - 18 } as React.CSSProperties}><i>{i + 1}</i><div>{stop ? <b>{team.name}</b> : <><b style={{ transform: `translateY(${-fr * 100}%)`, opacity: 1 - fr }}>{show(k)?.name}</b><b style={{ transform: `translateY(${(1 - fr) * 100}%)`, opacity: fr }}>{show(k + 1)?.name}</b></>}</div></div>; })}</div>
    {done && ctl && <footer><button className="d-btn" onClick={dealOrder}><RotateCcw size={30} />Перебросить</button><button className="d-go" onClick={() => step(1)}>К вопросам<ArrowRight size={36} /></button></footer>}</div>;
}
