import { useState } from 'react';
import { Plus, Trash2, Shuffle, UserPlus, X, GripVertical } from 'lucide-react';
import { update, useApp } from '../core/store';
import { newTeam, uid, TEAM_COLORS } from '../core/factory';
import { scoreOf } from '../core/game';
import { fmt, plural } from '../core/tools';
import { Btn, confirm } from '../ui/kit';
import { go } from '../ui/router';
import type { Team } from '../core/types';

const move = (mid: string, to: string) => update((s) => { const from = s.teams.find((t) => t.members.some((m) => m.id === mid)); const dst = s.teams.find((t) => t.id === to); if (!from || !dst || from === dst) return; const m = from.members.find((x) => x.id === mid)!; from.members = from.members.filter((x) => x.id !== mid); dst.members.push(m); });
export function Teams() {
  const teams = useApp((s) => s.teams); const g = useApp((s) => s.game);
  const n = teams.reduce((a, t) => a + t.members.length, 0);
  return <div className="page"><header className="page-head"><div><h1>Команды</h1><p>{teams.length ? `${teams.length} ${plural(teams.length, 'команда', 'команды', 'команд')}, ${n} ${plural(n, 'участник', 'участника', 'участников')}. Участников можно перетаскивать между командами.` : 'Создайте команды вручную или доверьтесь жеребьёвке.'}</p></div>
    <div className="row"><Btn icon={<Shuffle size={18} />} onClick={() => go('random')}>Жеребьёвка</Btn><Btn kind="primary" icon={<Plus size={18} />} onClick={() => update((s) => { s.teams.push(newTeam(s.teams.length)); })}>Добавить команду</Btn></div></header>
    {!teams.length && <div className="empty"><p>Команд пока нет</p><div className="row">{[2, 3, 4].map((k) => <Btn key={k} onClick={() => update((s) => { for (let i = 0; i < k; i++) s.teams.push(newTeam(i)); })}>Создать {k} команды</Btn>)}</div></div>}
    <div className="team-grid">{teams.map((t) => <TeamCard key={t.id} t={t} teams={teams} score={scoreOf(g, t.id)} />)}</div></div>;
}
function TeamCard({ t, teams, score }: { t: Team; teams: Team[]; score: number }) {
  const [name, setName] = useState(''); const [over, setOver] = useState(false);
  const E = (f: (x: Team) => void) => update((s) => { const x = s.teams.find((y) => y.id === t.id); if (x) f(x); });
  const add = () => { const l = name.split(/[\n,;]/).map((x) => x.trim()).filter(Boolean); if (l.length) E((x) => { x.members.push(...l.map((nm) => ({ id: uid(), name: nm }))); }); setName(''); };
  return <section className={`card team ${over ? 'over' : ''}`} style={{ '--c': t.color } as React.CSSProperties} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); move(e.dataTransfer.getData('text/plain'), t.id); }}>
    <header><input className="title-input" aria-label="Название команды" value={t.name} onChange={(e) => E((x) => { x.name = e.target.value; })} /><strong>{fmt(score)}</strong></header>
    <div className="row between"><div className="colors">{TEAM_COLORS.map((c) => <button key={c} aria-label={'Цвет ' + c} aria-pressed={c === t.color} style={{ background: c }} onClick={() => E((x) => { x.color = c; })} />)}</div><span className="muted">{t.members.length} {plural(t.members.length, 'участник', 'участника', 'участников')}</span></div>
    <ul className="members">{t.members.map((m) => <li key={m.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', m.id)}><GripVertical size={16} className="grip" /><input aria-label="Имя участника" value={m.name} onChange={(e) => E((x) => { x.members.find((y) => y.id === m.id)!.name = e.target.value; })} />
      {teams.length > 1 && <select aria-label="Перенести в команду" value={t.id} onChange={(e) => move(m.id, e.target.value)}>{teams.map((x) => <option key={x.id} value={x.id}>{x.id === t.id ? 'Перенести' : x.name}</option>)}</select>}
      <Btn kind="ghost sm" aria-label={`Удалить ${m.name}`} icon={<X size={16} />} onClick={() => E((x) => { x.members = x.members.filter((y) => y.id !== m.id); })} /></li>)}</ul>
    <form className="row" onSubmit={(e) => { e.preventDefault(); add(); }}><input className="grow" placeholder="Имя, можно несколько через запятую" value={name} onChange={(e) => setName(e.target.value)} /><Btn type="submit" aria-label="Добавить участника" icon={<UserPlus size={18} />} /></form>
    <Btn kind="ghost sm danger-text" icon={<Trash2 size={16} />} onClick={async () => { if (await confirm(`Удалить команду «${t.name}»?`, 'Её участники и очки исчезнут из игры.')) update((s) => { s.teams = s.teams.filter((x) => x.id !== t.id); s.game.history = s.game.history.filter((x) => x.teamId !== t.id); delete s.game.blitz.results[t.id]; for (const k of ['chooserId', 'starterId'] as const) if (s.game[k] === t.id) s.game[k] = null; if (s.game.buzz.teamId === t.id) s.game.buzz.teamId = null; if (s.game.special.teamId === t.id) s.game.special.teamId = null; if (s.game.blitz.teamId === t.id) { s.game.blitz.teamId = null; s.game.blitz.running = false; } }); }}>Удалить команду</Btn></section>;
}
