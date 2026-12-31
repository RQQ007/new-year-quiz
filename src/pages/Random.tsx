import { useEffect, useRef, useState } from 'react';
import { Check, Shuffle, Dices, User, Flag } from 'lucide-react';
import { update, useApp } from '../core/store';
import { newTeam, uid } from '../core/factory';
import { distribute, plural, rnd, shuffle } from '../core/tools';
import { Btn, Field, Num, confirm, toast } from '../ui/kit';
import { go } from '../ui/router';

export function Random() {
  const draw = useApp((s) => s.draw); const teams = useApp((s) => s.teams); const starter = useApp((s) => s.game.starterId);
  const [mix, setMix] = useState<string[] | null>(null); const [shown, setShown] = useState(99); const tm = useRef<number[]>([]);
  const raw = draw.names.split('\n').map((x) => x.trim()).filter(Boolean); const seen = new Set<string>(); const names = raw.filter((x) => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  const dup = raw.length - names.length; const res = draw.result;
  useEffect(() => () => tm.current.forEach(clearInterval), []);
  const start = () => {
    if (names.length < draw.count) { toast('Участников меньше, чем команд', 'bad'); return; }
    tm.current.forEach(clearInterval); const result = distribute(names, draw.count);
    const iv = window.setInterval(() => setMix(shuffle(names)), 90);
    const t = window.setTimeout(() => { clearInterval(iv); setMix(null); update((s) => { s.draw.result = result; }); let i = 0; setShown(0); const step = window.setInterval(() => { setShown(++i); if (i >= names.length) clearInterval(step); }, Math.min(260, 3000 / names.length)); tm.current.push(step); }, 2200);
    tm.current.push(iv, t);
  };
  const accept = async () => {
    if (!res) return; if (teams.some((t) => t.members.length) && !(await confirm('Заменить составы команд?', 'Названия, цвета и очки команд сохранятся, а участники распределятся заново.', 'Заменить', false))) return;
    update((s) => { while (s.teams.length < res.length) s.teams.push(newTeam(s.teams.length)); s.teams.length = res.length; s.teams.forEach((t, i) => { t.members = res[i].map((name) => ({ id: uid(), name })); }); s.draw.result = null; });
    toast('Команды собраны'); go('teams');
  };
 
  return <div className="page"><header className="page-head"><div><h1>Жеребьёвка</h1><p>Размер команд отличается не больше чем на одного человека.</p></div></header>
    <div className="random"><section className="card"><Field label="Участники, каждый с новой строки" hint={`${names.length} ${plural(names.length, 'участник', 'участника', 'участников')}${dup ? `, повторов пропущено: ${dup}. Тёзкам добавьте первую букву фамилии` : ''}`}><textarea rows={11} value={draw.names} placeholder={'Аня\nТимур\nДаша\nСергей'} onChange={(e) => update((s) => { s.draw.names = e.target.value; })} /></Field>
      {teams.some((t) => t.members.length) && <Btn kind="ghost sm" onClick={() => update((s) => { s.draw.names = s.teams.flatMap((t) => t.members.map((m) => m.name)).join('\n'); })}>Взять имена из текущих команд</Btn>}
      <Field label="Сколько команд"><Num value={draw.count} min={2} max={50} onChange={(n) => update((s) => { s.draw.count = Math.round(n); })} /></Field>
      <Btn kind="primary xl" icon={<Shuffle size={20} />} disabled={!!mix || !names.length} onClick={start}>{res ? 'Распределить ещё раз' : 'Распределить'}</Btn></section>
      <section className="card draw-out">{mix ? <div className="mixing">{mix.slice(0, 28).map((n, i) => <span key={i} style={{ '--i': i % 7 } as React.CSSProperties}>{n}</span>)}</div>
        : res ? <><div className="draw-teams">{res.map((l, i) => <div key={i} style={{ '--c': teams[i]?.color ?? newTeam(i).color } as React.CSSProperties}><h3>{teams[i]?.name ?? `Команда ${i + 1}`}</h3><ul>{l.map((n, j) => { const k = j * res.length + i; return <li key={n} className={k < shown + res.length - 1 || shown >= names.length ? 'in' : ''}>{n}</li>; })}</ul></div>)}</div><div className="row"><Btn kind="primary" icon={<Check size={18} />} onClick={accept}>Утвердить составы</Btn><Btn kind="ghost" onClick={() => update((s) => { s.draw.result = null; })}>Отменить</Btn><span className="muted">До утверждения прежние команды не меняются.</span></div></>
        : <div className="empty"><p>Здесь появятся команды</p></div>}</section></div>
    <h2 className="sub">Быстрый жребий</h2><div className="lots"><Lot icon={<Dices size={22} />} title="Случайная команда" items={teams.map((t) => t.name)} /><Lot icon={<User size={22} />} title="Случайный участник" items={teams.some((t) => t.members.length) ? teams.flatMap((t) => t.members.map((m) => `${m.name} (${t.name})`)) : names} />
      <Lot icon={<Flag size={22} />} title="Кто начинает раунд" items={teams.map((t) => t.name)} note={starter ? `Начинает: ${teams.find((t) => t.id === starter)?.name ?? '—'}` : ''} onPick={(i) => update((s) => { s.game.starterId = s.game.chooserId = s.teams[i].id; })} /></div></div>;
}
function Lot({ icon, title, items, onPick, note }: { icon: React.ReactNode; title: string; items: string[]; onPick?: (i: number) => void; note?: string }) {
  const [v, setV] = useState(''); const [busy, setBusy] = useState(false); const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = () => { if (!items.length) return toast('Сначала добавьте команды или участников', 'bad'); setBusy(true); const w = rnd(items.length); let n = 0; const f = () => { if (!alive.current) return; if (++n > 18) { setV(items[w]); setBusy(false); onPick?.(w); return; } setV(items[rnd(items.length)]); setTimeout(f, 40 + n * n * 0.8); }; f(); };
  return <section className="card lot"><h3>{icon}{title}</h3><output className={busy ? 'busy' : v ? 'done' : ''}>{v || '—'}</output>{note && <small className="muted">{note}</small>}<Btn onClick={run} disabled={busy}>Выбрать</Btn></section>;
}
