import fs from 'node:fs/promises'
import path from 'node:path'

const ROOT = process.cwd()

const DYNASTY_ORDER = [
  '春秋',
  '战国',
  '秦',
  '汉',
  '东汉',
  '北齐',
  '南朝',
  '南北朝',
  '隋',
  '唐',
  '五代',
  '北宋',
  '宋',
  '南宋',
  '金',
  '元',
  '明',
  '清',
]

function cleanValue(value = '') {
  return value.replace(/^\uFEFF/, '').trim()
}

function parseCsv(text) {
  const rows = []
  let current = ''
  let row = []
  let inQuotes = false

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    const next = text[i + 1]

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === ',' && !inQuotes) {
      row.push(cleanValue(current))
      current = ''
      continue
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') {
        i += 1
      }

      if (current.length > 0 || row.length > 0) {
        row.push(cleanValue(current))
        rows.push(row)
      }

      row = []
      current = ''
      continue
    }

    current += char
  }

  if (current.length > 0 || row.length > 0) {
    row.push(cleanValue(current))
    rows.push(row)
  }

  const [header = [], ...dataRows] = rows
  return dataRows
    .filter((dataRow) => dataRow.some((value) => value !== ''))
    .map((dataRow) =>
      Object.fromEntries(header.map((key, index) => [key, cleanValue(dataRow[index] ?? '')])),
    )
}

function splitSlash(value) {
  return cleanValue(value)
    .split(/[\/／]/)
    .map((item) => cleanValue(item))
    .filter(Boolean)
}

function splitList(value) {
  return cleanValue(value)
    .split(/[、；;，]/)
    .map((item) => cleanValue(item))
    .filter(Boolean)
}

function parseNumericValue(value) {
  const matches = [...cleanValue(value).matchAll(/-?\d+(?:\.\d+)?/g)].map((match) => Number(match[0]))
  if (matches.length === 0) return null
  if (matches.length === 1) return matches[0]
  return matches.reduce((sum, item) => sum + item, 0) / matches.length
}

function parseChronologyBounds(value) {
  const matches = [...cleanValue(value).matchAll(/前?\d{2,4}/g)].map((match) => {
    const token = match[0]
    return token.startsWith('前') ? -Number(token.slice(1)) : Number(token)
  })

  if (matches.length === 0) return { start: null, end: null }
  if (matches.length === 1) return { start: matches[0], end: null }
  return { start: matches[0], end: matches[1] }
}

function inferDynasty(value) {
  const text = cleanValue(value)
  const hit = DYNASTY_ORDER.find((dynasty) => text.includes(dynasty))
  return hit ?? text
}

function inferFocusTypes(text) {
  const source = cleanValue(text)
  const focusTypes = new Set()

  if (/(桥|桥梁|拱桥|索桥|石桥)/.test(source)) focusTypes.add('桥梁')
  if (/(官府|官署|府衙|衙署|都城|城墙|内城|王城|营国|官式)/.test(source)) focusTypes.add('官府')
  if (/(皇宫|宫殿|宫城|皇城|皇家|御苑|圆明园|颐和园|大明宫|未央宫|紫禁城|故宫)/.test(source)) focusTypes.add('皇宫')
  if (/(民居|宅|居|院落|古镇|古街|园林|四合院|土楼|窑洞|吊脚楼)/.test(source)) focusTypes.add('民居')

  return Array.from(focusTypes)
}

function inferOriginProvince(value) {
  const text = cleanValue(value)
  const bracketMatches = [...text.matchAll(/[（(]([^）)]+)[）)]/g)]
  const candidates = bracketMatches.map((match) => match[1])
  const provinceToken = candidates.find((item) => /省|市|自治区|特别行政区/.test(item))
  if (provinceToken) return provinceToken

  const provinces = [
    '北京市',
    '天津市',
    '河北',
    '山西',
    '山东',
    '河南',
    '江苏',
    '浙江',
    '安徽',
    '江西',
    '福建',
    '湖南',
    '湖北',
    '广东',
    '广西',
    '四川',
    '重庆',
    '云南',
    '贵州',
    '陕西',
    '甘肃',
    '青海',
    '宁夏',
    '新疆',
    '内蒙古',
    '辽宁',
    '吉林',
    '黑龙江',
    '西藏',
    '上海',
    '海南',
    '香港',
    '澳门',
  ]

  const hit = provinces.find((item) => text.includes(item))
  return hit ?? '未详'
}

function normalizeScienceData(rows) {
  return rows.map((row, index) => ({
    id: index + 1,
    buildingTypes: splitSlash(row['建筑类型']),
    dynasty: cleanValue(row['王朝']),
    structuralElement: cleanValue(row['结构要素']),
    parameterName: cleanValue(row['参数名称']),
    typicalValue: cleanValue(row['典型数值']),
    numericValue: parseNumericValue(row['典型数值']),
    unit: cleanValue(row['单位']),
    modulus: cleanValue(row['适用模数(材分制)']),
    example: cleanValue(row['典型案例']),
    note: cleanValue(row['备注']),
  }))
}

function normalizeTechTags(rows) {
  return rows.map((row, index) => ({
    id: index + 1,
    category: cleanValue(row['标签类别']),
    tag: cleanValue(row['技术标签']),
    description: cleanValue(row['描述']),
    buildingTypes: splitSlash(row['适用建筑类型']),
    dynastyRange: cleanValue(row['王朝范围']),
    climateNote: cleanValue(row['气候适应点']),
  }))
}

function normalizeClimateStrategies(rows) {
  return rows.map((row, index) => ({
    id: index + 1,
    dynasty: cleanValue(row['王朝']),
    climateZone: cleanValue(row['气候分区']),
    buildingTypes: splitSlash(row['建筑类型']),
    primaryMaterial: cleanValue(row['主要材料']),
    secondaryMaterial: cleanValue(row['次要材料']),
    reason: cleanValue(row['适应原因']),
    example: cleanValue(row['典型案例']),
    source: cleanValue(row['数据来源']),
  }))
}

function normalizeGlossary(rows) {
  return rows.map((row, index) => ({
    id: index + 1,
    term: cleanValue(row['术语(中文)']),
    pinyin: cleanValue(row['拼音']),
    english: cleanValue(row['英文']),
    definition: cleanValue(row['定义']),
    usage: cleanValue(row['用途/建筑类型']),
    dynastyRange: cleanValue(row['朝代范围']),
    example: cleanValue(row['示例']),
  }))
}

function normalizeScientists(rows) {
  return rows.map((row, index) => {
    const chronology = parseChronologyBounds(row['生卒年'])
    const focusTypes = inferFocusTypes(
      [
        row['身份官职'],
        row['核心科学成就'],
        row['代表工程'],
        row['代表著作'],
        row['历史地位'],
      ].join(' '),
    )

    return {
      id: Number(row['编号']) || index + 1,
      name: cleanValue(row['姓名']),
      dynasty: inferDynasty(row['朝代']),
      chronologyText: cleanValue(row['生卒年']),
      startYear: chronology.start,
      endYear: chronology.end,
      origin: cleanValue(row['籍贯']),
      originProvince: inferOriginProvince(row['籍贯']),
      role: cleanValue(row['身份官职']),
      roleTags: splitList(row['身份官职']),
      achievement: cleanValue(row['核心科学成就']),
      projects: splitList(row['代表工程']),
      works: splitList(row['代表著作']),
      status: cleanValue(row['历史地位']),
      source: cleanValue(row['资料来源']),
      focusTypes,
    }
  })
}

function normalizeBooks(rows) {
  return rows.map((row, index) => {
    const focusTypes = inferFocusTypes(
      [row['类型划分'], row['核心建筑内容'], row['书名'], row['典籍分类']].join(' '),
    )
    const chronology = parseChronologyBounds(row['朝代&精确成书年份'])

    return {
      id: Number(row['编号']) || index + 1,
      title: cleanValue(row['书名']),
      era: cleanValue(row['朝代&精确成书年份']),
      dynasty: inferDynasty(row['朝代&精确成书年份']),
      yearStart: chronology.start,
      author: cleanValue(row['作者']),
      category: cleanValue(row['典籍分类']),
      typeDivision: cleanValue(row['类型划分']),
      focusTypes,
      coreContent: cleanValue(row['核心建筑内容']),
      status: cleanValue(row['现存状态']),
      versionLineage: cleanValue(row['版本源流']),
      volumeCatalog: cleanValue(row['卷次目录']),
      keywords: splitList(row['检索关键词']),
      officialUrl: cleanValue(row['官方可检索网址']),
      database: cleanValue(row['数据库来源']),
      scholarlyStatus: cleanValue(row['学术地位']),
    }
  })
}

async function ensureDir(filePath) {
  await fs.mkdir(path.dirname(filePath), { recursive: true })
}

async function writeJson(filePath, payload) {
  await ensureDir(filePath)
  await fs.writeFile(filePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
}

async function main() {
  const scienceEngineering = parseCsv(
    await fs.readFile(path.join(ROOT, '数据/12_营造科学/工程参数数据.csv'), 'utf8'),
  )
  const scienceTags = parseCsv(
    await fs.readFile(path.join(ROOT, '数据/12_营造科学/技术标签体系.csv'), 'utf8'),
  )
  const scienceClimate = parseCsv(
    await fs.readFile(path.join(ROOT, '数据/12_营造科学/材料-气候-年代联合数据.csv'), 'utf8'),
  )
  const scienceGlossary = parseCsv(
    await fs.readFile(path.join(ROOT, '数据/12_营造科学/构造术语表.csv'), 'utf8'),
  )
  const scientists = parseCsv(
    await fs.readFile(path.join(ROOT, '数据/中国古代建筑科学家.csv'), 'utf8'),
  )
  const books = parseCsv(
    await fs.readFile(path.join(ROOT, '数据/中国古代建筑专著.csv'), 'utf8'),
  )

  await writeJson(path.join(ROOT, 'frontend/public/data/chapter7/science_knowledge.json'), {
    generatedAt: new Date().toISOString(),
    engineering: normalizeScienceData(scienceEngineering),
    techTags: normalizeTechTags(scienceTags),
    climateStrategies: normalizeClimateStrategies(scienceClimate),
    glossary: normalizeGlossary(scienceGlossary),
  })

  await writeJson(path.join(ROOT, 'frontend/public/data/chapter8/scientists.json'), {
    generatedAt: new Date().toISOString(),
    scientists: normalizeScientists(scientists),
  })

  await writeJson(path.join(ROOT, 'frontend/public/data/chapter9/books.json'), {
    generatedAt: new Date().toISOString(),
    books: normalizeBooks(books),
  })

  console.log('Generated theme knowledge data for chapter7-9.')
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
