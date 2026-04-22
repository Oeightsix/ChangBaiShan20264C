import React, { useMemo, useState } from 'react'
import type { RoofTypeItem } from '../../types/data'

interface RoofRankGameProps {
  items: RoofTypeItem[]
}

function shuffle<T>(values: T[]) {
  const copy = [...values]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const temp = copy[index]
    copy[index] = copy[swapIndex]
    copy[swapIndex] = temp
  }
  return copy
}

function checkOrder(items: RoofTypeItem[]) {
  let correct = 0
  for (let index = 0; index < items.length; index += 1) {
    const next = items[index]
    if (!next) continue
    if (index === 0 || next.level >= items[index - 1].level) {
      correct += 1
    }
  }
  return correct
}

export default function RoofRankGame({ items }: RoofRankGameProps) {
  const canonical = useMemo(() => [...items].sort((a, b) => a.level - b.level), [items])
  const [ordered, setOrdered] = useState<RoofTypeItem[]>(() => shuffle(canonical))
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)

  if (canonical.length === 0) {
    return <div className="viz-empty-state">屋顶等级数据为空，无法开始排序游戏。</div>
  }

  const score = checkOrder(ordered)
  const allCorrect = ordered.every((item, index) => item.level === canonical[index].level)

  return (
    <div className="roof-rank-game">
      <div className="roof-rank-game__head">
        <p className="roof-rank-game__kicker">Installation 12 · Gamified</p>
        <h4>你来排屋顶等级</h4>
        <p>把下列屋顶从“礼制最高”排到“等级较低”（可拖拽排序）。</p>
      </div>

      <div className="roof-rank-game__actions">
        <button
          type="button"
          className="roof-rank-game__btn"
          onClick={() => {
            setOrdered(shuffle(canonical))
            setChecked(false)
          }}
        >
          重新洗牌
        </button>
        <button
          type="button"
          className="roof-rank-game__btn"
          onClick={() => {
            setChecked(true)
          }}
        >
          检查排序
        </button>
        <button
          type="button"
          className="roof-rank-game__btn"
          onClick={() => {
            setOrdered(canonical)
            setChecked(true)
          }}
        >
          自动纠正
        </button>
      </div>

      <ul className="roof-rank-game__list">
        {ordered.map((item, index) => {
          const isCorrect = canonical[index]?.level === item.level
          const displayState =
            checked && isCorrect ? 'is-correct' : checked && !isCorrect ? 'is-wrong' : ''

          return (
            <li
              key={`${item.name}-${item.level}`}
              className={`roof-rank-game__item ${displayState}`}
              draggable
              onDragStart={() => setDraggingIndex(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (draggingIndex === null || draggingIndex === index) return
                const next = [...ordered]
                const [dragged] = next.splice(draggingIndex, 1)
                next.splice(index, 0, dragged)
                setOrdered(next)
                setDraggingIndex(null)
                setChecked(false)
              }}
            >
              <span className="roof-rank-game__index">{String(index + 1).padStart(2, '0')}</span>
              <strong>{item.name}</strong>
              <em>{`等级 ${item.level}`}</em>
            </li>
          )
        })}
      </ul>

      <div className={`roof-rank-game__result ${checked ? 'is-visible' : ''}`}>
        <p>{`当前命中 ${score}/${ordered.length}`}</p>
        <p>{allCorrect ? '排序正确：已完成装置 12 交互目标。' : '还有位置不对，继续拖拽调整。'}</p>
      </div>
    </div>
  )
}
