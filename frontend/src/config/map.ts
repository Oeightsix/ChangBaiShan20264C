import mapboxgl from 'mapbox-gl'

// Mapbox access token
export const MAPBOX_TOKEN =
  import.meta.env.VITE_MAPBOX_TOKEN?.trim() ||
  'pk.eyJ1Ijoib2VpZ2h0MDgiLCJhIjoiY21vMDhibzg2MDVpbjJwcTRuaHZzbjJ3cSJ9.nMs4L2eSXgvReV77lViaBw'

export const MAPBOX_STYLE_URL = import.meta.env.VITE_MAPBOX_STYLE_URL?.trim() || ''

// 地图初始视角：中国全景
export const CHINA_CENTER: [number, number] = [104.5, 35.0]
export const CHINA_ZOOM = 3.5

// 五章强调色
export const CHAPTER_COLORS = {
  red:   '#B8472A',  // 朱红 — 第1章
  blue:  '#2D5F8A',  // 藏蓝 — 第2章
  brown: '#9C7A4F',  // 赭石 — 第3章
  green: '#6B8E6B',  // 苍绿 — 第4章
  gold:  '#C9A84C',  // 金色 — 第5章
}

// 建筑类型→颜色映射
export const TYPE_COLORS: Record<string, string> = {
  '皇宫': '#B8472A',
  '官府': '#2D5F8A',
  '民居': '#6B8E6B',
  '桥梁': '#9C7A4F',
}

// 建材→颜色映射
export const MATERIAL_COLORS: Record<string, string> = {
  '木构':   '#8B6914',
  '砖木构': '#9C7A4F',
  '石构':   '#7A5C8A',
  '土构':   '#B8472A',
  '石木构': '#5A7A8A',
  '砖石构': '#6B5A4F',
}

// 朝代顺序 + 颜色
export const DYNASTY_CONFIG: { dynasty: string; color: string }[] = [
  { dynasty: '春秋', color: '#9C7A4F' },
  { dynasty: '战国', color: '#9C7A4F' },
  { dynasty: '秦',   color: '#8B6914' },
  { dynasty: '汉',   color: '#8B6914' },
  { dynasty: '东汉', color: '#8B6914' },
  { dynasty: '南朝', color: '#7A5C8A' },
  { dynasty: '南北朝', color: '#7A5C8A' },
  { dynasty: '隋',   color: '#5A7A8A' },
  { dynasty: '唐',   color: '#B8472A' },
  { dynasty: '五代', color: '#B8472A' },
  { dynasty: '北宋', color: '#6B8E6B' },
  { dynasty: '宋',   color: '#6B8E6B' },
  { dynasty: '南宋', color: '#6B8E6B' },
  { dynasty: '金',   color: '#7A5C8A' },
  { dynasty: '元',   color: '#7A5C8A' },
  { dynasty: '北齐', color: '#5A7A8A' },
  { dynasty: '明',   color: '#C9A84C' },
  { dynasty: '清',   color: '#2D5F8A' },
]

// 古纸地图样式
export const FALLBACK_MAP_STYLE: mapboxgl.StyleSpecification = {
  version: 8,
  name: 'antique-paper-fallback',
  sources: {
    'osm-tiles': {
      type: 'raster',
      tiles: [
        'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
        'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#EDE6D3' },
    },
    {
      id: 'osm-layer',
      type: 'raster',
      source: 'osm-tiles',
      paint: {
        'raster-opacity': 0.38,
        'raster-saturation': -1,
        'raster-contrast': 0.06,
        'raster-brightness-min': 0.28,
        'raster-brightness-max': 0.98,
      },
    },
  ],
}

export const MAP_STYLE: string | mapboxgl.StyleSpecification = MAPBOX_STYLE_URL || FALLBACK_MAP_STYLE

export const MAP_SOURCE_NOTE = MAPBOX_STYLE_URL
  ? '底图：Mapbox Studio 自定义样式'
  : '底图：Mapbox GL + OSM 低噪音古纸底图'
