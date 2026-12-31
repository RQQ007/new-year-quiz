/** Новогодние рисунки. Все нарисованы для этого квиза. */
const h = (n: number) => { const v = Math.sin(n * 91.7 + 47.3) * 9631.73; return v - Math.floor(v); };

export function Santa({ className = '' }: { className?: string }) {
  return <svg className={`santa ${className}`} viewBox="0 0 360 440" aria-hidden>
    <defs><linearGradient id="sr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2543f" /><stop offset="1" stopColor="#b3261a" /></linearGradient><linearGradient id="sw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#dfe6f5" /></linearGradient><linearGradient id="sb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a8743c" /><stop offset="1" stopColor="#6d4520" /></linearGradient></defs>
    <ellipse cx="180" cy="424" rx="140" ry="13" fill="#0a1230" opacity=".28" />
    <path d="M232 214c60-26 116 26 112 104-3 62-44 96-88 92-46-4-62-50-56-104 3-34 10-78 32-92Z" fill="url(#sb)" /><path d="M236 216c10-22 34-34 52-26 12 6 10 22-4 28Z" fill="#8a5a2b" /><path d="M234 212q30 18 56 4" stroke="#e9c46a" strokeWidth="8" fill="none" strokeLinecap="round" />
    <g className="arm-wave"><path d="M112 232C82 214 58 176 50 132l38-14c10 40 28 66 58 84Z" fill="url(#sr)" /><path d="M44 134c-4-12 40-30 48-16 6 12-42 30-48 16Z" fill="url(#sw)" /><path d="M46 118c-18-18-20-50-2-58 8-4 14 4 16 10 4-10 22-12 28 4 6 18 2 34-8 44Z" fill="#2f8f5b" /></g>
    <path d="M118 380h54v34c0 6-4 10-10 10h-52c-10 0-10-14 0-18 8-3 8-14 8-26ZM190 380h54c0 12 0 23 8 26 10 4 10 18 0 18h-52c-6 0-10-4-10-10Z" fill="#23283c" />
    <path d="M110 214c-26 40-40 104-36 160 1 14 212 14 213 0 4-56-10-120-36-160Z" fill="url(#sr)" /><path d="M70 362c0-14 222-14 222 0v18c0 14-222 14-222 0Z" fill="url(#sw)" /><path d="M166 220h30v146h-30Z" fill="url(#sw)" /><path d="M82 292q98 20 197 0l4 30q-102 20-205 0Z" fill="#23283c" /><rect x="154" y="294" width="54" height="38" rx="9" fill="#e9c46a" /><rect x="166" y="305" width="30" height="16" rx="4" fill="#23283c" />
    <path d="M250 226c28 8 40 40 28 72-8 18-34 14-36-4-2-22-14-40-12-58Z" fill="url(#sr)" /><path d="M240 288c2-12 42-10 42 4s-40 14-42-4Z" fill="url(#sw)" /><circle cx="262" cy="312" r="19" fill="#2f8f5b" />
    <path d="M104 142c-6 90 30 134 77 134s83-44 77-134Z" fill="url(#sw)" /><circle cx="181" cy="150" r="62" fill="#ffd9bd" />
    <path d="M118 160c10 24 36 20 63 8 27 12 53 16 63-8 8 66-18 106-63 106s-71-40-63-106Z" fill="url(#sw)" /><path d="M181 172c-14-14-42-12-54 6 16 14 42 14 54 2 12 12 38 12 54-2-12-18-40-20-54-6Z" fill="#fff" /><path d="M164 194q17 16 34 0" stroke="#c0503f" strokeWidth="6" fill="none" strokeLinecap="round" />
    <circle cx="181" cy="162" r="12" fill="#f29079" /><g className="blink"><ellipse cx="157" cy="142" rx="5.5" ry="7.5" fill="#23283c" /><ellipse cx="205" cy="142" rx="5.5" ry="7.5" fill="#23283c" /></g><path d="M144 126q12-9 24-2M194 124q12-7 24 2" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" /><circle cx="137" cy="160" r="10" fill="#f7a58e" opacity=".7" /><circle cx="225" cy="160" r="10" fill="#f7a58e" opacity=".7" />
    <path d="M116 112C120 50 170 18 222 30c44 10 66 48 62 84-14-18-30-26-46-24 8 8 10 16 8 24Z" fill="url(#sr)" /><circle className="pom" cx="284" cy="120" r="18" fill="url(#sw)" /><path d="M108 108c0-18 146-18 146 0v14c0 16-146 16-146 0Z" fill="url(#sw)" />
  </svg>;
}

const LAYERS = [[200, 60, 96, 172], [200, 130, 128, 264], [200, 210, 158, 366], [200, 300, 188, 478]];
const BALLS: [number, number, string][] = [[176, 146, '#e0523d'], [226, 166, '#e9c46a'], [146, 238, '#7cc4f0'], [208, 232, '#e0523d'], [256, 250, '#c79bf2'], [118, 334, '#e9c46a'], [178, 326, '#7cc4f0'], [238, 344, '#e0523d'], [288, 336, '#e9c46a'], [92, 446, '#e0523d'], [152, 432, '#c79bf2'], [212, 450, '#e9c46a'], [268, 438, '#7cc4f0'], [318, 444, '#e0523d']];
export function Tree({ className = '' }: { className?: string }) {
  return <svg className={`tree ${className}`} viewBox="0 0 400 560" aria-hidden>
    <defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3fa36a" /><stop offset="1" stopColor="#125238" /></linearGradient><radialGradient id="tl"><stop offset="0" stopColor="#ffe7ad" stopOpacity=".95" /><stop offset="1" stopColor="#ffd36b" stopOpacity="0" /></radialGradient></defs>
    <ellipse cx="200" cy="536" rx="170" ry="14" fill="#0a1230" opacity=".28" /><rect x="176" y="470" width="48" height="64" rx="6" fill="#6b4423" />
    {[...LAYERS].reverse().map(([x, y, w, b], i) => { const n = 5, step = (w * 2) / n; let d = `M${x} ${y}Q${x + w * 0.42} ${y + (b - y) * 0.62} ${x + w} ${b}`; for (let k = 0; k < n; k++) d += `q${-step / 2} ${22} ${-step} 0`; d += `Q${x - w * 0.42} ${y + (b - y) * 0.62} ${x} ${y}Z`; return <g key={i}><path d={d} fill="url(#tg)" stroke="#0d3f2b" strokeOpacity=".35" strokeWidth="2" /><path d={`M${x - w * 0.92} ${b - 7}q${w * 0.1} -${(b - y) * 0.16} ${w * 0.22} -${(b - y) * 0.22}q-2 ${(b - y) * 0.2} ${w * 0.1} ${(b - y) * 0.2}Z`} fill="#fff" opacity=".85" /></g>; })}
    {[[140, 158, 262, 150], [112, 252, 292, 244], [84, 352, 320, 344], [60, 462, 344, 452]].map(([a, y1, b, y2], i) => <path key={i} d={`M${a} ${y1}Q${(a + b) / 2} ${y1 + 44} ${b} ${y2}`} stroke="#f6d98d" strokeWidth="3" fill="none" opacity=".75" />)}
    {BALLS.map(([x, y, c], i) => <g key={i}><circle cx={x} cy={y} r="13" fill={c} /><circle cx={x - 4} cy={y - 5} r="4" fill="#fff" opacity=".75" /></g>)}
    {Array.from({ length: 22 }, (_, i) => { const l = LAYERS[i % 4], k = 0.45 + h(i) * 0.45; return <circle key={i} className="lamp" cx={l[0] + (h(i + 40) - 0.5) * 1.5 * l[2] * k} cy={l[1] + (l[3] - l[1]) * k} r="11" fill="url(#tl)" style={{ animationDelay: `${-h(i + 9) * 3}s` }} />; })}
    <g className="star"><circle cx="200" cy="46" r="52" fill="url(#tl)" /><path d="M200 8l11 25 27 3-20 18 6 27-24-14-24 14 6-27-20-18 27-3Z" fill="#ffd873" stroke="#fff3c9" strokeWidth="3" strokeLinejoin="round" /></g>
  </svg>;
}
export function Gifts({ className = '' }: { className?: string }) {
  const box = (x: number, y: number, w: number, hh: number, c: string, r: string) => <g transform={`translate(${x} ${y})`}><rect width={w} height={hh} rx="7" fill={c} /><rect x="-5" y="-4" width={w + 10} height={hh * 0.26} rx="6" fill={c} /><rect x="-5" y="-4" width={w + 10} height={hh * 0.26} rx="6" fill="#fff" opacity=".14" /><rect x={w / 2 - 8} y="-4" width="16" height={hh + 4} fill={r} /><path d={`M${w / 2} -4c-10-28-44-26-38-8 4 12 24 10 38 8c10-28 44-26 38-8c-4 12-24 10-38 8Z`} fill={r} /></g>;
  return <svg className={`gifts ${className}`} viewBox="0 0 300 170" aria-hidden><ellipse cx="150" cy="160" rx="140" ry="9" fill="#0a1230" opacity=".25" />{box(16, 70, 92, 90, '#e0523d', '#ffe3a0')}{box(196, 86, 84, 74, '#7a5cc7', '#ffd873')}{box(104, 48, 96, 112, '#2f8f5b', '#ff7a66')}</svg>;
}
/** Сугробы и лес на горизонте. */
export function Ground({ className = '', forest = true }: { className?: string; forest?: boolean }) {
  const trees = Array.from({ length: 34 }, (_, i) => { const x = i * 60 + h(i) * 34 - 30, t = 70 + h(i + 80) * 90, w = 26 + t * 0.2; return `M${x} 190l${w} 0l-${w * 0.55} -${t * 0.35}l${w * 0.3} 0l-${w * 0.42} -${t * 0.33}l${w * 0.2} 0l-${w * 0.4} -${t * 0.32}l-${w * 0.4} ${t * 0.32}l${w * 0.2} 0l-${w * 0.42} ${t * 0.33}l${w * 0.3} 0l-${w * 0.55} ${t * 0.35}Z`; }).join('');
  return <svg className={`ground ${className}`} viewBox="0 0 1920 300" preserveAspectRatio="none" aria-hidden><defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6f9ff" /><stop offset="1" stopColor="#aebfe4" /></linearGradient><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9c9ec" /><stop offset="1" stopColor="#6f86bd" /></linearGradient></defs>
    {forest && <path d={trees} fill="#1a2c56" />}<path d="M0 190C240 120 470 200 760 168S1300 110 1560 170s280 30 360 0V300H0Z" fill="url(#g2)" /><path d="M0 240C200 190 420 262 720 232s560-52 820-4 300 20 380-6V300H0Z" fill="url(#g1)" /></svg>;
}
