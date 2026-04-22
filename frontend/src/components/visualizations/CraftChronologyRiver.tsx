import React, { useMemo, useState } from 'react'
import * as d3 from 'd3'
import type { BookItem, ScientistItem } from '../../types/data'

interface CraftChronologyRiverProps {
  scientists: ScientistItem[]
  books: BookItem[]
}

interface EraBand {
  id: string
  label: string
  start: number
  end: number
}

interface RiverStone {
  id: string
  title: string
  year: number
  dynasty: string
  kind: 'scientist' | 'book' | 'event'
  size: number
  summary: string
}

const ERA_BANDS: EraBand[] = [
  { id: 'pre-qin', label: '先秦', start: -770, end: -221 },
  { id: 'han', label: '秦汉', start: -221, end: 220 },
  { id: 'wei-jin', label: '魏晋南北朝', start: 220, end: 589 },
  { id: 'sui-tang', label: '隋唐', start: 589, end: 907 },
  { id: 'song-liao-jin', label: '宋辽金', start: 907, end: 1279 },
  { id: 'yuan', label: '元', start: 1279, end: 1368 },
  { id: 'ming', label: '明', start: 1368, end: 1644 },
  { id: 'qing', label: '清', start: 1644, end: 1911 },
]

const BUILDING_EVENTS: Array<{ year: number; title: string; summary: string; dynasty: string }> = [
  { year: -256, title: '都江堰水利工程', summary: '李冰主持建造，奠定古代大型水工系统范式。', dynasty: '秦汉' },
  { year: 605, title: '赵州桥建成', summary: '单孔敞肩石拱桥，形成后世拱桥标杆。', dynasty: '隋唐' },
  { year: 684, title: '应天门重修', summary: '唐代都城门阙体系完善。', dynasty: '隋唐' },
  { year: 960, title: '汴京城建体系定型', summary: '北宋都城营建与街巷网格完善。', dynasty: '宋辽金' },
  { year: 1103, title: '《营造法式》颁行', summary: '官方工部制度化建筑标准。', dynasty: '宋辽金' },
  { year: 1271, title: '大都城营建启动', summary: '元代都城体系重构，尺度与制度升级。', dynasty: '元' },
  { year: 1368, title: '明初都城体系重建', summary: '南京应天府与中轴礼制再组织。', dynasty: '明' },
  { year: 1406, title: '紫禁城开工', summary: '皇城中轴工程进入系统营建期。', dynasty: '明' },
  { year: 1420, title: '紫禁城落成', summary: '宫殿群正式定型，礼制空间完成。', dynasty: '明' },
  { year: 1647, title: '午门重修', summary: '清初修复工程持续推进。', dynasty: '清' },
  { year: 1695, title: '太和殿重建', summary: '清代宫殿结构与等级关系再确认。', dynasty: '清' },
  { year: 1889, title: '太和门火后重建', summary: '晚清仍维持核心礼制建筑维修。', dynasty: '清' },
]

function dynastyAnchor(rawDynasty: string) {
  if (!rawDynasty) return 1300
  if (rawDynasty.includes('春秋') || rawDynasty.includes('战国') || rawDynasty.includes('先秦')) return -400
  if (rawDynasty.includes('汉') || rawDynasty.includes('秦')) return 0
  if (rawDynasty.includes('魏') || rawDynasty.includes('晋') || rawDynasty.includes('北朝')) return 420
  if (rawDynasty.includes('隋') || rawDynasty.includes('唐')) return 760
  if (rawDynasty.includes('宋') || rawDynasty.includes('辽') || rawDynasty.includes('金')) return 1130
  if (rawDynasty.includes('元')) return 1310
  if (rawDynasty.includes('明')) return 1500
  if (rawDynasty.includes('清')) return 1740
  return 1300
}

function clampYear(year: number) {
  return Math.max(-770, Math.min(1911, year))
}

function isWithin(year: number, start: number, end: number) {
  return year >= start && year <= end
}

function toBandLabel(year: number) {
  return ERA_BANDS.find((band) => isWithin(year, band.start, band.end))?.label ?? '其他'
}

function defaultStone(stones: RiverStone[]) {
  return stones[0] ?? null
}

export default function CraftChronologyRiver({ scientists, books }: CraftChronologyRiverProps) {
  const [activeBand, setActiveBand] = useState<string>('全部')

  const scientistsWithYear = useMemo(() => {
    return scientists
      .map((item) => ({
        ...item,
        anchorYear: clampYear(item.startYear ?? dynastyAnchor(item.dynasty)),
      }))
      .sort((a, b) => a.anchorYear - b.anchorYear)
      .slice(0, 24)
  }, [scientists])

  const booksWithYear = useMemo(() => {
    return books
      .map((item) => ({
        ...item,
        anchorYear: clampYear(item.yearStart ?? dynastyAnchor(item.dynasty)),
      }))
      .sort((a, b) => a.anchorYear - b.anchorYear)
      .slice(0, 20)
  }, [books])

  const activeCounts = useMemo(() => {
    return ERA_BANDS.map((band) => {
      const count = scientistsWithYear.filter((item) => {
        const end = item.endYear ?? item.anchorYear + 45
        return item.anchorYear <= band.end && end >= band.start
      }).length
      return { band, count: Math.max(1, count) }
    })
  }, [scientistsWithYear])

  const stones = useMemo(() => {
    const fromScientists: RiverStone[] = scientistsWithYear.map((item) => ({
      id: `person-${item.id}`,
      title: item.name.replace(/（.*?）/g, ''),
      year: item.anchorYear,
      dynasty: toBandLabel(item.anchorYear),
      kind: 'scientist',
      size: Math.min(13, 5 + item.projects.length * 0.8),
      summary: item.achievement,
    }))

    const fromBooks: RiverStone[] = booksWithYear.map((item) => ({
      id: `book-${item.id}`,
      title: item.title.replace(/（.*?）/g, ''),
      year: item.anchorYear,
      dynasty: toBandLabel(item.anchorYear),
      kind: 'book',
      size: Math.min(11, 4.6 + item.focusTypes.length * 0.9),
      summary: item.coreContent,
    }))

    const fromEvents: RiverStone[] = BUILDING_EVENTS.map((item, index) => ({
      id: `event-${index}`,
      title: item.title,
      year: item.year,
      dynasty: item.dynasty,
      kind: 'event',
      size: 8.4,
      summary: item.summary,
    }))

    return [...fromScientists, ...fromBooks, ...fromEvents]
      .sort((a, b) => a.year - b.year)
      .slice(0, 64)
  }, [booksWithYear, scientistsWithYear])

  const filteredStones = useMemo(() => {
    if (activeBand === '全部') return stones
    return stones.filter((stone) => stone.dynasty === activeBand)
  }, [activeBand, stones])

  const [activeStoneId, setActiveStoneId] = useState<string | null>(defaultStone(stones)?.id ?? null)

  const timelineHeight = 1720
  const width = 760
  const centerX = width / 2
  const y = d3.scaleLinear().domain([-770, 1911]).range([120, timelineHeight - 90])
  const widthScale = d3
    .scaleLinear()
    .domain(d3.extent(activeCounts, (item) => item.count) as [number, number])
    .range([70, 200])

  const riverEdges = useMemo(() => {
    const pts = activeCounts.map((item) => {
      const year = (item.band.start + item.band.end) / 2
      const half = widthScale(item.count) / 2
      return { y: y(year), left: centerX - half, right: centerX + half }
    })

    const line = d3.line<{ x: number; y: number }>().x((d) => d.x).y((d) => d.y).curve(d3.curveCatmullRom.alpha(0.72))

    const topY = y(-770) - 68
    const bottomY = y(1911) + 78

    const leftPath = line([{ x: centerX - 42, y: topY }, ...pts.map((pt) => ({ x: pt.left, y: pt.y })), { x: centerX - 56, y: bottomY }]) ?? ''
    const rightPath = line([{ x: centerX + 42, y: topY }, ...pts.map((pt) => ({ x: pt.right, y: pt.y })), { x: centerX + 56, y: bottomY }]) ?? ''
    const centerPath = line([{ x: centerX, y: topY - 4 }, ...pts.map((pt) => ({ x: centerX, y: pt.y })), { x: centerX, y: bottomY + 6 }]) ?? ''

    return { leftPath, rightPath, centerPath, pts }
  }, [activeCounts, centerX, widthScale, y])

  const placedStones = useMemo(() => {
    return stones.map((stone, index) => {
      const band = ERA_BANDS.find((item) => item.label === stone.dynasty)
      const count = activeCounts.find((item) => item.band.label === stone.dynasty)?.count ?? 1
      const halfWidth = widthScale(count) / 2
      const side = index % 2 === 0 ? -1 : 1
      const offsetBase = 16 + (index % 5) * 11
      const min = -Math.max(halfWidth - 20, 24)
      const max = Math.max(halfWidth - 20, 24)
      const offset = Math.max(min, Math.min(max, side * offsetBase))

      return {
        ...stone,
        x: centerX + offset,
        y: y(stone.year),
        isFiltered: activeBand === '全部' || stone.dynasty === activeBand,
        bandLabel: band?.label ?? '其他',
      }
    })
  }, [activeBand, activeCounts, centerX, stones, widthScale, y])

  const activeStone = useMemo(() => {
    return placedStones.find((stone) => stone.id === activeStoneId) ?? filteredStones[0] ?? null
  }, [activeStoneId, filteredStones, placedStones])

  return (
    <div className="craft-river">
      <div className="craft-river__head">
        <p className="craft-river__kicker">Installation 10 · Chronology River</p>
        <h4>匠作营建编年河</h4>
        <p>{`纵向时间轴：先秦 → 清末 · 节点 ${placedStones.length}（人物/著作/营建事件）`}</p>
      </div>

      <div className="craft-river__filters">
        <button
          type="button"
          className={activeBand === '全部' ? 'is-active' : ''}
          onClick={() => setActiveBand('全部')}
        >
          全时段
        </button>
        {ERA_BANDS.map((band) => (
          <button
            key={band.id}
            type="button"
            className={activeBand === band.label ? 'is-active' : ''}
            onClick={() => setActiveBand(band.label)}
          >
            {band.label}
          </button>
        ))}
      </div>

      <div className="craft-river__layout">
        <div className="craft-river__scroll">
          <svg className="viz-svg" viewBox={`0 0 ${width} ${timelineHeight}`} role="img" aria-label="匠作营建编年河">
            <rect x={0} y={0} width={width} height={timelineHeight} fill="rgba(255,255,255,0.56)" />

            {ERA_BANDS.map((band) => (
              <g key={band.id} transform={`translate(0,${y((band.start + band.end) / 2)})`}>
                <line x1="68" x2={width - 68} y1="0" y2="0" stroke="rgba(61,51,41,0.14)" strokeDasharray="4 7" />
                <text x="32" y="4" className="craft-river__tick">{band.label}</text>
              </g>
            ))}

            <path d={riverEdges.leftPath} fill="none" stroke="rgba(61,51,41,0.45)" strokeWidth="2" />
            <path d={riverEdges.rightPath} fill="none" stroke="rgba(61,51,41,0.45)" strokeWidth="2" />
            <path d={riverEdges.centerPath} fill="none" stroke="rgba(176,141,76,0.42)" strokeWidth="1.4" strokeDasharray="5 6" />

            {placedStones.map((stone) => (
              <g
                key={stone.id}
                transform={`translate(${stone.x},${stone.y})`}
                className={`craft-river__stone ${stone.isFiltered ? '' : 'is-dimmed'} ${activeStone?.id === stone.id ? 'is-active' : ''}`}
                onClick={() => setActiveStoneId(stone.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setActiveStoneId(stone.id)
                  }
                }}
              >
                <circle
                  r={stone.size}
                  fill={
                    stone.kind === 'scientist'
                      ? 'rgba(46,82,102,0.78)'
                      : stone.kind === 'book'
                      ? 'rgba(139,115,85,0.8)'
                      : 'rgba(176,58,46,0.78)'
                  }
                />
                <text y={stone.size + 14} textAnchor="middle">
                  {stone.title.length > 7 ? `${stone.title.slice(0, 7)}…` : stone.title}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <aside className="craft-river__detail">
          {activeStone ? (
            <article>
              <p className="craft-river__detail-kicker">
                {activeStone.kind === 'scientist' ? '人物节点' : null}
                {activeStone.kind === 'book' ? '著作节点' : null}
                {activeStone.kind === 'event' ? '营建事件' : null}
              </p>
              <h5>{activeStone.title}</h5>
              <p className="craft-river__detail-meta">{`${activeStone.year} · ${activeStone.dynasty}`}</p>
              <p className="craft-river__detail-body">{activeStone.summary}</p>
            </article>
          ) : (
            <article>
              <p className="craft-river__detail-kicker">河流详情</p>
              <h5>请选择节点</h5>
            </article>
          )}
        </aside>
      </div>
    </div>
  )
}
