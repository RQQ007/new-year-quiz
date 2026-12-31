import { StrictMode, Component, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/onest';
import '@fontsource-variable/unbounded';
import './styles/base.css';
import './styles/tv.css';
import { load, saveNow, useApp, useSaveStatus } from './core/store';
import { exportJson, download } from './core/tools';
import { expire } from './core/game';
import { useRoute } from './ui/router';
import { Btn, UiLayer } from './ui/kit';
import { useHotkeys } from './ui/hotkeys';
import { Home } from './pages/Home';
import { Teams } from './pages/Teams';
import { Random } from './pages/Random';
import { Scores } from './pages/Scores';
import { Saves } from './pages/Saves';
import { Settings } from './pages/Settings';
import { Media } from './pages/Media';
import { Host } from './pages/Host';
import { Tv } from './pages/Tv';
import { Play } from './pages/Play';
import { showOnly } from './ui/mode';
import { Editor } from './editor/Editor';
import { Cloud, CloudAlert, CloudUpload, Radio, Snowflake } from 'lucide-react';

const NAV = [['host', 'Пульт'], ['teams', 'Команды'], ['random', 'Жеребьёвка'], ['editor', 'Редактор'], ['media', 'Медиатека'], ['scores', 'Результаты'], ['saves', 'Сохранения'], ['settings', 'Настройки']];
function Saved() {
  const s = useSaveStatus(); const I = s === 'saved' ? Cloud : s === 'saving' ? CloudUpload : CloudAlert;
  return <button className={'saved ' + s} onClick={() => void saveNow()} title="Сохранить сейчас"><I size={18} />{s === 'saved' ? 'Сохранено' : s === 'saving' ? 'Сохраняем…' : 'Не сохранено'}</button>;
}
function App() {
  const route = useRoute(); const run = useApp((s) => s.game.status === 'running'); const [p, sub] = route.split('/'); const game = p === 'tv' || p === 'host' || p === 'play';
  useEffect(() => { const i = setInterval(expire, 100); return () => clearInterval(i); }, []);
  useEffect(() => { document.body.classList.toggle('no-scroll', p === 'tv' || p === 'play' || showOnly); window.scrollTo(0, 0); }, [p]);
  if (p === 'tv') return <Hot on><Tv /><UiLayer /></Hot>;
  if (p === 'play') return <Hot on><Play /><UiLayer /></Hot>;
  if (showOnly) return <><Home /><UiLayer /></>;
  const page = { home: <Home />, teams: <Teams />, random: <Random />, scores: <Scores />, saves: <Saves />, settings: <Settings />, media: <Media />, host: <Host />, editor: <Editor sub={sub} /> }[p] ?? <Home />;
  return <Hot on={game}><header className="top"><a className="brand" href="#/home"><Snowflake size={22} />New Year Quiz</a><nav>{NAV.map(([r, t]) => <a key={r} href={'#/' + r} aria-current={p === r ? 'page' : undefined}>{r === 'host' && run && <Radio size={15} />}{t}</a>)}</nav><Saved /></header><main className={'main p-' + p}>{page}</main><UiLayer /></Hot>;
}
function Hot({ on, children }: { on: boolean; children: ReactNode }) { return <>{on && <Keys />}{children}</>; }
function Keys() { useHotkeys(); return null; }
class Guard extends Component<{ children: ReactNode }, { e: Error | null }> {
  state = { e: null as Error | null }; static getDerivedStateFromError(e: Error) { return { e }; }
  render() { return this.state.e ? <div className="empty tall"><h1>Что-то сломалось</h1><p>Данные сохранены. Обновите страницу, а если не поможет, скачайте копию квиза.</p><small className="muted">{this.state.e.message}</small><div className="row"><Btn kind="primary" onClick={() => location.reload()}>Обновить</Btn><Btn onClick={async () => download(await exportJson(), 'quiz-backup.json')}>Скачать копию</Btn></div></div> : this.props.children; }
}
void load().then(() => createRoot(document.getElementById('root')!).render(<StrictMode><Guard><App /></Guard></StrictMode>));
void navigator.storage?.persist?.();
