function Hero() {
  return (
    <section className="hero" id="top">
      <canvas id="hero-canvas"></canvas>
      <div className="hero-inner">
        <div className="hero-logo rv v"><img src="/images/logo-hero.png" alt="Hellas" /></div>
        <p className="hero-tagline rv v">HELL LESS, BUILD MORE</p>
        <div className="hero-divider rv v"></div>
        <p className="hero-desc rv v">地獄を減らせ、創造を増やせ。</p>
        <p className="hero-sub rv v">開発組織を再定義する AI統治モデル</p>
        <div className="hero-btns rv v">
          <a href="#cta" className="btn-p">まずは話を聞く</a>
          <a href="#features" className="btn-s">3分で概要を見る →</a>
        </div>
        <div className="scroll-ind rv v">↓ scroll</div>
      </div>
    </section>
  )
}

export default Hero
