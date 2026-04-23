import { useState } from 'react'

const NAV_LINKS = ['About', 'Future', 'Price', 'FAQ', 'Contact', 'Login']

function NavCtaButton() {
  return (
    <a
      href="#contact"
      className="relative overflow-hidden rounded-full px-6 py-2.5 text-white font-bold text-sm whitespace-nowrap inline-flex items-center"
      style={{ background: 'linear-gradient(90deg, #002a72, #00c3ff)' }}
    >
      <span className="relative z-10">無料体験の予約はこちら</span>
      <img
        src="/assets/hero/btn-texture.png"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-50 mix-blend-overlay pointer-events-none"
      />
    </a>
  )
}

function Nav() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md"
      style={{ background: 'rgba(17,17,17,0.9)' }}
    >
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
        <a href="/" className="flex-shrink-0">
          <img src="/assets/hero/logo-nav.svg" alt="Hellas" className="h-8 object-contain" />
        </a>
        {/* Desktop nav links */}
        <div className="hidden md:flex items-center gap-8">
          <div className="flex items-center gap-6">
            {NAV_LINKS.map(link => (
              <a
                key={link}
                href={`#${link.toLowerCase()}`}
                className="text-white hover:opacity-70 transition-opacity"
                style={{ fontFamily: "'Roboto Mono', monospace", fontSize: '18px' }}
              >
                {link}
              </a>
            ))}
          </div>
          <NavCtaButton />
        </div>
        {/* Mobile hamburger button */}
        <button
          type="button"
          className="md:hidden text-white text-2xl p-2 leading-none"
          aria-label="メニューを開く"
          onClick={() => setMenuOpen(prev => !prev)}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>
      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div
          className="md:hidden flex flex-col gap-4 px-6 py-6"
          style={{ background: 'rgba(17,17,17,0.97)' }}
        >
          {NAV_LINKS.map(link => (
            <a
              key={link}
              href={`#${link.toLowerCase()}`}
              className="text-white hover:opacity-70 transition-opacity"
              style={{ fontFamily: "'Roboto Mono', monospace", fontSize: '18px' }}
              onClick={() => setMenuOpen(false)}
            >
              {link}
            </a>
          ))}
          <div className="pt-2">
            <NavCtaButton />
          </div>
        </div>
      )}
    </nav>
  )
}

export default Nav
