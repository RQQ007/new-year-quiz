import { useEffect } from 'react';
import { getState } from '../core/store';
import { buzz, judge, moreHint, moreImage, reveal, setTurnTeam, step, toggleClip, toggleTimer, answerBlitz, startBlitz } from '../core/game';
import { unlockAudio } from '../tv/sfx';
export const toggleFs = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen().catch(() => {}); };
export const HOTKEYS: [string, string][] = [['Пробел', 'пуск и пауза таймера'], ['← →', 'назад и вперёд'], ['1–9', 'сигнал команды или кто отвечает'], ['+ и −', 'верно и неверно'], ['Enter', 'открыть или скрыть ответ'], ['P', 'фрагмент: пуск и пауза'], ['O', 'открыть картинку сильнее'], ['H', 'подсказка'], ['F', 'полный экран'], ['Esc', 'выйти из полного экрана']];
/** e.code — клавиши работают и в русской раскладке. */
export function useHotkeys() {
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
      const s = getState(); const g = s.game; unlockAudio();
      const run = (fn: () => void) => { e.preventDefault(); if (el.tagName === 'BUTTON') el.blur(); fn(); };
      if (e.repeat) return;
      if (e.code === 'KeyF') return run(toggleFs);
      if (g.status === 'idle') return;
      const plus = e.key === '+' || e.key === '=' || e.code === 'NumpadAdd', minus = e.key === '-' || e.code === 'NumpadSubtract';
      if (e.code === 'Space') return run(() => (g.phase === 'blitz' && !g.blitz.running ? startBlitz() : toggleTimer()));
      if (e.code === 'ArrowRight') return run(() => step(1));
      if (e.code === 'ArrowLeft') return run(() => step(-1));
      if (plus || minus) return run(() => (g.phase === 'blitz' ? answerBlitz(plus) : judge(plus)));
      if (g.phase !== 'question') return;
      if (e.key === 'Enter') return run(reveal);
      if (e.code === 'KeyP') return run(toggleClip);
      if (e.code === 'KeyO') return run(() => moreImage());
      if (e.code === 'KeyH') return run(() => moreHint());
      const n = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (n && s.teams[+n[2] - 1]) run(() => (g.turn ? setTurnTeam : buzz)(s.teams[+n[2] - 1].id));
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, []);
}
