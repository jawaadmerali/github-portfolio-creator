import { useState } from 'react'
import GeneratorPage from './components/GeneratorPage.jsx'
import PortfolioPage from './components/PortfolioPage.jsx'

export default function App() {
  const [portfolio, setPortfolio] = useState(null)
  const [view, setView] = useState('generator') // 'generator' | 'portfolio'

  const handleGenerated = (data) => {
    setPortfolio(data)
    setView('portfolio')
  }

  const handleBack = () => {
    setView('generator')
  }

  if (view === 'portfolio' && portfolio) {
    return <PortfolioPage data={portfolio} onBack={handleBack} />
  }

  return <GeneratorPage onGenerated={handleGenerated} />
}
