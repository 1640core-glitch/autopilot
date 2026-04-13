import './index.css'
import { useScrollReveal } from './hooks/useScrollReveal'
import Nav from './components/Nav'
import Hero from './components/Hero'
import ProblemSection from './components/ProblemSection'
import AffinitySection from './components/AffinitySection'
import FeaturesIntro from './components/FeaturesIntro'
import FeaturesSlider from './components/FeaturesSlider'
import ArchitectureSection from './components/ArchitectureSection'
import StrengthsSection from './components/StrengthsSection'
import ResultsSection from './components/ResultsSection'
import CostSection from './components/CostSection'
import CtaSection from './components/CtaSection'
import FaqSection from './components/FaqSection'
import Footer from './components/Footer'

function App() {
  useScrollReveal()

  return (
    <>
      <Nav />
      <Hero />
      <ProblemSection />
      <AffinitySection />
      <FeaturesIntro />
      <FeaturesSlider />
      <ArchitectureSection />
      <StrengthsSection />
      <ResultsSection />
      <CostSection />
      <CtaSection />
      <FaqSection />
      <Footer />
    </>
  )
}

export default App
