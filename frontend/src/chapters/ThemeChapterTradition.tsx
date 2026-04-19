import React, { useEffect, useMemo, useState } from 'react'
import {
  ChartCard,
  DataTable,
  HorizontalBarRankChart,
  LollipopChart,
  StackedBarChart,
} from '../components/visualizations/DenseCharts'
import type {
  BookData,
  ScienceKnowledgeData,
  ScientistData,
} from '../types/data'
import { loadBooks, loadScienceKnowledge, loadScientists } from '../utils/dataLoader'
import ThemeChapterFrame, { type ChapterFrameSection, type ChapterFrameStat } from './ThemeChapterFrame'

function formatNumber(value: number) {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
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

function countByMany<T>(items: T[], getKeys: (item: T) => string[]) {
  const counts = new Map<string, number>()

  items.forEach((item) => {
    const keys = getKeys(item)
    const values = keys.length > 0 ? keys : ['缁煎悎']
    values.forEach((value) => {
      const key = value.trim() || '缁煎悎'
      counts.set(key, (counts.get(key) ?? 0) + 1)
    })
  })

  return Array.from(counts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
}

function buildTypeGroups(payload: ScienceKnowledgeData) {
  const rows = ['宸ョ▼鍙傛暟', '鎶€鏈爣绛?, '姘斿€欑瓥鐣?]
  const cols = ['姘戝眳', '瀹樺簻', '鐨囧', '妗ユ', '缁煎悎']

  return rows.map((label) => {
    const values: Record<string, number> = {}

    if (label === '宸ョ▼鍙傛暟') {
      countByMany(payload.engineering, (item) => item.buildingTypes).forEach((item) => {
        values[item.label] = item.value
      })
    }

    if (label === '鎶€鏈爣绛?) {
      countByMany(payload.techTags, (item) => item.buildingTypes).forEach((item) => {
        values[item.label] = item.value
      })
    }

    if (label === '姘斿€欑瓥鐣?) {
      countByMany(payload.climateStrategies, (item) => item.buildingTypes).forEach((item) => {
        values[item.label] = item.value
      })
    }

    cols.forEach((col) => {
      values[col] = values[col] ?? 0
    })

    return { label, values }
  })
}

export default function ThemeChapterTradition() {
  const [science, setScience] = useState<ScienceKnowledgeData | null>(null)
  const [scientists, setScientists] = useState<ScientistData | null>(null)
  const [books, setBooks] = useState<BookData | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([loadScienceKnowledge(), loadScientists(), loadBooks()])
      .then(([scienceData, scientistData, bookData]) => {
        if (!isMounted) return
        setScience(scienceData)
        setScientists(scientistData)
        setBooks(bookData)
      })
      .catch(() => {
        if (!isMounted) return
        setScience(null)
        setScientists(null)
        setBooks(null)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const content = useMemo(() => {
    if (!science || !scientists || !books) return null

    const techCategoryCounts = countBy(science.techTags, (item) => item.category).slice(0, 8)
    const structuralCounts = countBy(science.engineering, (item) => item.structuralElement).slice(0, 8)
    const scienceTypeGroups = buildTypeGroups(science)
    const scientistDynasties = countBy(scientists.scientists, (item) => item.dynasty).slice(0, 10)
    const scientistRoles = countBy(scientists.scientists, (item) => item.role).slice(0, 8)
    const bookCategories = countBy(books.books, (item) => item.category).slice(0, 10)
    const bookDatabases = countBy(books.books, (item) => item.database).slice(0, 8)

    const dynasties = new Set<string>()
    scientists.scientists.forEach((item) => {
      if (item.dynasty) dynasties.add(item.dynasty)
    })
    books.books.forEach((item) => {
      if (item.dynasty) dynasties.add(item.dynasty)
    })

    const stats: ChapterFrameStat[] = [
      {
        label: '钀ラ€犲弬鏁?,
        value: formatNumber(science.engineering.length),
        note: '缁撴瀯鍙傛暟銆佹ā鏁板埗搴︿笌鍏稿瀷宸ョ▼鏋勬垚鏈€鍚庝竴绔犵殑鎶€鏈熀搴с€?,
      },
      {
        label: '浜虹墿鏉＄洰',
        value: formatNumber(scientists.scientists.length),
        note: '钀ラ€犺€呫€佸伐鍖犱笌鍒跺害鎬ц鑹插叡鍚屾瀯鎴愮煡璇嗙敓浜х綉缁溿€?,
      },
      {
        label: '钁椾綔鐩綍',
        value: formatNumber(books.books.length),
        note: '涔︾洰涓庢枃鏈鎶€鏈粡楠屼粠宸ョ▼鐜板満杩涘叆鍙紶鎾殑鐭ヨ瘑褰㈡€併€?,
      },
      {
        label: '瑕嗙洊鏈濅唬',
        value: formatNumber(dynasties.size),
        note: '鎶€鏈€佷汉鐗╀笌鏂囨湰涓€璧疯法瓒婂涓巻鍙查樁娈垫寔缁Н绱€?,
      },
    ]

    const sections: ChapterFrameSection[] = [
      {
        id: 'science',
        label: '钀ラ€犵瀛?,
        sublabel: '鎶€鏈綋绯讳粠鍝噷鏉?,
        kicker: 'Science',
        title: '鍘?Ch7 琚帇缂╂垚杩欎竴绔犵殑鎶€鏈叆鍙?,
        summary:
          '鏈€鍚庝竴绔犲厛鍥炵瓟鈥滆惀閫犱箣閬撯€濇湰韬槸浠€涔堛€傚伐绋嬪弬鏁般€佹妧鏈爣绛惧拰姘斿€欑瓥鐣ヤ竴璧锋瀯鎴愪簡鍙瘮杈冦€佸彲澶嶇敤鐨勬妧鏈郴缁燂紝鑰屼笉鍙槸闆舵暎鐭ヨ瘑鐐广€?,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Structural Elements"
              title="楂橀缁撴瀯瑕佺礌"
              description="鍏堢湅鏈€甯稿嚭鐜扮殑缁撴瀯鍏冪礌锛岀悊瑙ｈ繖濂楁妧鏈綋绯荤┒绔熷洿缁曞摢浜涘伐绋嬮棶棰樺睍寮€銆?
              accent="var(--accent-red)"
            >
              <HorizontalBarRankChart items={structuralCounts} accent="#B8472A" />
            </ChartCard>

            <ChartCard
              eyebrow="Knowledge Tags"
              title="鎶€鏈爣绛惧垎甯?
              description="鎶€鏈爣绛炬妸缁撴瀯銆佹潗鏂欍€佸伐娉曚笌鐜閫傚簲鍘嬬缉鎴愬彲妫€绱㈢殑鐭ヨ瘑棰楃矑銆?
              accent="var(--accent-brown)"
            >
              <HorizontalBarRankChart items={techCategoryCounts} accent="#9C7A4F" />
            </ChartCard>

            <ChartCard
              eyebrow="Type Coverage"
              title="鍥涚被寤虹瓚鍏变韩鐨勬妧鏈眰"
              description="鍚屼竴绔犱腑鍚屾椂淇濈暀鍥涚被寤虹瓚鐨勬妧鏈槧灏勶紝璇存槑鏈€鍚庝竴绔犱笉鏄檮褰曪紝鑰屾槸瀵瑰墠浜旂珷鐨勭煡璇嗘敹鏉熴€?
              accent="var(--accent-blue)"
            >
              <StackedBarChart
                groups={scienceTypeGroups}
                keys={['姘戝眳', '瀹樺簻', '鐨囧', '妗ユ', '缁煎悎']}
                colors={{
                  姘戝眳: '#6B8E6B',
                  瀹樺簻: '#2D5F8A',
                  鐨囧: '#B8472A',
                  妗ユ: '#9C7A4F',
                  缁煎悎: '#7A5C3E',
                }}
                yLabel="鏉＄洰鏁伴噺"
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'figures',
        label: '浜虹墿涓庡尃浣?,
        sublabel: '鐭ヨ瘑鐢辫皝鐢熶骇涓庢€荤粨',
        kicker: 'Figures',
        title: '鍘?Ch8 琚苟鍏モ€滆惀閫犱箣閬撯€濈殑浜虹墿灞?,
        summary:
          '鎶€鏈郴缁熶笉鏄嚜鍙戝嚭鐜扮殑銆傚畠鎬绘槸鐢卞伐鍖犮€佽惀閫犳満鏋勩€佸埗搴﹁鑹插拰鍏抽敭浜虹墿涓嶆柇鎬荤粨銆佽瘯閿欏拰浼犳壙锛屾渶鍚庢墠鍙樻垚鍙寮曠敤鐨勭煡璇嗐€?,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Dynasty Spread"
              title="浜虹墿鏉＄洰鐨勬湞浠ｅ垎甯?
              description="杩欏紶鍥惧洖绛旂煡璇嗙敓浜ф渶瀵嗛泦鍦板嚭鐜板湪鍝簺鍘嗗彶闃舵銆?
              accent="var(--accent-green)"
            >
              <LollipopChart items={scientistDynasties} color="#6B8E6B" height={380} />
            </ChartCard>

            <ChartCard
              eyebrow="Role Structure"
              title="瑙掕壊缁撴瀯"
              description="闄や簡鐭ュ悕浜虹墿锛屽埗搴︽€х殑钀ラ€犺鑹插拰宸ュ尃韬唤鍚屾牱鏋勬垚鐭ヨ瘑鐢熶骇鐨勪富浣撱€?
              accent="var(--accent-blue)"
            >
              <HorizontalBarRankChart items={scientistRoles} accent="#2D5F8A" />
            </ChartCard>

            <ChartCard
              eyebrow="Representative Figures"
              title="浠ｈ〃浜虹墿绱㈠紩"
              description="鎶婂叧閿汉鐗╁帇缂╀负鍙祻瑙堢殑鐩綍锛屼究浜庤繖涓€绔犲悓鏃舵壙鎺ユ妧鏈笌鏂囨湰銆?
              accent="var(--accent-gold)"
            >
              <DataTable
                columns={[
                  { key: 'name', label: '浜虹墿' },
                  { key: 'dynasty', label: '鏈濅唬' },
                  { key: 'role', label: '瑙掕壊' },
                  { key: 'types', label: '鍏宠仈绫诲瀷' },
                ]}
                rows={scientists.scientists.slice(0, 10).map((item) => ({
                  name: <strong>{item.name}</strong>,
                  dynasty: item.dynasty,
                  role: item.roleTags[0] ?? item.role,
                  types: item.focusTypes.length > 0 ? item.focusTypes.join(' / ') : '缁煎悎',
                }))}
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'texts',
        label: '钁椾綔涓庝紶鎾?,
        sublabel: '缁忛獙濡備綍杩涘叆鏂囨湰涓栫晫',
        kicker: 'Texts',
        title: '鍘?Ch9 琚苟鍏ヨ繖涓€绔犵殑鏂囨湰灞?,
        summary:
          '鏈€鍚庝竴绔犵殑绗笁灞傛妸宸ョ▼缁忛獙鍜屼汉鐗╃綉缁滄帹杩涘埌钁椾綔绯荤粺閲屻€傝憲浣滅洰褰曘€佹暟鎹簱鍏ュ彛涓庡垎绫荤粨鏋勪竴璧疯鏄庯細钀ラ€犵煡璇嗗浣曡璁板綍銆佹暣鐞嗗苟缁х画浼犳挱銆?,
        content: (
          <div className="viz-grid">
            <ChartCard
              eyebrow="Book Categories"
              title="钁椾綔绫诲埆鍒嗗竷"
              description="涓嶅悓绫诲埆鐨勮憲浣滃叡鍚屾瀯鎴愬缓绛戠煡璇嗙殑鏂囨湰灞傘€?
              accent="var(--accent-red)"
            >
              <HorizontalBarRankChart items={bookCategories} accent="#B8472A" />
            </ChartCard>

            <ChartCard
              eyebrow="Databases"
              title="涓昏妫€绱㈠叆鍙?
              description="鐜颁唬鏁版嵁搴撳叆鍙ｅ喅瀹氳繖浜涘彜浠ｆ枃鏈浣曢噸鏂拌繘鍏ヤ粖澶╃殑鐮旂┒涓庡睍绀虹郴缁熴€?
              accent="var(--accent-blue)"
            >
              <LollipopChart items={bookDatabases} color="#2D5F8A" height={380} />
            </ChartCard>

            <ChartCard
              eyebrow="Representative Texts"
              title="浠ｈ〃钁椾綔鐩綍"
              description="鐩綍椤典繚鐣欏師 Ch9 鐨勬牳蹇冭兘鍔涳紝浣嗚鏀舵潫鍒颁竴鏉℃洿鐭殑鐭ヨ瘑鍙欎簨閾鹃噷銆?
              accent="var(--accent-brown)"
            >
              <DataTable
                columns={[
                  { key: 'title', label: '涔﹀悕' },
                  { key: 'era', label: '鏃朵唬' },
                  { key: 'category', label: '绫诲埆' },
                  { key: 'database', label: '鍏ュ彛' },
                ]}
                rows={books.books.slice(0, 10).map((item) => ({
                  title: <strong>{item.title}</strong>,
                  era: item.era,
                  category: item.category,
                  database: item.database,
                }))}
              />
            </ChartCard>
          </div>
        ),
      },
      {
        id: 'synthesis',
        label: '鐭ヨ瘑鏀舵潫',
        sublabel: '涓轰粈涔堣繖涓夊潡蹇呴』鍚堝苟鎴愪竴绔?,
        kicker: 'Synthesis',
        title: '鈥滀紶路钀ラ€犱箣閬撯€濈湡姝ｅ畬鎴愮殑鏄煡璇嗛摼闂幆',
        summary:
          '鎶婃妧鏈€佷汉鐗╀笌鏂囨湰鎷嗗紑鐪嬩細鏄惧緱鍍忎笁涓檮褰曪紱鍚堝苟涔嬪悗锛屽畠浠墠鍏卞悓鍥炵瓟浜嗏€滃缓绛戞垚灏卞浣曡鐢熶骇銆佹€荤粨骞跺欢缁笅鏉モ€濊繖涓€鏁撮儴浣滃搧鏈€鍚庣殑闂銆?,
        content: (
          <div className="viz-grid viz-grid--single">
            <ChartCard
              eyebrow="Knowledge Chain"
              title="涓夊眰鐭ヨ瘑閾惧鐓ц〃"
              description="鐢ㄤ竴寮犺〃鎶婃渶鍚庝竴绔犵殑涓夊眰缁撴瀯鍘嬬缉鎴愬彲鐩存帴澶嶈堪鐨勭粨璁恒€?
              accent="var(--accent-gold)"
            >
              <DataTable
                columns={[
                  { key: 'layer', label: '灞傛' },
                  { key: 'focus', label: '鏍稿績闂' },
                  { key: 'evidence', label: '褰撳墠璇佹嵁' },
                ]}
                rows={[
                  {
                    layer: <strong>钀ラ€犵瀛?/strong>,
                    focus: '缁撴瀯銆佹潗鏂欎笌鐜閫傚簲濡備綍褰㈡垚绋冲畾鎶€鏈綋绯?,
                    evidence: `${science.engineering.length} 鏉″伐绋嬪弬鏁?/ ${science.techTags.length} 鏉℃妧鏈爣绛綻,
                  },
                  {
                    layer: <strong>浜虹墿涓庡尃浣?/strong>,
                    focus: '鏄皝鍦ㄧ敓浜с€佹€荤粨骞剁粍缁囪繖浜涚粡楠?,
                    evidence: `${scientists.scientists.length} 浣嶄汉鐗?/ ${scientistRoles.length} 绫昏鑹茬粨鏋刞,
                  },
                  {
                    layer: <strong>钁椾綔涓庝紶鎾?/strong>,
                    focus: '杩欎簺缁忛獙濡備綍琚啓涓嬫潵骞惰繘鍏ラ暱鏈熶紶鎾?,
                    evidence: `${books.books.length} 鏉′功鐩?/ ${bookDatabases.length} 涓叕寮€妫€绱㈠叆鍙,
                  },
                ]}
              />
            </ChartCard>
          </div>
        ),
      },
    ]

    return { stats, sections }
  }, [books, science, scientists])

  if (!content) {
    return (
      <div className="theme-story-loading">
        <span>Loading Tradition</span>
        <strong>姝ｅ湪杞藉叆钀ラ€犵瀛︺€佷汉鐗╁尃浣滀笌钁椾綔浼犳挱鐨勬暟鎹?/strong>
      </div>
    )
  }

  return (
    <ThemeChapterFrame
      chapterId="chapter6"
      intro="鈥滀紶路钀ラ€犱箣閬撯€濇妸鍘?Ch7銆丆h8銆丆h9 鏀舵潫涓哄悓涓€绔狅紝涓嶅啀鎶婃妧鏈€佷汉鐗╁拰钁椾綔鎷嗘垚涓変釜骞宠缁堟锛岃€屾槸鎶婂畠浠噸缁勪负涓€鏉″畬鏁寸殑鐭ヨ瘑閾撅細寤虹瓚缁忛獙濡備綍褰㈡垚鎶€鏈綋绯汇€佺敱璋佺敓浜э紝骞堕€氳繃鏂囨湰缁х画寤剁画銆?
      stats={content.stats}
      sections={content.sections}
    />
  )
}

