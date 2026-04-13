function FeaturesIntro() {
  return (
    <section className="zone-blue" id="features-intro" style={{ paddingBottom: 0 }}>
      <div className="w" style={{ textAlign: 'center' }}>
        <div className="rv">
          <div className="feat-intro-logo"><img src="/images/logo-feat-intro.png" alt="Hellas" /></div>
          <p style={{ fontSize: '.95rem', color: 'var(--text)', marginTop: '.8rem', fontWeight: 500 }}>AIが"救世主"になるための<strong style={{ color: '#5b9cff' }}> 3つの機能</strong></p>
          <p style={{ fontSize: '.82rem', color: 'var(--text-2)', marginTop: '.4rem', maxWidth: '560px', marginLeft: 'auto', marginRight: 'auto' }}>非エンジニアでも曖昧な指示で開発でき、設計→実装→レビュー→修正を自律的に回し続け、開発規模が拡大しても構造が崩れない。</p>
        </div>
      </div>
    </section>
  )
}

export default FeaturesIntro
