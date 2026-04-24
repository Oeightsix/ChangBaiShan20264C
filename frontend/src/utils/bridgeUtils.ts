export type BridgeStructureFamily = '梁' | '拱' | '浮' | '索'

export const BRIDGE_STRUCTURE_ORDER: BridgeStructureFamily[] = ['梁', '拱', '浮', '索']

export const BRIDGE_STRUCTURE_COLORS: Record<BridgeStructureFamily, string> = {
  梁: 'var(--viz-5)',
  拱: 'var(--viz-1)',
  浮: 'var(--viz-2)',
  索: 'var(--viz-3)',
}

const DYNASTY_YEAR: Array<[string, number]> = [
  ['东汉', 120],
  ['汉', 80],
  ['南北朝', 500],
  ['南朝', 500],
  ['隋', 605],
  ['唐', 760],
  ['北宋', 1050],
  ['南宋', 1180],
  ['宋', 1100],
  ['金', 1200],
  ['元', 1320],
  ['明', 1560],
  ['清', 1770],
]

export function normalizeBridgeName(value: string) {
  return value
    .replace(/[（）()]/g, '')
    .replace(/[·•]/g, '')
    .replace(/\s+/g, '')
    .trim()
}

export function estimateBridgeYearFromDynasty(dynasty: string) {
  const matched = DYNASTY_YEAR.find(([label]) => dynasty.includes(label))
  return matched ? matched[1] : 1500
}

export function parseBridgeBuiltYear(value?: string | null, dynasty = '') {
  const matches =
    value
      ?.match(/-?\d{3,4}/g)
      ?.map((item) => Number(item))
      .filter((item) => Number.isFinite(item)) ?? []

  if (matches.length > 0) {
    return matches[0]
  }

  return estimateBridgeYearFromDynasty(dynasty)
}

export function normalizeBridgeStructure(
  value?: string | null,
  feature = '',
  name = '',
): BridgeStructureFamily {
  const raw = `${value ?? ''} ${feature} ${name}`

  if (raw.includes('索')) return '索'
  if (raw.includes('浮') || raw.includes('混合')) return '浮'
  if (raw.includes('拱')) return '拱'
  if (raw.includes('梁') || raw.includes('桁架') || raw.includes('其他')) return '梁'

  if (name.includes('浮桥')) return '浮'
  if (name.includes('索桥')) return '索'
  if (name.includes('廊桥') || name.includes('风雨桥')) return '梁'

  return '梁'
}

export function formatBridgeFamilyLabel(family: BridgeStructureFamily) {
  return `${family}桥`
}
