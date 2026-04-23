/**
 * TemporalPanorama3D — 山水长卷 (Rivers of Time)
 *
 * Converted from:
 *   /tmp/cbs-handoff/cbs/project/data.jsx
 *   /tmp/cbs-handoff/cbs/project/motifs.jsx
 *   /tmp/cbs-handoff/cbs/project/riverScene.jsx
 *   /tmp/cbs-handoff/cbs/project/animations.jsx
 *
 * Mounted inside .tp3d > .tp3d-wrap.
 * No iframe — pure React + SVG.
 */

import React, {
  useRef,
  useState,
  useEffect,
  useCallback,
} from 'react'

// ─────────────────────────────────────────────────────────────────────────────
// data.jsx — constants, prng, buildPoints
// ─────────────────────────────────────────────────────────────────────────────

const DYNASTIES = [
  { key: 'han',      label: '汉',    sub: 'Han',         start: -202, end: 220,  pinyin: 'HAN'      },
  { key: 'wei',      label: '魏晋',  sub: 'Wei · Jin',   start: 220,  end: 420,  pinyin: 'WEI·JIN'  },
  { key: 'nbc',      label: '南北朝', sub: 'Nán–Běi',    start: 420,  end: 581,  pinyin: 'NÁN·BĚI'  },
  { key: 'sui',      label: '隋',    sub: 'Suí',         start: 581,  end: 618,  pinyin: 'SUÍ'      },
  { key: 'tang',     label: '唐',    sub: 'Táng',        start: 618,  end: 907,  pinyin: 'TÁNG'     },
  { key: 'wudai',    label: '五代',  sub: 'Wǔ Dài',      start: 907,  end: 960,  pinyin: 'WǓ DÀI'   },
  { key: 'song',     label: '宋',    sub: 'Sòng',        start: 960,  end: 1279, pinyin: 'SÒNG'     },
  { key: 'liao',     label: '辽金',  sub: 'Liáo · Jīn', start: 916,  end: 1234, pinyin: 'LIÁO·JĪN' },
  { key: 'yuan',     label: '元',    sub: 'Yuán',        start: 1271, end: 1368, pinyin: 'YUÁN'     },
  { key: 'ming',     label: '明',    sub: 'Míng',        start: 1368, end: 1644, pinyin: 'MÍNG'     },
  { key: 'qing',     label: '清',    sub: 'Qīng',        start: 1644, end: 1911, pinyin: 'QĪNG'     },
] as const

type DynastyKey = typeof DYNASTIES[number]['key']

const LANES = [
  { key: 'minju',     label: '民居', sub: 'Vernacular', count: 274, color: 'var(--ink-minju)',    accent: 'var(--ink-minju-a)',    glyph: 'dot'     },
  { key: 'guanfu',    label: '官府', sub: 'Civic',      count: 51,  color: 'var(--ink-guanfu)',   accent: 'var(--ink-guanfu-a)',   glyph: 'diamond' },
  { key: 'huanggong', label: '皇宫', sub: 'Imperial',   count: 20,  color: 'var(--ink-huang)',    accent: 'var(--ink-huang-a)',    glyph: 'seal'    },
  { key: 'qiaoliang', label: '桥梁', sub: 'Bridges',    count: 88,  color: 'var(--ink-qiao)',     accent: 'var(--ink-qiao-a)',     glyph: 'cross'   },
] as const

type LaneKey = 'minju' | 'guanfu' | 'huanggong' | 'qiaoliang'

const DISTRIBUTION: Record<LaneKey, number[]> = {
  //           汉  魏晋 南北 隋  唐  五代 宋  辽金 元  明  清
  minju:     [  2,  3,  4,  2, 14,  6, 22, 14, 18, 78,111 ],  // 274
  guanfu:    [  1,  1,  2,  1,  4,  2,  6,  3,  5, 11, 15 ],  // 51
  huanggong: [  1,  0,  1,  1,  2,  0,  2,  1,  2,  5,  5 ],  // 20
  qiaoliang: [  1,  2,  3,  1,  6,  3, 13,  4,  8, 23, 24 ],  // 88
}

/** Deterministic pseudo-random generator from a string seed. */
function prng(seedStr: string): () => number {
  let h = 2166136261
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5
    return ((h >>> 0) % 10000) / 10000
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// animations.jsx — easing, clamp, interpolate
// ─────────────────────────────────────────────────────────────────────────────

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

const Easing = {
  linear:         (t: number) => t,
  easeInOutCubic: (t: number) => t < 0.5 ? 4*t*t*t : (t-1)*(2*t-2)*(2*t-2)+1,
  easeOutCubic:   (t: number) => (--t)*t*t+1,
  easeInOutSine:  (t: number) => -(Math.cos(Math.PI*t)-1)/2,
  easeOutBack:    (t: number) => { const c1=1.70158,c3=c1+1; return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2) },
  easeInQuad:     (t: number) => t*t,
  easeOutQuad:    (t: number) => t*(2-t),
}

// (Timeline context removed — RiverScene now receives panProgress + animT as props)

// ─────────────────────────────────────────────────────────────────────────────
// riverScene.jsx — layout constants
// ─────────────────────────────────────────────────────────────────────────────

const R_STAGE_W      = 1920
const R_SCROLL_H     = 1080
const R_HORIZON_Y    = 640
const R_RIVER_H      = 120
const R_LAND_BOTTOM  = R_SCROLL_H - 180
const R_OPEN_FLAP_W  = 420
const R_CLOSE_FLAP_W = 420

function rColWidth(idx: number): number {
  const total = (['minju','guanfu','huanggong','qiaoliang'] as LaneKey[])
    .reduce((s, k) => s + DISTRIBUTION[k][idx], 0)
  const span = DYNASTIES[idx].end - DYNASTIES[idx].start
  return clamp(380 + Math.sqrt(total) * 70 + Math.min(160, span * 0.1), 520, 1400)
}

const R_COL_W: number[] = DYNASTIES.map((_, i) => rColWidth(i))
const R_COL_X: number[] = (() => {
  const out: number[] = []; let x = R_OPEN_FLAP_W
  for (let i = 0; i < DYNASTIES.length; i++) { out.push(x); x += R_COL_W[i] }
  return out
})()
const R_TOTAL_W = R_OPEN_FLAP_W + R_COL_W.reduce((a,b)=>a+b,0) + R_CLOSE_FLAP_W

function prngLocal(s: string): () => number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000)/10000 }
}

// ─────────────────────────────────────────────────────────────────────────────
// Mountain path builder
// ─────────────────────────────────────────────────────────────────────────────

interface Peak { x: number; h: number; sharp: boolean }

function buildMountainPath(
  dynastyIdx: number, width: number, startX: number,
  baselineY: number, maxH: number, laneKey: LaneKey, seed: string
): { peaks: Peak[]; path: string } {
  const count = DISTRIBUTION[laneKey][dynastyIdx]
  if (count === 0) {
    return { peaks: [], path: `M ${startX} ${baselineY} L ${startX + width} ${baselineY}` }
  }
  const rand = prngLocal(`${laneKey}-${dynastyIdx}-${seed}`)
  const nPeaks = clamp(Math.round(Math.sqrt(count) * 1.4), 2, 14)
  const peaks: Peak[] = []
  for (let i = 0; i < nPeaks; i++) {
    const x = startX + (0.06 + (i + rand()*0.4) / nPeaks * 0.88) * width
    const heightFactor = 0.35 + rand() * 0.65
    peaks.push({
      x,
      h: maxH * heightFactor * (0.5 + 0.5 * Math.sqrt(count / 120)),
      sharp: rand() > 0.55,
    })
  }
  peaks.sort((a,b) => a.x - b.x)

  const pts: [number, number][] = []
  pts.push([startX, baselineY])
  peaks.forEach((p, i) => {
    const prevX = i === 0 ? startX : peaks[i-1].x
    const midX = (prevX + p.x) / 2
    const valleyDip = baselineY - (rand() * maxH * 0.12)
    pts.push([midX, valleyDip])
    pts.push([p.x, baselineY - p.h])
  })
  const lastX = peaks[peaks.length - 1].x
  pts.push([(lastX + startX + width) / 2, baselineY - rand() * maxH * 0.12])
  pts.push([startX + width, baselineY])

  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[i+1]
    const mx = (x1 + x2) / 2
    const my = (y1 + y2) / 2
    d += ` Q ${x1.toFixed(1)} ${y1.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`
  }
  d += ` T ${pts[pts.length-1][0].toFixed(1)} ${pts[pts.length-1][1].toFixed(1)}`
  d += ` L ${(startX + width).toFixed(1)} ${baselineY} Z`
  return { peaks, path: d }
}

// ─────────────────────────────────────────────────────────────────────────────
// Pre-compute mountain paths (stable across renders, depend only on constants)
// ─────────────────────────────────────────────────────────────────────────────

const MOUNTAIN_DATA = DYNASTIES.map((_, i) => ({
  far:  buildMountainPath(i, R_COL_W[i], R_COL_X[i], R_HORIZON_Y - 50, 340, 'minju',  'far'),
  mid:  buildMountainPath(i, R_COL_W[i], R_COL_X[i], R_HORIZON_Y - 20, 280, 'minju',  'mid'),
  near: buildMountainPath(i, R_COL_W[i], R_COL_X[i], R_HORIZON_Y,      220, 'minju',  'near'),
  hill: buildMountainPath(i, R_COL_W[i], R_COL_X[i], R_LAND_BOTTOM,    120, 'guanfu', 'hill'),
}))

// ─────────────────────────────────────────────────────────────────────────────
// SVG Defs
// ─────────────────────────────────────────────────────────────────────────────

/** All SVG gradient/filter defs — rendered inside the main <svg>'s <defs>. */
function RiverDefs() {
  return (
    <>
      <linearGradient id="r-paper" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0"    stopColor="var(--paper-0)"/>
        <stop offset="0.55" stopColor="var(--paper-1)"/>
        <stop offset="1"    stopColor="var(--paper-2)"/>
      </linearGradient>
      <linearGradient id="r-mist" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--paper-0)" stopOpacity="0"/>
        <stop offset="1" stopColor="var(--paper-0)" stopOpacity="0.92"/>
      </linearGradient>
      <linearGradient id="r-river" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0"   stopColor="var(--ink-qiaoliang)" stopOpacity="0.06"/>
        <stop offset="0.5" stopColor="var(--ink-qiaoliang)" stopOpacity="0.18"/>
        <stop offset="1"   stopColor="var(--ink-qiaoliang)" stopOpacity="0.08"/>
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
      <linearGradient id="rod-grad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0"    stopColor="var(--silk)" stopOpacity="0.4"/>
        <stop offset="0.25" stopColor="var(--silk)"/>
        <stop offset="0.5"  stopColor="var(--brocade-edge)" stopOpacity="0.85"/>
        <stop offset="0.75" stopColor="var(--silk)"/>
        <stop offset="1"    stopColor="var(--silk)" stopOpacity="0.4"/>
      </linearGradient>
      <linearGradient id="rod-cap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0"   stopColor="var(--brocade)"/>
        <stop offset="0.5" stopColor="var(--silk)"/>
        <stop offset="1"   stopColor="var(--brocade)"/>
      </linearGradient>
      <radialGradient id="r-stage-bg" cx="0.5" cy="0.45" r="0.6">
        <stop offset="0"  stopColor="var(--stage-fg)"/>
        <stop offset="1"  stopColor="var(--stage-bg)"/>
      </radialGradient>
      <filter id="r-wash" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="4"/>
        <feDisplacementMap in="SourceGraphic" scale="6"/>
      </filter>
      <filter id="r-blur"><feGaussianBlur stdDeviation="1.2"/></filter>
      <filter id="r-mist-blur"><feGaussianBlur stdDeviation="26"/></filter>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Background mist
// ─────────────────────────────────────────────────────────────────────────────

function MistLayer({ width, t }: { width: number; t: number }) {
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
          filter="url(#r-mist-blur)"
        />
      ))}
    </g>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Dynasty mountains (民居)
// ─────────────────────────────────────────────────────────────────────────────

function DynastyMountains({ idx, x, width, revealT }: {
  idx: number; x: number; width: number; revealT: number
}) {
  const { far, mid, near } = MOUNTAIN_DATA[idx]
  const clipId = `mtn-reveal-${idx}`
  const revealW = width * revealT

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={0} width={revealW} height={R_SCROLL_H}/>
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <path d={far.path}  fill="url(#r-mtn-far)"  opacity="0.85"/>
        <path d={mid.path}  fill="url(#r-mtn-mid)"  opacity="0.75"/>
        <path d={near.path} fill="url(#r-mtn-near)" opacity="0.95"/>
        {near.peaks.map((p, i) => (
          <line key={i}
            x1={p.x} y1={R_HORIZON_Y - p.h + 12}
            x2={p.x + (i%2 ? 6 : -6)} y2={R_HORIZON_Y - 12}
            stroke="var(--ink-900)" strokeWidth="0.8" opacity="0.3"
            strokeLinecap="round"
          />
        ))}
      </g>
    </g>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Foothills (官府)
// ─────────────────────────────────────────────────────────────────────────────

function DynastyFoothills({ idx, x, width, revealT }: {
  idx: number; x: number; width: number; revealT: number
}) {
  const { hill } = MOUNTAIN_DATA[idx]
  const clipId = `hill-reveal-${idx}`

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={R_HORIZON_Y + R_RIVER_H/2} width={width * revealT} height={R_SCROLL_H}/>
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`} opacity="0.9">
        <path d={hill.path} fill="var(--ink-guanfu)" opacity="0.55"/>
        {hill.peaks.map((p, i) => (
          <g key={i} transform={`translate(${p.x}, ${R_LAND_BOTTOM - p.h})`} opacity={0.75}>
            <polygon points="-10,0 10,0 7,-8 -7,-8" fill="var(--ink-guanfu)"/>
            <rect x={-6} y={0} width={12} height={8} fill="var(--ink-guanfu)" opacity="0.7"/>
          </g>
        ))}
      </g>
    </g>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Cinnabar pavilions (皇宫)
// ─────────────────────────────────────────────────────────────────────────────

interface PavilionItem { cx: number; cy: number; scale: number; phase: number }
const PAVILION_DATA: PavilionItem[][] = DYNASTIES.map((_, idx) => {
  const count = DISTRIBUTION.huanggong[idx]
  if (count === 0) return []
  const rand = prngLocal(`huang-${idx}`)
  return Array.from({ length: count }, () => {
    const fx = 0.15 + rand() * 0.7
    const altitude = 180 + rand() * 140
    return {
      cx: R_COL_X[idx] + fx * R_COL_W[idx],
      cy: R_HORIZON_Y - altitude,
      scale: 0.8 + rand() * 0.5,
      phase: rand() * Math.PI * 2,
    }
  })
})

function DynastyPavilions({ idx, revealT, t }: {
  idx: number; revealT: number; t: number
}) {
  const items = PAVILION_DATA[idx]
  if (items.length === 0 || revealT <= 0) return null
  return (
    <g>
      {items.map((p, i) => {
        const app = clamp((revealT - 0.4 - (i*0.06)) / 0.4, 0, 1)
        const bob = Math.sin(t * 0.8 + p.phase) * 1.5
        return (
          <g key={i}
            transform={`translate(${p.cx}, ${p.cy + bob}) scale(${p.scale * app})`}
            opacity={app}
          >
            <circle cx="0" cy="0" r="18" fill="var(--cinnabar)" opacity="0.15" filter="url(#r-blur)"/>
            <polygon points="-14,4 14,4 9,-4 -9,-4" fill="var(--cinnabar)"/>
            <rect x={-10} y={4} width={20} height={10} fill="var(--cinnabar)"/>
            <polygon points="-16,4 -20,8 -14,8" fill="var(--cinnabar)"/>
            <polygon points="16,4 20,8 14,8" fill="var(--cinnabar)"/>
            <rect x={-2} y={-10} width={4} height={6} fill="var(--cinnabar)"/>
            <line x1="0" y1="-12" x2="0" y2="-16" stroke="var(--cinnabar)" strokeWidth="1"/>
            <line x1={0} y1={14} x2={0} y2={28} stroke="var(--cinnabar)" strokeWidth="0.8" opacity="0.5"/>
          </g>
        )
      })}
    </g>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Bridges (桥梁)
// ─────────────────────────────────────────────────────────────────────────────

interface BridgeItem { cx: number; size: number; phase: number }
const BRIDGE_DATA: BridgeItem[][] = DYNASTIES.map((_, idx) => {
  const count = DISTRIBUTION.qiaoliang[idx]
  if (count === 0) return []
  const rand = prngLocal(`qiao-${idx}`)
  return Array.from({ length: count }, () => {
    const fx = 0.08 + rand() * 0.84
    return {
      cx: R_COL_X[idx] + fx * R_COL_W[idx],
      size: 0.7 + rand() * 0.9,
      phase: rand(),
    }
  })
})

function DynastyBridges({ idx, revealT }: {
  idx: number; revealT: number
}) {
  const items = BRIDGE_DATA[idx]
  if (items.length === 0 || revealT <= 0) return null
  return (
    <g>
      {items.map((b, i) => {
        const app = clamp((revealT - 0.2 - (i*0.03)) / 0.4, 0, 1)
        const w = 70 * b.size
        const h = 22 * b.size
        return (
          <g key={i}
            transform={`translate(${b.cx}, ${R_HORIZON_Y})`}
            opacity={app * 0.9}
          >
            <path d={`M ${-w/2} 14 Q 0 ${-h} ${w/2} 14`}
              fill="none" stroke="var(--ink-900)" strokeWidth={1.8*b.size} strokeLinecap="round"/>
            <path d={`M ${-w/2-4} 14 Q 0 ${-h+4} ${w/2+4} 14`}
              fill="none" stroke="var(--ink-900)" strokeWidth={0.8*b.size}/>
            <path d={`M ${-w/2} 18 Q 0 ${h+10} ${w/2} 18`}
              fill="none" stroke="var(--ink-qiaoliang)" strokeWidth={0.6*b.size} opacity="0.4"/>
            {[-w/3, 0, w/3].map((px, j) => (
              <line key={j} x1={px} y1={14} x2={px} y2={14 + 14}
                stroke="var(--ink-900)" strokeWidth={0.6*b.size} opacity="0.5"/>
            ))}
          </g>
        )
      })}
    </g>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// River
// ─────────────────────────────────────────────────────────────────────────────

function River({ width, t }: { width: number; t: number }) {
  return (
    <g>
      <rect x={0} y={R_HORIZON_Y - R_RIVER_H/2 + 14}
        width={width} height={R_RIVER_H - 14}
        fill="url(#r-river)"
      />
      <line x1={0} x2={width}
        y1={R_HORIZON_Y + 14} y2={R_HORIZON_Y + 14}
        stroke="var(--ink-qiaoliang)" strokeWidth="0.7" opacity="0.35"
      />
      {Array.from({ length: Math.ceil(width / 90) }).map((_, i) => {
        const x = (i * 90 + t * 22) % width
        const y = R_HORIZON_Y + 32 + (i % 3) * 18
        const len = 46 + (i % 4) * 18
        return (
          <path key={i}
            d={`M ${x} ${y} Q ${x + len/2} ${y - 3} ${x + len} ${y}`}
            fill="none"
            stroke="var(--ink-qiaoliang)"
            strokeWidth="0.7"
            opacity={0.3 + 0.15 * ((i % 5) / 5)}
          />
        )
      })}
      <line x1={0} x2={width}
        y1={R_HORIZON_Y + R_RIVER_H/2 - 6} y2={R_HORIZON_Y + R_RIVER_H/2 - 6}
        stroke="var(--ink-qiaoliang)" strokeWidth="0.5" strokeDasharray="10 14" opacity="0.28"
      />
    </g>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Dynasty cartouche marker
// ─────────────────────────────────────────────────────────────────────────────

function DynastyMarker({ dynasty, idx, x, width, revealT }: {
  dynasty: typeof DYNASTIES[number]
  idx: number; x: number; width: number; revealT: number
}) {
  const cx = x + width / 2
  const total = (['minju','guanfu','huanggong','qiaoliang'] as LaneKey[])
    .reduce((s, k) => s + DISTRIBUTION[k][idx], 0)
  return (
    <g transform={`translate(${cx}, 120)`} opacity={revealT}>
      <line x1="0" x2="0" y1="40" y2="80"
        stroke="var(--gold)" strokeWidth="0.6" opacity="0.6"/>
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
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Opening flap
// ─────────────────────────────────────────────────────────────────────────────

function OpeningFlapR({ revealT }: { revealT: number }) {
  return (
    <g opacity={revealT}>
      <text x={210} y={200} textAnchor="middle"
        fontFamily="var(--font-mono)" fontSize="12"
        letterSpacing="0.38em" fill="var(--ink-500)">
        INSTALLATION · 01
      </text>
      <line x1={140} x2={280} y1={218} y2={218} stroke="var(--gold)" strokeWidth="0.8"/>
      <text fontFamily="var(--font-serif)" fontSize="60" fontWeight="500" fill="var(--ink-900)">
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
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Closing colophon
// ─────────────────────────────────────────────────────────────────────────────

function ColophonR({ x, revealT }: { x: number; revealT: number }) {
  if (revealT <= 0) return null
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
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Scroll rod
// ─────────────────────────────────────────────────────────────────────────────

function ScrollRodR({ x, side }: { x: number; side: 'left' | 'right' }) {
  const rodW = 44
  const capH = 30
  return (
    <g>
      <rect
        x={side === 'left' ? x + 14 : x - 78}
        y={0} width={64} height={R_SCROLL_H}
        fill="var(--silk)" opacity="0.8"
      />
      <rect x={x - rodW/2} y={-capH} width={rodW} height={R_SCROLL_H + capH*2}
        fill="url(#rod-grad)"
      />
      <rect x={x - rodW/2 - 6} y={-capH-8} width={rodW+12} height={capH+8}
        fill="url(#rod-cap)"
      />
      <rect x={x - rodW/2 - 6} y={R_SCROLL_H} width={rodW+12} height={capH+8}
        fill="url(#rod-cap)"
      />
    </g>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Header chrome overlay
// ─────────────────────────────────────────────────────────────────────────────

function HeaderChromeR({ active, activeIdx, panProgress }: {
  active: typeof DYNASTIES[number]
  activeIdx: number
  panProgress: number
}) {
  const total = (['minju','guanfu','huanggong','qiaoliang'] as LaneKey[])
    .reduce((s, k) => s + DISTRIBUTION[k][activeIdx], 0)
  return (
    <div style={{
      position: 'absolute', left: 0, right: 0, top: 0,
      padding: '22px 48px 0',
      display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
      pointerEvents: 'none', zIndex: 5,
      color: 'var(--chrome-ink)',
    }}>
      <div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10,
          letterSpacing: '0.22em', opacity: 0.62, textTransform: 'uppercase' }}>
          Rivers of Time · Drag / Wheel
        </div>
        <div style={{ marginTop: 3, fontFamily: 'var(--font-serif)',
          fontSize: 17, letterSpacing: '0.04em', fontWeight: 600 }}>
          当前朝代
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10,
          letterSpacing: '0.2em', opacity: 0.58 }}>
          CAT. PP-01 · {Math.round(panProgress * 100)}% · 433 SAMPLES
        </div>
        <div style={{ marginTop: 3, fontFamily: 'var(--font-serif)',
          fontSize: 15, opacity: 0.82, fontWeight: 600 }}>
          {active.label} · {active.pinyin} · n = {total}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Legend
// ─────────────────────────────────────────────────────────────────────────────

function LegendR() {
  const items = [
    { k: 'minju',     ch: '民居', en: 'VERNACULAR · MOUNTAINS', c: 'var(--ink-minju)',    glyph: 'mountain' },
    { k: 'guanfu',    ch: '官府', en: 'CIVIC · FOOTHILLS',      c: 'var(--ink-guanfu)',   glyph: 'hill'     },
    { k: 'huanggong', ch: '皇宫', en: 'IMPERIAL · PAVILIONS',   c: 'var(--cinnabar)',     glyph: 'pavilion' },
    { k: 'qiaoliang', ch: '桥梁', en: 'BRIDGES · ARCHES',       c: 'var(--ink-qiaoliang)',glyph: 'arch'     },
  ] as const
  return (
    <div style={{
      position: 'absolute', left: 48, right: 48, bottom: 86,
      display: 'flex', flexWrap: 'wrap', gap: 14, padding: '9px 14px',
      background: 'var(--chrome-bg)', border: '1px solid var(--chrome-border)',
      pointerEvents: 'none', zIndex: 5, color: 'var(--chrome-ink)',
    }}>
      {items.map(it => (
        <div key={it.k} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 15,
              color: it.c, fontWeight: 700, lineHeight: 1 }}>{it.ch}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 8,
              opacity: 0.58, letterSpacing: '0.12em', marginTop: 3 }}>{it.en}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Dynasty ruler (bottom)
// ─────────────────────────────────────────────────────────────────────────────

function DynastyRulerR({
  activeIdx,
  panProgress,
}: {
  activeIdx: number
  panProgress: number
}) {
  return (
    <>
      <div style={{
        position: 'absolute', left: 48, right: 48, bottom: 73,
        height: 3, pointerEvents: 'none', zIndex: 5,
        background: 'rgba(61, 51, 41, 0.12)',
      }}>
        <div style={{
          width: `${clamp(panProgress, 0, 1) * 100}%`,
          height: '100%',
          background: 'linear-gradient(90deg, var(--gold), var(--cinnabar))',
          transition: 'width 160ms linear',
        }}/>
      </div>
      <div style={{
        position: 'absolute', left: 48, right: 48, bottom: 30,
        display: 'flex', height: 34, pointerEvents: 'none', zIndex: 5,
      }}>
        {DYNASTIES.map((d, i) => {
          const act = i === activeIdx
          return (
            <div key={d.key} style={{
              flex: R_COL_W[i],
              borderTop: act ? '2px solid var(--gold)' : '1px solid var(--chrome-border)',
              padding: '6px 4px 0', textAlign: 'center',
              color: act ? 'var(--chrome-ink)' : 'var(--chrome-ink-mute)',
              transition: 'color 300ms, border-color 300ms',
            }}>
              <div style={{ fontFamily: 'var(--font-serif)',
                fontSize: act ? 14 : 11, letterSpacing: '0.08em', lineHeight: 1 }}>
                {d.label}
              </div>
              {act && (
                <div style={{ fontFamily: 'var(--font-mono)',
                  fontSize: 9, marginTop: 3, opacity: 0.7, letterSpacing: '0.18em' }}>
                  {d.pinyin}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// RiverScene — main visual
// ─────────────────────────────────────────────────────────────────────────────

function RiverScene({ panProgress, animT }: { panProgress: number; animT: number }) {
  const t = animT  // subtle animation clock (water, pavilion bob)

  const maxShift = Math.max(0, R_TOTAL_W - R_STAGE_W)
  const shiftX  = -panProgress * maxShift

  const viewportCenter = panProgress * maxShift + R_STAGE_W / 2
  let activeIdx = 0, best = Infinity
  DYNASTIES.forEach((_, i) => {
    const c = R_COL_X[i] + R_COL_W[i] / 2
    const d = Math.abs(c - viewportCenter)
    if (d < best) { best = d; activeIdx = i }
  })

  const colReveal = (i: number) => {
    const c = R_COL_X[i] + R_COL_W[i] / 2
    const dist = Math.abs(c - viewportCenter)
    const half = R_STAGE_W * 0.62
    return clamp(1 - dist / (half + R_COL_W[i] * 0.35), 0, 1)
  }

  const openingT  = clamp(1 - panProgress * 0.5, 0, 1)
  const colophonT = clamp((panProgress - 0.78) / 0.2, 0, 1)

  return (
    <>
      <svg
        className="tp3d-svg"
        width="100%"
        height="100%"
        viewBox={`0 0 ${R_STAGE_W} ${R_SCROLL_H}`}
        preserveAspectRatio="xMidYMid meet"
        style={{
          position: 'absolute', inset: 0,
          display: 'block',
        }}
      >
        <defs>
          <RiverDefs/>
        </defs>
        <rect x={0} y={0} width={R_STAGE_W} height={R_SCROLL_H} fill="url(#r-stage-bg)"/>
        <g transform={`translate(${shiftX} 0)`} style={{ willChange: 'transform' }}>
          <rect x={0} y={0} width={R_TOTAL_W} height={R_SCROLL_H} fill="url(#r-paper)"/>
          <MistLayer width={R_TOTAL_W} t={t}/>

          {DYNASTIES.map((_, i) => (
            <DynastyMountains key={`m-${i}`}
              idx={i} x={R_COL_X[i]} width={R_COL_W[i]}
              revealT={colReveal(i)}/>
          ))}

          <River width={R_TOTAL_W} t={t}/>

          {DYNASTIES.map((_, i) => (
            <DynastyBridges key={`b-${i}`}
              idx={i} revealT={colReveal(i)}/>
          ))}

          {DYNASTIES.map((_, i) => (
            <DynastyFoothills key={`f-${i}`}
              idx={i} x={R_COL_X[i]} width={R_COL_W[i]}
              revealT={colReveal(i)}/>
          ))}

          {DYNASTIES.map((_, i) => (
            <DynastyPavilions key={`p-${i}`}
              idx={i} revealT={colReveal(i)} t={t}/>
          ))}

          {DYNASTIES.map((d, i) => (
            <DynastyMarker key={d.key}
              dynasty={d} idx={i}
              x={R_COL_X[i]} width={R_COL_W[i]}
              revealT={colReveal(i)}/>
          ))}

          <OpeningFlapR revealT={openingT}/>
          <ColophonR x={R_TOTAL_W - R_CLOSE_FLAP_W} revealT={colophonT}/>

          <rect x={0} y={0} width={R_TOTAL_W} height={50} fill="var(--brocade)"/>
          <rect x={0} y={R_SCROLL_H-50} width={R_TOTAL_W} height={50} fill="var(--brocade)"/>
          <line x1={0} x2={R_TOTAL_W} y1={50} y2={50}
            stroke="var(--brocade-edge)" strokeWidth="0.8"/>
          <line x1={0} x2={R_TOTAL_W} y1={R_SCROLL_H-50} y2={R_SCROLL_H-50}
            stroke="var(--brocade-edge)" strokeWidth="0.8"/>

          <ScrollRodR x={20} side="left"/>
          <ScrollRodR x={R_TOTAL_W - 20} side="right"/>
        </g>
      </svg>

      <HeaderChromeR active={DYNASTIES[activeIdx]} activeIdx={activeIdx} panProgress={panProgress}/>
      <LegendR/>
      <DynastyRulerR activeIdx={activeIdx} panProgress={panProgress}/>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Scoped CSS variable injection (mirrors the palette from temporal-panorama-scroll.html)
// Kept under .tp3d so the long-scroll palette does not leak into the whole site.
// ─────────────────────────────────────────────────────────────────────────────

const CSS_VARS = `
  .tp3d {
    --paper-0: oklch(0.972 0.018 84);
    --paper-1: oklch(0.948 0.025 80);
    --paper-2: oklch(0.918 0.032 74);
    --paper-grain: oklch(0.82 0.03 72 / 0.18);
    --silk: oklch(0.88 0.04 68);
    --silk-edge: oklch(0.58 0.07 55);
    --brocade: oklch(0.79 0.052 63);
    --brocade-edge: oklch(0.51 0.055 54);
    --ink-900: oklch(0.23 0.018 58);
    --ink-700: oklch(0.37 0.018 56);
    --ink-500: oklch(0.54 0.018 54);
    --gold: oklch(0.64 0.085 72);
    --cinnabar: oklch(0.49 0.145 31);
    --rule: oklch(0.45 0.02 60 / 0.5);
    --ink-minju: oklch(0.49 0.045 62);
    --ink-guanfu: oklch(0.48 0.044 148);
    --ink-huanggong: oklch(0.50 0.135 30);
    --ink-qiaoliang: oklch(0.43 0.062 230);
    --ink-huang: var(--ink-huanggong);
    --ink-qiao: var(--ink-qiaoliang);
    --stage-bg: oklch(0.91 0.026 78);
    --stage-fg: oklch(0.98 0.014 84);
    --chrome-ink: oklch(0.27 0.018 56);
    --chrome-ink-mute: oklch(0.55 0.018 54);
    --chrome-bg: oklch(0.95 0.022 82 / 0.74);
    --chrome-border: oklch(0.42 0.018 56 / 0.18);
    --font-serif: "Noto Serif SC", "Songti SC", serif;
    --font-sans: "Noto Sans SC", system-ui, sans-serif;
    --font-mono: "Playfair Display", "Noto Serif SC", serif;
  }
`

function useInjectCSSVars() {
  useEffect(() => {
    const id = 'tp3d-css-vars'
    if (document.getElementById(id)) return
    const style = document.createElement('style')
    style.id = id
    style.textContent = CSS_VARS
    document.head.appendChild(style)
    return () => {
      const el = document.getElementById(id)
      if (el) el.remove()
    }
  }, [])
}

// ─────────────────────────────────────────────────────────────────────────────
// Main exported component — scroll / drag driven
// ─────────────────────────────────────────────────────────────────────────────

export default function TemporalPanorama3D({ data }: { data: any }) {
  void data

  useInjectCSSVars()

  // ── Pan progress (0→1) — controlled by wheel / drag ────────────────────
  const [panProgress, setPanProgress] = useState(0)
  const [dragging, setDragging]       = useState(false)
  const lastXRef = useRef(0)
  const introRafRef = useRef<number | null>(null)
  const userInteractedRef = useRef(false)

  // ── Subtle animation clock (water ripple, pavilion bob) ────────────────
  const [animT, setAnimT] = useState(0)
  const rafRef = useRef<number | null>(null)
  const t0Ref  = useRef<number | null>(null)

  useEffect(() => {
    const step = (ts: number) => {
      if (t0Ref.current == null) t0Ref.current = ts
      setAnimT((ts - t0Ref.current) / 1000)
      rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)
    return () => { if (rafRef.current != null) cancelAnimationFrame(rafRef.current) }
  }, [])

  const wrapRef = useRef<HTMLDivElement>(null)

  // A short opening drift makes the scroll physically reveal itself without
  // turning the installation into an autoplay carousel.
  useEffect(() => {
    let startTs: number | null = null
    const delayMs = 420
    const durationMs = 2200
    const targetProgress = 0.055

    const step = (ts: number) => {
      if (userInteractedRef.current) return
      if (startTs == null) startTs = ts

      const elapsed = ts - startTs
      if (elapsed < delayMs) {
        introRafRef.current = requestAnimationFrame(step)
        return
      }

      const t = clamp((elapsed - delayMs) / durationMs, 0, 1)
      setPanProgress(targetProgress * Easing.easeInOutSine(t))

      if (t < 1) {
        introRafRef.current = requestAnimationFrame(step)
      }
    }

    introRafRef.current = requestAnimationFrame(step)
    return () => {
      if (introRafRef.current != null) cancelAnimationFrame(introRafRef.current)
    }
  }, [])

  // ── Wheel → pan ───────────────────────────────────────────────────────
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      userInteractedRef.current = true
      if (introRafRef.current != null) cancelAnimationFrame(introRafRef.current)
      const dominantDelta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      const logicalDelta = dominantDelta * (R_STAGE_W / Math.max(1, el.clientWidth))
      const maxShift = Math.max(1, R_TOTAL_W - R_STAGE_W)
      setPanProgress(p => clamp(p + logicalDelta / maxShift, 0, 1))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // ── Pointer drag → pan ────────────────────────────────────────────────
  const onPointerDown = useCallback((e: React.PointerEvent) => {
    userInteractedRef.current = true
    if (introRafRef.current != null) cancelAnimationFrame(introRafRef.current)
    setDragging(true)
    lastXRef.current = e.clientX
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }, [])

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return
    const dx = e.clientX - lastXRef.current
    lastXRef.current = e.clientX
    const el = wrapRef.current
    const logicalDx = dx * (R_STAGE_W / Math.max(1, el?.clientWidth ?? R_STAGE_W))
    const maxShift = Math.max(1, R_TOTAL_W - R_STAGE_W)
    setPanProgress(p => clamp(p - logicalDx / maxShift, 0, 1))
  }, [dragging])

  const onPointerUp = useCallback(() => setDragging(false), [])

  return (
    <div className="tp3d">
      <div
        className="tp3d-wrap"
        ref={wrapRef}
        style={{ cursor: dragging ? 'grabbing' : 'grab' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <RiverScene panProgress={panProgress} animT={animT} />
      </div>
    </div>
  )
}
