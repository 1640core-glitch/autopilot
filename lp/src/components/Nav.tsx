import { useState, useEffect } from 'react'

function Nav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className={scrolled ? 'scrolled' : ''}>
      <div className="inner">
        <div className="nav-logo"><img src="/images/logo-nav.png" alt="Hellas" /></div>
        <div className="nav-links">
          <a href="#features">機能</a>
          <a href="#sec-arch">特徴</a>
          <a href="#faq">FAQ</a>
          <a href="#cta" className="nav-cta">お問い合わせ</a>
        </div>
      </div>
    </nav>
  )
}

export default Nav
