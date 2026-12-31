import { Play, Users, Shuffle, PencilLine, Images, Trophy, SlidersHorizontal, Archive, MonitorPlay, RotateCcw } from 'lucide-react';
import { useApp, allQuestions, update } from '../core/store';
import { QUIZ_REV } from '../data/defaultQuiz';
import { ranking, startGame, startShow, activeQs } from '../core/game';
import { fmt, plural, updateQuiz } from '../core/tools';
import { go, openTv } from '../ui/router';
import { Btn, confirm, toast } from '../ui/kit';
import { Snow } from '../tv/bits';
import { unlockAudio } from '../tv/sfx';
import { showOnly } from '../ui/mode';
import { Gifts, Ground, Santa, Tree } from '../ui/Decor';

const TILES = [
  ['teams', 'Команды', 'Названия, участники, цвета', Users], ['random', 'Жеребьёвка', 'Случайное распределение', Shuffle],
  ['editor', 'Редактор квиза', 'Раунды, вопросы, правила', PencilLine], ['media', 'Медиатека', 'Фото, видео и музыка', Images],
  ['scores', 'Результаты', 'Счёт и история очков', Trophy], ['settings', 'Настройки', 'Звук, экран, проверка перед игрой', SlidersHorizontal], ['saves', 'Сохранённые игры', 'Копии, экспорт, импорт', Archive],
] as const;
/** Одна кнопка: весь показ с приветствия. Полный экран браузер разрешает только по нажатию. */
export async function playShow(running: boolean) {
  if (running && !(await confirm('Начать игру заново?', 'Счёт и ход текущей игры обнулятся. Имена участников останутся.', 'Начать заново'))) return;
  unlockAudio(); startShow(); go('play'); void document.documentElement.requestFullscreen?.().catch(() => {});
}
export async function begin(teams: number, running: boolean) {
  if (!teams) { toast('Сначала добавьте хотя бы две команды', 'bad'); go('teams'); return; }
  if (running && !(await confirm('Начать заново?', 'Счёт и ход текущей игры обнулятся. Команды и вопросы останутся.', 'Начать заново'))) return;
  startGame(); go('host');
}
export function Home() {
  const s = useApp((x) => x); const g = s.game; const people = s.teams.reduce((a, t) => a + t.members.length, 0);
  const lead = ranking(s)[0]; const qs = s.quiz.rounds.reduce((a, r) => a + activeQs(r).length, 0); const spare = allQuestions(s.quiz).length - qs;
  const st = g.status === 'idle' ? 'Не начата' : g.status === 'finished' ? 'Завершена' : ['lobby', 'welcome', 'draw'].includes(g.phase) ? 'Вступление' : `Раунд ${g.roundIdx + 1}`;
  const stale = (s.quiz.rev ?? 1) < QUIZ_REV;
  if (showOnly) return <Start running={g.status === 'running'} />;
  return <div className="home">
    {stale && <section className="card notice"><div><b>Есть новый набор вопросов</b><p className="muted">Команды и настройки останутся. Счёт обнулится, а нынешние вопросы с вашими правками уйдут в резервную копию.</p></div><div className="row"><Btn kind="primary" onClick={async () => { await updateQuiz(); toast('Вопросы обновлены'); }}>Обновить вопросы</Btn><Btn kind="ghost" onClick={() => update((d) => { d.quiz.rev = QUIZ_REV; })}>Оставить мои</Btn></div></section>}
    <section className="hero"><div><h1>{s.quiz.title}</h1><p>{g.status === 'running' && !['lobby', 'welcome', 'draw'].includes(g.phase) ? `Идёт раунд ${g.roundIdx + 1}: «${s.quiz.rounds[g.roundIdx]?.title}».${lead && lead.score > 0 ? ` Впереди ${lead.team.name}, ${fmt(lead.score)}.` : ''}` : g.status === 'finished' ? 'Игра окончена. Можно посмотреть итоги или начать новую.' : 'Одна кнопка: приветствие, жеребьёвка, названия команд и семь раундов.'}</p>
      <div className="row">{g.status === 'running' ? <><Btn kind="primary xl play-btn" icon={<Play size={26} />} onClick={() => { unlockAudio(); go('play'); }}>Продолжить</Btn><Btn kind="xl" icon={<RotateCcw size={20} />} onClick={() => playShow(true)}>Начать заново</Btn></> : <Btn kind="primary xl play-btn" icon={<Play size={26} />} onClick={() => playShow(false)}>Играть</Btn>}
        <Btn kind="xl" icon={<MonitorPlay size={20} />} onClick={() => openTv() || toast('Браузер заблокировал окно: разрешите всплывающие окна', 'bad')}>Второй экран</Btn></div></div>
      <dl className="stats"><div><dt>Статус</dt><dd className="txt">{st}</dd></div><div><dt>{plural(s.teams.length, 'Команда', 'Команды', 'Команд')}</dt><dd>{s.teams.length}</dd></div><div><dt>{plural(people, 'Участник', 'Участника', 'Участников')}</dt><dd>{people}</dd></div><div><dt>{plural(s.quiz.rounds.length, 'Раунд', 'Раунда', 'Раундов')}</dt><dd>{s.quiz.rounds.length}</dd></div><div><dt>{plural(qs, 'Вопрос', 'Вопроса', 'Вопросов')}{spare > 0 && `, ещё ${spare} в запасе`}</dt><dd>{qs}</dd></div></dl></section>
    <nav className="tiles-nav">{TILES.map(([r, t, d, I]) => <a key={r} href={'#/' + r} className={'tile t-' + r}><I size={26} /><b>{t}</b><span>{d}</span></a>)}</nav>
  </div>;
}

/** Главный экран: зимняя сцена и одна кнопка. */
function Start({ running }: { running: boolean }) {
  return <div className="start"><div className="moon" /><div className="garland" aria-hidden>{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 5) * 0.7}s`, top: 8 + Math.sin((i / 33) * Math.PI * 4) ** 2 * 26 }} />)}</div><Ground /><Tree /><Gifts /><Santa /><Snow />
    <div className="start-mid"><button className="start-btn" onClick={() => playShow(false)}><svg className="cap" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden><path d="M8 40C4 14 40 4 70 12c30-16 70-10 92 0 34-14 80-12 104 0 30-12 70-10 92 2 28-4 40 12 34 28-8 14-26 6-36-2-12 18-38 16-48 0-14 12-34 10-44-2-16 20-50 18-62 0-16 14-40 12-52-2-14 18-46 16-56 2-14 12-36 12-46 0-10 12-34 14-40 2Z" fill="#fff" /></svg>Начать квиз</button>{running && <button className="resume" onClick={() => { unlockAudio(); go('play'); }}>Продолжить прерванную игру</button>}</div></div>;
}
