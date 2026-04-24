import React, { useEffect, useMemo, useState } from 'react'
import type { BridgeConstructionStepItem } from '../../types/data'
import {
  BRIDGE_STRUCTURE_COLORS,
  formatBridgeFamilyLabel,
  normalizeBridgeStructure,
  type BridgeStructureFamily,
} from '../../utils/bridgeUtils'

interface BridgeConstructionAnimatorProps {
  steps: BridgeConstructionStepItem[]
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

  if (structure === '拱') {
    return (
      <g transform="translate(380 170)">
        <line x1={-half} y1={86} x2={half} y2={86} stroke="rgba(46, 82, 102, 0.18)" strokeWidth="12" />
        <path
          d={`M ${-half} 86 Q 0 ${-86} ${half} 86`}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
        />
        <line x1={-half} y1={8} x2={half} y2={8} stroke={color} strokeWidth="8" strokeLinecap="round" />
        {[0.18, 0.38, 0.62, 0.82].map((ratio, index) => (
          <circle
            key={`sub-arch-${ratio}`}
            cx={-half + deckWidth * ratio}
            cy={10}
            r={index < Math.round(progress * 5) ? 9 : 5}
            fill={index < Math.round(progress * 5) ? 'rgba(176, 58, 46, 0.84)' : 'rgba(26, 22, 18, 0.2)'}
          />
        ))}
      </g>
    )
  }

  if (structure === '索') {
    return (
      <g transform="translate(380 170)">
        <line x1={-half} y1={68} x2={half} y2={68} stroke={color} strokeWidth="8" strokeLinecap="round" />
        <rect x={-half + 24} y={-84} width={16} height={152} rx={8} fill={color} opacity={0.92} />
        <rect x={half - 40} y={-84} width={16} height={152} rx={8} fill={color} opacity={0.92} />
        <path
          d={`M ${-half + 32} ${-78} Q 0 ${54} ${half - 32} ${-78}`}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
        />
        {[-0.66, -0.4, -0.12, 0.12, 0.4, 0.66].map((ratio, index) => {
          const x = ratio * half
          const chainY = -78 + (1 - ratio * ratio) * 132
          return (
            <line
              key={`hanger-${ratio}`}
              x1={x}
              x2={x}
              y1={chainY}
              y2={68}
              stroke={index < Math.round(progress * 7) ? 'rgba(176, 58, 46, 0.8)' : 'rgba(26, 22, 18, 0.18)'}
              strokeWidth={2.4}
            />
          )
        })}
      </g>
    )
  }

  if (structure === '浮') {
    return (
      <g transform="translate(380 170)">
        <line x1={-half} y1={82} x2={half} y2={82} stroke="rgba(46, 82, 102, 0.22)" strokeWidth="2" />
        <line x1={-half} y1={22} x2={half} y2={22} stroke={color} strokeWidth="8" strokeLinecap="round" />
        {[-0.8, -0.55, -0.3, -0.05, 0.2, 0.45, 0.7].map((ratio, index) => (
          <g key={`pontoon-${ratio}`} transform={`translate(${ratio * half}, 0)`} opacity={index < Math.round(progress * 8) ? 1 : 0.42}>
            <rect x={-28} y={38} width={56} height={20} rx={10} fill="rgba(46, 82, 102, 0.82)" />
            <line x1={0} y1={22} x2={0} y2={38} stroke="rgba(176, 58, 46, 0.76)" strokeWidth="2.2" />
          </g>
        ))}
      </g>
    )
  }

  return (
    <g transform="translate(380 170)">
      <line x1={-half} y1={72} x2={half} y2={72} stroke={color} strokeWidth="8" strokeLinecap="round" />
      {[-0.7, -0.24, 0.24, 0.7].map((ratio, index) => (
        <g key={`beam-${ratio}`} transform={`translate(${ratio * half}, 0)`}>
          <line
            x1={0}
            x2={0}
            y1={72}
            y2={index < Math.round(progress * 5) ? 2 : 36}
            stroke={index < Math.round(progress * 5) ? 'rgba(176, 58, 46, 0.82)' : 'rgba(26, 22, 18, 0.18)'}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <circle
            cx={0}
            cy={index < Math.round(progress * 5) ? 2 : 36}
            r={index < Math.round(progress * 5) ? 8 : 5}
            fill={index < Math.round(progress * 5) ? 'rgba(176, 58, 46, 0.82)' : 'rgba(26, 22, 18, 0.18)'}
          />
        </g>
      ))}
    </g>
  )
}

export default function BridgeConstructionAnimator({ steps }: BridgeConstructionAnimatorProps) {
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

  const bridgeNames = useMemo(() => Array.from(groupedSteps.keys()), [groupedSteps])
  const [activeBridge, setActiveBridge] = useState<string | null>(bridgeNames[0] ?? null)
  const [activeStep, setActiveStep] = useState(0)
  const [playing, setPlaying] = useState(true)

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

      <p className="bridge-construction__status">
        {currentStep
          ? `当前步骤：${activeBridge} · ${String(currentStep.step_order).padStart(2, '0')} · ${currentStep.title}`
          : '当前步骤：暂无'}
      </p>

      <div className="bridge-construction__layout">
        <div className="bridge-construction__stage">
          <svg className="viz-svg" viewBox="0 0 760 320" role="img" aria-label="桥梁施工步骤动画">
            <rect x="0" y="0" width="760" height="320" fill="rgba(255,255,255,0.55)" />
            <path
              d="M0 218 C 140 196 240 242 380 220 C 510 200 610 232 760 212 L 760 320 L 0 320 Z"
              fill="rgba(46, 82, 102, 0.08)"
            />
            <line x1="30" y1="224" x2="730" y2="224" stroke="rgba(46,82,102,0.42)" strokeWidth="2" />
            <StructureSketch structure={structure} progress={progress} />
          </svg>
        </div>

        <aside className="bridge-construction__detail">
          <div className="bridge-construction__detail-meta">
            <span>{formatBridgeFamilyLabel(structure)}</span>
            <strong>{currentStep?.duration_note ?? '工期未标注'}</strong>
          </div>
          <h4 className="bridge-construction__detail-title">{currentStep?.title ?? '暂无步骤'}</h4>
          <p className="bridge-construction__detail-desc">{currentStep?.description ?? '暂无步骤说明。'}</p>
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

      <ol className="bridge-construction__steps">
        {activeSteps.map((step, index) => (
          <li
            key={step.id}
            className={index === activeStep ? 'is-active' : ''}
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
          </li>
        ))}
      </ol>
    </div>
  )
}
