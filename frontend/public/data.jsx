// Dynasty and sample data — synthesized from the panorama extraction.
// 433 total samples distributed across 4 building types and dynasties.

const DYNASTIES = [
  { key: 'han',   label: '汉',   sub: 'Han',          start: -202, end: 220,  pinyin: 'HAN'       },
  { key: 'wei',   label: '魏晋', sub: 'Wei · Jin',    start: 220,  end: 420,  pinyin: 'WEI·JIN'   },
  { key: 'nbc',   label: '南北朝', sub: 'Nán–Běi',   start: 420,  end: 581,  pinyin: 'NÁN·BĚI'    },
  { key: 'sui',   label: '隋',   sub: 'Suí',          start: 581,  end: 618,  pinyin: 'SUÍ'       },
  { key: 'tang',  label: '唐',   sub: 'Táng',         start: 618,  end: 907,  pinyin: 'TÁNG'      },
  { key: 'wudai', label: '五代', sub: 'Wǔ Dài',       start: 907,  end: 960,  pinyin: 'WǓ DÀI'    },
  { key: 'song',  label: '宋',   sub: 'Sòng',         start: 960,  end: 1279, pinyin: 'SÒNG'      },
  { key: 'liao',  label: '辽金', sub: 'Liáo · Jīn',  start: 916,  end: 1234, pinyin: 'LIÁO·JĪN'  },
  { key: 'yuan',  label: '元',   sub: 'Yuán',         start: 1271, end: 1368, pinyin: 'YUÁN'      },
  { key: 'ming',  label: '明',   sub: 'Míng',         start: 1368, end: 1644, pinyin: 'MÍNG'      },
  { key: 'qing',  label: '清',   sub: 'Qīng',         start: 1644, end: 1911, pinyin: 'QĪNG'      },
];

// Four building types — lanes.
const LANES = [
  {
    key: 'minju',   label: '民居', sub: 'Vernacular',   count: 274,
    color: 'var(--ink-minju)',    accent: 'var(--ink-minju-a)',
    glyph: 'dot',   // simple ink dot
    desc: '百姓所居 · 土木砖瓦',
  },
  {
    key: 'guanfu',  label: '官府', sub: 'Civic',        count: 51,
    color: 'var(--ink-guanfu)',   accent: 'var(--ink-guanfu-a)',
    glyph: 'diamond',
    desc: '衙署坛庙 · 方正有度',
  },
  {
    key: 'huanggong', label: '皇宫', sub: 'Imperial',   count: 20,
    color: 'var(--ink-huang)',    accent: 'var(--ink-huang-a)',
    glyph: 'seal',   // square seal mark
    desc: '天子所御 · 九重宫阙',
  },
  {
    key: 'qiaoliang', label: '桥梁', sub: 'Bridges',    count: 88,
    color: 'var(--ink-qiao)',     accent: 'var(--ink-qiao-a)',
    glyph: 'cross',
    desc: '跨水通途 · 石木虹桥',
  },
];

// Distribution matrix — how many samples per (dynasty, lane).
// Totals must match lane totals (274, 51, 20, 88). Hand-tuned to feel historical.
const DISTRIBUTION = {
  //           汉  魏晋 南北 隋  唐  五代 宋  辽金 元  明  清
  minju:     [  2,  3,  4,  2, 14,  6, 22, 14, 18, 78,111 ],  // 274
  guanfu:    [  1,  1,  2,  1,  4,  2,  6,  3,  5, 11, 15 ],  // 51
  huanggong: [  1,  0,  1,  1,  2,  0,  2,  1,  2,  5,  5 ],  // 20
  qiaoliang: [  1,  2,  3,  1,  6,  3, 13,  4,  8, 23, 24 ],  // 88
};

// Dynasty vignette — what to illustrate as a small inline scene for each era.
// Each has a simple SVG glyph drawn inline (silhouette-style).
const DYNASTY_VIGNETTES = {
  han:   { title: '汉阙 · 石室',    motif: 'que'    },
  wei:   { title: '石窟 · 寺塔',   motif: 'pagoda' },
  nbc:   { title: '窟龛 · 木构',   motif: 'cliff'  },
  sui:   { title: '长桥 · 驰道',   motif: 'bridge' },
  tang:  { title: '楼观 · 雁塔',   motif: 'tang'   },
  wudai: { title: '佛光 · 殿宇',   motif: 'hall'   },
  song:  { title: '营造 · 斗拱',   motif: 'dougong'},
  liao:  { title: '独乐 · 佛宫',   motif: 'liao'   },
  yuan:  { title: '庙宇 · 城楼',   motif: 'gate'   },
  ming:  { title: '皇城 · 长城',   motif: 'ming'   },
  qing:  { title: '苑囿 · 行宫',   motif: 'qing'   },
};

// A deterministic pseudo-random generator so point positions are stable.
function prng(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
}

// Build the full point set.
// Each point = { id, dynastyIdx, laneIdx, xFrac (within dynasty 0..1), yFrac (within lane 0..1) }
function buildPoints() {
  const out = [];
  LANES.forEach((lane, laneIdx) => {
    const row = DISTRIBUTION[lane.key];
    row.forEach((n, dIdx) => {
      const rand = prng(`${lane.key}-${dIdx}`);
      for (let i = 0; i < n; i++) {
        // Distribute xFrac across the dynasty panel; cluster slightly.
        const xFrac = 0.06 + rand() * 0.88;
        const yFrac = 0.22 + rand() * 0.56;
        const radius = 1.6 + rand() * 1.4;
        out.push({
          id: `${lane.key}-${dIdx}-${i}`,
          dynastyIdx: dIdx,
          laneIdx,
          xFrac,
          yFrac,
          radius,
          phase: rand(),   // breathing offset
        });
      }
    });
  });
  return out;
}

const POINTS = buildPoints();

// Expose
Object.assign(window, { DYNASTIES, LANES, DISTRIBUTION, DYNASTY_VIGNETTES, POINTS });
