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
            <NavLink to="/about">Earlyworksについて</NavLink>
            <NavLink to="/case">事例一覧</NavLink>
            <NavLink to="/contact">お問い合わせ</NavLink>
            <NavLink to="/registration" className="header-contact-btn">
              会員登録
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
        <NavLink to="/about" onClick={() => setOpen(false)}>Earlyworksについて</NavLink>
        <NavLink to="/case" onClick={() => setOpen(false)}>事例一覧</NavLink>
        <NavLink to="/contact" onClick={() => setOpen(false)}>お問い合わせ</NavLink>
        <NavLink to="/registration" onClick={() => setOpen(false)}>会員登録</NavLink>
      </nav>
    </>
  )
}
