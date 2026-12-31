import { useState } from 'react';
import { Minus, Plus, Undo2, Redo2 } from 'lucide-react';
import { useApp } from '../core/store';
import { addScore, ranking, toggleEvent } from '../core/game';
import { signed, time } from '../core/tools';
import { Score } from '../tv/bits';
import { Btn, Num } from '../ui/kit';

export function Adjust({ teamId }: { teamId: string }) {
  const [n, setN] = useState(1); const [why, setWhy] = useState('');
  const f = (k: number) => { if (n) { addScore(teamId, k * n, why); setWhy(''); } };
  return <div className="adjust"><Btn kind="sm" aria-label="Снять баллы" icon={<Minus size={16} />} onClick={() => f(-1)} /><Num value={n} onChange={setN} aria-label="Сколько баллов" /><Btn kind="sm" aria-label="Добавить баллы" icon={<Plus size={16} />} onClick={() => f(1)} /><input placeholder="Причина" aria-label="Причина" value={why} onChange={(e) => setWhy(e.target.value)} /></div>;
}
export function Scores() {
  const s = useApp((x) => x); const rk = ranking(s); const h = [...s.game.history].reverse();
  return <div className="page"><header className="page-head"><div><h1>Результаты</h1><p>Любое начисление можно отменить в истории или поправить вручную.</p></div></header>
    {!rk.length && <div className="empty"><p>Сначала добавьте команды</p></div>}
    <div className="two"><section className="card table">{rk.map((x) => <div className="rank" key={x.team.id} style={{ '--c': x.team.color } as React.CSSProperties}><span>{x.place}</span><b>{x.team.name}</b><Score n={x.score} /><Adjust teamId={x.team.id} /></div>)}</section>
      <section className="card"><h3>История очков</h3>{!h.length && <p className="muted">Пока ничего не начислено.</p>}<ul className="hist">{h.map((e) => { const t = s.teams.find((y) => y.id === e.teamId); return <li key={e.id} className={e.undone ? 'undone' : ''}><b className={e.delta > 0 ? 'pos' : 'neg'}>{signed(e.delta)}</b><div><strong style={{ color: t?.color }}>{t?.name}</strong><span>{e.reason}</span></div><time>{time(e.at)}</time><Btn kind="ghost sm" aria-label={e.undone ? 'Вернуть начисление' : 'Отменить начисление'} icon={e.undone ? <Redo2 size={16} /> : <Undo2 size={16} />} onClick={() => toggleEvent(e.id)} /></li>; })}</ul></section></div></div>;
}
