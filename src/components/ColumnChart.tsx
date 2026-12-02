export interface Bar { label: string; value: number; color?: string }

/** Simple accessible SVG column chart. Always laid out left-to-right so numbers read in order in Arabic too. */
export function ColumnChart({ data, max, unit = '', title }: { data: Bar[]; max?: number; unit?: string; title: string }) {
  const W = 640, H = 230, padL = 8, padR = 8, padT = 22, padB = 34;
  const top = max ?? Math.max(1, ...data.map((d) => d.value));
  const slot = (W - padL - padR) / Math.max(1, data.length);
  const bw = Math.min(54, slot * 0.66);
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}${unit}`).join('، ')}`} style={{ direction: 'ltr' }}>
        <line x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} stroke="#c9d3da" />
        {[0.5, 1].map((f) => <line key={f} x1={padL} x2={W - padR} y1={padT + (H - padT - padB) * (1 - f)} y2={padT + (H - padT - padB) * (1 - f)} stroke="#e8edf0" strokeDasharray="3 4" />)}
        {data.map((d, i) => {
          const h = (H - padT - padB) * Math.min(1, d.value / top);
          const x = padL + slot * i + (slot - bw) / 2;
          return (
            <g key={i}>
              <rect x={x} y={H - padB - h} width={bw} height={Math.max(h, d.value > 0 ? 2 : 0)} rx={5} fill={d.color ?? '#008F83'} />
              <text x={x + bw / 2} y={H - padB - h - 6} textAnchor="middle" fontSize="13" fontWeight="600" fill="#17252f">{Math.round(d.value * 10) / 10}{unit}</text>
              <text x={x + bw / 2} y={H - 12} textAnchor="middle" fontSize="12" fill="#5b6b76">{d.label}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
