import React, { useEffect, useState } from 'react'

interface BridgeConstructionAnimatorProps {
  steps: string[]
}

export default function BridgeConstructionAnimator({ steps }: BridgeConstructionAnimatorProps) {
  const [activeStep, setActiveStep] = useState(0)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    if (!playing || steps.length === 0) return

    const timer = window.setInterval(() => {
      setActiveStep((previous) => (previous >= steps.length - 1 ? 0 : previous + 1))
    }, 1300)

    return () => window.clearInterval(timer)
  }, [playing, steps.length])

  if (steps.length === 0) {
    return <div className="viz-empty-state">赵州桥施工步骤数据为空。</div>
  }

  return (
    <div className="bridge-construction">
      <div className="bridge-construction__head">
        <p className="bridge-construction__kicker">Installation 04 · Process Animation</p>
        <h4>赵州桥架设过程动画</h4>
        <p>{`当前步骤：${steps[activeStep]}`}</p>
      </div>

      <div className="bridge-construction__stage">
        <svg className="viz-svg" viewBox="0 0 760 260" role="img" aria-label="赵州桥施工步骤动画">
          <rect x="0" y="0" width="760" height="260" fill="rgba(255,255,255,0.55)" />
          <line x1="40" y1="210" x2="720" y2="210" stroke="rgba(46,82,102,0.42)" strokeWidth="2" />

          <path
            d="M140 210 Q380 72 620 210"
            fill="none"
            stroke="rgba(46,82,102,0.86)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="860"
            strokeDashoffset={Math.max(0, 860 - (activeStep + 1) * 108)}
          />

          {steps.map((step, index) => {
            const x = 80 + (index * 600) / Math.max(steps.length - 1, 1)
            const isActive = index <= activeStep
            return (
              <g key={`${step}-${index}`}>
                <line
                  x1={x}
                  y1="210"
                  x2={x}
                  y2={isActive ? 120 : 172}
                  stroke={isActive ? 'rgba(176,58,46,0.82)' : 'rgba(26,22,18,0.2)'}
                  strokeWidth={isActive ? 2.2 : 1.2}
                />
                <circle
                  cx={x}
                  cy={isActive ? 120 : 172}
                  r={isActive ? 7.5 : 5}
                  fill={isActive ? 'rgba(176,58,46,0.82)' : 'rgba(26,22,18,0.2)'}
                />
                <text x={x} y={isActive ? 106 : 194} textAnchor="middle" className="bridge-construction__text">
                  {String(index + 1).padStart(2, '0')}
                </text>
              </g>
            )
          })}
        </svg>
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
        {steps.map((step, index) => (
          <li
            key={`${step}-label`}
            className={index === activeStep ? 'is-active' : ''}
            onMouseEnter={() => {
              setPlaying(false)
              setActiveStep(index)
            }}
          >
            <span>{String(index + 1).padStart(2, '0')}</span>
            <p>{step}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
