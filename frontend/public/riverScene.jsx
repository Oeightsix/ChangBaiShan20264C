// riverScene.jsx — 山水长卷 (Rivers of Time)
// A single dramatic horizontal ink landscape.  Time flows left→right along
// the central river.  Each dynasty is a section of the landscape:
//   · mountains above  = 民居 density (the commonest sample type)
//   · foothills below  = 官府
//   · cinnabar pavilions atop peaks = 皇宫 (rare & precious)
//   · bridges spanning the river = 桥梁
// Scale is proportional to actual sample counts, so Han feels sparse/misty
// and Ming/Qing become towering ranges.

// ── Layout ─────────────────────────────────────────────────────────────────
const R_STAGE_W      = 1920;
const R_SCROLL_H     = 1080;
const R_HORIZON_Y    = 640;          // river centerline
const R_RIVER_H      = 120;          // river band thickness
const R_SKY_TOP      = 180;          // above-river painting area begins
const R_LAND_BOTTOM  = R_SCROLL_H - 180;
const R_OPEN_FLAP_W  = 420;
const R_CLOSE_FLAP_W = 420;

// Column widths proportional to sqrt of total samples (amplifies Ming/Qing)
function rColWidth(idx) {
  const total = ['minju','guanfu','huanggong','qiaoliang']
    .reduce((s,k) => s + DISTRIBUTION[k][idx], 0);
  const span = DYNASTIES[idx].end - DYNASTIES[idx].start;
  return clamp(380 + Math.sqrt(total) * 70 + Math.min(160, span * 0.1), 520, 1400);
}
const R_COL_W = DYNASTIES.map((_, i) => rColWidth(i));
const R_COL_X = (() => {
  const out = []; let x = R_OPEN_FLAP_W;
  for (let i = 0; i < DYNASTIES.length; i++) { out.push(x); x += R_COL_W[i]; }
  return out;
})();
const R_TOTAL_W = R_OPEN_FLAP_W + R_COL_W.reduce((a,b)=>a+b,0) + R_CLOSE_FLAP_W;

// Deterministic noise
function nRand(seed) { return prngLocal(String(seed)); }
function prngLocal(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000)/10000; };
}

// ── Generate a mountain range path for a dynasty ──────────────────────────
// Heights proportional to sample count; more peaks as count grows.
function buildMountainPath(dynastyIdx, width, startX, baselineY, maxH, laneKey, seed) {
  const count = DISTRIBUTION[laneKey][dynastyIdx];
  if (count === 0) {
    return { peaks: [], path: `M ${startX} ${baselineY} L ${startX + width} ${baselineY}` };
  }
  const rand = prngLocal(`${laneKey}-${dynastyIdx}-${seed}`);
  // Number of peaks: sqrt(count) clamped
  const nPeaks = clamp(Math.round(Math.sqrt(count) * 1.4), 2, 14);
  const peaks = [];
  for (let i = 0; i < nPeaks; i++) {
    const x = startX + (0.06 + (i + rand()*0.4) / nPeaks * 0.88) * width;
    const heightFactor = 0.35 + rand() * 0.65;
    peaks.push({
      x,
      h: maxH * heightFactor * (0.5 + 0.5 * Math.sqrt(count / 120)),
      sharp: rand() > 0.55,
    });
  }
  peaks.sort((a,b) => a.x - b.x);

  // Build a smooth silhouette passing through peaks
  const pts = [];
  pts.push([startX, baselineY]);
  peaks.forEach((p, i) => {
    // valley before peak
    const prevX = i === 0 ? startX : peaks[i-1].x;
    const midX = (prevX + p.x) / 2;
    const valleyDip = baselineY - (rand() * maxH * 0.12);
    pts.push([midX, valleyDip]);
    pts.push([p.x, baselineY - p.h]);
  });
  // tail
  const lastX = peaks[peaks.length - 1].x;
  pts.push([(lastX + startX + width) / 2, baselineY - rand() * maxH * 0.12]);
  pts.push([startX + width, baselineY]);

  // Smooth path with quadratic curves between midpoints
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i+1];
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    d += ` Q ${x1.toFixed(1)} ${y1.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  d += ` T ${pts[pts.length-1][0].toFixed(1)} ${pts[pts.length-1][1].toFixed(1)}`;
  d += ` L ${(startX + width).toFixed(1)} ${baselineY} Z`;
  return { peaks, path: d };
}

// ── The moving scroll ─────────────────────────────────────────────────────
function RiverScene() {
  const t = useTime();
  const { duration } = useTimeline();

  // Time phases
  const panStart = 3.0;
  const panEnd   = duration - 4.0;
  const panDur   = Math.max(1, panEnd - panStart);
  const panProgress = t < panStart ? 0 : t > panEnd ? 1 :
    Easing.easeInOutSine((t - panStart) / panDur);

  const unfurl = Easing.easeOutCubic(clamp(t / 1.8, 0, 1));
  const maxShift = Math.max(0, R_TOTAL_W - R_STAGE_W);
  const shiftX = -panProgress * maxShift;

  const clipWidth = R_STAGE_W * (0.12 + 0.88 * unfurl);
  const clipX = (R_STAGE_W - clipWidth) / 2;

  // Which dynasty is centered
  const viewportCenter = panProgress * maxShift + R_STAGE_W / 2;
  let activeIdx = 0, best = Infinity;
  DYNASTIES.forEach((_, i) => {
    const c = R_COL_X[i] + R_COL_W[i]/2;
    const d = Math.abs(c - viewportCenter);
    if (d < best) { best = d; activeIdx = i; }
  });

  const colReveal = (i) => {
    const c = R_COL_X[i] + R_COL_W[i]/2;
    const dist = Math.abs(c - viewportCenter);
    const half = R_STAGE_W * 0.62;
    return clamp(1 - dist / (half + R_COL_W[i]*0.35), 0, 1);
  };

  const openingT = clamp(unfurl - panProgress * 0.5, 0, 1);
  const colophonT = clamp((panProgress - 0.78) / 0.2, 0, 1);

  return (
    <>
      <RiverDefs/>
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at 50% 45%, var(--stage-fg) 0%, var(--stage-bg) 85%)',
      }}/>

      <svg
        width={R_TOTAL_W} height={R_SCROLL_H}
        viewBox={`0 0 ${R_TOTAL_W} ${R_SCROLL_H}`}
        style={{
          position: 'absolute', left: 0, top: 0,
          transform: `translateX(${shiftX}px)`,
          willChange: 'transform',
          filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.42))',
        }}
      >
        <defs>
          <clipPath id="r-unfurl-clip">
            <rect x={-shiftX + clipX} y={-40}
                  width={clipWidth} height={R_SCROLL_H + 80}/>
          </clipPath>
        </defs>

        <g clipPath="url(#r-unfurl-clip)">
          {/* paper + banding */}
          <rect x={0} y={0} width={R_TOTAL_W} height={R_SCROLL_H} fill="url(#r-paper)"/>
          {/* misty atmosphere behind mountains */}
          <MistLayer width={R_TOTAL_W} t={t}/>

          {/* far mountain silhouette (sum of 民居 data — big range) */}
          {DYNASTIES.map((_, i) => (
            <DynastyMountains key={`m-${i}`}
              idx={i} x={R_COL_X[i]} width={R_COL_W[i]}
              revealT={colReveal(i)}/>
          ))}

          {/* the river band */}
          <River width={R_TOTAL_W} t={t}/>

          {/* bridges crossing the river */}
          {DYNASTIES.map((_, i) => (
            <DynastyBridges key={`b-${i}`}
              idx={i} x={R_COL_X[i]} width={R_COL_W[i]}
              revealT={colReveal(i)} t={t}/>
          ))}

          {/* near-shore foothills (官府) */}
          {DYNASTIES.map((_, i) => (
            <DynastyFoothills key={`f-${i}`}
              idx={i} x={R_COL_X[i]} width={R_COL_W[i]}
              revealT={colReveal(i)}/>
          ))}

          {/* cinnabar pavilions (皇宫) */}
          {DYNASTIES.map((_, i) => (
            <DynastyPavilions key={`p-${i}`}
              idx={i} x={R_COL_X[i]} width={R_COL_W[i]}
              revealT={colReveal(i)} t={t}/>
          ))}

          {/* dynasty cartouche overlaid on its section */}
          {DYNASTIES.map((d, i) => (
            <DynastyMarker key={d.key}
              dynasty={d} idx={i}
              x={R_COL_X[i]} width={R_COL_W[i]}
              revealT={colReveal(i)}/>
          ))}

          {/* opening flap */}
          <OpeningFlapR revealT={openingT}/>
          {/* closing colophon */}
          <ColophonR x={R_TOTAL_W - R_CLOSE_FLAP_W} revealT={colophonT}/>

          {/* banding top/bottom */}
          <rect x={0} y={0} width={R_TOTAL_W} height={50} fill="var(--brocade)"/>
          <rect x={0} y={R_SCROLL_H-50} width={R_TOTAL_W} height={50} fill="var(--brocade)"/>
          <line x1={0} x2={R_TOTAL_W} y1={50} y2={50} stroke="var(--brocade-edge)" strokeWidth="0.8"/>
          <line x1={0} x2={R_TOTAL_W} y1={R_SCROLL_H-50} y2={R_SCROLL_H-50} stroke="var(--brocade-edge)" strokeWidth="0.8"/>
        </g>

        {/* rods */}
        <ScrollRodR x={20} side="left"/>
        <ScrollRodR x={R_TOTAL_W - 20} side="right"/>
      </svg>

      <HeaderChromeR active={DYNASTIES[activeIdx]} activeIdx={activeIdx} panProgress={panProgress}/>
      <LegendR/>
      <DynastyRulerR activeIdx={activeIdx}/>
    </>
  );
}

// ── Defs ───────────────────────────────────────────────────────────────────
function RiverDefs() {
  return (
    <svg width="0" height="0" style={{position:'absolute'}}>
      <defs>
        <linearGradient id="r-paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--paper-0)"/>
          <stop offset="0.55" stopColor="var(--paper-1)"/>
          <stop offset="1" stopColor="var(--paper-2)"/>
        </linearGradient>
        <linearGradient id="r-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--paper-0)" stopOpacity="0"/>
          <stop offset="1" stopColor="var(--paper-0)" stopOpacity="0.92"/>
        </linearGradient>
        <linearGradient id="r-river" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--ink-qiaoliang)" stopOpacity="0.06"/>
          <stop offset="0.5" stopColor="var(--ink-qiaoliang)" stopOpacity="0.18"/>
          <stop offset="1" stopColor="var(--ink-qiaoliang)" stopOpacity="0.08"/>
        </linearGradient>
        <linearGradient id="r-mtn-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--ink-500)" stopOpacity="0.38"/>
          <stop offset="1" stopColor="var(--ink-500)" stopOpacity="0.08"/>
        </linearGradient>
        <linearGradient id="r-mtn-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--ink-700)" stopOpacity="0.7"/>
          <stop offset="1" stopColor="var(--ink-700)" stopOpacity="0.22"/>
        </linearGradient>
        <linearGradient id="r-mtn-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--ink-900)" stopOpacity="0.92"/>
          <stop offset="1" stopColor="var(--ink-900)" stopOpacity="0.55"/>
        </linearGradient>
        <filter id="r-wash" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="4"/>
          <feDisplacementMap in="SourceGraphic" scale="6"/>
        </filter>
        <filter id="r-blur"><feGaussianBlur stdDeviation="1.2"/></filter>
        <filter id="r-mist-blur"><feGaussianBlur stdDeviation="26"/></filter>
      </defs>
    </svg>
  );
}

// ── Background mist bands ─────────────────────────────────────────────────
function MistLayer({ width, t }) {
  return (
    <g>
      {[
        { y: 240, op: 0.55, spd: 0.08 },
        { y: 380, op: 0.4,  spd: 0.14 },
        { y: 520, op: 0.3,  spd: 0.2  },
      ].map((b, i) => (
        <ellipse key={i}
          cx={width/2 + Math.sin(t * b.spd + i) * 30}
          cy={b.y}
          rx={width * 0.6}
          ry={60 + i*8}
          fill="var(--paper-0)"
          opacity={b.op}
          filter="url(#r-mist-blur)"/>
      ))}
    </g>
  );
}

// ── Far mountain silhouettes (民居 — the big range) ────────────────────────
function DynastyMountains({ idx, x, width, revealT }) {
  // Three layers: far (light), mid, near (dark heavy)
  const farMax  = 340;
  const midMax  = 280;
  const nearMax = 220;

  const { path: pathFar } = buildMountainPath(idx, width, x, R_HORIZON_Y - 50, farMax, 'minju', 'far');
  const { path: pathMid, peaks: midPeaks } = buildMountainPath(idx, width, x, R_HORIZON_Y - 20, midMax, 'minju', 'mid');
  const { path: pathNear, peaks: nearPeaks } = buildMountainPath(idx, width, x, R_HORIZON_Y, nearMax, 'minju', 'near');

  const clipId = `mtn-reveal-${idx}`;
  const revealW = width * revealT;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={0} width={revealW} height={R_SCROLL_H}/>
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <path d={pathFar}  fill="url(#r-mtn-far)" opacity="0.85"/>
        <path d={pathMid}  fill="url(#r-mtn-mid)" opacity="0.75"/>
        <path d={pathNear} fill="url(#r-mtn-near)" opacity="0.95"/>
        {/* Cascading ink accent on near peaks */}
        {nearPeaks.map((p, i) => (
          <line key={i}
            x1={p.x} y1={R_HORIZON_Y - p.h + 12}
            x2={p.x + (i%2?6:-6)} y2={R_HORIZON_Y - 12}
            stroke="var(--ink-900)" strokeWidth="0.8" opacity="0.3"
            strokeLinecap="round"/>
        ))}
      </g>
    </g>
  );
}

// ── Foothills 官府 below the horizon ──────────────────────────────────────
function DynastyFoothills({ idx, x, width, revealT }) {
  const { path, peaks } = buildMountainPath(idx, width, x, R_LAND_BOTTOM, 120, 'guanfu', 'hill');
  // invert: foothills are upside-down (bump upward from bottom baseline)
  const clipId = `hill-reveal-${idx}`;
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={R_HORIZON_Y + R_RIVER_H/2} width={width * revealT} height={R_SCROLL_H}/>
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`} opacity="0.9">
        <path d={path} fill="var(--ink-guanfu)" opacity="0.55"/>
        {/* each peak gets a roof glyph */}
        {peaks.map((p, i) => (
          <g key={i} transform={`translate(${p.x}, ${R_LAND_BOTTOM - p.h})`}
             opacity={0.75}>
            <polygon points="-10,0 10,0 7,-8 -7,-8" fill="var(--ink-guanfu)"/>
            <rect x={-6} y={0} width={12} height={8} fill="var(--ink-guanfu)" opacity="0.7"/>
          </g>
        ))}
      </g>
    </g>
  );
}

// ── Cinnabar pavilions 皇宫 ──────────────────────────────────────────────
function DynastyPavilions({ idx, x, width, revealT, t }) {
  const count = DISTRIBUTION.huanggong[idx];
  if (count === 0 || revealT <= 0) return null;
  const rand = prngLocal(`huang-${idx}`);
  const items = [];
  for (let i = 0; i < count; i++) {
    const fx = 0.15 + rand() * 0.7;
    // Pavilions perch on mid-height peaks
    const altitude = 180 + rand() * 140;
    items.push({
      cx: x + fx * width,
      cy: R_HORIZON_Y - altitude,
      scale: 0.8 + rand() * 0.5,
      phase: rand() * Math.PI * 2,
    });
  }
  return (
    <g>
      {items.map((p, i) => {
        const app = clamp((revealT - 0.4 - (i*0.06)) / 0.4, 0, 1);
        const bob = Math.sin(t * 0.8 + p.phase) * 1.5;
        return (
          <g key={i}
             transform={`translate(${p.cx}, ${p.cy + bob}) scale(${p.scale * app})`}
             opacity={app}>
            {/* glow */}
            <circle cx="0" cy="0" r="18" fill="var(--cinnabar)" opacity="0.15" filter="url(#r-blur)"/>
            {/* pavilion silhouette */}
            <polygon points="-14,4 14,4 9,-4 -9,-4" fill="var(--cinnabar)"/>
            <rect x={-10} y={4} width={20} height={10} fill="var(--cinnabar)"/>
            <polygon points="-16,4 -20,8 -14,8" fill="var(--cinnabar)"/>
            <polygon points="16,4 20,8 14,8" fill="var(--cinnabar)"/>
            <rect x={-2} y={-10} width={4} height={6} fill="var(--cinnabar)"/>
            <line x1="0" y1="-12" x2="0" y2="-16" stroke="var(--cinnabar)" strokeWidth="1"/>
            {/* stem connecting to peak */}
            <line x1={0} y1={14} x2={0} y2={28} stroke="var(--cinnabar)" strokeWidth="0.8" opacity="0.5"/>
          </g>
        );
      })}
    </g>
  );
}

// ── Bridges 桥梁 crossing the river ──────────────────────────────────────
function DynastyBridges({ idx, x, width, revealT, t }) {
  const count = DISTRIBUTION.qiaoliang[idx];
  if (count === 0 || revealT <= 0) return null;
  const rand = prngLocal(`qiao-${idx}`);
  const items = [];
  for (let i = 0; i < count; i++) {
    const fx = 0.08 + rand() * 0.84;
    const size = 0.7 + rand() * 0.9;
    items.push({ cx: x + fx * width, size, phase: rand() });
  }
  return (
    <g>
      {items.map((b, i) => {
        const app = clamp((revealT - 0.2 - (i*0.03)) / 0.4, 0, 1);
        const w = 70 * b.size;
        const h = 22 * b.size;
        return (
          <g key={i}
             transform={`translate(${b.cx}, ${R_HORIZON_Y})`}
             opacity={app * 0.9}>
            {/* arch */}
            <path d={`M ${-w/2} 14 Q 0 ${-h} ${w/2} 14`}
                  fill="none" stroke="var(--ink-900)" strokeWidth={1.8*b.size} strokeLinecap="round"/>
            {/* deck */}
            <path d={`M ${-w/2-4} 14 Q 0 ${-h+4} ${w/2+4} 14`}
                  fill="none" stroke="var(--ink-900)" strokeWidth={0.8*b.size}/>
            {/* reflection (faint) */}
            <path d={`M ${-w/2} 18 Q 0 ${h+10} ${w/2} 18`}
                  fill="none" stroke="var(--ink-qiaoliang)" strokeWidth={0.6*b.size} opacity="0.4"/>
            {/* posts */}
            {[-w/3, 0, w/3].map((px, j) => (
              <line key={j} x1={px} y1={14} x2={px} y2={14 + 14}
                    stroke="var(--ink-900)" strokeWidth={0.6*b.size} opacity="0.5"/>
            ))}
          </g>
        );
      })}
    </g>
  );
}

// ── The river itself ─────────────────────────────────────────────────────
function River({ width, t }) {
  return (
    <g>
      {/* base water */}
      <rect x={0} y={R_HORIZON_Y - R_RIVER_H/2 + 14}
            width={width} height={R_RIVER_H - 14}
            fill="url(#r-river)"/>
      {/* horizon line */}
      <line x1={0} x2={width}
            y1={R_HORIZON_Y + 14} y2={R_HORIZON_Y + 14}
            stroke="var(--ink-qiaoliang)" strokeWidth="0.7" opacity="0.35"/>
      {/* current streaks */}
      {Array.from({length: Math.ceil(width / 90)}).map((_, i) => {
        const x = (i * 90 + t * 22) % width;
        const y = R_HORIZON_Y + 32 + (i % 3) * 18;
        const len = 46 + (i % 4) * 18;
        return (
          <path key={i}
            d={`M ${x} ${y} Q ${x + len/2} ${y - 3} ${x + len} ${y}`}
            fill="none"
            stroke="var(--ink-qiaoliang)"
            strokeWidth="0.7"
            opacity={0.3 + 0.15 * ((i % 5) / 5)}/>
        );
      })}
      {/* distant ripples as dashed line */}
      <line x1={0} x2={width}
            y1={R_HORIZON_Y + R_RIVER_H/2 - 6} y2={R_HORIZON_Y + R_RIVER_H/2 - 6}
            stroke="var(--ink-qiaoliang)" strokeWidth="0.5" strokeDasharray="10 14" opacity="0.28"/>
    </g>
  );
}

// ── Dynasty marker (subtle cartouche floating above horizon) ─────────────
function DynastyMarker({ dynasty, idx, x, width, revealT }) {
  const cx = x + width / 2;
  const total = ['minju','guanfu','huanggong','qiaoliang']
    .reduce((s,k) => s + DISTRIBUTION[k][idx], 0);
  return (
    <g transform={`translate(${cx}, 120)`} opacity={revealT}>
      {/* vertical rule above to peak */}
      <line x1="0" x2="0" y1="40" y2="80"
            stroke="var(--gold)" strokeWidth="0.6" opacity="0.6"/>
      {/* character */}
      <text
        x={0} y={0}
        textAnchor="middle"
        fontFamily="var(--font-serif)"
        fontSize={dynasty.label.length > 1 ? 52 : 78}
        fontWeight="500"
        fill="var(--ink-900)"
      >{dynasty.label}</text>
      <text
        x={0} y={24}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="11"
        letterSpacing="0.3em"
        fill="var(--ink-500)"
      >{dynasty.pinyin}</text>
      <text
        x={0} y={42}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="12"
        fill="var(--ink-700)"
      >{dynasty.start < 0 ? `B.C.${-dynasty.start}` : dynasty.start} — {dynasty.end}</text>
      {/* count — italic large */}
      <text
        x={0} y={R_SCROLL_H - 200}
        textAnchor="middle"
        fontFamily="Cormorant Garamond, serif"
        fontSize="64"
        fontStyle="italic"
        fill="var(--gold)"
        opacity="0.85"
      >{total}</text>
      <text
        x={0} y={R_SCROLL_H - 172}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="10"
        letterSpacing="0.32em"
        fill="var(--ink-500)"
      >EXTANT SAMPLES</text>
    </g>
  );
}

// ── Flaps ─────────────────────────────────────────────────────────────────
function OpeningFlapR({ revealT }) {
  return (
    <g opacity={revealT}>
      <text x={210} y={200} textAnchor="middle"
            fontFamily="var(--font-mono)" fontSize="12"
            letterSpacing="0.38em" fill="var(--ink-500)">
        INSTALLATION · 01
      </text>
      <line x1={140} x2={280} y1={218} y2={218} stroke="var(--gold)" strokeWidth="0.8"/>
      <text fontFamily="var(--font-serif)" fontSize="60" fontWeight="500"
            fill="var(--ink-900)">
        {'时空长卷'.split('').map((ch, i) => (
          <tspan key={i} x="210" dy={i === 0 ? 280 : 78} textAnchor="middle">{ch}</tspan>
        ))}
      </text>
      <text x={210} y={R_SCROLL_H - 280} textAnchor="middle"
            fontFamily="Cormorant Garamond, serif" fontStyle="italic"
            fontSize="22" fill="var(--ink-700)">Rivers of Time</text>
      <text x={210} y={R_SCROLL_H - 250} textAnchor="middle"
            fontFamily="var(--font-mono)" fontSize="10"
            letterSpacing="0.3em" fill="var(--ink-500)">
        HAN — QING · 2200 YEARS · 433 SAMPLES
      </text>
      {/* opening seal */}
      <g transform={`translate(210, ${R_SCROLL_H - 160})`}
         opacity={clamp((revealT-0.3)/0.4, 0, 1)}>
        <rect x={-38} y={-38} width={76} height={76} fill="var(--cinnabar)"
              opacity="0.88" filter="url(#r-wash)"/>
        <rect x={-32} y={-32} width={64} height={64} fill="none"
              stroke="var(--paper-0)" strokeWidth="2.5"/>
        <text x={0} y={0} textAnchor="middle" dominantBaseline="central"
              fontFamily="var(--font-serif)" fontSize="28"
              fontWeight="700" fill="var(--paper-0)">启卷</text>
      </g>
    </g>
  );
}

function ColophonR({ x, revealT }) {
  if (revealT <= 0) return null;
  return (
    <g transform={`translate(${x}, 0)`} opacity={revealT}>
      <text fontFamily="var(--font-serif)" fontSize="30"
            fill="var(--ink-900)" letterSpacing="0.04em">
        {'四类建筑·全样本·时空长卷'.split('').map((ch, i) => (
          <tspan key={i} x="80" dy={i === 0 ? 180 : 46}>{ch}</tspan>
        ))}
      </text>
      <text x={150} y={190} fontFamily="var(--font-mono)"
            fontSize="10" letterSpacing="0.3em" fill="var(--ink-500)">
        CHRONICLE · FOUR BUILDING TYPES
      </text>
      <text x={150} y={210} fontFamily="var(--font-mono)"
            fontSize="10" letterSpacing="0.3em" fill="var(--ink-500)">
        HAN 206 BCE · QING 1911 CE · N = 433
      </text>
      <g transform={`translate(210, ${R_SCROLL_H - 260})`}
         opacity={clamp((revealT-0.2)/0.4, 0, 1)}>
        <rect x={-42} y={-42} width={84} height={84} fill="var(--cinnabar)"
              opacity="0.88" filter="url(#r-wash)"/>
        <rect x={-36} y={-36} width={72} height={72} fill="none"
              stroke="var(--paper-0)" strokeWidth="2.8"/>
        <text x={0} y={0} textAnchor="middle" dominantBaseline="central"
              fontFamily="var(--font-serif)" fontSize="30"
              fontWeight="700" fill="var(--paper-0)">长卷</text>
      </g>
      <g transform={`translate(250, ${R_SCROLL_H - 150})`}
         opacity={clamp((revealT-0.5)/0.4, 0, 1)}>
        <rect x={-28} y={-28} width={56} height={56} fill="var(--cinnabar)"
              opacity="0.85" filter="url(#r-wash)"/>
        <text x={0} y={0} textAnchor="middle" dominantBaseline="central"
              fontFamily="var(--font-serif)" fontSize="18"
              fontWeight="700" fill="var(--paper-0)">己丑</text>
      </g>
    </g>
  );
}

// ── Rod (reused simpler) ─────────────────────────────────────────────────
function ScrollRodR({ x, side }) {
  const rodW = 44;
  const capH = 30;
  return (
    <g>
      <rect
        x={side==='left' ? x + 14 : x - 78}
        y={0} width={64} height={R_SCROLL_H}
        fill="var(--silk)" opacity="0.8"/>
      <rect x={x - rodW/2} y={-capH} width={rodW} height={R_SCROLL_H + capH*2}
            fill="url(#rod-grad)"/>
      <rect x={x - rodW/2 - 6} y={-capH-8} width={rodW+12} height={capH+8}
            fill="url(#rod-cap)"/>
      <rect x={x - rodW/2 - 6} y={R_SCROLL_H} width={rodW+12} height={capH+8}
            fill="url(#rod-cap)"/>
    </g>
  );
}

// ── Fixed overlays ───────────────────────────────────────────────────────
function HeaderChromeR({ active, activeIdx, panProgress }) {
  const total = ['minju','guanfu','huanggong','qiaoliang']
    .reduce((s,k) => s + DISTRIBUTION[k][activeIdx], 0);
  return (
    <div style={{
      position:'absolute', left:0, right:0, top:0,
      padding: '22px 48px 0',
      display:'flex', justifyContent:'space-between', alignItems:'flex-start',
      pointerEvents:'none', zIndex:5,
      color: 'var(--chrome-ink)',
    }}>
      <div>
        <div style={{fontFamily:'var(--font-mono)', fontSize:10,
          letterSpacing:'0.34em', opacity:0.65}}>
          INSTALLATION 01 · RIVERS OF TIME
        </div>
        <div style={{marginTop:3, fontFamily:'var(--font-serif)',
          fontSize:19, letterSpacing:'0.07em'}}>
          四类建筑 · 全样本 · 时空长卷
        </div>
      </div>
      <div style={{textAlign:'right'}}>
        <div style={{fontFamily:'var(--font-mono)', fontSize:10,
          letterSpacing:'0.32em', opacity:0.65}}>
          CAT. PP–01 · 433 SAMPLES · 2200 YRS
        </div>
        <div style={{marginTop:3, fontFamily:'Cormorant Garamond, serif',
          fontStyle:'italic', fontSize:15, opacity:0.8}}>
          {active.label} · {active.pinyin} · n = {total}
        </div>
      </div>
    </div>
  );
}

function LegendR() {
  const items = [
    { k:'minju',     ch:'民居', en:'VERNACULAR · MOUNTAINS', c:'var(--ink-minju)', glyph:'mountain' },
    { k:'guanfu',    ch:'官府', en:'CIVIC · FOOTHILLS',      c:'var(--ink-guanfu)', glyph:'hill' },
    { k:'huanggong', ch:'皇宫', en:'IMPERIAL · PAVILIONS',   c:'var(--cinnabar)', glyph:'pavilion' },
    { k:'qiaoliang', ch:'桥梁', en:'BRIDGES · ARCHES',       c:'var(--ink-qiaoliang)', glyph:'arch' },
  ];
  return (
    <div style={{
      position:'absolute', left:48, bottom:76,
      display:'flex', gap:14, padding:'10px 14px',
      background:'var(--chrome-bg)', border:'1px solid var(--chrome-border)',
      pointerEvents:'none', zIndex:5, color:'var(--chrome-ink)',
    }}>
      {items.map(it => (
        <div key={it.k} style={{display:'flex', alignItems:'center', gap:8}}>
          <svg width="22" height="16" viewBox="0 0 22 16">
            {it.glyph === 'mountain' && (
              <polygon points="2,14 8,4 12,10 16,2 20,14" fill={it.c} opacity="0.85"/>
            )}
            {it.glyph === 'hill' && (
              <path d="M 2 14 Q 6 6 11 10 Q 16 14 20 8 L 20 14 Z" fill={it.c} opacity="0.65"/>
            )}
            {it.glyph === 'pavilion' && (
              <g fill={it.c}>
                <polygon points="4,10 18,10 15,6 7,6"/>
                <rect x="6" y="10" width="10" height="4"/>
              </g>
            )}
            {it.glyph === 'arch' && (
              <path d="M 3 12 Q 11 3 19 12" fill="none" stroke={it.c} strokeWidth="1.6" strokeLinecap="round"/>
            )}
          </svg>
          <div>
            <div style={{fontFamily:'var(--font-serif)', fontSize:15,
              color:it.c, fontWeight:500, lineHeight:1}}>{it.ch}</div>
            <div style={{fontFamily:'var(--font-mono)', fontSize:8,
              opacity:0.65, letterSpacing:'0.18em', marginTop:3}}>{it.en}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function DynastyRulerR({ activeIdx }) {
  return (
    <div style={{
      position:'absolute', left:48, right:48, bottom:30,
      display:'flex', height:34, pointerEvents:'none', zIndex:5,
    }}>
      {DYNASTIES.map((d, i) => {
        const act = i === activeIdx;
        return (
          <div key={d.key} style={{
            flex: R_COL_W[i],
            borderTop: act ? '2px solid var(--gold)' : '1px solid var(--chrome-border)',
            padding:'6px 4px 0', textAlign:'center',
            color: act ? 'var(--chrome-ink)' : 'var(--chrome-ink-mute)',
            transition:'color 300ms',
          }}>
            <div style={{fontFamily:'var(--font-serif)',
              fontSize: act ? 14 : 11, letterSpacing:'0.08em', lineHeight:1}}>
              {d.label}
            </div>
            {act && <div style={{fontFamily:'var(--font-mono)',
              fontSize:9, marginTop:3, opacity:0.7, letterSpacing:'0.18em'}}>
              {d.pinyin}
            </div>}
          </div>
        );
      })}
    </div>
  );
}

Object.assign(window, { RiverScene });
