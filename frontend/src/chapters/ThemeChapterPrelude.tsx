import React, { useEffect, useMemo, useState } from 'react'
import {
  ChartCard,
  DataTable,
  HeatmapChart,
  HorizontalBarRankChart,
  LollipopChart,
  StackedBarChart,
} from '../components/visualizations/DenseCharts'
import { CHAPTER_DEFINITIONS } from '../content/chapters'
import type {
  BuildingPointProperties,
  GeoJsonFeatureCollection,
  TimelineData,
} from '../types/data'
import { loadBuildingsGeoJson, loadSpatialSummary, loadTimelineData } from '../utils/dataLoader'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

interface SpatialSummaryPayload {
  active_hubs_count?: number
  spatial_autocorrelation?: {
    morans_i?: number
    p_value?: number
    conclusion?: string
  }
  gwr_model?: {
    global_r2?: number
    feature_importances?: string[]
  }
  elevation_stats?: {
    mean?: number
    median?: number
  }
  precip_stats?: {
    mean?: number
    median?: number
  }
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
}

function buildTimelineHeatmapData(timeline: TimelineData) {
  const cols = Object.keys(timeline.type_total ?? {})
  const rows = timeline.timeline.map((item) => item.dynasty)
  const values = timeline.timeline.flatMap((item) =>
    cols.map((col) => ({
      row: item.dynasty,
      col,
      value: item.type_breakdown?.[col] ?? 0,
    })),
  )

  return { rows, cols, values }
}

function buildTimelineGroups(timeline: TimelineData, limit = 8) {
  return [...timeline.timeline]
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
    .slice(0, limit)
    .map((item) => ({
      label: item.dynasty,
      values: item.type_breakdown ?? {},
    }))
}

function buildPreludeRows() {
  return [
    {
      scope: <strong>绾冲叆鏈鍙欎簨</strong>,
      content: '姘戝眳銆佸畼搴溿€佺殗瀹€佹ˉ姊?,
      note: '鍏珷缁撴瀯鍥寸粫杩欏洓绫诲彜浠ｅ缓绛戝睍寮€锛屼笉鍐嶅悜鍏朵粬寤虹瓚闂ㄧ被鍙戞暎銆?,
    },
    {
      scope: <strong>鏃堕棿杈圭晫</strong>,
      content: '1911 骞翠互鍓?,
      note: '鎶婅璁虹ǔ瀹氬湪鍙や唬寤虹瓚鎴愬氨鐨勫巻鍙茶寖鍥村唴锛岄伩鍏嶇幇浠ｅ缓绛戞贩鍏ャ€?,
    },
    {
      scope: <strong>搴忕珷鑱岃矗</strong>,
      content: '棰樼晫 + 鏍锋湰 + 鎬昏',
      note: '鍘?Ch1 涓?Ch2 鍦ㄨ繖閲屽悎骞讹紝鐢ㄤ竴绔犲厛寤虹珛瀹屾暣鐨勮瀵熷潗鏍囥€?,
    },
  ]
}

export default function ThemeChapterPrelude() {
  const [buildings, setBuildings] = useState<GeoJsonFeatureCollection<BuildingPointProperties> | null>(null)
  const [timeline, setTimeline] = useState<TimelineData | null>(null)
  const [spatial, setSpatial] = useState<SpatialSummaryPayload | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([
      loadBuildingsGeoJson(),
      loadTimelineData(),
      loadSpatialSummary<SpatialSummaryPayload>(),
    ])
      .then(([buildingsData, timelineData, spatialData]) => {
        if (!isMounted) return
        setBuildings(buildingsData)
        setTimeline(timelineData)
        setSpatial(spatialData)
      })
      .catch(() => {
        if (!isMounted) return
        setBuildings(null)
        setTimeline(null)
        setSpatial(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const content = useMemo(() => {
    if (!buildings || !timeline || !spatial) return null

    const total = buildings.features.length
    const dynastyCount = timeline.timeline.length
    const topProvince = Object.entries(timeline.province_top10 ?? {})
      .sort((a, b) => b[1] - a[1])[0]
    const typeTotals = Object.entries(timeline.type_total ?? {}).map(([label, value]) => ({ label, value }))
    const provinceRank = Object.entries(timeline.province_top10 ?? {})
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)
    const heatmap = buildTimelineHeatmapData(timeline)
    const dynastyGroups = buildTimelineGroups(timeline)
    const stats: ChapterFrameStat[] = [
      {
        label: '鏍锋湰鎬婚噺',
        value: formatNumber(total),
        note: '骞冲彴褰撳墠鐢ㄤ簬鍙欎簨鐨勫彜寤虹瓚鏍锋湰鎬绘暟銆?,
      },
      {
        label: '鏍稿績绫诲瀷',
        value: '4 绫?,
        note: '姘戝眳銆佸畼搴溿€佺殗瀹€佹ˉ姊佹瀯鎴愬叚绔犵粨鏋勭殑鍥涙潯寤虹瓚涓荤嚎銆?,
      },
      {
        label: '鏃堕棿灞傛',
        value: `${dynastyCount} 娈礰,
        note: '浠庡厛绉﹀埌娓呮湯鐨勯暱鏃舵琚帇缂╄繘搴忕珷鎬昏銆?,
      },
      {
        label: '鏍锋湰楂樺湴',
        value: topProvince?.[0] ?? '寰呰ˉ鍏?,
        note: `鐜版湁缁熻涓牱鏈渶瀵嗛泦鐨勭渷浠戒负 ${topProvince?.[0] ?? '寰呰ˉ鍏?}銆俙,
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'scope',
        label: '棰樼晫涓庢牱鏈?,
        sublabel: '鍏堟妸鐮旂┒杈圭晫閽夌ǔ',
        kicker: 'Scope',
        title: '搴忕珷鍏堝洖绛旓細鎴戜滑绌剁珶鍦ㄧ湅鍝竴鎵瑰彜浠ｅ缓绛?,
        summary:
          '鏂扮殑搴忕珷鎶婂師 Ch1 鐨勯鐣屽伐浣滀繚鐣欎笅鏉ワ紝浣嗕笉鍐嶅崟鐙媺鎴愪竴绔狅紝鑰屾槸鐩存帴涓庢暣浣撴€昏鎷兼帴鍦ㄤ竴璧凤紝鍏堜氦浠ｆ牱鏈竟鐣岋紝鍐嶈繘鍏ュ浘璋便€?,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Theme Boundary"
              title="鍏珷缁撴瀯鐨勮竟鐣岃鏄?
              description="鍏堟妸绾冲叆鑼冨洿銆佹椂闂磋竟鐣屽拰搴忕珷鑱岃矗璁叉竻妤氾紝鍚庣画浜旂珷鎵嶆湁绋冲畾鐨勬瘮杈冨潗鏍囥€?
              accent="var(--accent-red)"
            >
              <DataTable
                columns={[
                  { key: 'scope', label: '鑼冨洿' },
                  { key: 'content', label: '鍐呭' },
                  { key: 'note', label: '璇存槑' },
                ]}
                rows={buildPreludeRows()}
              />
            </ChartCard>

            <ChartCard
              eyebrow="Type Totals"
              title="鍥涚被寤虹瓚鐨勬牱鏈綋閲?
              description="搴忕珷鍦ㄥ紑澶寸洿鎺ュ睍绀哄洓绫诲缓绛戠殑鍩烘湰浣撻噺宸紓锛屽府鍔╄鑰呯悊瑙ｅ悗缁珷鑺備负浠€涔堥噰鐢ㄤ笉鍚岀殑鍙欎簨瀵嗗害銆?
              accent="var(--accent-gold)"
            >
              <HorizontalBarRankChart items={typeTotals} accent="#B8472A" />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'overview',
        label: '鍥涚被鎬昏',
        sublabel: '鎶婃椂闂翠笌绫诲瀷鏀捐繘鍚屼竴寮犲浘',
        kicker: 'Overview',
        title: '鍘?Ch2 鐨勬€昏鑳藉姏琚姌鍙犺繘搴忕珷涓ぎ',
        summary:
          '杩欓噷涓嶅啀鎶婃€昏鍗曠嫭鎷嗗嚭鍘伙紝鑰屾槸鐩存帴鐢ㄦ椂闂寸煩闃靛拰鍒嗗眰鍫嗗彔鍥撅紝鎶婂洓绫诲缓绛戠殑鏁翠綋鍒嗗竷浣滀负搴忕珷鐨勭浜屾锛岃璇昏€呭湪杩涘叆鍒嗙珷鍓嶅厛寤虹珛鍏ㄥ眬鍗拌薄銆?,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Dynasty 脳 Type"
              title="鏃堕棿鐭╅樀閲岀殑鍥涚被寤虹瓚"
              description="鍚屼竴寮犵儹鍔涚煩闃靛悓鏃跺睍绀烘椂闂寸粨鏋勪笌绫诲瀷缁撴瀯锛屽府鍔╄鑰呭揩閫熻繘鍏ユ暣浣撳彊浜嬨€?
              accent="var(--accent-blue)"
            >
              <HeatmapChart rows={heatmap.rows} cols={heatmap.cols} values={heatmap.values} height={420} />
            </ChartCard>

            <ChartCard
              eyebrow="Dynasty Layers"
              title="楂樺瘑搴︽湞浠ｇ殑绫诲瀷鏋勬垚"
              description="閫夊嚭鏍锋湰鏈€瀵嗛泦鐨勬湞浠ｏ紝瑙傚療涓嶅悓鍘嗗彶闃舵涓洓绫诲缓绛戠殑鐩稿鍗犳瘮銆?
              accent="var(--accent-brown)"
            >
              <StackedBarChart
                groups={dynastyGroups}
                keys={Object.keys(timeline.type_total ?? {})}
                colors={{
                  姘戝眳: '#6B8E6B',
                  瀹樺簻: '#2D5F8A',
                  鐨囧: '#B8472A',
                  妗ユ: '#9C7A4F',
                }}
                yLabel="鏍锋湰鏁伴噺"
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'spatial',
        label: '绌洪棿绾跨储',
        sublabel: '鎶婃€昏钀藉埌鍦扮悊灏哄害',
        kicker: 'Spatial',
        title: '搴忕珷鐨勭涓夋鏄妸鍏ㄥ眬鍗拌薄钀藉埌鐪佸煙涓庣┖闂寸粺璁′笂',
        summary:
          '鎬昏涓嶆槸绾补鐨勬椂闂村彊浜嬨€傜渷鍩熷瘑搴︺€佽仛闆嗙壒寰佸拰鐜缁熻涓€璧峰喅瀹氬悗闈㈠摢浜涘湴鍖恒€佸摢浜涚被鍨嬫渶鍊煎緱缁х画娣辨寲銆?,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Province Rank"
              title="鏍锋湰鏈€瀵嗛泦鐨勭渷浠?
              description="鐪佸煙楂樺湴鍐冲畾浜嗗湴鍥鹃〉涓庣被鍨嬮〉鏈€鍊煎緱浼樺厛鎵撳紑鐨勫湴鍖恒€?
              accent="var(--accent-blue)"
            >
              <LollipopChart items={provinceRank} color="#2D5F8A" height={420} />
            </ChartCard>

            <ChartCard
              eyebrow="Spatial Summary"
              title="绌洪棿缁熻鎽樿"
              description="鎶?Moran's I銆丟WR 涓庡湴褰㈡皵鍊欐憳瑕佸帇缂╂垚涓€寮犺〃锛屼负搴忕珷鎻愪緵鍙紩鐢ㄧ殑绌洪棿璇佹嵁銆?
              accent="var(--accent-gold)"
            >
              <DataTable
                columns={[
                  { key: 'metric', label: '鎸囨爣' },
                  { key: 'value', label: '鏁板€?, align: 'right' },
                  { key: 'note', label: '瑙ｉ噴' },
                ]}
                rows={[
                  {
                    metric: <strong>娲诲姩鑱氶泦鏍稿績</strong>,
                    value: spatial.active_hubs_count ?? '鈥?,
                    note: '绌洪棿鍒嗘瀽璇嗗埆鍑虹殑涓昏鑱氶泦鍗曞厓鏁伴噺銆?,
                  },
                  {
                    metric: <strong>Moran&apos;s I</strong>,
                    value: spatial.spatial_autocorrelation?.morans_i?.toFixed(3) ?? '鈥?,
                    note: spatial.spatial_autocorrelation?.conclusion ?? '绌洪棿鑷浉鍏崇粨璁哄緟琛ュ厖銆?,
                  },
                  {
                    metric: <strong>GWR 鍏ㄥ眬 R虏</strong>,
                    value: spatial.gwr_model?.global_r2?.toFixed(3) ?? '鈥?,
                    note: (spatial.gwr_model?.feature_importances ?? []).join(' / ') || '涓昏褰卞搷鍥犲瓙寰呰ˉ鍏呫€?,
                  },
                  {
                    metric: <strong>骞冲潎娴锋嫈</strong>,
                    value: spatial.elevation_stats?.mean?.toFixed(1) ?? '鈥?,
                    note: `涓綅鏁?${spatial.elevation_stats?.median?.toFixed(1) ?? '鈥?}`,
                  },
                  {
                    metric: <strong>骞冲潎闄嶆按</strong>,
                    value: spatial.precip_stats?.mean?.toFixed(1) ?? '鈥?,
                    note: `涓綅鏁?${spatial.precip_stats?.median?.toFixed(1) ?? '鈥?}`,
                  },
                ]}
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'route',
        label: '闃呰璺緞',
        sublabel: '搴忕珷涔嬪悗鎬庝箞缁х画杩涘叆浜旂珷',
        kicker: 'Route',
        title: '搴忕珷涓嶅啀鐙珛鏀跺熬锛岃€屾槸鎶婅鑰呯洿鎺ユ帹鍏ュ悗缁簲绔?,
        summary:
          '鍘嬬缉缁撴瀯涔嬪悗锛屽簭绔犳壙鎷呯殑涓嶅彧鏄€滃紑鍦虹櫧鈥濓紝鑰屾槸鍏ㄥ眬瀵艰埅銆傚畠瑕佽鏄庢帴涓嬫潵鐨勪簲绔犲悇鑷礋璐ｄ粈涔堬紝璁╂柊鐩綍鐪熸鍙樻垚涓€鏉¤繛缁殑鍙欎簨閾俱€?,
        content: (
          <div className="viz-grid">
            {CHAPTER_DEFINITIONS.slice(1).map((chapter) => (
              <ChartCard
                key={chapter.id}
                eyebrow={chapter.roman}
                title={chapter.title}
                description={chapter.summary}
                accent={chapter.accent}
              >
                <div style={{ minHeight: '0.5rem' }} />
              </ChartCard>
            ))}
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [buildings, spatial, timeline])

  if (!content) {
    return (
      <div className="theme-story-loading">
        <span>Loading Prelude</span>
        <strong>姝ｅ湪杞藉叆搴忕珷鐨勯鐣屻€佹牱鏈笌鎬昏鏁版嵁</strong>
      </div>
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter1"
      intro="鈥滃崈骞存湪鐭斥€濇妸鍘?Ch1 涓?Ch2 鍚堝苟涓哄悓涓€绔狅紝鍏堝畾涔夋垜浠┒绔熷湪鐮旂┒鍝竴鎵瑰彜寤虹瓚銆佷负浠€涔堝彧鐪嬭繖鍥涚被锛屽啀鐢ㄦ椂闂翠笌绌洪棿鐨勬€昏鍥捐氨鎶婃暣閮ㄤ綔鍝佺殑鍧愭爣涓€娆℃€у缓绔嬭捣鏉ャ€?
      stats={content.stats}
      sections={content.sections}
    />
  )
}

