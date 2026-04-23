import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Nav from './components/Nav'
import Hero from './components/Hero'
import IntroductionSection from './components/IntroductionSection'
import PainSection from './components/PainSection'
import SolutionSection from './components/SolutionSection'
import CostSection from './components/CostSection'
import ContactSection from './components/ContactSection'
import Footer from './components/Footer'
import ContactPage from './pages/ContactPage'
import LoginPage from './pages/LoginPage'

function TopPage() {
  return (
    <>
      <Nav />
      <Hero />
      <IntroductionSection />
      <PainSection />
      <SolutionSection />
      <CostSection />
      <ContactSection />
      <Footer />
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<TopPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
