import React, { useEffect, useMemo, useState } from 'react'
import type { BridgeConstructionStepItem, BridgeDetailItem } from '../../types/data'
import {
  BRIDGE_STRUCTURE_COLORS,
  formatBridgeFamilyLabel,
  normalizeBridgeName,
  normalizeBridgeStructure,
  type BridgeStructureFamily,
} from '../../utils/bridgeUtils'

const ARCH_FAMILY = normalizeBridgeStructure('拱桥')
const SUSPENSION_FAMILY = normalizeBridgeStructure('索桥')
const PONTOON_FAMILY = normalizeBridgeStructure('浮桥')

const STEP_IMAGES: Record<string, string> = {
  'bstep-01': '/images/bridge/zhaozhouqiao/01 水文观测与选址.png',
  'bstep-04': '/images/bridge/zhaozhouqiao/04 拱脚与拱座砌筑.png',
  'bstep-07': '/images/bridge/zhaozhouqiao/07 桥面与腹拱施工.png',
  'bstep-08': '/images/bridge/zhaozhouqiao/08 桥面铺装.png',
  'bstep-09': '/images/bridge/zhaozhouqiao/09 收尾与验收.png',
  'bstep-10': '/images/bridge/anpingqiao/10 测量定位.png',
  'bstep-11': '/images/bridge/anpingqiao/11 桥墩砌筑.png',
  'bstep-12': '/images/bridge/anpingqiao/12 石梁加工运输.png',
  'bstep-13': '/images/bridge/anpingqiao/13 架梁（退潮）.png',
  'bstep-14': '/images/bridge/anpingqiao/14 涨潮运输.png',
  'bstep-15': '/images/bridge/anpingqiao/15 精确定位落梁.png',
  'bstep-16': '/images/bridge/anpingqiao/16 桥面铺装.png',
  'bstep-17': '/images/bridge/ludingqiao/17 锚碇建造.png',
  'bstep-18': '/images/bridge/ludingqiao/18 架设主索.png',
  'bstep-19': '/images/bridge/ludingqiao/19 安装底链与扶手链.png',
  'bstep-20': '/images/bridge/ludingqiao/20 铺设木板.png',
  'bstep-21': '/images/bridge/jianchunmenfuqiao/21 浮舟制作与布置.png',
  'bstep-22': '/images/bridge/jianchunmenfuqiao/22 浮舟连接与桥面铺设.png',
  'bstep-23': '/images/bridge/jianchunmenfuqiao/23 活动连接与水位调节.png',
  'bstep-02': '/images/bridge/zhaozhouqiao/02五层基石建筑.png',
  'bstep-03': '/images/bridge/zhaozhouqiao/03 木质拱架搭建.png',
  'bstep-05': '/images/bridge/zhaozhouqiao/05 主拱两端向中间砌筑.png',
  'bstep-06': '/images/bridge/zhaozhouqiao/06合龙.png',
}

interface BridgeConstructionAnimatorProps {
  steps: BridgeConstructionStepItem[]
  bridges?: BridgeDetailItem[]
}

function getStepProgress(activeStep: number, total: number) {
  if (total <= 0) return 0
  return Math.max(0.14, (activeStep + 1) / total)
}

function StructureSketch({
  structure,
  progress,
}: {
  structure: BridgeStructureFamily
  progress: number
}) {
  const color = BRIDGE_STRUCTURE_COLORS[structure]
  const deckWidth = 430
  const half = deckWidth / 2
  const strokeDasharray = 860
  const strokeDashoffset = Math.max(0, strokeDasharray - strokeDasharray * progress)

  if (structure === ARCH_FAMILY) {
    return (
      <g transform="translate(380 176)">
        <line x1={-half} y1={92} x2={half} y2={92} stroke="rgba(46, 82, 102, 0.18)" strokeWidth="12" />
        <path
          d={`M ${-half} 92 Q 0 ${-92} ${half} 92`}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
        />
        <line x1={-half} y1={14} x2={half} y2={14} stroke={color} strokeWidth="8" strokeLinecap="round" />
        {[0.18, 0.38, 0.62, 0.82].map((ratio, index) => (
          <circle
            key={`sub-arch-${ratio}`}
            cx={-half + deckWidth * ratio}
            cy={16}
            r={index < Math.round(progress * 5) ? 9 : 5}
            fill={index < Math.round(progress * 5) ? 'rgba(176, 58, 46, 0.84)' : 'rgba(26, 22, 18, 0.18)'}
          />
        ))}
      </g>
    )
  }

  if (structure === SUSPENSION_FAMILY) {
    return (
      <g transform="translate(380 172)">
        <line x1={-half} y1={76} x2={half} y2={76} stroke={color} strokeWidth="8" strokeLinecap="round" />
        <rect x={-half + 24} y={-84} width={16} height={160} rx={8} fill={color} opacity={0.92} />
        <rect x={half - 40} y={-84} width={16} height={160} rx={8} fill={color} opacity={0.92} />
        <path
          d={`M ${-half + 32} ${-78} Q 0 ${58} ${half - 32} ${-78}`}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
        />
        {[-0.66, -0.4, -0.12, 0.12, 0.4, 0.66].map((ratio, index) => {
          const x = ratio * half
          const chainY = -78 + (1 - ratio * ratio) * 136
          return (
            <line
              key={`hanger-${ratio}`}
              x1={x}
              x2={x}
              y1={chainY}
              y2={76}
              stroke={index < Math.round(progress * 7) ? 'rgba(176, 58, 46, 0.8)' : 'rgba(26, 22, 18, 0.18)'}
              strokeWidth={2.4}
            />
          )
        })}
      </g>
    )
  }

  if (structure === PONTOON_FAMILY) {
    return (
      <g transform="translate(380 178)">
        <line x1={-half} y1={84} x2={half} y2={84} stroke="rgba(46, 82, 102, 0.22)" strokeWidth="2" />
        <line x1={-half} y1={26} x2={half} y2={26} stroke={color} strokeWidth="8" strokeLinecap="round" />
        {[-0.8, -0.55, -0.3, -0.05, 0.2, 0.45, 0.7].map((ratio, index) => (
          <g key={`pontoon-${ratio}`} transform={`translate(${ratio * half}, 0)`} opacity={index < Math.round(progress * 8) ? 1 : 0.42}>
            <rect x={-28} y={40} width={56} height={20} rx={10} fill="rgba(46, 82, 102, 0.82)" />
            <line x1={0} y1={26} x2={0} y2={40} stroke="rgba(176, 58, 46, 0.76)" strokeWidth="2.2" />
          </g>
        ))}
      </g>
    )
  }

  return (
    <g transform="translate(380 176)">
      <line x1={-half} y1={74} x2={half} y2={74} stroke={color} strokeWidth="8" strokeLinecap="round" />
      {[-0.7, -0.24, 0.24, 0.7].map((ratio, index) => (
        <g key={`beam-${ratio}`} transform={`translate(${ratio * half}, 0)`}>
          <line
            x1={0}
            x2={0}
            y1={74}
            y2={index < Math.round(progress * 5) ? 6 : 40}
            stroke={index < Math.round(progress * 5) ? 'rgba(176, 58, 46, 0.82)' : 'rgba(26, 22, 18, 0.18)'}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <circle
            cx={0}
            cy={index < Math.round(progress * 5) ? 6 : 40}
            r={index < Math.round(progress * 5) ? 8 : 5}
            fill={index < Math.round(progress * 5) ? 'rgba(176, 58, 46, 0.82)' : 'rgba(26, 22, 18, 0.18)'}
          />
        </g>
      ))}
    </g>
  )
}

export default function BridgeConstructionAnimator({
  steps,
  bridges = [],
}: BridgeConstructionAnimatorProps) {
  const groupedSteps = useMemo(() => {
    const groups = new Map<string, BridgeConstructionStepItem[]>()

    steps.forEach((step) => {
      const current = groups.get(step.bridge_name) ?? []
      current.push(step)
      groups.set(step.bridge_name, current)
    })

    groups.forEach((group, bridgeName) => {
      groups.set(
        bridgeName,
        [...group].sort((a, b) => a.step_order - b.step_order),
      )
    })

    return groups
  }, [steps])

  const bridgeMetaByName = useMemo(() => {
    const groups = new Map<string, BridgeDetailItem>()

    bridges.forEach((bridge) => {
      const aliases = [
        normalizeBridgeName(bridge.name),
        normalizeBridgeName(bridge.name.replace(/[（(][^）)]*[）)]/g, '')),
      ].filter(Boolean)

      aliases.forEach((alias) => {
        if (!groups.has(alias)) {
          groups.set(alias, bridge)
        }
      })
    })

    return groups
  }, [bridges])

  const bridgeNames = useMemo(() => Array.from(groupedSteps.keys()), [groupedSteps])
  const [activeBridge, setActiveBridge] = useState<string | null>(bridgeNames[0] ?? null)
  const [activeStep, setActiveStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const hiddenImageBridges = useMemo(() => new Set(bridgeNames.slice(0, 2)), [bridgeNames])

  useEffect(() => {
    if (!activeBridge && bridgeNames.length > 0) {
      setActiveBridge(bridgeNames[0])
    }
  }, [activeBridge, bridgeNames])

  useEffect(() => {
    setActiveStep(0)
    setPlaying(true)
  }, [activeBridge])

  const activeSteps = activeBridge ? groupedSteps.get(activeBridge) ?? [] : []
  const currentStep = activeSteps[activeStep] ?? null
  const structure = normalizeBridgeStructure(currentStep?.structure_type ?? '')
  const progress = getStepProgress(activeStep, activeSteps.length)
  const activeBridgeMeta = activeBridge ? bridgeMetaByName.get(normalizeBridgeName(activeBridge)) ?? null : null
  const currentStepImage = currentStep ? STEP_IMAGES[currentStep.id] : null

  useEffect(() => {
    if (!playing || activeSteps.length === 0) return

    const timer = window.setInterval(() => {
      setActiveStep((previous) => (previous >= activeSteps.length - 1 ? 0 : previous + 1))
    }, 2400)

    return () => window.clearInterval(timer)
  }, [activeSteps.length, playing])

  if (steps.length === 0 || bridgeNames.length === 0) {
    return <div className="viz-empty-state">桥梁施工步骤数据为空。</div>
  }

  return (
    <div className="bridge-construction">
      <div className="bridge-construction__bridge-list">
        {bridgeNames.map((bridgeName) => {
          const bridgeSteps = groupedSteps.get(bridgeName) ?? []
          const bridgeStructure = normalizeBridgeStructure(bridgeSteps[0]?.structure_type ?? '')
          return (
            <button
              key={bridgeName}
              type="button"
              className={`bridge-construction__bridge-btn${bridgeName === activeBridge ? ' is-active' : ''}`}
              onClick={() => setActiveBridge(bridgeName)}
            >
              <span>{formatBridgeFamilyLabel(bridgeStructure)}</span>
              <strong>{bridgeName}</strong>
              <em>{bridgeSteps.length} 步</em>
            </button>
          )
        })}
      </div>

      <div className="bridge-construction__statusbar">
        <p className="bridge-construction__status">
          {currentStep
            ? `当前步骤：${activeBridge} · ${String(currentStep.step_order).padStart(2, '0')} · ${currentStep.title}`
            : '当前步骤：暂无'}
        </p>
        <div className="bridge-construction__progress">
          <span style={{ width: `${progress * 100}%` }} />
        </div>
      </div>

      <div className="bridge-construction__layout">
        <div className="bridge-construction__stage">
          {currentStepImage ? (
            <img
              key={currentStep.id}
              className="bridge-construction__stage-image"
              src={currentStepImage}
              alt={`${activeBridge ?? '桥梁'} ${currentStep.title}`}
              loading="eager"
              decoding="async"
            />
          ) : (
            <svg className="viz-svg" viewBox="0 0 760 336" role="img" aria-label="桥梁施工步骤动画">
            <defs>
              <linearGradient id="bridge-construction-water" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(120, 150, 173, 0.22)" />
                <stop offset="100%" stopColor="rgba(120, 150, 173, 0.04)" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="760" height="336" fill="rgba(255,255,255,0.58)" />
            <path
              d="M0 226 C 120 202 244 252 380 226 C 506 202 620 246 760 214 L 760 336 L 0 336 Z"
              fill="url(#bridge-construction-water)"
            />
            <line x1="30" y1="230" x2="730" y2="230" stroke="rgba(46,82,102,0.38)" strokeWidth="2" />
            <StructureSketch structure={structure} progress={progress} />
            </svg>
          )}
        </div>

        <aside className="bridge-construction__detail">
          {activeBridgeMeta?.image_src && activeBridge && !hiddenImageBridges.has(activeBridge) ? (
            <img
              className="bridge-construction__detail-image"
              src={activeBridgeMeta.image_src}
              alt={activeBridgeMeta.image_alt ?? activeBridgeMeta.name}
              loading="lazy"
              decoding="async"
            />
          ) : null}

          <div className="bridge-construction__detail-meta">
            <span>{formatBridgeFamilyLabel(structure)}</span>
            <strong>{currentStep?.duration_note ?? '工期未标注'}</strong>
          </div>

          {activeBridgeMeta ? (
            <div className="bridge-construction__detail-tags">
              <span>{activeBridgeMeta.dynasty}</span>
              <span>{activeBridgeMeta.province}</span>
              <span>{activeBridgeMeta.material}</span>
              {activeBridgeMeta.span_m ? <span>{`跨径 ${activeBridgeMeta.span_m.toFixed(1)}m`}</span> : null}
            </div>
          ) : null}

          <h4 className="bridge-construction__detail-title">{currentStep?.title ?? '暂无步骤'}</h4>
          <p className="bridge-construction__detail-desc">{currentStep?.description ?? '暂无步骤说明。'}</p>

          {activeBridgeMeta?.engineering_feature ? (
            <p className="bridge-construction__detail-highlight">{activeBridgeMeta.engineering_feature}</p>
          ) : null}

          {currentStep?.source_note ? <p className="bridge-construction__detail-source">{currentStep.source_note}</p> : null}
        </aside>
      </div>

      <div className="bridge-construction__controls">
        <button type="button" className="bridge-construction__btn" onClick={() => setPlaying((prev) => !prev)}>
          {playing ? '暂停' : '继续'}
        </button>
        <button
          type="button"
          className="bridge-construction__btn"
          onClick={() => {
            setPlaying(false)
            setActiveStep(0)
          }}
        >
          回到起点
        </button>
      </div>

      <ol
        className={`bridge-construction__steps${
          activeBridge && hiddenImageBridges.has(activeBridge) ? ' bridge-construction__steps--two-column' : ''
        }`}
      >
        {activeSteps.map((step, index) => (
          <li key={step.id} className={index === activeStep ? 'is-active' : ''}>
            <button
              type="button"
              onClick={() => {
                setPlaying(false)
                setActiveStep(index)
              }}
              onFocus={() => {
                setPlaying(false)
                setActiveStep(index)
              }}
              onMouseEnter={() => {
                setPlaying(false)
                setActiveStep(index)
              }}
            >
              <span>{String(step.step_order).padStart(2, '0')}</span>
              <div>
                <p>{step.title}</p>
                <small>{step.duration_note ?? '工期未标注'}</small>
              </div>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
