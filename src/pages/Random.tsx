import { useEffect, useRef, useState } from 'react';
import { Dices, User, Flag } from 'lucide-react';
import { update, useApp } from '../core/store';
import { rnd } from '../core/tools';
import { Btn, toast } from '../ui/kit';
import { Stage } from '../tv/Stage';

export function Random() {
  const s = useApp((x) => x); const teams = s.teams; const starter = s.game.starterId;
  return <div className="page"><header className="page-head"><div><h1>Жеребьёвка</h1><p>Так она выглядит и в самой игре. Размер команд отличается не больше чем на одного человека.</p></div></header>
    <div className="random-stage"><Stage s={{ ...s, game: { ...s.game, phase: 'draw', status: 'idle' } }} live ctl /></div>
    <h2 className="sub">Быстрый жребий</h2><div className="lots"><Lot icon={<Dices size={22} />} title="Случайная команда" items={teams.map((t) => t.name)} /><Lot icon={<User size={22} />} title="Случайный участник" items={teams.flatMap((t) => t.members.map((m) => `${m.name} (${t.name})`))} />
      <Lot icon={<Flag size={22} />} title="Кто начинает раунд" items={teams.map((t) => t.name)} note={starter ? `Начинает: ${teams.find((t) => t.id === starter)?.name ?? '—'}` : ''} onPick={(i) => update((d) => { d.game.starterId = d.game.chooserId = d.teams[i].id; })} /></div></div>;
}
function Lot({ icon, title, items, onPick, note }: { icon: React.ReactNode; title: string; items: string[]; onPick?: (i: number) => void; note?: string }) {
  const [v, setV] = useState(''); const [busy, setBusy] = useState(false); const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = () => { if (!items.length) return toast('Сначала добавьте команды и участников', 'bad'); setBusy(true); const w = rnd(items.length); let n = 0; const f = () => { if (!alive.current) return; if (++n > 18) { setV(items[w]); setBusy(false); onPick?.(w); return; } setV(items[rnd(items.length)]); setTimeout(f, 40 + n * n * 0.8); }; f(); };
  return <section className="card lot"><h3>{icon}{title}</h3><output className={busy ? 'busy' : v ? 'done' : ''}>{v || '—'}</output>{note && <small className="muted">{note}</small>}<Btn onClick={run} disabled={busy}>Выбрать</Btn></section>;
}
