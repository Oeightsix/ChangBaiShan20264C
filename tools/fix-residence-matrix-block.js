/* eslint-disable no-console */
const fs = require('fs')

const path = 'frontend/src/components/visualizations/ResidenceClimateMatrix.tsx'
let s = fs.readFileSync(path, 'utf8')

// Replace the entire matrix-grid block up to (but not including) the detail aside.
// This file has previously picked up some garbled characters, so we match structurally.
const pattern = /\n\s*<div className="res-matrix-grid">[\s\S]*?\n\s*<\/div>\n\n\s*<aside className="res-matrix-detail"/m

const newBlockLines = [
  '',
  '        <div className="res-matrix-bracket" aria-label="气候 × 形制 5×5 矩阵">',
  '          <div className="res-matrix-grid">',
  '            <div className="res-matrix-corner">',
  '              <div className="res-matrix-corner__title">5×5 关联矩阵</div>',
  '              <div className="res-matrix-corner__axes">',
  '                <span>行: 气候环境带</span>',
  '                <span>列: 形制变量</span>',
  '              </div>',
  '            </div>',
  '            {FORM_COLUMNS.map((column) => (',
  '              <div key={column.key} className="res-matrix-col-head">',
  '                <strong>{column.label}</strong>',
  '                <span>{column.note}</span>',
  '              </div>',
  '            ))}',
  '',
  '            {CLIMATE_ROWS.map((row) => (',
  '              <React.Fragment key={row.key}>',
  '                <div className={`res-matrix-row-head${externalFocusRow === row.key ? \' is-external-focus\' : \'\'}`}>',
  '                  <strong>{row.label}</strong>',
  '                  <span>{row.note}</span>',
  '                </div>',
  '                {FORM_COLUMNS.map((column) => {',
  '                  const key = `${row.key}:${column.key}`',
  '                  const cell = matrix.get(key)',
  '                  const isEmpty = (cell?.sampleCount ?? 0) === 0',
  '                  const isExternalRowFocus = externalFocusRow === row.key',
  '                  const isHovered = Boolean(hoveredCell && (hoveredCell.row === row.key || hoveredCell.col === column.key))',
  '                  const isSelected = selectedCell?.row === row.key && selectedCell?.col === column.key',
  '                  const intensity = isEmpty ? \'0\' : ((cell?.score ?? 0) / 100).toFixed(2)',
  '',
  '                  return (',
  '                    <button',
  '                      key={key}',
  '                      type="button"',
  '                      className={`res-matrix-cell${isHovered ? \' is-hovered\' : \'\'}${isSelected ? \' is-selected\' : \'\'}${isExternalRowFocus ? \' is-external-focus\' : \'\'}${isEmpty ? \' is-empty\' : \'\'}`}',
  '                      style={{ [\'--cell-alpha\' as string]: intensity }}',
  '                      onMouseEnter={() => setHoveredCell({ row: row.key, col: column.key })}',
  '                      onMouseLeave={() => setHoveredCell(null)}',
  '                      onClick={() => setSelectedCell({ row: row.key, col: column.key })}',
  '                    >',
  '                      {isEmpty ? (',
  '                        <>',
  '                          <div className="res-matrix-cell__tag" style={{ opacity: 0.4 }}>{column.label}</div>',
  '                          <div className="res-matrix-cell__empty">—</div>',
  '                          <div className="res-matrix-cell__metric" style={{ opacity: 0.4 }}>暂无样本</div>',
  '                        </>',
  '                      ) : (',
  '                        <>',
  '                          <div className="res-matrix-cell__tag">{column.label}</div>',
  '                          <FormSketch formKey={column.key} />',
  '                          <div className="res-matrix-cell__value">{cell?.score ?? 0}</div>',
  '                          <div className="res-matrix-cell__metric">',
  '                            {cell?.triggerCount ?? 0}/{cell?.sampleCount ?? 0} 触发',
  '                          </div>',
  '                        </>',
  '                      )}',
  '                    </button>',
  '                  )',
  '                })}',
  '              </React.Fragment>',
  '            ))}',
  '          </div>',
  '        </div>',
  '',
  '        <aside className="res-matrix-detail"',
]

const replacement = newBlockLines.join('\n')

if (!pattern.test(s)) {
  console.error('Could not find matrix block to replace in', path)
  process.exit(1)
}

s = s.replace(pattern, replacement)

// Fix common garbled strings in the detail panel area while we are here.
s = s.replace(/aria-label="[^"]*"/g, 'aria-label="矩阵说明面板"')
s = s.replace(/ 脳 /g, ' × ')
s = s.replace(/瑙\?彂/g, '触发')
s = s.replace(/鏆傛棤/g, '暂无')
s = s.replace(/鏍\?湰/g, '样本')
s = s.replace(/鐪\?唤/g, '省份')
s = s.replace(/鎸\?暟/g, '指数')

fs.writeFileSync(path, s, 'utf8')
console.log('OK:', path)

