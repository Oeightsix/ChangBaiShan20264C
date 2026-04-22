import React, { useMemo, useState } from 'react'
import type { YamenHierarchyItem } from '../../types/data'

interface YamenHierarchyAxisProps {
  records: YamenHierarchyItem[]
}

interface HierarchyLevel {
  key: 'county' | 'prefecture' | 'province' | 'governor'
  levelLabel: string
  title: string
  length: number
  width: number
  halls: string[]
  note: string
  sourceKind: 'measured' | 'proxy'
  sampleCount: number
}

function average(values: number[]) {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function formatMeters(value: number) {
  return `${Math.round(value)}m`
}

export default function YamenHierarchyAxis({ records }: YamenHierarchyAxisProps) {
  const [hoveredZone, setHoveredZone] = useState<{ levelIndex: number; zoneIndex: number } | null>(null)

  const levels = useMemo(() => {
    const countyRecords = records.filter((item) => item.level.includes('县'))
    const governorRecords = records.filter((item) => item.level.includes('督抚'))
    const countyReference = countyRecords[0]
    const governorReference =
      governorRecords.sort(
        (a, b) =>
          b.footprint_length_m * b.footprint_width_m - a.footprint_length_m * a.footprint_width_m,
      )[0]

    const countyLength = average(countyRecords.map((item) => item.footprint_length_m))
    const countyWidth = average(countyRecords.map((item) => item.footprint_width_m))
    const governorLength = average(governorRecords.map((item) => item.footprint_length_m))
    const governorWidth = average(governorRecords.map((item) => item.footprint_width_m))

    const interpolate = (from: number, to: number, step: number) => from + (to - from) * step

    const list: HierarchyLevel[] = [
      {
        key: 'county',
        levelLabel: '县级',
        title: countyReference?.name ?? '县级衙署',
        length: countyLength,
        width: countyWidth,
        halls: countyReference?.main_halls ?? ['大门', '仪门', '大堂', '二堂', '内宅'],
        note: countyReference?.note ?? '以县级样本平均尺度作为底层参考。',
        sourceKind: 'measured',
        sampleCount: countyRecords.length,
      },
      {
        key: 'prefecture',
        levelLabel: '府级',
        title: '府级对照层',
        length: interpolate(countyLength, governorLength, 1 / 3),
        width: interpolate(countyWidth, governorWidth, 1 / 3),
        halls: ['大门', '仪门', '大堂', '二堂', '后署'],
        note: '依据县级与督抚级实测尺度做一阶插值，仅用于比例参照。',
        sourceKind: 'proxy',
        sampleCount: 0,
      },
      {
        key: 'province',
        levelLabel: '省级',
        title: '省级对照层',
        length: interpolate(countyLength, governorLength, 2 / 3),
        width: interpolate(countyWidth, governorWidth, 2 / 3),
        halls: ['辕门', '仪门', '正堂', '签押房', '后署'],
        note: '依据县级与督抚级实测尺度做二阶插值，仅用于比例参照。',
        sourceKind: 'proxy',
        sampleCount: 0,
      },
      {
        key: 'governor',
        levelLabel: '督抚级',
        title: governorReference?.name ?? '督抚级衙署',
        length: governorLength,
        width: governorWidth,
        halls: governorReference?.main_halls ?? ['大门', '仪门', '大堂', '二堂', '官邸'],
        note: governorReference?.note ?? '以督抚级样本平均尺度作为上层参考。',
        sourceKind: 'measured',
        sampleCount: governorRecords.length,
      },
    ]

    return list
  }, [records])

  const canvas = { width: 920, height: 940 }
  const xCenter = 340
  const levelCenters = [780, 580, 380, 180]
  const maxLength = Math.max(...levels.map((level) => level.length), 1)
  const scale = 520 / maxLength

  return (
    <div className="yamen-axis-wrap">
      <svg viewBox={`0 0 ${canvas.width} ${canvas.height}`} className="yamen-axis-svg">
        <line
          x1={90}
          x2={90}
          y1={70}
          y2={canvas.height - 70}
          stroke="var(--ch-2)"
          strokeOpacity={0.34}
          strokeWidth={1.5}
        />

        {levels.map((level, index) => {
          const rectWidth = level.length * scale
          const rectHeight = level.width * scale
          const rectX = xCenter - rectWidth / 2
          const rectY = levelCenters[index] - rectHeight / 2
          const hallCount = Math.max(level.halls.length, 1)
          const labelX = rectX + rectWidth + 72
          const hallGap = Math.max(18, Math.min(26, (rectHeight - 32) / Math.max(1, hallCount - 1)))

          return (
            <g key={level.key}>
              <text x={76} y={levelCenters[index] + 4} textAnchor="end" className="yamen-level-label">
                {level.levelLabel}
              </text>

              <rect
                x={rectX}
                y={rectY}
                width={rectWidth}
                height={rectHeight}
                fill={level.sourceKind === 'proxy' ? 'rgba(107,142,107,0.05)' : 'rgba(107,142,107,0.02)'}
                stroke="var(--ch-2)"
                strokeWidth={1.5}
                strokeDasharray={level.sourceKind === 'proxy' ? '6 5' : undefined}
              />

              {level.halls.map((hall, hallIndex) => {
                const segmentX = rectX + (rectWidth / hallCount) * hallIndex
                const segmentWidth = rectWidth / hallCount
                const segmentCenterX = segmentX + segmentWidth / 2
                const labelY = rectY + 18 + hallGap * hallIndex
                const isActive =
                  hoveredZone?.levelIndex === index && hoveredZone.zoneIndex === hallIndex

                return (
                  <g key={`${level.key}-${hall}`}>
                    <rect
                      x={segmentX}
                      y={rectY}
                      width={segmentWidth}
                      height={rectHeight}
                      fill={isActive ? 'rgba(107,142,107,0.18)' : 'transparent'}
                      stroke="var(--ch-2)"
                      strokeWidth={1}
                      strokeDasharray={level.sourceKind === 'proxy' ? '5 4' : undefined}
                      onMouseEnter={() => setHoveredZone({ levelIndex: index, zoneIndex: hallIndex })}
                      onMouseLeave={() => setHoveredZone(null)}
                    />
                    <line
                      x1={segmentCenterX}
                      x2={labelX - 10}
                      y1={rectY + 10}
                      y2={labelY - 4}
                      stroke="var(--ch-2)"
                      strokeOpacity={isActive ? 0.72 : 0.38}
                      strokeWidth={1}
                    />
                    <text
                      x={labelX}
                      y={labelY}
                      className={`yamen-hall-label${isActive ? ' is-active' : ''}`}
                      onMouseEnter={() => setHoveredZone({ levelIndex: index, zoneIndex: hallIndex })}
                      onMouseLeave={() => setHoveredZone(null)}
                    >
                      {hall}
                    </text>
                  </g>
                )
              })}

              <text x={rectX} y={rectY - 12} className="yamen-footprint-title">
                {level.title}
              </text>
              <text x={rectX + rectWidth} y={rectY - 12} textAnchor="end" className={`yamen-source-badge yamen-source-badge--${level.sourceKind}`}>
                {level.sourceKind === 'measured' ? `实测样本 ${level.sampleCount}` : '比例参照'}
              </text>
              <text x={rectX} y={rectY + rectHeight + 18} className="yamen-footprint-meta">
                {`footprint ${formatMeters(level.length)} × ${formatMeters(level.width)}`}
              </text>
              <text x={rectX} y={rectY + rectHeight + 34} className="yamen-footprint-note">
                {level.note}
              </text>
            </g>
          )
        })}
      </svg>

      <div className="yamen-axis-note">
        <p>说明：当前图中县级与督抚级使用现有 JSON 的实测案例均值，府级与省级为依据两端尺度推导出的比例参照层。</p>
        <p>阅读重点是体量梯度、分区节奏与轴线秩序，不应把府级、省级两层当作已经补齐的独立实测案例。</p>
      </div>
    </div>
  )
}
