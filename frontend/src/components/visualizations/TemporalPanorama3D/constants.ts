// ── 颜色 ────────────────────────────────────────────────────
export const BG_COLOR = 0x0a0908
export const GOLD_HEX = 0xd4a84b
export const GOLD_CSS = '#d4a84b'
export const SLAB_COLOR = 0x1e1a14
export const GROUND_COLOR = 0x141210

export const LANE_COLORS: Record<string, number> = {
  民居: 0xb08050,
  官府: 0x5a9a5a,
  皇宫: 0xc04030,
  桥梁: 0x4080b0,
}

export const LANE_CSS: Record<string, string> = {
  民居: '#c8a060',
  官府: '#6aaa6a',
  皇宫: '#e05540',
  桥梁: '#5090c0',
}

export const LANE_COUNTS_LABEL: Record<string, string> = {
  民居: 'VERNACULAR',
  官府: 'CIVIC',
  皇宫: 'IMPERIAL',
  桥梁: 'BRIDGES',
}

// ── 朝代定义 ─────────────────────────────────────────────────
export interface DynastyDef {
  key: string
  label: string
  pin: string
  start: number
  end: number
}

export const DYNASTIES: DynastyDef[] = [
  { key: 'han',    label: '汉',    pin: 'HAN',       start: -202, end: 420  },
  { key: 'sui',    label: '隋',    pin: 'SUI',       start: 581,  end: 618  },
  { key: 'tang',   label: '唐',    pin: 'TANG',      start: 618,  end: 907  },
  { key: 'wudai',  label: '五代',  pin: 'WU DAI',    start: 907,  end: 960  },
  { key: 'song',   label: '宋',    pin: 'SONG',      start: 960,  end: 1279 },
  { key: 'liao',   label: '辽金',  pin: 'LIAO·JIN',  start: 916,  end: 1234 },
  { key: 'yuan',   label: '元',    pin: 'YUAN',      start: 1271, end: 1368 },
  { key: 'ming',   label: '明',    pin: 'MING',      start: 1368, end: 1644 },
  { key: 'qing',   label: '清',    pin: 'QING',      start: 1644, end: 1911 },
]

// ── 朝代年份映射（用于无精确年份的样本） ─────────────────────
export const DYNASTY_YEAR_HINTS: Record<string, number> = {
  春秋: -770, 战国: -475, 秦: -221,
  西汉: -202, 东汉: 25, 汉: -202,
  魏: 220, 晋: 265, 南朝: 420, 北齐: 550, 南北朝: 420,
  隋: 581, 唐: 618, 五代: 907,
  北宋: 960, 辽: 916, 宋: 960, 南宋: 1127, 金: 1115,
  元: 1271, 明: 1368, 清: 1644,
}

// ── 场景尺寸 ─────────────────────────────────────────────────
export const SECTION_GAP = 10
export const SECTION_DEPTH = 90
export const LANE_Z = [-32, -11, 11, 32] // 民居 官府 皇宫 桥梁
export const LANES = ['民居', '官府', '皇宫', '桥梁'] as const

// 建筑高度范围 [min, max]
export const HEIGHT_RANGE: Record<string, [number, number]> = {
  民居: [2, 7],
  官府: [4, 10],
  皇宫: [8, 18],
  桥梁: [1.5, 4],
}

export const PARTICLE_COUNT = 400
export const CAMERA_HEIGHT = 95
export const CAMERA_FOV = 42
