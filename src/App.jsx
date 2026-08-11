import { useState } from 'react'
import ReferenceScreen from './ReferenceScreen'
import CalculatorScreen from './CalculatorScreen'
import { CATEGORIES } from './formulaData'
import './App.css'

export default function App() {
  const [screen, setScreen] = useState('reference')
  const [pendingFormula, setPendingFormula] = useState(null)
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0].id)

  const handleTryFormula = (formula) => {
    setPendingFormula(formula)
    setScreen('calculator')
  }

  return (
    <div className="app">
      <header className="topbar">
        <svg className="ink-doodle" viewBox="0 0 60 60" fill="none" aria-hidden="true">
          <path
            d="M12,14 Q30,9 46,14 Q33,23 26,30 Q33,37 46,46 Q30,51 12,46"
            stroke="var(--ink)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <p className="eyebrow">Excel Formula App · Prototype</p>
        <h1>คู่มือสูตร Excel</h1>
      </header>

      <nav className="tabs">
        <button
          className={'tab' + (screen === 'reference' ? ' active' : '')}
          onClick={() => setScreen('reference')}
        >
          คู่มือ
        </button>
        <button
          className={'tab' + (screen === 'calculator' ? ' active' : '')}
          onClick={() => setScreen('calculator')}
        >
          คำนวณ
        </button>
      </nav>

      {screen === 'reference' ? (
        <ReferenceScreen
          onTryFormula={handleTryFormula}
          activeCat={activeCategory}
          onCategoryChange={setActiveCategory}
        />
      ) : (
        <CalculatorScreen
          pendingFormula={pendingFormula}
          onConsumePending={() => setPendingFormula(null)}
          onBack={() => setScreen('reference')}
        />
      )}
    </div>
  )
}
