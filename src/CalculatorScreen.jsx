import { useMemo, useRef, useState, useCallback, useEffect } from 'react'
import { HyperFormula } from 'hyperformula'
import { CATEGORIES } from './formulaData'

const COLS = 10 // A..J
const ROWS = 20

// exact formula text -> { fn, desc, breakdown }, so the calculator can show
// the same "การถอดสูตร" explanation as the reference guide when a cell holds
// one of the known example formulas verbatim (e.g. right after "ลองคำนวณ")
const BREAKDOWN_BY_FORMULA = new Map(
  CATEGORIES.flatMap((cat) => cat.rows.map((row) => [row.formula, row]))
)
const colLetter = (c) => String.fromCharCode(65 + c)
const cellName = (r, c) => `${colLetter(c)}${r + 1}`

function emptyGrid() {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => ''))
}

function seedGrid() {
  const g = emptyGrid()
  // expense table (A:B) — used by SUM/AVERAGE/IF/text/istype examples
  g[0][0] = 'รายการ'; g[0][1] = 'จำนวนเงิน'
  g[1][0] = 'ค่าไฟ'; g[1][1] = '500'
  g[2][0] = 'ค่าน้ำ'; g[2][1] = '200'
  g[3][0] = 'ค่าเน็ต'; g[3][1] = '600'
  g[4][0] = 'รวม'; g[4][1] = '=SUM(B2:B4)'

  // product table (C:F) — used by lookup / multi-criteria examples
  g[0][2] = 'รหัส'; g[0][3] = 'สินค้า'; g[0][4] = 'หมวด'; g[0][5] = 'ราคา'
  g[1][2] = 'A01'; g[1][3] = 'ปากกา'; g[1][4] = 'เครื่องเขียน'; g[1][5] = '15'
  g[2][2] = 'A02'; g[2][3] = 'สมุด'; g[2][4] = 'เครื่องเขียน'; g[2][5] = '25'
  g[3][2] = 'A03'; g[3][3] = 'นม'; g[3][4] = 'เครื่องดื่ม'; g[3][5] = '20'
  g[4][2] = 'A04'; g[4][3] = 'น้ำส้ม'; g[4][4] = 'เครื่องดื่ม'; g[4][5] = '18'

  // search / criteria inputs for lookup examples
  g[6][2] = 'ค้นหารหัส:'; g[6][3] = 'A02'
  g[7][2] = 'เงื่อนไข1 (หมวด):'; g[7][3] = 'เครื่องดื่ม'
  g[8][2] = 'เงื่อนไข2 (สินค้า):'; g[8][3] = 'น้ำส้ม'

  // horizontal table for HLOOKUP
  g[10][2] = 'รหัส'; g[10][3] = 'A01'; g[10][4] = 'A02'; g[10][5] = 'A03'
  g[11][2] = 'ราคา'; g[11][3] = '15'; g[11][4] = '25'; g[11][5] = '5'

  // dates for date/time examples
  g[13][2] = 'วันเริ่ม:'; g[13][3] = '=DATE(2020,1,15)'
  g[14][2] = 'วันสิ้นสุด:'; g[14][3] = '=DATE(2026,8,7)'

  // cash flow for IRR (initial outlay then returns)
  g[15][2] = 'กระแสเงินสด:'; g[15][3] = '-100000'
  g[16][3] = '30000'
  g[17][3] = '35000'
  g[18][3] = '40000'
  g[19][3] = '45000'

  return g
}

function formatValue(v) {
  if (v === null || v === undefined) return ''
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'
  if (typeof v === 'object') return String(v.value ?? v)
  return String(v)
}

// HyperFormula requires TRUE()/FALSE() as calls; Excel users write bare TRUE/FALSE
// (e.g. =VLOOKUP(F2,A:D,3,FALSE)). Rewrite bare tokens outside quoted strings only.
function normalizeFormula(input) {
  if (!input.startsWith('=')) return input
  let out = ''
  let inString = false
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (ch === '"') {
      inString = !inString
      out += ch
      continue
    }
    if (!inString) {
      const rest = input.slice(i)
      const m = rest.match(/^(TRUE|FALSE)\b(?!\()/i)
      const prevChar = i > 0 ? input[i - 1] : ''
      if (m && !/[A-Za-z0-9_]/.test(prevChar)) {
        out += m[1].toUpperCase() + '()'
        i += m[1].length - 1
        continue
      }
    }
    out += ch
  }
  return out
}

function computeDisplay(hf) {
  const out = emptyGrid()
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      out[r][c] = formatValue(hf.getCellValue({ sheet: 0, row: r, col: c }))
  return out
}

export default function CalculatorScreen({ pendingFormula, onConsumePending, onBack }) {
  const hfRef = useRef(null)
  if (!hfRef.current) {
    hfRef.current = HyperFormula.buildFromArray(seedGrid(), { licenseKey: 'gpl-v3', useArrayArithmetic: true })
  }

  const [raw, setRaw] = useState(seedGrid)
  const [display, setDisplay] = useState(() => computeDisplay(hfRef.current))
  const [selected, setSelected] = useState({ r: 4, c: 1 })
  const [editing, setEditing] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [barCopied, setBarCopied] = useState(false)

  const commit = useCallback((r, c, value) => {
    hfRef.current.setCellContents({ sheet: 0, row: r, col: c }, [[normalizeFormula(value)]])
    setRaw((prev) => {
      const next = prev.map((row) => row.slice())
      next[r][c] = value
      return next
    })
    setDisplay(computeDisplay(hfRef.current))
  }, [])

  const startEdit = useCallback((r, c, initialValue) => {
    setSelected({ r, c })
    setEditing({ r, c })
    setEditValue(initialValue)
  }, [])

  useEffect(() => {
    if (pendingFormula) {
      // find an empty cell to drop the formula into. Search from the rightmost
      // column inward so "ลองคำนวณ" insertions land in the untouched scratch
      // columns (G–J) instead of the reference tables in A–F — landing inside
      // a table that a whole-column formula (e.g. D:D) reads from would create
      // a self-reference (#CYCLE!).
      let target = { r: selected.r, c: selected.c }
      outer: for (let c = COLS - 1; c >= 0; c--) {
        for (let r = 0; r < ROWS; r++) {
          if (!raw[r][c]) { target = { r, c }; break outer }
        }
      }
      startEdit(target.r, target.c, pendingFormula)
      onConsumePending()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFormula])

  const finishEdit = (commitChange) => {
    if (editing && commitChange) {
      commit(editing.r, editing.c, editValue)
    }
    setEditing(null)
  }

  const onCellKeyDown = (e, r, c) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      finishEdit(true)
      if (r + 1 < ROWS) setSelected({ r: r + 1, c })
    } else if (e.key === 'Escape') {
      setEditing(null)
    } else if (e.key === 'Tab') {
      e.preventDefault()
      finishEdit(true)
      if (c + 1 < COLS) setSelected({ r, c: c + 1 })
    }
  }

  const selectedName = useMemo(() => cellName(selected.r, selected.c), [selected])
  const selectedRaw = raw[selected.r][selected.c]
  // while editing, match the live text so the breakdown appears immediately
  // after "ลองคำนวณ" drops a formula in, before the user even commits it
  const matched = BREAKDOWN_BY_FORMULA.get(editing ? editValue : selectedRaw)

  return (
    <div className="calculator-screen">
      <div className="calc-topbar">
        <button className="back-btn" onClick={onBack}>← คู่มือ</button>
        <p className="calc-hint-inline">พิมพ์สูตรในเซลล์ได้เหมือน Excel</p>
      </div>

      <div className="formula-bar">
        <span className="cell-ref">{selectedName}</span>
        {editing ? (
          <input
            autoFocus
            className="formula-input"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); finishEdit(true) }
              if (e.key === 'Escape') { setEditing(null) }
            }}
            onBlur={() => finishEdit(true)}
            placeholder="พิมพ์ค่า หรือสูตร เช่น =SUM(B2:B4)"
          />
        ) : (
          <button
            type="button"
            className={'formula-input formula-display' + (barCopied ? ' copied' : '') + (selectedRaw ? '' : ' empty')}
            onClick={() => {
              if (!selectedRaw) {
                startEdit(selected.r, selected.c, selectedRaw)
                return
              }
              navigator.clipboard?.writeText(selectedRaw).catch(() => {})
              setBarCopied(true)
              setTimeout(() => setBarCopied(false), 900)
            }}
            onDoubleClick={() => startEdit(selected.r, selected.c, selectedRaw)}
            title={selectedRaw ? 'แตะเพื่อคัดลอก · ดับเบิลแตะเพื่อแก้ไข' : 'แตะเพื่อพิมพ์'}
          >
            {selectedRaw || 'พิมพ์ค่า หรือสูตร เช่น =SUM(B2:B4)'}
          </button>
        )}
      </div>

      {matched && (
        <div className="breakdown-panel">
          <span className="breakdown-fn">{matched.fn}</span>
          <p className="breakdown-text">{matched.breakdown}</p>
        </div>
      )}

      <div className="grid-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th className="corner"></th>
              {Array.from({ length: COLS }, (_, c) => (
                <th key={c}>{colLetter(c)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: ROWS }, (_, r) => (
              <tr key={r}>
                <th className="rowhead">{r + 1}</th>
                {Array.from({ length: COLS }, (_, c) => {
                  const isEditing = editing && editing.r === r && editing.c === c
                  const isSelected = selected.r === r && selected.c === c
                  return (
                    <td
                      key={c}
                      className={isSelected ? 'selected' : ''}
                      onClick={() => setSelected({ r, c })}
                      onDoubleClick={() => startEdit(r, c, raw[r][c])}
                    >
                      {isEditing ? (
                        <input
                          autoFocus
                          className="cell-input"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => onCellKeyDown(e, r, c)}
                          onBlur={() => finishEdit(true)}
                        />
                      ) : (
                        <div
                          className="cell-display"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === 'F2') startEdit(r, c, raw[r][c])
                          }}
                        >
                          {display[r][c]}
                        </div>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="hint">ดับเบิลคลิก หรือกด Enter ที่เซลล์เพื่อแก้ไข · กด Enter เพื่อยืนยันแล้วเลื่อนลง</p>
    </div>
  )
}
