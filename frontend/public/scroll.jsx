// ScrollScene.jsx — the actual 画卷 content (the wide canvas that pans).
// This renders inside the <Stage>, offset by an X translation driven by time.
//
// Layout:
//   ┌─ opening flap ─┬─ 11 dynasty columns ─┬─ closing flap ─┐
//
// Each dynasty column stacks (vertically):
//   · dynasty cartouche header (label, pinyin, years, n)
//   · small vignette motif
//   · 4 lanes running the full column width, with data points

// ── Dimensions ─────────────────────────────────────────────────────────────

const SCROLL_H        = 1080;           // canvas height (matches Stage)
const PLOT_TOP        = 360;            // top of lane plot area (lowered to clear fixed chrome)
const PLOT_BOTTOM     = 150;            // space reserved for ruler/caption
const PLOT_H          = SCROLL_H - PLOT_TOP - PLOT_BOTTOM; // 570
const LANE_H          = PLOT_H / 4;
const OPEN_FLAP_W     = 420;            // left rod + margin
const CLOSE_FLAP_W    = 420;            // right rod + margin
const COL_MIN         = 460;
const COL_MAX         = 1100;

// Width of a dynasty column is based on sqrt(samples) and duration span.
function colWidth(d, idx) {
  const totalSamples = ['minju','guanfu','huanggong','qiaoliang']
    .reduce((s, k) => s + DISTRIBUTION[k][idx], 0);
  const span = d.end - d.start;
  const w = 340 + Math.sqrt(totalSamples) * 42 + Math.min(220, span * 0.22);
  return clamp(w, COL_MIN, COL_MAX);
}

const COL_WIDTHS = DYNASTIES.map((d, i) => colWidth(d, i));
const COL_OFFSETS = (() => {
  const out = [];
  let x = OPEN_FLAP_W;
  for (let i = 0; i < DYNASTIES.length; i++) {
    out.push(x);
    x += COL_WIDTHS[i];
  }
  return out;
})();
const TOTAL_W = OPEN_FLAP_W + COL_WIDTHS.reduce((a,b)=>a+b,0) + CLOSE_FLAP_W;

// ── Sub-components ─────────────────────────────────────────────────────────

// Torn-paper / aged edge via filter
function PaperGrain() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        <filter id="paper-noise" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7"/>
          <feColorMatrix values="0 0 0 0 0.42   0 0 0 0 0.35   0 0 0 0 0.22   0 0 0 0.08 0"/>
          <feComposite in2="SourceGraphic" operator="in"/>
        </filter>
        <filter id="ink-blur-sm"><feGaussianBlur stdDeviation="0.4"/></filter>
        <filter id="cloud-blur"><feGaussianBlur stdDeviation="14"/></filter>
        <filter id="seal-noise" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="1.8" numOctaves="2" seed="2"/>
          <feDisplacementMap in="SourceGraphic" scale="2.4"/>
        </filter>
        <linearGradient id="paper-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--paper-0)"/>
          <stop offset="0.5" stopColor="var(--paper-1)"/>
          <stop offset="1" stopColor="var(--paper-2)"/>
        </linearGradient>
        <linearGradient id="rod-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8b6d3a"/>
          <stop offset="0.5" stopColor="#c49a58"/>
          <stop offset="1" stopColor="#6e5128"/>
        </linearGradient>
        <linearGradient id="rod-cap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3c2a14"/>
          <stop offset="0.5" stopColor="#6a4820"/>
          <stop offset="1" stopColor="#2a1c0c"/>
        </linearGradient>
      </defs>
    </svg>
  );
}

// The paper / silk background of the entire scroll
function PaperBackground({ width }) {
  return (
    <g>
      <rect x={0} y={0} width={width} height={SCROLL_H} fill="url(#paper-base)"/>
      {/* horizontal subtle grain strokes */}
      {Array.from({length: 48}).map((_, i) => (
        <line key={i}
          x1={0} x2={width}
          y1={i * (SCROLL_H/48) + (i%2 ? 0.3 : 0)}
          y2={i * (SCROLL_H/48) + (i%2 ? 0.3 : 0)}
          stroke="var(--paper-grain)"
          strokeWidth="0.4"
          opacity={0.35 + (i%3)*0.05}
        />
      ))}
      {/* age spots */}
      {[[120,180,40,0.08],[720,260,60,0.06],[1400,620,50,0.05],[2200,380,70,0.07],[3100,900,55,0.06],[3900,220,48,0.05],[4700,740,62,0.06],[5600,320,40,0.05],[6500,680,54,0.05]].map(([cx,cy,r,op],i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="#7a5a2a" opacity={op} filter="url(#cloud-blur)"/>
      ))}
    </g>
  );
}

// Wooden scroll rod at left/right edge.
function ScrollRod({ x, side }) {
  // side = 'left' or 'right'
  const rodW = 46;
  const capH = 34;
  const rodX = side === 'left' ? x - rodW/2 : x - rodW/2;
  return (
    <g>
      {/* silk edge band */}
      <rect
        x={side === 'left' ? x + 16 : x - 86}
        y={0} width={70} height={SCROLL_H}
        fill="var(--silk)"
        opacity="0.85"
      />
      <line
        x1={side === 'left' ? x + 16 : x - 16}
        x2={side === 'left' ? x + 16 : x - 16}
        y1={0} y2={SCROLL_H}
        stroke="var(--silk-edge)" strokeWidth="1"
      />
      {/* rod body */}
      <rect x={rodX} y={-capH} width={rodW} height={SCROLL_H + capH*2}
            fill="url(#rod-grad)"/>
      {/* caps (top and bottom) */}
      <rect x={rodX - 6} y={-capH - 8} width={rodW + 12} height={capH + 8}
            fill="url(#rod-cap)"/>
      <rect x={rodX - 6} y={SCROLL_H} width={rodW + 12} height={capH + 8}
            fill="url(#rod-cap)"/>
      {/* rod highlight line */}
      <line x1={rodX + rodW/2 - 8} x2={rodX + rodW/2 - 8}
            y1={-capH} y2={SCROLL_H + capH}
            stroke="#e9c77a" strokeWidth="1" opacity="0.6"/>
    </g>
  );
}

// Top and bottom banding borders that run the whole length.
function ScrollBanding({ width }) {
  return (
    <g>
      {/* Top silk brocade band */}
      <rect x={0} y={0} width={width} height={60} fill="var(--brocade)"/>
      <line x1={0} x2={width} y1={60} y2={60} stroke="var(--brocade-edge)" strokeWidth="1"/>
      <line x1={0} x2={width} y1={62} y2={62} stroke="var(--brocade-edge)" strokeWidth="0.6" opacity="0.5"/>
      {/* repeating brocade pattern */}
      {Array.from({length: Math.ceil(width/40)}).map((_, i) => (
        <g key={i} transform={`translate(${i*40}, 0)`}>
          <path d={`M 6 12 L 20 26 L 34 12 L 20 -2 Z`} fill="none" stroke="var(--brocade-edge)" strokeWidth="0.5" opacity="0.55"/>
          <circle cx="20" cy="42" r="2" fill="var(--brocade-edge)" opacity="0.5"/>
        </g>
      ))}
      {/* Bottom silk band */}
      <rect x={0} y={SCROLL_H - 60} width={width} height={60} fill="var(--brocade)"/>
      <line x1={0} x2={width} y1={SCROLL_H - 60} y2={SCROLL_H - 60} stroke="var(--brocade-edge)" strokeWidth="1"/>
      {Array.from({length: Math.ceil(width/40)}).map((_, i) => (
        <g key={i} transform={`translate(${i*40}, ${SCROLL_H-60})`}>
          <path d={`M 6 12 L 20 26 L 34 12 L 20 -2 Z`} fill="none" stroke="var(--brocade-edge)" strokeWidth="0.5" opacity="0.55"/>
          <circle cx="20" cy="18" r="2" fill="var(--brocade-edge)" opacity="0.5"/>
        </g>
      ))}
    </g>
  );
}

// Dynasty column — a vertical slice with header + 4 lanes.
function DynastyColumn({ dynasty, idx, x, width, revealT }) {
  // revealT 0..1 controls reveal progression for this column's contents.
  const vignette = DYNASTY_VIGNETTES[dynasty.key];
  const samplesTotal = ['minju','guanfu','huanggong','qiaoliang']
    .reduce((s,k) => s + DISTRIBUTION[k][idx], 0);

  return (
    <g transform={`translate(${x}, 0)`}>
      {/* Column separator (left edge) — fine double rule, except for first column */}
      {idx > 0 && (
        <g>
          <line x1={0} x2={0} y1={80} y2={SCROLL_H - 80} stroke="var(--rule)" strokeWidth="0.6" opacity="0.5"/>
          <line x1={6} x2={6} y1={PLOT_TOP - 10} y2={PLOT_TOP + PLOT_H + 20} stroke="var(--rule)" strokeWidth="0.4" opacity="0.35"/>
        </g>
      )}

      {/* Cartouche header — vertical Chinese + Latin */}
      <g transform={`translate(${width/2}, 170)`} opacity={revealT}>
        {/* Large dynasty character */}
        <text
          x={0} y={0}
          textAnchor="middle"
          fontFamily="var(--font-serif)"
          fontSize={dynasty.label.length > 1 ? 56 : 86}
          fontWeight="500"
          fill="var(--ink-900)"
          letterSpacing={dynasty.label.length > 1 ? '0.1em' : '0'}
        >
          {dynasty.label}
        </text>
        {/* Years rule */}
        <line x1={-70} x2={70} y1={28} y2={28} stroke="var(--gold)" strokeWidth="0.6"/>
        <circle cx="0" cy="28" r="2.5" fill="var(--gold)"/>
        {/* Pinyin */}
        <text
          x={0} y={52}
          textAnchor="middle"
          fontFamily="var(--font-mono)"
          fontSize="12"
          letterSpacing="0.32em"
          fill="var(--ink-500)"
        >
          {dynasty.pinyin}
        </text>
        {/* Years */}
        <text
          x={0} y={78}
          textAnchor="middle"
          fontFamily="var(--font-mono)"
          fontSize="14"
          fill="var(--ink-700)"
          letterSpacing="0.08em"
        >
          {dynasty.start < 0 ? `B.C. ${-dynasty.start}` : dynasty.start} — {dynasty.end}
        </text>
        {/* Sample count */}
        <text
          x={0} y={102}
          textAnchor="middle"
          fontFamily="var(--font-serif)"
          fontSize="15"
          fill="var(--ink-700)"
          fontStyle="italic"
        >
          n = {samplesTotal}
        </text>
      </g>

      {/* Motif vignette — centered in upper space, beneath cartouche */}
      <g transform={`translate(${width/2 - 130}, ${PLOT_TOP - 140})`} opacity={revealT * 0.85}>
        <DynastyMotif motif={vignette.motif} color="var(--ink-700)" w={260} h={120}/>
      </g>

      {/* Lane backgrounds — the 4 "rivers" */}
      {LANES.map((lane, li) => {
        const y = PLOT_TOP + li * LANE_H;
        return (
          <g key={lane.key}>
            {/* lane base */}
            <rect x={0} y={y} width={width} height={LANE_H}
                  fill={`var(--lane-bg-${lane.key})`}
                  opacity={0.5 + 0.4 * revealT}/>
            {/* top boundary */}
            <line x1={0} x2={width} y1={y} y2={y}
                  stroke="var(--rule)" strokeWidth="0.4" opacity="0.6"/>
            {/* lane centerline — faint dashed */}
            <line x1={0} x2={width * revealT} y1={y + LANE_H/2} y2={y + LANE_H/2}
                  stroke={`var(--ink-${lane.key})`} strokeWidth="0.5" strokeDasharray="2 6"
                  opacity={0.35}/>
            {/* if last, bottom rule */}
            {li === LANES.length - 1 && (
              <line x1={0} x2={width} y1={y + LANE_H} y2={y + LANE_H}
                    stroke="var(--rule)" strokeWidth="0.4" opacity="0.6"/>
            )}
          </g>
        );
      })}

      {/* Column floor caption — year tick */}
      <g transform={`translate(${width/2}, ${SCROLL_H - 92})`} opacity={revealT}>
        <line x1={-width*0.42} x2={width*0.42} y1={0} y2={0}
              stroke="var(--rule)" strokeWidth="0.5"/>
        <line x1={0} x2={0} y1={-6} y2={6} stroke="var(--gold)" strokeWidth="1"/>
        <text x={0} y={26} textAnchor="middle"
              fontFamily="var(--font-serif)" fontSize="16" fill="var(--ink-700)">
          {dynasty.sub}
        </text>
        <text x={0} y={46} textAnchor="middle"
              fontFamily="var(--font-mono)" fontSize="10" fill="var(--ink-500)"
              letterSpacing="0.16em">
          {Math.round((dynasty.end - dynasty.start))} YRS · {samplesTotal} EX.
        </text>
      </g>
    </g>
  );
}

// Single data point glyph — varies by lane.
function PointGlyph({ lane, cx, cy, r, opacity, pulse = 0 }) {
  const rr = r + pulse;
  const stroke = `var(--ink-${lane.key})`;
  if (lane.glyph === 'dot') {
    return (
      <g opacity={opacity}>
        <circle cx={cx} cy={cy} r={rr*2.2} fill={stroke} opacity="0.12"/>
        <circle cx={cx} cy={cy} r={rr} fill={stroke}/>
      </g>
    );
  }
  if (lane.glyph === 'diamond') {
    return (
      <g opacity={opacity} transform={`translate(${cx},${cy}) rotate(45)`}>
        <rect x={-rr*2} y={-rr*2} width={rr*4} height={rr*4} fill={stroke} opacity="0.1"/>
        <rect x={-rr} y={-rr} width={rr*2} height={rr*2} fill={stroke}/>
      </g>
    );
  }
  if (lane.glyph === 'seal') {
    return (
      <g opacity={opacity}>
        <rect x={cx-rr*2.2} y={cy-rr*2.2} width={rr*4.4} height={rr*4.4} fill={stroke} opacity="0.12"/>
        <rect x={cx-rr*1.2} y={cy-rr*1.2} width={rr*2.4} height={rr*2.4} fill={stroke}/>
        <rect x={cx-rr*0.5} y={cy-rr*0.5} width={rr*1} height={rr*1} fill="var(--paper-0)"/>
      </g>
    );
  }
  if (lane.glyph === 'cross') {
    return (
      <g opacity={opacity} stroke={stroke} strokeWidth="1.2" strokeLinecap="round">
        <circle cx={cx} cy={cy} r={rr*2.2} fill={stroke} opacity="0.12" stroke="none"/>
        <line x1={cx-rr*1.4} y1={cy} x2={cx+rr*1.4} y2={cy}/>
        <line x1={cx} y1={cy-rr*1.4} x2={cx} y2={cy+rr*1.4}/>
        <circle cx={cx} cy={cy} r={rr*0.6} fill={stroke} stroke="none"/>
      </g>
    );
  }
  return null;
}

// Ink wash density cloud under a lane's points for one dynasty column.
function DensityCloud({ points, width, laneIdx, laneKey }) {
  if (!points.length) return null;
  // Build a simple bell-curve silhouette based on x density of points.
  const step = 22;
  const n = Math.ceil(width / step) + 1;
  const buckets = new Array(n).fill(0);
  points.forEach(p => {
    const i = clamp(Math.round((p.xFrac * width) / step), 0, n - 1);
    buckets[i] += 1;
    if (i > 0) buckets[i - 1] += 0.5;
    if (i < n - 1) buckets[i + 1] += 0.5;
  });
  // Smooth
  const sm = buckets.map((_, i) => {
    let t = 0, w = 0;
    for (let o = -3; o <= 3; o++) {
      const v = buckets[i + o];
      if (typeof v !== 'number') continue;
      const wt = 4 - Math.abs(o);
      t += v * wt; w += wt;
    }
    return w ? t / w : 0;
  });
  const maxV = Math.max(...sm, 0);
  if (maxV <= 0) return null;
  const cy = PLOT_TOP + laneIdx * LANE_H + LANE_H / 2;
  const amp = LANE_H * 0.34;
  const up = [], dn = [];
  sm.forEach((v, i) => {
    const x = Math.min(width, i * step);
    const h = v <= 0 ? 0 : amp * Math.sqrt(v / maxV);
    up.push([x, cy - h]);
    dn.push([x, cy + h]);
  });
  const d = [
    `M 0 ${cy}`,
    ...up.map(([x,y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`),
    `L ${width} ${cy}`,
    ...dn.reverse().map(([x,y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`),
    'Z',
  ].join(' ');
  return (
    <path d={d}
          fill={`var(--ink-${laneKey})`}
          opacity="0.11"
          filter="url(#cloud-blur)"/>
  );
}

// All points for one dynasty column, with per-point reveal
function ColumnPoints({ idx, width, revealT, t }) {
  // Points that belong to this dynasty column
  const all = React.useMemo(() =>
    POINTS.filter(p => p.dynastyIdx === idx),
    [idx]
  );

  // group by lane
  const byLane = React.useMemo(() => {
    const g = LANES.map(() => []);
    all.forEach(p => g[p.laneIdx].push(p));
    return g;
  }, [all]);

  return (
    <g>
      {/* ink wash clouds per lane, appear during reveal */}
      {LANES.map((lane, li) => (
        <g key={`cloud-${lane.key}`} opacity={clamp((revealT - 0.2) / 0.6, 0, 1)}>
          <DensityCloud points={byLane[li]} width={width} laneIdx={li} laneKey={lane.key}/>
        </g>
      ))}
      {/* points */}
      {all.map((p) => {
        const lane = LANES[p.laneIdx];
        const cx = p.xFrac * width;
        const cy = PLOT_TOP + p.laneIdx * LANE_H + LANE_H * (0.3 + p.yFrac * 0.4);
        // Staggered appear within the column
        const tApp = clamp((revealT - 0.25 - p.xFrac * 0.25) / 0.4, 0, 1);
        // subtle breathing
        const pulse = 0.25 * Math.sin(t * 1.8 + p.phase * Math.PI * 2);
        const opacity = (0.72 + 0.2 * p.phase) * tApp;
        return (
          <PointGlyph
            key={p.id}
            lane={lane}
            cx={cx} cy={cy}
            r={p.radius}
            opacity={opacity}
            pulse={pulse}
          />
        );
      })}
    </g>
  );
}

// Red square seal impression — stamped at the very end of the scroll.
function SealStamp({ x, y, size = 84, text, show }) {
  if (show <= 0) return null;
  const scale = 0.6 + 0.4 * Easing.easeOutBack(show);
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={show}>
      <filter id="sealblur"><feGaussianBlur stdDeviation="0.4"/></filter>
      <rect x={-size/2} y={-size/2} width={size} height={size}
            fill="var(--cinnabar)" opacity="0.88"
            filter="url(#seal-noise)"/>
      <rect x={-size/2+5} y={-size/2+5} width={size-10} height={size-10}
            fill="none" stroke="var(--paper-0)" strokeWidth="3"
            filter="url(#seal-noise)" opacity="0.95"/>
      <text
        x={0} y={0}
        textAnchor="middle" dominantBaseline="central"
        fontFamily="var(--font-serif)"
        fontSize={size*0.36}
        fontWeight="700"
        fill="var(--paper-0)"
        letterSpacing="0.02em"
        filter="url(#seal-noise)"
      >{text}</text>
    </g>
  );
}

// Colophon text at the end of the scroll
function Colophon({ x, revealT }) {
  if (revealT <= 0) return null;
  return (
    <g transform={`translate(${x}, 0)`} opacity={revealT}>
      {/* vertical calligraphic label */}
      <text
        transform="translate(60, 180) rotate(0)"
        fontFamily="var(--font-serif)"
        fontSize="32"
        fill="var(--ink-900)"
        letterSpacing="0.04em"
      >
        {'四类建筑·全样本·时空平移长卷'.split('').map((ch, i) => (
          <tspan key={i} x="60" dy={i === 0 ? 0 : 46}>{ch}</tspan>
        ))}
      </text>
      <text
        x="120" y="196"
        fontFamily="var(--font-mono)"
        fontSize="11"
        fill="var(--ink-500)"
        letterSpacing="0.3em"
      >
        CHRONICLE OF
      </text>
      <text
        x="120" y="216"
        fontFamily="var(--font-mono)"
        fontSize="11"
        fill="var(--ink-500)"
        letterSpacing="0.3em"
      >
        FOUR BUILDING TYPES
      </text>
      <text
        x="120" y="238"
        fontFamily="var(--font-mono)"
        fontSize="11"
        fill="var(--ink-500)"
        letterSpacing="0.3em"
      >
        2200 YEARS · 433 SAMPLES
      </text>

      {/* Seals */}
      <SealStamp x={200} y={SCROLL_H - 320} size={92} text="长卷" show={clamp((revealT-0.2)/0.4, 0, 1)}/>
      <SealStamp x={240} y={SCROLL_H - 210} size={66} text="己丑" show={clamp((revealT-0.5)/0.4, 0, 1)}/>
    </g>
  );
}

// Opening flap — title panel at the very start of the scroll
function OpeningFlap({ revealT }) {
  return (
    <g opacity={revealT}>
      <text
        x={210} y={240}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="13"
        letterSpacing="0.4em"
        fill="var(--ink-500)"
      >
        INSTALLATION · 01
      </text>
      <line x1={130} x2={290} y1={258} y2={258} stroke="var(--gold)" strokeWidth="0.8"/>
      {/* vertical title */}
      <text
        fontFamily="var(--font-serif)"
        fontSize="58"
        fontWeight="500"
        fill="var(--ink-900)"
        letterSpacing="0.06em"
      >
        {'时空平移长卷'.split('').map((ch, i) => (
          <tspan key={i} x="210" dy={i === 0 ? 0 : 72} textAnchor="middle">{ch}</tspan>
        ))}
        <tspan x="210" dy={280} />
      </text>
      <text
        x={210} y={SCROLL_H - 260}
        textAnchor="middle"
        fontFamily="var(--font-serif)"
        fontSize="16"
        fontStyle="italic"
        fill="var(--ink-700)"
      >
        Temporal Panorama
      </text>
      <text
        x={210} y={SCROLL_H - 232}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="11"
        fill="var(--ink-500)"
        letterSpacing="0.28em"
      >
        HAN — QING · Ⅱ²⁰⁰ BCE — Ⅰ⁹¹¹ CE
      </text>
      {/* opening seal */}
      <SealStamp x={210} y={SCROLL_H - 160} size={72} text="启卷" show={clamp((revealT-0.3)/0.4,0,1)}/>
    </g>
  );
}

// ── Top-level scroll scene ─────────────────────────────────────────────────

function ScrollScene({ autoPanTarget = 1 }) {
  const t = useTime();
  const { duration } = useTimeline();

  // Timing breakdown:
  //  0 — 2.0s:  rods open (flaps retract outward), paper revealed in middle
  //  2.0 — 3.5s:  opening title + first dynasty cartouche
  //  3.5 — (dur - 4.5):  auto-pan through all dynasty columns
  //  (dur-4.5) — (dur-2):  final seals appear
  //  (dur-2) — dur:  hold

  const panStart = 3.2;
  const panEnd   = duration - 4.5;
  const panDur   = Math.max(1, panEnd - panStart);

  // Compute pan progress 0..1 across the full scroll width
  const panProgress = t < panStart
    ? 0
    : t > panEnd
      ? 1
      : Easing.easeInOutSine((t - panStart) / panDur);

  // Target: move the scroll so the current "reading window" shifts from the
  // left flap to the right flap. The stage is 1920 wide; scroll is TOTAL_W.
  const STAGE_W = 1920;
  const maxShift = TOTAL_W - STAGE_W;
  const shiftX = -panProgress * maxShift;

  // Unfurl animation — start slightly narrower and expand
  const unfurl = Easing.easeOutCubic(clamp(t / 1.8, 0, 1));

  // Clip mask simulates the scroll being "unrolled" — expands from center
  const clipWidth = STAGE_W * (0.15 + 0.85 * unfurl);
  const clipX = (STAGE_W - clipWidth) / 2;

  // reveal progression per column
  const columnReveal = (idx) => {
    // Each column reveals as the pan brings it into the viewport.
    const colCenterX = COL_OFFSETS[idx] + COL_WIDTHS[idx] / 2;
    const viewportLeft = -shiftX;
    const viewportCenter = viewportLeft + STAGE_W / 2;
    const dist = Math.abs(colCenterX - viewportCenter);
    const half = STAGE_W * 0.55;
    // in-view columns are fully revealed; off-screen ones trail behind
    return clamp(1 - dist / (half + COL_WIDTHS[idx]*0.3), 0, 1);
  };

  // Opening flap reveal — tied to unfurl, then fades as we pan past it
  const openingT = clamp(unfurl - panProgress * 0.6, 0, 1);
  // Closing colophon — ramps up as we approach the end
  const colophonT = clamp((panProgress - 0.78) / 0.2, 0, 1);

  // Rod positions — start at center, slide out to the ends as unfurl plays
  const leftRodX  = 20 + (unfurl) * 0;   // left rod stays at left edge of scroll
  const rightRodX = TOTAL_W - 20;         // right rod at right edge of scroll

  return (
    <>
      <PaperGrain/>

      {/* Ambient backdrop behind the scroll (a dark tabletop, faint) */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at 50% 48%, var(--stage-fg) 0%, var(--stage-bg) 78%)',
      }}/>

      {/* The moving scroll itself */}
      <svg
        width={TOTAL_W} height={SCROLL_H}
        viewBox={`0 0 ${TOTAL_W} ${SCROLL_H}`}
        style={{
          position: 'absolute',
          left: 0, top: 0,
          transform: `translateX(${shiftX}px)`,
          willChange: 'transform',
          filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.35))',
        }}
      >
        <defs>
          <clipPath id="unfurl-clip">
            {/* The unfurl clip is applied in stage (fixed) coords — we
                translate it back via negative shift. */}
            <rect x={-shiftX + clipX} y={-40}
                  width={clipWidth} height={SCROLL_H + 80}/>
          </clipPath>
        </defs>

        <g clipPath="url(#unfurl-clip)">
          <PaperBackground width={TOTAL_W}/>
          <ScrollBanding width={TOTAL_W}/>

          {/* Opening title flap */}
          <g>
            <OpeningFlap revealT={openingT}/>
          </g>

          {/* Dynasty columns + points */}
          {DYNASTIES.map((dy, i) => {
            const rev = columnReveal(i);
            return (
              <g key={dy.key} transform={`translate(${COL_OFFSETS[i]}, 0)`}>
                <DynastyColumn dynasty={dy} idx={i} x={0} width={COL_WIDTHS[i]} revealT={rev}/>
                <ColumnPoints idx={i} width={COL_WIDTHS[i]} revealT={rev} t={t}/>
              </g>
            );
          })}

          {/* Closing colophon flap */}
          <g transform={`translate(${TOTAL_W - CLOSE_FLAP_W}, 0)`}>
            <Colophon x={0} revealT={colophonT}/>
          </g>
        </g>

        {/* Rods — OUTSIDE the clip so they're always present */}
        <ScrollRod x={leftRodX} side="left"/>
        <ScrollRod x={rightRodX} side="right"/>
      </svg>

      {/* Fixed overlays: header chrome + lane legend (always visible, don't pan) */}
      <HeaderChrome t={t} duration={duration} panProgress={panProgress}/>
      <LaneLegend/>
      <DynastyRuler panProgress={panProgress}/>
    </>
  );
}

// ── Fixed overlays ─────────────────────────────────────────────────────────

function HeaderChrome({ t, duration, panProgress }) {
  // Which dynasty are we currently centered on?
  const viewportCenterScroll = panProgress * (TOTAL_W - 1920) + 1920/2;
  let activeIdx = 0, nearestDist = Infinity;
  DYNASTIES.forEach((d, i) => {
    const c = COL_OFFSETS[i] + COL_WIDTHS[i]/2;
    const dist = Math.abs(c - viewportCenterScroll);
    if (dist < nearestDist) { nearestDist = dist; activeIdx = i; }
  });
  const active = DYNASTIES[activeIdx];
  const activeTotal = ['minju','guanfu','huanggong','qiaoliang']
    .reduce((s,k) => s + DISTRIBUTION[k][activeIdx], 0);

  return (
    <div style={{
      position: 'absolute',
      left: 0, right: 0, top: 0,
      padding: '28px 56px 0',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      pointerEvents: 'none',
      zIndex: 5,
      fontFamily: 'var(--font-sans)',
      color: 'var(--chrome-ink)',
    }}>
      <div>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 11, letterSpacing: '0.32em',
          opacity: 0.7,
        }}>
          INSTALLATION 01 · TEMPORAL LANES PANORAMA
        </div>
        <div style={{
          marginTop: 4,
          fontFamily: 'var(--font-serif)',
          fontSize: 22, letterSpacing: '0.06em',
        }}>
          四类建筑 · 全样本 · 时空平移长卷
        </div>
      </div>
      <div style={{
        textAlign: 'center',
        fontFamily: 'var(--font-serif)',
      }}>
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 10,
          letterSpacing: '0.32em', opacity: 0.65,
        }}>CURRENT DYNASTY</div>
        <div style={{
          fontSize: 40, lineHeight: 1.1,
          transition: 'opacity 300ms',
        }}>
          {active.label}
        </div>
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 11,
          opacity: 0.7, letterSpacing: '0.18em',
        }}>
          {active.pinyin} · n={activeTotal}
        </div>
      </div>
      <div style={{textAlign: 'right'}}>
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 11,
          letterSpacing: '0.3em', opacity: 0.7,
        }}>CAT. PP–01 · 433 SAMPLES</div>
        <div style={{
          fontFamily: 'var(--font-serif)', fontStyle: 'italic',
          fontSize: 14, marginTop: 4, opacity: 0.75,
        }}>
          Chronicle Panorama · 2200 yrs
        </div>
      </div>
    </div>
  );
}

function LaneLegend() {
  return (
    <div style={{
      position: 'absolute',
      left: 56, bottom: 84,
      display: 'flex', gap: 24,
      padding: '12px 18px',
      background: 'var(--chrome-bg)',
      border: '1px solid var(--chrome-border)',
      pointerEvents: 'none',
      zIndex: 5,
      fontFamily: 'var(--font-sans)',
      color: 'var(--chrome-ink)',
    }}>
      {LANES.map(lane => (
        <div key={lane.key} style={{display: 'flex', alignItems: 'center', gap: 10}}>
          <svg width="18" height="18" viewBox="-9 -9 18 18">
            <PointGlyph lane={lane} cx={0} cy={0} r={3} opacity={1}/>
          </svg>
          <div>
            <div style={{
              fontFamily: 'var(--font-serif)', fontSize: 16,
              color: `var(--ink-${lane.key})`, fontWeight: 500,
              lineHeight: 1,
            }}>{lane.label}</div>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 9,
              opacity: 0.7, letterSpacing: '0.18em', marginTop: 3,
            }}>{lane.sub.toUpperCase()} · {lane.count}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function DynastyRuler({ panProgress }) {
  const viewportCenterScroll = panProgress * (TOTAL_W - 1920) + 1920/2;
  let activeIdx = 0, nearestDist = Infinity;
  DYNASTIES.forEach((d, i) => {
    const c = COL_OFFSETS[i] + COL_WIDTHS[i]/2;
    const dist = Math.abs(c - viewportCenterScroll);
    if (dist < nearestDist) { nearestDist = dist; activeIdx = i; }
  });

  return (
    <div style={{
      position: 'absolute',
      left: 56, right: 56, bottom: 34,
      display: 'flex',
      gap: 0,
      height: 38,
      pointerEvents: 'none',
      zIndex: 5,
      fontFamily: 'var(--font-sans)',
    }}>
      {DYNASTIES.map((d, i) => {
        const isActive = i === activeIdx;
        return (
          <div key={d.key} style={{
            flex: COL_WIDTHS[i],
            borderTop: isActive
              ? '2px solid var(--gold)'
              : '1px solid var(--chrome-border)',
            padding: '8px 6px 0',
            textAlign: 'center',
            color: isActive ? 'var(--chrome-ink)' : 'var(--chrome-ink-mute)',
            transition: 'color 300ms',
          }}>
            <div style={{
              fontFamily: 'var(--font-serif)',
              fontSize: isActive ? 14 : 12,
              letterSpacing: '0.08em',
              lineHeight: 1,
            }}>{d.label}</div>
            {isActive && (
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: 9,
                marginTop: 4, opacity: 0.7, letterSpacing: '0.18em',
              }}>{d.pinyin}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

Object.assign(window, {
  ScrollScene,
  TOTAL_W, SCROLL_H, PLOT_TOP, PLOT_H, LANE_H,
  OPEN_FLAP_W, CLOSE_FLAP_W, COL_WIDTHS, COL_OFFSETS,
});
