import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { cases } from '../data/cases'

const SLIDES = [
  {
    label: 'Blockchain Use Cases',
    title: 'NEW CHAIN LAB',
    subtitle:
      'Web3とブロックチェーンの社会実装を進めるアーリーワークスが、\n新規事業開発に役立つ100以上のユースケースを公開しています。',
    className: 'hero-slide-1',
  },
  {
    label: 'Web3 × Business',
    title: 'USE CASE LIBRARY',
    subtitle:
      '業界別・課題別に整理されたユースケースで、\nあなたのビジネスへの適用イメージを具体化します。',
    className: 'hero-slide-2',
  },
  {
    label: 'Real-World Adoption',
    title: 'BUILD THE FUTURE',
    subtitle:
      'サプライチェーン、金融、医療、エネルギーなど\n多様な業界でのブロックチェーン社会実装事例を紹介。',
    className: 'hero-slide-3',
  },
]

export default function HomePage() {
  const [current, setCurrent] = useState(0)

  const published = cases.filter((c) => c.status === 'published')
  const featured = published.slice(0, 6)

  const next = useCallback(() => {
    setCurrent((v) => (v + 1) % SLIDES.length)
  }, [])

  const prev = useCallback(() => {
    setCurrent((v) => (v - 1 + SLIDES.length) % SLIDES.length)
  }, [])

  useEffect(() => {
    const timer = setInterval(next, 5000)
    return () => clearInterval(timer)
  }, [next])

  return (
    <>
      <div className="hero-carousel">
        <div
          className="hero-slides"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {SLIDES.map((slide, i) => (
            <div key={i} className={`hero-slide ${slide.className}`}>
              <div className="hero-inner">
                <span className="hero-label">{slide.label}</span>
                <h1 className="hero-title">{slide.title}</h1>
                <p className="hero-subtitle">
                  {slide.subtitle.split('\n').map((line, j) => (
                    <span key={j}>
                      {line}
                      {j < slide.subtitle.split('\n').length - 1 && <br />}
                    </span>
                  ))}
                </p>
                <Link to="/case" className="hero-cta-btn">
                  事例を見る
                </Link>
              </div>
            </div>
          ))}
        </div>

        <button className="carousel-arrow prev" onClick={prev} aria-label="前へ">
          &#8249;
        </button>
        <button className="carousel-arrow next" onClick={next} aria-label="次へ">
          &#8250;
        </button>

        <div className="carousel-dots">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              className={`carousel-dot${i === current ? ' active' : ''}`}
              onClick={() => setCurrent(i)}
              aria-label={`スライド ${i + 1}`}
            />
          ))}
        </div>
      </div>

      <section className="section stats-section">
        <div className="section-inner">
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-number">{published.length}</span>
              <span className="stat-label">公開ユースケース</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">
                {new Set(published.flatMap((c) => c.industries)).size}
              </span>
              <span className="stat-label">対応業界</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">
                {new Set(published.flatMap((c) => c.solutions)).size}
              </span>
              <span className="stat-label">ソリューション</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section case-overview">
        <div className="section-inner">
          <span className="section-label">Featured</span>
          <h2 className="section-title">CASE</h2>
          <p className="section-description">
            さまざまな業界におけるブロックチェーン活用事例をご紹介
          </p>
          <div className="case-grid">
            {featured.map((c) => (
              <Link to={`/case/${c.slug}`} key={c.id} className="case-card">
                <div className="case-card-cover" data-type={c.dataType}>
                  {c.coverImage && <img src={c.coverImage} alt="" />}
                </div>
                <div className="case-card-body">
                  <div className="case-card-tags">
                    <span className="case-card-tag data-type">{c.dataType}</span>
                    {c.industries.slice(0, 2).map((ind) => (
                      <span key={ind} className="case-card-tag industry">{ind}</span>
                    ))}
                  </div>
                  <h3 className="case-card-title">{c.title}</h3>
                  <p className="case-card-client">{c.clientSummary}</p>
                </div>
              </Link>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 44 }}>
            <Link to="/case" className="view-all-link">
              すべての事例を見る →
            </Link>
          </div>
        </div>
      </section>

      <section className="section cta">
        <div className="section-inner">
          <h2 className="cta-title">Web3の導入をご検討ですか？</h2>
          <p className="cta-description">お気軽にお問い合わせください</p>
          <Link to="/contact" className="cta-btn">CONTACT</Link>
        </div>
      </section>
    </>
  )
}
