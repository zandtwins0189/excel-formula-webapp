import { useMemo, useState } from 'react'
import { CATEGORIES } from './formulaData'

function FormulaChip({ text, onCopied }) {
  const [copied, setCopied] = useState(false)
  return (
    <code
      className={'formula-chip' + (copied ? ' copied' : '')}
      onClick={(e) => {
        e.stopPropagation()
        navigator.clipboard?.writeText(text).catch(() => {})
        setCopied(true)
        onCopied?.()
        setTimeout(() => setCopied(false), 900)
      }}
    >
      {text}
    </code>
  )
}

function FormulaCard({ row, onTry }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className={'formula-card' + (expanded ? ' expanded' : '')}>
      <button className="card-head" onClick={() => setExpanded((v) => !v)}>
        <span className="fn-name">{row.fn}</span>
        <span className="chevron">{expanded ? '−' : '+'}</span>
      </button>
      <FormulaChip text={row.formula} />
      <p className="card-desc">{row.desc}</p>
      {expanded && <p className="card-breakdown">{row.breakdown}</p>}
      <button className="try-btn" onClick={() => onTry(row.formula)}>
        ลองคำนวณ →
      </button>
    </div>
  )
}

export default function ReferenceScreen({ onTryFormula, activeCat, onCategoryChange }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return CATEGORIES.find((c) => c.id === activeCat).rows.map((r) => ({ ...r, cat: activeCat }))
    const out = []
    CATEGORIES.forEach((cat) => {
      cat.rows.forEach((r) => {
        if (r.fn.toLowerCase().includes(q) || r.desc.includes(q)) out.push({ ...r, cat: cat.id })
      })
    })
    return out
  }, [activeCat, query])

  return (
    <div className="reference-screen">
      <div className="search-bar">
        <input
          type="text"
          placeholder="ค้นหาสูตร เช่น sum, if, vlookup"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {!query && (
        <div className="cat-chips">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              className={'chip' + (c.id === activeCat ? ' active' : '')}
              onClick={() => onCategoryChange(c.id)}
            >
              {c.title}
            </button>
          ))}
        </div>
      )}

      {!query && (
        <p className="cat-desc">{CATEGORIES.find((c) => c.id === activeCat).desc}</p>
      )}

      <div className="card-list">
        {filtered.length === 0 && <p className="empty">ไม่พบสูตรที่ค้นหา</p>}
        {filtered.map((row) => (
          <FormulaCard key={row.cat + row.fn} row={row} onTry={onTryFormula} />
        ))}
      </div>
    </div>
  )
}
