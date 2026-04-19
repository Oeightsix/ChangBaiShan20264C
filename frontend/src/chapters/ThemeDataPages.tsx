import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ChartCard,
  DataTable,
  HorizontalBarRankChart,
  LollipopChart,
  ScatterPlotChart,
  ViolinLiteChart,
} from '../components/visualizations/DenseCharts'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import { useChapterStepContext } from '../contexts/ChapterStepContext'
import type {
  BuildingPointProperties,
  GeoJsonFeatureCollection,
} from '../types/data'
import { loadBuildingsGeoJson } from '../utils/dataLoader'

const MATERIAL_COLORS: Record<string, string> = {
  鏈ㄦ瀯: '#8B6914',
  鐮栨湪鏋? '#9C7A4F',
  鐭虫瀯: '#7A5C8A',
  鍦熺爾鏋? '#B8472A',
}

const CURRENT_YEAR = new Date().getFullYear()

interface StatItem {
  label: string
  value: string
  note?: string
}

interface NarrativeSection {
  id: string
  label: string
  sublabel: string
  kicker: string
  title: string
  summary?: string
  content: React.ReactNode
}

function formatPercent(value: number, total: number) {
  if (!total) return '0%'
  return `${Math.round((value / total) * 100)}%`
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
}

function formatAverage(value: number) {
  return Number.isFinite(value) ? value.toFixed(1) : '鈥?
}

function averageBy<T>(items: T[], getter: (item: T) => number | undefined) {
  const values = items
    .map(getter)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))

  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function countBy<T>(items: T[], getKey: (item: T) => string | undefined) {
  const counts = new Map<string, number>()
  items.forEach((item) => {
    const key = (getKey(item) ?? '鏈爣娉?).trim() || '鏈爣娉?
    counts.set(key, (counts.get(key) ?? 0) + 1)
  })

  return Array.from(counts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
}

function filterBuildingsByType(
  collection: GeoJsonFeatureCollection<BuildingPointProperties>,
  buildingType: string,
) {
  return collection.features
    .map((feature) => feature.properties)
    .filter((item) => item.bld_type === buildingType)
}

function buildScatterPoints(items: BuildingPointProperties[]) {
  const step = items.length > 220 ? Math.ceil(items.length / 220) : 1

  return items
    .filter(
      (item, index) =>
        index % step === 0 &&
        typeof item.precipitation === 'number' &&
        typeof item.elevation === 'number',
    )
    .map((item) => ({
      x: item.precipitation as number,
      y: item.elevation as number,
      r: Math.max(3.5, Math.min(7, 3 + (Number(item.build_century) || 0) / 6)),
      fill: MATERIAL_COLORS[item.material ?? ''] ?? '#9C7A4F',
      opacity: 0.58,
      label: `${item.name}锝?{item.province ?? '鏈煡鍦板尯'}锝?{item.material ?? '鏉愭枡鏈爣娉?}`,
    }))
}

function approximateAge(item: BuildingPointProperties) {
  const year = typeof item.year_start === 'number' ? item.year_start : item.year_end
  if (typeof year !== 'number' || !Number.isFinite(year)) return null
  return CURRENT_YEAR - year
}

function buildAgeSeriesByMaterial(items: BuildingPointProperties[], limit = 4) {
  return countBy(items, (item) => item.material)
    .slice(0, limit)
    .map((entry) => ({
      label: entry.label,
      values: items
        .filter((item) => (item.material || '鏈爣娉?) === entry.label)
        .map(approximateAge)
        .filter((value): value is number => typeof value === 'number' && value > 0),
      color: MATERIAL_COLORS[entry.label] ?? '#9C7A4F',
    }))
    .filter((entry) => entry.values.length > 0)
}

function buildRepresentativeRows(items: BuildingPointProperties[], limit = 8) {
  return [...items]
    .sort((a, b) => (a.year_start ?? Number.POSITIVE_INFINITY) - (b.year_start ?? Number.POSITIVE_INFINITY))
    .slice(0, limit)
}

function LoadingState() {
  return (
    <div className="theme-story-loading">
      <span>Loading Data</span>
      <strong>姝ｅ湪杞藉叆鏈〉鐨勫浘琛ㄤ笌鏍锋湰淇℃伅</strong>
    </div>
  )
}

function NarrativeChapterFrame({
  chapterId,
  intro,
  stats,
  sections,
}: {
  chapterId: string
  intro: string
  stats: StatItem[]
  sections: NarrativeSection[]
}) {
  const chapterMeta = useMemo(
    () => CHAPTER_DEFINITIONS.find((item) => item.id === chapterId) ?? null,
    [chapterId],
  )
  const { registerSteps, setActiveStep } = useChapterStepContext()
  const headerRef = useRef<HTMLElement | null>(null)
  const sectionRefs = useRef<(HTMLElement | null)[]>([])

  const steps = useMemo(
    () => [
      {
        id: `${chapterId}-intro`,
        label: '姒傝',
        sublabel: '',
        icon: '00',
      },
      ...sections.map((section, index) => ({
        id: `${chapterId}-${section.id}`,
        label: section.label,
        sublabel: section.sublabel,
        icon: `0${index + 1}`.slice(-2),
      })),
    ],
    [chapterId, sections],
  )

  useEffect(() => {
    registerSteps(steps, (index) => {
      if (index === 0) {
        headerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }

      sectionRefs.current[index - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [registerSteps, steps])

  useEffect(() => {
    const nodes = [headerRef.current, ...sectionRefs.current].filter(
      (node): node is HTMLElement => Boolean(node),
    )
    if (nodes.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const activeEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]

        if (!activeEntry) return

        const index = Number((activeEntry.target as HTMLElement).dataset.stepIndex ?? 0)
        setActiveStep(index)
      },
      {
        threshold: [0.2, 0.42, 0.66],
        rootMargin: '-22% 0px -32% 0px',
      },
    )

    nodes.forEach((node, index) => {
      node.dataset.stepIndex = String(index)
      observer.observe(node)
    })

    return () => {
      observer.disconnect()
    }
  }, [sections.length, setActiveStep])

  if (!chapterMeta) return null

  return (
    <div className="theme-story-page">
      <section ref={headerRef} className="theme-story-hero">
        <div className="theme-story-copy">
          <span className="theme-story-kicker">Current Topic</span>
          <h2>{chapterMeta.title}</h2>
        </div>

        <div className="theme-story-stats">
          {stats.map((item) => (
            <article key={item.label} className="theme-story-stat">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              {item.note ? <small>{item.note}</small> : null}
            </article>
          ))}
        </div>
      </section>

      {sections.map((section, index) => (
        <section
          key={section.id}
          ref={(node) => {
            sectionRefs.current[index] = node
          }}
          className="theme-story-section"
        >
          <div className="theme-story-section__head">
            <span>{section.kicker}</span>
            <h3>{section.title}</h3>
            {section.summary ? <p>{section.summary}</p> : null}
          </div>
          {section.content}
        </section>
      ))}
    </div>
  )
}

function useBuildings() {
  const [buildings, setBuildings] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)

  useEffect(() => {
    let isMounted = true

    loadBuildingsGeoJson()
      .then((data) => {
        if (!isMounted) return
        setBuildings(data)
      })
      .catch(() => {
        if (!isMounted) return
        setBuildings(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  return buildings
}

interface CategoryPageConfig {
  chapterId: string
  buildingType: '姘戝眳' | '瀹樺簻' | '鐨囧' | '妗ユ'
  intro: string
  roleNote: string
  timeNote: string
  environmentNote: string
  sampleNote: string
}

function CategoryPage({
  chapterId,
  buildingType,
  intro,
  roleNote,
  timeNote,
  environmentNote,
  sampleNote,
}: CategoryPageConfig) {
  const buildings = useBuildings()

  const content = useMemo(() => {
    if (!buildings) return null

    const allItems = buildings.features.map((feature) => feature.properties)
    const items = filterBuildingsByType(buildings, buildingType)
    const total = allItems.length
    const provinceCounts = countBy(items, (item) => item.province)
    const dynastyCounts = countBy(items, (item) => item.dynasty)
    const materialCounts = countBy(items, (item) => item.material)
    const climateCounts = countBy(items, (item) => item.climate_zone)
    const scatterPoints = buildScatterPoints(items)
    const ageSeries = buildAgeSeriesByMaterial(items)
    const representativeRows = buildRepresentativeRows(items)

    const dominantProvince = provinceCounts[0]
    const dominantDynasty = dynastyCounts[0]
    const dominantMaterial = materialCounts[0]
    const avgElevation = averageBy(items, (item) => item.elevation)
    const avgPrecipitation = averageBy(items, (item) => item.precipitation)

    const stats: StatItem[] = [
      {
        label: '鏍锋湰鏁?,
        value: formatNumber(items.length),
        note: `鍗犲叏閮ㄦ牱鏈殑 ${formatPercent(items.length, total)}`,
      },
      {
        label: '涓诲鐪佷唤',
        value: dominantProvince?.label ?? '鈥?,
        note: `${dominantProvince?.value ?? 0} 澶勬牱鏈泦涓簬姝,
      },
      {
        label: '涓诲鏈濅唬',
        value: dominantDynasty?.label ?? '鈥?,
        note: `${dominantDynasty?.value ?? 0} 澶勬牱鏈睘浜庤繖涓€鏃舵`,
      },
      {
        label: '涓诲鏉愭枡',
        value: dominantMaterial?.label ?? '鈥?,
        note: `${dominantMaterial?.value ?? 0} 澶勬牱鏈噰鐢ㄨ繖涓€鏉愭枡浣撶郴`,
      },
    ]

    const sections: NarrativeSection[] = [
      {
        id: 'role',
        label: '瑙掕壊涓庤妯?,
        sublabel: '瀹冨湪鍥涚被寤虹瓚涓殑浣嶇疆',
        kicker: 'Position',
        title: `${buildingType}鍦ㄥ洓绫诲缓绛戜腑澶勪簬鎬庢牱鐨勪綅缃甡,
        summary: roleNote,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Temporal Rank"
              title="鏈濅唬鍒嗗竷"
              description="鍏堢湅杩欎竴绫诲缓绛戝湪鍝簺鍘嗗彶闃舵鏈€闆嗕腑锛屼究浜庡垽鏂畠鐨勪富瑕佸彲瑙侀潰鏉ヨ嚜浣曟椂銆?
              accent="var(--accent-red)"
            >
              <HorizontalBarRankChart items={dynastyCounts.slice(0, 8)} accent="#B8472A" />
            </ChartCard>

            <ChartCard
              eyebrow="Province Rank"
              title="閲嶇偣鐪佷唤"
              description="鐪佸煙楂樺湴鍐冲畾浜嗚繖涓€绫诲缓绛戝湪鍦板浘椤典笌妗堜緥椤典腑鐨勪富鍦烘櫙銆?
              accent="var(--accent-blue)"
            >
              <LollipopChart items={provinceCounts.slice(0, 8)} color="#2D5F8A" height={360} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'time-space',
        label: '鏃堕棿涓庡湴鍩?,
        sublabel: '楂樺嘲鏈濅唬涓庣┖闂撮噸蹇?,
        kicker: 'Pattern',
        title: `${buildingType}鐨勫巻鍙查珮宄颁笌鍦板煙閲嶅績濡備綍褰㈡垚`,
        summary: timeNote,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Material Composition"
              title="涓昏鏉愭枡鏋勬垚"
              description="鏉愭枡鍋忓ソ鑳藉甯姪瑙備紬蹇€熺悊瑙ｈ繖涓€绫诲缓绛戠殑钀ラ€犻€昏緫銆?
              accent="var(--accent-brown)"
            >
              <HorizontalBarRankChart items={materialCounts.slice(0, 6)} accent="#9C7A4F" />
            </ChartCard>

            <ChartCard
              eyebrow="Climate Spread"
              title="涓昏姘斿€欏甫鍒嗗竷"
              description="涓嶅悓绫诲瀷鐨勫缓绛戜細钀藉湪涓嶅悓鐨勬皵鍊欒儗鏅噷锛岃繖鏄悊瑙ｅ湴鍩熷樊寮傜殑閲嶈绾跨储銆?
              accent="var(--accent-green)"
            >
              <HorizontalBarRankChart items={climateCounts.slice(0, 6)} accent="#6B8E6B" />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'environment',
        label: '鐜涓庢潗鏂?,
        sublabel: '鑷劧鏉′欢濡備綍濉戦€犲垎甯?,
        kicker: 'Environment',
        title: `${buildingType}濡備綍钀藉湪涓嶅悓娴锋嫈涓庨檷姘存潯浠朵箣涓璥,
        summary: environmentNote,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Elevation 脳 Precipitation"
              title="娴锋嫈涓庨檷姘翠腑鐨勬牱鏈暎鐐?
              description="姣忎釜鐐规槸涓€澶勬牱鏈紝棰滆壊瀵瑰簲鏉愭枡浣撶郴锛屽府鍔╄浼楁妸鐜鏉′欢鍜岃惀閫犻€夋嫨鑱旂郴璧锋潵銆?
              accent="var(--accent-gold)"
            >
              <ScatterPlotChart
                data={scatterPoints}
                xLabel="骞撮檷姘撮噺 (mm)"
                yLabel="娴锋嫈 (m)"
                height={360}
              />
            </ChartCard>

            <ChartCard
              eyebrow="Age Distribution"
              title="鎸夋潗鏂欒瀵熸牱鏈勾浠ｅ垎甯?
              description="鐢ㄤ笉鍚屾潗鏂欑殑骞翠唬鍒嗗竷锛岃瀵熷摢绉嶄綋绯绘敮鎾戜簡杩欎竴绫诲缓绛戠殑闀挎湡鐣欏瓨銆?
              accent="var(--accent-blue)"
            >
              <ViolinLiteChart series={ageSeries} xLabel="璺濅粖绾﹀灏戝勾" height={360} />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'samples',
        label: '浠ｈ〃鏍锋湰',
        sublabel: '浠庢娊璞＄粺璁″洖鍒板叿浣撳缓绛?,
        kicker: 'Samples',
        title: `${buildingType}鐨勪唬琛ㄦ牱鏈笌瑙傚療绾跨储`,
        summary: sampleNote,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Sample Table"
              title="杈冩棭涓斿叿鏈夎鲸璇嗗害鐨勬牱鏈?
              description="杩欎簺鏍锋湰鍙互缁х画琚皟鐢ㄥ埌鍦板浘椤点€佹渚嬮〉涓庣瓟杈╄鏄庝腑銆?
              accent="var(--accent-red)"
            >
              <DataTable
                columns={[
                  { key: 'name', label: '寤虹瓚' },
                  { key: 'province', label: '鐪佷唤' },
                  { key: 'dynasty', label: '鏈濅唬' },
                  { key: 'material', label: '鏉愭枡' },
                  { key: 'year', label: '璧峰骞翠唬', align: 'right' },
                ]}
                rows={representativeRows.map((item) => ({
                  name: <strong>{item.name}</strong>,
                  province: item.province ?? '鈥?,
                  dynasty: item.dynasty,
                  material: item.material ?? '鈥?,
                  year: typeof item.year_start === 'number' ? Math.round(item.year_start) : '鈥?,
                }))}
              />
            </ChartCard>

            <ChartCard
              eyebrow="Reading Notes"
              title="杩欎竴椤垫渶鍊煎緱甯﹁蛋鐨勫洓涓暟瀛?
              description="鎶婂鏉傞〉闈㈠帇缂╂垚鍥涙潯鏈€閲嶈鐨勮瀵熺粨璁猴紝鏂逛究瑙備紬璁颁綇銆?
              accent="var(--accent-gold)"
            >
              <DataTable
                columns={[
                  { key: 'item', label: '鎸囨爣' },
                  { key: 'value', label: '缁撴灉', align: 'right' },
                  { key: 'note', label: '鍚箟' },
                ]}
                rows={[
                  {
                    item: <strong>鏍锋湰瑙勬ā</strong>,
                    value: items.length,
                    note: `鍗犲叏閮ㄦ牱鏈殑 ${formatPercent(items.length, total)}`,
                  },
                  {
                    item: <strong>涓诲鐪佷唤</strong>,
                    value: dominantProvince?.value ?? '鈥?,
                    note: dominantProvince?.label ?? '鈥?,
                  },
                  {
                    item: <strong>骞冲潎娴锋嫈</strong>,
                    value: formatAverage(avgElevation),
                    note: '鐢ㄦ潵鍒ゆ柇瀹冩洿甯歌浜庨珮鍦般€佸北鍦拌繕鏄钩鍘?,
                  },
                  {
                    item: <strong>骞冲潎闄嶆按</strong>,
                    value: formatAverage(avgPrecipitation),
                    note: '鐢ㄦ潵瑙傚療瀹冧笌婀挎鼎鍖恒€佸共鏃卞尯鐨勫叧绯?,
                  },
                ]}
              />
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [buildingType, buildings, environmentNote, roleNote, sampleNote, timeNote])

  if (!content) return <LoadingState />

  return (
    <NarrativeChapterFrame
      chapterId={chapterId}
      intro={intro}
      stats={content.stats}
      sections={content.sections}
    />
  )
}

export function ThemeResidencePage() {
  return (
    <CategoryPage
      chapterId="chapter2"
      buildingType="姘戝眳"
      intro="姘戝眳涓嶆槸鍙や唬寤虹瓚浣撶郴涓殑鑳屾櫙鏉匡紝鑰屾槸瀹冩渶瀹藉箍鐨勫簳搴с€傚畠璁板綍鐫€鏅€氫汉鐨勫眳浣忕З搴忋€佸湴鏂圭ぞ浼氱殑鑱氳惤缁撴瀯锛屼篃鏈€鐩存帴鍦版妸鏉愭枡銆佹皵鍊欏拰鐢熸椿鏂瑰紡娌夋穩鎴愬彲瑙佺┖闂淬€?
      roleNote="姘戝眳鏄洓绫诲缓绛戜腑浣撻噺鏈€澶х殑绫诲瀷锛屾瀯鎴愬綋鍓嶆牱鏈簱鏈€瀹藉箍鐨勬棩甯哥敓娲诲眰銆傚畠鐨勯珮宄颁富瑕佽惤鍦ㄦ槑娓呬袱浠ｏ紝鍚屾椂鍦ㄥ北瑗裤€佹睙娴欎笌瑗垮崡鍦板尯褰㈡垚鑻ュ共鍏锋湁椴滄槑鍦版柟鎬х殑瀵嗛泦鏍锋湰甯︺€?
      timeNote="浠庢椂闂翠笂鐪嬶紝姘戝眳鏍锋湰鐨勭粷澶у鏁伴泦涓簬鏄庢竻锛涗粠鍦板煙涓婄湅锛屽畠骞朵笉鏄湪鍏ㄥ浗骞冲潎鍒嗗竷锛岃€屾槸鏄庢樉鍙楀湴鏂硅仛钀戒紶缁熷拰鍖哄煙鏂囧寲甯︾壍寮曘€?
      environmentNote="姘戝眳姣斿叾浠栫被鍨嬫洿寮虹儓鍦版毚闇插嚭鍦版柟閫傚簲鎬э細瀹冩棦璺熼殢姘斿€欎笌鏉愭枡锛屼篃璺熼殢瀹楁棌缁勭粐銆佺敓娲绘柟寮忓拰鑱氳惤灏哄害锛屽洜鑰屼細鍦ㄤ笉鍚岀幆澧冨尯褰㈡垚鎴劧涓嶅悓鐨勬牱璨屻€?
      sampleNote="浠ｈ〃鏍锋湰骞朵笉鏄负浜嗙綏鍒楀悕鍗曪紝鑰屾槸涓轰簡璁╄浼楃湅鍒帮細瀹忚缁熻鑳屽悗锛屾瘡涓€澶勬皯灞呴兘鏄湴鏂圭敓娲讳笘鐣岀殑鍏蜂綋娌夋穩銆?
    />
  )
}

export function ThemeGovernmentPage() {
  return (
    <CategoryPage
      chapterId="chapter3"
      buildingType="瀹樺簻"
      intro="瀹樺簻寤虹瓚鎶婃不鐞嗙З搴忓啓杩涗簡绌洪棿銆傚畠浠笉浠呮槸鍔炲叕鍦扮偣锛屾洿鏄鏀跨瓑绾с€佺ぜ鍒惰竟鐣屽拰鍦版柟绉╁簭鐨勫彲瑙佺晫闈紝鍥犳鐗瑰埆閫傚悎浠庢椂闂寸粨鏋勩€佸湴鍩熻妭鐐瑰拰鏉愭枡浣撶郴涓変釜灞傞潰鍚屾椂瑙傜湅銆?
      roleNote="瀹樺簻鏄洓绫诲缓绛戜腑绗簩澶х殑绫诲瀷锛屼綋閲忎粎娆′簬姘戝眳銆傜幇鏈夋牱鏈槑鏄鹃泦涓湪鏄庢竻锛屽苟鍦ㄥ北瑗裤€佹渤鍗椼€佸洓宸濄€佹渤鍖楃瓑鍦板舰鎴愰噸瑕佹不鐞嗚妭鐐瑰甫銆?
      timeNote="瀹樺簻鏍锋湰鐨勯珮宄板苟涓嶅钩鍧囧垎甯冧簬鏁翠釜鍙や唬锛岃€屾槸寮虹儓闆嗕腑鍦ㄥ埗搴︽洿鎴愮啛銆佸缓閫犱笌缁存姢鏇寸郴缁熺殑鏃舵湡銆傝繖绉嶆椂闂村亸绉伙紝鐩存帴褰卞搷浜嗕粖澶╄浼楃湅鍒扮殑鈥滃畼寮忓缓绛戝嵃璞♀€濄€?
      environmentNote="瀹樺簻铏界劧浠ュ埗搴﹂€昏緫涓烘牳蹇冿紝浣嗕粛鐒惰钀藉湪鐜板疄鐨勫湴褰笌姘斿€欐潯浠朵腑銆傚畠浠線寰€鍑虹幇鍦ㄧǔ瀹氳仛灞呭尯涓庝氦閫氳妭鐐归檮杩戯紝鍥犳鐜鍒嗗竷鐩稿鏇存敹鏉熴€?
      sampleNote="褰撴娊璞＄殑娌荤悊缁撴瀯鍥炲埌鍏蜂綋鏍锋湰锛岃浼楁墠鑳界湡姝ｇ悊瑙ｂ€滅З搴忊€濅笉鏄蹇碉紝鑰屾槸琚缓绛戜竴灞傚眰缁勭粐鍑烘潵鐨勭┖闂寸幇瀹炪€?
    />
  )
}

export function ThemePalacePage() {
  return (
    <CategoryPage
      chapterId="chapter4"
      buildingType="鐨囧"
      intro="鐨囧鏍锋湰鍦ㄦ暟閲忎笂鏈€灏戯紝鍗存嫢鏈夋渶寮虹殑闆嗕腑搴︿笌璞″緛鎬с€傚畠浠妸鍥藉绀煎埗銆佹潈鍔涗腑蹇冨拰鎬讳綋宸ョ▼鑳藉姏鍘嬬缉鍦ㄦ瀬灏戞暟绌洪棿涓紝鍥犳涓嶅疁鍙仛鈥滃ぇ鍥惧ソ鐪嬧€濓紝鏇磋璁╄浼楄鍑哄畠鐨勯珮搴﹂泦涓笌楂樺害鍒跺害鍖栥€?
      roleNote="鐨囧鍦ㄦ牱鏈簱涓彧鍗犲緢灏忔瘮渚嬶紝浣嗗寳浜強灏戞暟鍥藉绾т腑蹇冨嚑涔庡瀯鏂簡瀹冪殑鍙闈€傛暟閲忓皯锛屾伆鎭版剰鍛崇潃姣忎竴涓牱鏈兘鎵胯浇鐫€鏇撮珮瀵嗗害鐨勫巻鍙蹭俊鎭€?
      timeNote="浠庢椂闂翠笂鐪嬶紝鐨囧鏍锋湰涓昏闆嗕腑浜庢槑娓咃紝骞跺悜鏇存棭鏃舵湡鐣欎笅灏戦噺鏋佸叿杈ㄨ瘑搴︾殑鑺傜偣銆傝繖绉嶇█缂烘€у喅瀹氫簡瀹冩洿閫傚悎鍋氱簿鍝佹渚嬪瀷涓撻锛岃€屼笉鏄ぇ鏍锋湰骞冲潎鍙欎簨銆?
      environmentNote="铏界劧鐨囧娣卞彈绀煎埗涓庢€讳綋甯冨眬鏀厤锛屼絾瀹冧滑鍚屾牱钀藉湪鍏蜂綋鍦扮悊鐜閲屻€傚寳浜珮闆嗕腑銆佽タ钘忛珮娴锋嫈绛夌壒寰侊紝璁╄繖绫诲缓绛戝叿鏈夐潪甯搁矞鏄庣殑鍦扮悊璞″緛鎬с€?
      sampleNote="鐨囧鏍锋湰灏戣€岄噸锛屾瘡涓€澶勯兘鍙互鎴愪负璺ㄩ〉闈㈠弽澶嶅嚭鐜扮殑鏍稿績妗堜緥锛岀敤鏉ユ壙鎺ョぜ鍒躲€佹潈鍔涖€佹櫙瑙備笌宸ョ▼鑳藉姏銆?
    />
  )
}

export function ThemeBridgePage() {
  return (
    <CategoryPage
      chapterId="chapter5"
      buildingType="妗ユ"
      intro="妗ユ鎶婂彜浠ｅ缓绛戞垚灏辩洿鎺ユ帹杩涘埌宸ョ▼涓庝氦閫氱綉缁滃眰闈€傜浉姣旀皯灞呫€佸畼搴滃拰鐨囧锛屽畠鏇村鏄撴妸缁撴瀯銆侀€夋潗銆佽法瓒婅兘鍔涘拰鍦板煙浜ら€氭潯浠跺帇缂╄繘鍚屼竴寮犲浘閲岋紝鍥犳鐗瑰埆閫傚悎鍋氣€滅‖鏍糕€濆彲瑙嗗寲銆?
      roleNote="妗ユ鏍锋湰鏁伴噺涓嶅姘戝眳鍜屽畼搴滃簽澶э紝鍗村湪鍥涚被寤虹瓚涓渶鑳界洿瑙傚憟鐜板伐绋嬮€昏緫銆傛禉姹熴€佺寤恒€佹渤鍖椼€佹睙瑗跨瓑鍦版瀯鎴愬綋鍓嶆牱鏈殑涓昏鍖哄煙楂樺湴銆?
      timeNote="妗ユ鐨勬椂闂寸粨鏋勭浉瀵规洿闀匡紝闄や簡鏄庢竻楂樺嘲锛屼篃淇濈暀浜嗗畫浠ｅ強鏇存棭鏃舵湡鐨勫叧閿妭鐐广€傝繖璁╁畠鎴愪负瑙傚療闀挎湡宸ョ▼浼犵粺鐨勬瀬浣冲叆鍙ｃ€?
      environmentNote="妗ユ涓庢按绯汇€佸湴褰㈠拰浜ら€氳仈绯绘渶绱у瘑锛屽洜姝ゅ畠鍦ㄩ檷姘存洿楂樸€佹渤缃戞洿瀵嗙殑鍖哄煙鏄庢樉鏇存椿璺冿紝鍚屾椂鐭虫瀯鏉愭枡涔熸洿瀹规槗鍦ㄨ繖浜涘尯鍩熷舰鎴愮ǔ瀹氱暀瀛樸€?
      sampleNote="妗ユ涓撻鏈€閫傚悎鎶婂叿浣撴牱鏈噸鏂版斁鍥炴渤娴併€侀€氶亾涓庡尯鍩熻仈绯讳腑鐪嬶紝杩欐牱瀹冨氨涓嶅彧鏄崟浣撳缓绛戯紝鑰屾槸鏁翠釜浜ら€氭枃鏄庣殑鏀偣銆?
    />
  )
}

