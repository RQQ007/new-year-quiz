import { useEffect, useRef, useState } from 'react';
import { LayoutDashboard, Maximize } from 'lucide-react';
import { reportTv, tvClosed, useApp } from '../core/store';
import { Stage } from '../tv/Stage';
import { unlockAudio } from '../tv/sfx';
import { toggleFs } from '../ui/hotkeys';
import { go } from '../ui/router';
import type { ClipStatus } from '../tv/Clip';

export function Tv() {
  const s = useApp((x) => x); const popup = window.name === 'new-year-quiz-tv'; const [un, setUn] = useState(() => !!navigator.userActivation?.hasBeenActive); const [idle, setIdle] = useState(false); const st = useRef<{ clip: ClipStatus; note: string }>({ clip: 'idle', note: '' }); const u = useRef(un); u.current = un;
  const rep = () => reportTv({ ...st.current, unlocked: u.current });
  useEffect(() => { document.title = 'Телевизор · New Year Quiz'; rep(); const i = setInterval(rep, 1200); addEventListener('pagehide', tvClosed); return () => { clearInterval(i); removeEventListener('pagehide', tvClosed); tvClosed(); document.title = 'Новогодний квиз'; }; }, []);
  useEffect(() => { const ok = (e: Event) => { if ((e.target as HTMLElement).closest?.('.tv-gate') && e.type === 'pointerdown') return; unlockAudio(); setUn(true); u.current = true; rep(); }; addEventListener('pointerdown', ok); addEventListener('keydown', ok); return () => { removeEventListener('pointerdown', ok); removeEventListener('keydown', ok); }; }, []);
  useEffect(() => { let t = window.setTimeout(() => setIdle(true), 2500); const f = () => { setIdle(false); clearTimeout(t); t = window.setTimeout(() => setIdle(true), 2500); }; addEventListener('pointermove', f); return () => { clearTimeout(t); removeEventListener('pointermove', f); }; }, []);
  useEffect(() => { st.current = { clip: 'idle', note: '' }; rep(); }, [s.game.qId]);
  return <div className={`tv ${idle ? 'idle' : ''}`} onDoubleClick={toggleFs}><Stage s={s} live onStatus={(clip, note) => { st.current = { clip, note }; rep(); }} />
    {!un && <button className="tv-gate" onClick={() => { unlockAudio(); setUn(true); u.current = true; rep(); void document.documentElement.requestFullscreen().catch(() => {}); }}><Maximize size={64} /><b>Нажмите, чтобы включить звук и полный экран</b><span>Сначала перетащите это окно на телевизор</span></button>}
    <div className="tv-tools"><button onClick={toggleFs} aria-label="Полный экран"><Maximize size={20} /></button>{!popup && <button onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); go('host'); }}><LayoutDashboard size={20} />К управлению</button>}</div></div>;
}
