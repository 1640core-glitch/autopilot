import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

export default function Header() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="header-logo" onClick={() => setOpen(false)}>
            NEW CHAIN LAB
          </Link>
          <nav className="header-nav">
            <NavLink to="/service">SERVICE</NavLink>
            <NavLink to="/case">CASE</NavLink>
            <NavLink to="/about">ABOUT</NavLink>
            <NavLink to="/contact" className="header-contact-btn">
              CONTACT
            </NavLink>
          </nav>
          <button
            className={`hamburger${open ? ' open' : ''}`}
            aria-label="メニュー"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="hamburger-line" />
            <span className="hamburger-line" />
            <span className="hamburger-line" />
          </button>
        </div>
      </header>

      <div className={`mobile-overlay${open ? ' open' : ''}`} onClick={() => setOpen(false)} />
      <nav className={`mobile-nav${open ? ' open' : ''}`}>
        <NavLink to="/service" onClick={() => setOpen(false)}>SERVICE</NavLink>
        <NavLink to="/case" onClick={() => setOpen(false)}>CASE</NavLink>
        <NavLink to="/about" onClick={() => setOpen(false)}>ABOUT</NavLink>
        <NavLink to="/contact" onClick={() => setOpen(false)}>CONTACT</NavLink>
      </nav>
    </>
  )
}
