import Nav from './components/Nav'
import Hero from './components/Hero'
import ProblemSection from './components/ProblemSection'
import AffinitySection from './components/AffinitySection'
import SolutionSection from './components/SolutionSection'
import FeaturesIntro from './components/FeaturesIntro'
import FeaturesSlider from './components/FeaturesSlider'
import ArchitectureSection from './components/ArchitectureSection'
import StrengthsSection from './components/StrengthsSection'
import ResultsSection from './components/ResultsSection'
import PricingSection from './components/PricingSection'
import CostSection from './components/CostSection'
import CtaSection from './components/CtaSection'
import CtaBanner from './components/CtaBanner'
import FaqSection from './components/FaqSection'
import Footer from './components/Footer'
import { useScrollReveal } from './hooks/useScrollReveal'

function App() {
  useScrollReveal()

  return (
    <>
      <Nav />
      <Hero />
      <ProblemSection />
      <AffinitySection />
      <SolutionSection />
      <FeaturesIntro />
      <FeaturesSlider />
      <ArchitectureSection />
      <StrengthsSection />
      <ResultsSection />
      <PricingSection />
      <CostSection />
      <CtaSection />
      <FaqSection />
      <CtaBanner />
      <Footer />
    </>
  )
}

export default App
