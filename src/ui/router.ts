import { useSyncExternalStore } from 'react';
const get = () => location.hash.replace(/^#\/?/, '') || 'home';
export const useRoute = () => useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, get);
export const go = (r: string) => { location.hash = '#/' + r; };
/** Окно для телевизора. Второе открытие поднимает уже существующее окно. */
export const openTv = () => { const w = window.open(location.pathname + location.search + '#/tv', 'new-year-quiz-tv', 'popup,width=1280,height=720'); w?.focus(); return !!w; };
