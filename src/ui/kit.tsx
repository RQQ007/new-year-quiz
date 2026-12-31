import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { X, Check, LoaderCircle, TriangleAlert } from 'lucide-react';

export function Btn({ kind = '', icon, children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: string; icon?: ReactNode }) {
  return <button type="button" className={`btn ${kind} ${!children ? 'icon-only' : ''} ${className}`} {...p}>{icon}{children}</button>;
}
export function Field({ label, hint, children, wide }: { label: string; hint?: string; children: ReactNode; wide?: boolean }) {
  return <label className={`field ${wide ? 'wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
/** Число: пустое поле во время ввода не ломает значение. */
export function Num({ value, onChange, min = 0, max = 1e9, step = 1, ...p }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; disabled?: boolean; 'aria-label'?: string; placeholder?: string }) {
  const [t, setT] = useState(String(value)); const foc = useRef(false);
  useEffect(() => { if (!foc.current) setT(String(value)); }, [value]);
  return <input type="number" className="num" value={t} min={min} max={max} step={step} {...p} onFocus={() => { foc.current = true; }} onBlur={() => { foc.current = false; setT(String(value)); }}
    onChange={(e) => { setT(e.target.value); const n = parseFloat(e.target.value); if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n))); }} />;
}
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)}><i /><span>{label}</span></button>;
}
export function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <div className="seg" role="group">{options.map(([v, l]) => <button type="button" key={v} className={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => onChange(v)}>{l}</button>)}</div>;
}
export function Modal({ title, onClose, children, size = '' }: { title: string; onClose: () => void; children: ReactNode; size?: string }) {
  const r = useRef<HTMLDialogElement>(null); useEffect(() => { r.current?.showModal(); }, []);
  return <dialog ref={r} className={`modal ${size}`} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === r.current) onClose(); }}><div className="modal-in"><header><h2>{title}</h2><Btn kind="ghost" aria-label="Закрыть" icon={<X size={20} />} onClick={onClose} /></header>{children}</div></dialog>;
}

/* ---------- уведомления и подтверждения ---------- */
interface Ask { title: string; text: string; ok: string; danger: boolean; res: (v: boolean) => void }
interface Toast { id: number; text: string; kind: 'ok' | 'bad' | 'wait'; act?: [string, () => void] }
let ui: { ask: Ask | null; toasts: Toast[] } = { ask: null, toasts: [] }; const subs = new Set<() => void>();
const set = (p: Partial<typeof ui>) => { ui = { ...ui, ...p }; subs.forEach((f) => f()); };
export const confirm = (title: string, text = '', ok = 'Удалить', danger = true) => new Promise<boolean>((res) => set({ ask: { title, text, ok, danger, res } }));
let tid = 0;
export function toast(text: string, kind: Toast['kind'] = 'ok', act?: Toast['act']) { const id = ++tid; set({ toasts: [...ui.toasts.slice(-2), { id, text, kind, act }] }); setTimeout(() => set({ toasts: ui.toasts.filter((t) => t.id !== id) }), act ? 7000 : 4000); }
export function UiLayer() {
  const u = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => ui);
  const done = (v: boolean) => { u.ask?.res(v); set({ ask: null }); };
  return <>{u.ask && <Modal title={u.ask.title} onClose={() => done(false)} size="small">{u.ask.text && <p className="muted">{u.ask.text}</p>}<footer><Btn onClick={() => done(false)}>Отмена</Btn><Btn kind={u.ask.danger ? 'danger' : 'primary'} autoFocus onClick={() => done(true)}>{u.ask.ok}</Btn></footer></Modal>}
    <div className="toasts" role="status">{u.toasts.map((t) => <div key={t.id} className={'toast ' + t.kind}>{t.kind === 'ok' ? <Check size={18} /> : t.kind === 'bad' ? <TriangleAlert size={18} /> : <LoaderCircle size={18} className="spin" />}<span>{t.text}</span>{t.act && <button onClick={t.act[1]}>{t.act[0]}</button>}</div>)}</div></>;
}
