import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import CasePage from './pages/CasePage'
import CaseDetailPage from './pages/CaseDetailPage'
import AboutPage from './pages/AboutPage'
import ContactPage from './pages/ContactPage'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/case" element={<CasePage />} />
        <Route path="/case/:slug" element={<CaseDetailPage />} />
        <Route path="/category/:slug" element={<CasePage filterType="category" />} />
        <Route path="/solution/:slug" element={<CasePage filterType="solution" />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Route>
    </Routes>
  )
}

export default App
