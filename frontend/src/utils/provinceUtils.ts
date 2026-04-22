export interface ProvinceCartogramTile {
  key: string
  shortLabel: string
  fullLabel: string
  gridX: number
  gridY: number
}

export const PROVINCE_CARTOGRAM_TILES: ProvinceCartogramTile[] = [
  { key: '新疆', shortLabel: '新', fullLabel: '新疆维吾尔自治区', gridX: 0, gridY: 2 },
  { key: '西藏', shortLabel: '藏', fullLabel: '西藏自治区', gridX: 1, gridY: 5 },
  { key: '青海', shortLabel: '青', fullLabel: '青海省', gridX: 2, gridY: 4 },
  { key: '甘肃', shortLabel: '甘', fullLabel: '甘肃省', gridX: 3, gridY: 3 },
  { key: '宁夏', shortLabel: '宁', fullLabel: '宁夏回族自治区', gridX: 4, gridY: 3 },
  { key: '内蒙古', shortLabel: '蒙', fullLabel: '内蒙古自治区', gridX: 5, gridY: 1 },
  { key: '黑龙江', shortLabel: '黑', fullLabel: '黑龙江省', gridX: 10, gridY: 1 },
  { key: '吉林', shortLabel: '吉', fullLabel: '吉林省', gridX: 9, gridY: 2 },
  { key: '辽宁', shortLabel: '辽', fullLabel: '辽宁省', gridX: 8, gridY: 3 },
  { key: '北京', shortLabel: '京', fullLabel: '北京市', gridX: 7, gridY: 3 },
  { key: '天津', shortLabel: '津', fullLabel: '天津市', gridX: 8, gridY: 4 },
  { key: '河北', shortLabel: '冀', fullLabel: '河北省', gridX: 7, gridY: 4 },
  { key: '山西', shortLabel: '晋', fullLabel: '山西省', gridX: 6, gridY: 4 },
  { key: '陕西', shortLabel: '陕', fullLabel: '陕西省', gridX: 5, gridY: 4 },
  { key: '山东', shortLabel: '鲁', fullLabel: '山东省', gridX: 8, gridY: 5 },
  { key: '河南', shortLabel: '豫', fullLabel: '河南省', gridX: 6, gridY: 5 },
  { key: '江苏', shortLabel: '苏', fullLabel: '江苏省', gridX: 8, gridY: 6 },
  { key: '上海', shortLabel: '沪', fullLabel: '上海市', gridX: 9, gridY: 7 },
  { key: '安徽', shortLabel: '皖', fullLabel: '安徽省', gridX: 7, gridY: 6 },
  { key: '湖北', shortLabel: '鄂', fullLabel: '湖北省', gridX: 6, gridY: 6 },
  { key: '浙江', shortLabel: '浙', fullLabel: '浙江省', gridX: 8, gridY: 7 },
  { key: '江西', shortLabel: '赣', fullLabel: '江西省', gridX: 7, gridY: 7 },
  { key: '福建', shortLabel: '闽', fullLabel: '福建省', gridX: 8, gridY: 8 },
  { key: '湖南', shortLabel: '湘', fullLabel: '湖南省', gridX: 6, gridY: 7 },
  { key: '重庆', shortLabel: '渝', fullLabel: '重庆市', gridX: 5, gridY: 6 },
  { key: '四川', shortLabel: '川', fullLabel: '四川省', gridX: 4, gridY: 6 },
  { key: '贵州', shortLabel: '黔', fullLabel: '贵州省', gridX: 5, gridY: 7 },
  { key: '云南', shortLabel: '滇', fullLabel: '云南省', gridX: 4, gridY: 8 },
  { key: '广西', shortLabel: '桂', fullLabel: '广西壮族自治区', gridX: 5, gridY: 8 },
  { key: '广东', shortLabel: '粤', fullLabel: '广东省', gridX: 6, gridY: 8 },
  { key: '海南', shortLabel: '琼', fullLabel: '海南省', gridX: 6, gridY: 10 },
]

const PROVINCE_KEYWORDS = [
  ['内蒙古自治区', '内蒙古'],
  ['新疆维吾尔自治区', '新疆'],
  ['广西壮族自治区', '广西'],
  ['宁夏回族自治区', '宁夏'],
  ['西藏自治区', '西藏'],
  ['黑龙江省', '黑龙江'],
  ['北京市', '北京'],
  ['天津市', '天津'],
  ['上海市', '上海'],
  ['重庆市', '重庆'],
  ['河北省', '河北'],
  ['山西省', '山西'],
  ['辽宁省', '辽宁'],
  ['吉林省', '吉林'],
  ['江苏省', '江苏'],
  ['浙江省', '浙江'],
  ['安徽省', '安徽'],
  ['福建省', '福建'],
  ['江西省', '江西'],
  ['山东省', '山东'],
  ['河南省', '河南'],
  ['湖北省', '湖北'],
  ['湖南省', '湖南'],
  ['广东省', '广东'],
  ['海南省', '海南'],
  ['四川省', '四川'],
  ['贵州省', '贵州'],
  ['云南省', '云南'],
  ['陕西省', '陕西'],
  ['甘肃省', '甘肃'],
  ['青海省', '青海'],
] as const

const TILE_BY_KEY = new Map(PROVINCE_CARTOGRAM_TILES.map((tile) => [tile.key, tile]))

export function normalizeProvinceName(value?: string | null) {
  if (!value) return null

  const normalized = value.replace(/\s+/g, '').trim()
  if (!normalized || normalized === '未详' || normalized === '未知地区') return null

  if (TILE_BY_KEY.has(normalized)) {
    return normalized
  }

  for (const [fullLabel, key] of PROVINCE_KEYWORDS) {
    if (normalized === fullLabel || normalized.includes(fullLabel) || normalized.startsWith(key)) {
      return key
    }
  }

  const simplified = normalized.replace(/(省|市|自治区|特别行政区)$/g, '')
  return TILE_BY_KEY.has(simplified) ? simplified : null
}

export function formatProvinceLabel(province?: string | null, mode: 'short' | 'full' = 'full') {
  const key = normalizeProvinceName(province)
  if (!key) return province ?? '未标注'

  const tile = TILE_BY_KEY.get(key)
  if (!tile) return province ?? key
  return mode === 'short' ? tile.shortLabel : tile.fullLabel
}

export function getProvinceTile(province?: string | null) {
  const key = normalizeProvinceName(province)
  return key ? TILE_BY_KEY.get(key) ?? null : null
}
