function Nav() {
  return (
    <nav>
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
