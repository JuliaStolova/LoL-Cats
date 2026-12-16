import { BLUE, num, RED } from './format';

/** Gold difference over time: blue area above the line = ahead, red below = behind. */
export function DiffChart({ values, label }: { values: number[]; label: string }) {
  if (values.length < 2) return null;
  const W = (values.length - 1) * 12;
  const H = 90;
  const max = Math.max(500, ...values.map(Math.abs));
  const y = (v: number) => H / 2 - (v / max) * (H / 2 - 6);
  const pts = values.map((v, i) => `${i * 12},${y(v)}`).join(' ');
  const area = `0,${H / 2} ${pts} ${W},${H / 2}`;
  const uid = label.replace(/\W/g, '');
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px] font-bold uppercase tracking-wider opacity-60">
        <span>{label}</span>
        <span>scale ±{num(max, 0)} gold</span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="h-24 w-full overflow-visible rounded-xl bg-violet-50 dark:bg-white/5"
        role="img"
        aria-label={label}
      >
        <defs>
          <clipPath id={'up' + uid}>
            <rect x="0" y="0" width={W} height={H / 2} />
          </clipPath>
          <clipPath id={'dn' + uid}>
            <rect x="0" y={H / 2} width={W} height={H / 2} />
          </clipPath>
        </defs>
        <polygon points={area} fill={BLUE} opacity=".4" clipPath={`url(#up${uid})`} />
        <polygon points={area} fill={RED} opacity=".4" clipPath={`url(#dn${uid})`} />
        <polyline points={pts} fill="none" stroke="#7c3aed" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <line
          x1="0"
          x2={W}
          y1={H / 2}
          y2={H / 2}
          stroke="#a78bfa"
          strokeDasharray="3 3"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="mt-0.5 flex justify-between text-[10px] opacity-50">
        <span>0 min</span>
        <span>above the line = ahead</span>
        <span>{values.length - 1} min</span>
      </div>
    </div>
  );
}
