import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cases, heroCases, recommendedCases, notableCases } from '../data/cases'
import type { Case } from '../data/cases'

const HERO_IMAGES: Record<string, string> = {
  'trusted-gourmet-platform': '/images/top/s-1200x750_v-fms_webp_0acc2d05-61b1-4049-9c7b-920d21383f1a_middle.webp',
  'student-event-digital-certificate': '/images/top/s-1200x750_v-fms_webp_0dc2f28c-b5f8-4c5b-b8f4-68f79b0b8573_middle.webp',
  'food-origin-traceability': '/images/top/s-1200x750_v-fms_webp_14ad85dc-7b2f-423f-b8ae-e08b3fb14b97_middle.webp',
  'ai-blockchain-tourism': '/images/top/s-1200x750_v-fms_webp_2351d4c2-1692-4d7d-9551-3494f8723002_middle.webp',
  'green-token-pbm': '/images/top/s-1200x750_v-fms_webp_29770f23-3182-445e-a243-c1f8dcb923c3_middle.webp',
  'online-rental-contract': '/images/top/s-1200x750_v-fms_webp_3f191133-0cdf-4aa4-bdfa-fec2d9ea6ce3_middle.webp',
}

const POPULAR_SLUGS = [
  'melon-supply-chain',
  'digital-diploma',
  'local-railway-ecosystem',
  'forest-carbon-credit',
  'ai-dev-revenue',
]

const INDUSTRIES = [
  { slug: 'finance', label: 'ファイナンス' },
  { slug: 'payment', label: '決済' },
  { slug: 'ticket', label: 'チケット・クーポン' },
  { slug: 'ad', label: '広告' },
  { slug: 'retail', label: '小売・飲食' },
  { slug: 'entertainment', label: 'エンタメ' },
  { slug: 'travel', label: '観光・旅行' },
  { slug: 'realestate', label: '不動産' },
  { slug: 'logistics', label: 'ロジスティクス' },
  { slug: 'infrastructure', label: 'インフラ' },
  { slug: 'wellbeing', label: '教育・健康・環境' },
]

const SOLUTIONS = [
  { slug: 'tob', label: 'toB' },
  { slug: 'toc', label: 'toC' },
  { slug: 'costcut', label: 'コスト削減' },
  { slug: 'opBoost', label: 'オペレーション効率化' },
  { slug: 'engageup', label: 'エンゲージメント向上' },
  { slug: 'newcatch', label: '新規顧客獲得' },
  { slug: 'upsellmax', label: '顧客単価アップ' },
]

export default function HomePage() {
  const [current, setCurrent] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true)
  const [keyword, setKeyword] = useState('')
  const navigate = useNavigate()

  const popularCases = POPULAR_SLUGS.map(slug => cases.find(c => c.slug === slug)).filter((c): c is Case => !!c)

  const next = useCallback(() => {
    setCurrent(v => (v + 1) % heroCases.length)
  }, [])

  const prev = useCallback(() => {
    setCurrent(v => (v - 1 + heroCases.length) % heroCases.length)
  }, [])

  useEffect(() => {
    if (!isPlaying) return
    const timer = setInterval(next, 5000)
    return () => clearInterval(timer)
  }, [next, isPlaying])

  const handleKeywordSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (keyword.trim()) {
      navigate(`/case?q=${encodeURIComponent(keyword.trim())}`)
    }
  }

  return (
    <>
      {/* 1. Hero Carousel */}
      <div className="top-hero-carousel">
        <div
          className="top-hero-slides"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {heroCases.map((c, i) => (
            <div key={i} className="top-hero-slide">
              <img
                src={HERO_IMAGES[c.slug] || ''}
                alt={c.title}
                className="top-hero-img"
              />
              <div className="top-hero-overlay" />
              <Link to={`/case/${c.slug}`} className="top-hero-content">
                <div className="top-hero-badges">
                  <span className="top-hero-case-label">CASE</span>
                  <span className="top-hero-new-badge">NEW</span>
                </div>
                <div className="top-hero-tags">
                  {c.industries.slice(0, 2).map(ind => (
                    <span key={ind} className="top-hero-tag">{ind}</span>
                  ))}
                </div>
                <h2 className="top-hero-title">{c.title}</h2>
              </Link>
            </div>
          ))}
        </div>

        <button className="carousel-arrow prev" onClick={prev} aria-label="前へ">&#8249;</button>
        <button className="carousel-arrow next" onClick={next} aria-label="次へ">&#8250;</button>
        <button
          className="carousel-pause"
          onClick={() => setIsPlaying(p => !p)}
          aria-label={isPlaying ? '一時停止' : '再生'}
        >
          {isPlaying ? '⏸' : '▶'}
        </button>

        <div className="carousel-dots">
          {heroCases.map((_, i) => (
            <button
              key={i}
              className={`carousel-dot${i === current ? ' active' : ''}`}
              onClick={() => setCurrent(i)}
              aria-label={`スライド ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* 2. Popular TOP5 */}
      <section className="section popular-section">
        <div className="section-inner">
          <div className="popular-header">
            <span className="popular-label">POPULAR CASES</span>
            <h2 className="popular-title">会員が選ぶ人気事例TOP5</h2>
          </div>
          <ol className="popular-list">
            {popularCases.map((c, i) => (
              <li key={c.slug} className="popular-item">
                <span className={`popular-rank popular-rank-${i + 1}`}>{i + 1}</span>
                {c.status === 'gated' ? (
                  <div className="popular-gated">
                    <p className="popular-gate-msg">この記事を確認するには会員登録が必要です</p>
                    <Link to="/registration" className="popular-register-btn">会員登録をする</Link>
                  </div>
                ) : (
                  <Link to={`/case/${c.slug}`} className="popular-content">
                    <div className="popular-tags">
                      {c.industries.slice(0, 2).map(ind => (
                        <span key={ind} className="case-card-tag industry">{ind}</span>
                      ))}
                    </div>
                    <span className="popular-case-title">{c.title}</span>
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. Search */}
      <section className="section search-section">
        <div className="section-inner">
          <div className="search-group">
            <h3 className="search-group-title">業界から探す</h3>
            <div className="search-btn-group">
              {INDUSTRIES.map(ind => (
                <Link key={ind.slug} to={`/category/${ind.slug}`} className="search-tag-btn">
                  {ind.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="search-group">
            <h3 className="search-group-title">ソリューションから探す</h3>
            <div className="search-btn-group">
              {SOLUTIONS.map(sol => (
                <Link key={sol.slug} to={`/solution/${sol.slug}`} className="search-tag-btn">
                  {sol.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="search-group">
            <h3 className="search-group-title">キーワードから探す</h3>
            <form className="keyword-form" onSubmit={handleKeywordSearch}>
              <input
                type="text"
                className="keyword-input"
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                placeholder="キーワードを入力"
              />
              <button type="submit" className="keyword-submit">検索</button>
            </form>
          </div>
        </div>
      </section>

      {/* 4. Recommended Cases */}
      <section className="section">
        <div className="section-inner">
          <h2 className="jp-section-title">おすすめ事例</h2>
          <p className="section-description">会員登録不要でご覧いただけます</p>
          <div className="case-grid">
            {recommendedCases.map(c => (
              <Link to={`/case/${c.slug}`} key={c.id} className="case-card">
                <div className="case-card-cover">
                  {c.coverImage && <img src={c.coverImage} alt="" />}
                </div>
                <div className="case-card-body">
                  <div className="case-card-tags">
                    {c.industries.slice(0, 2).map(ind => (
                      <span key={ind} className="case-card-tag industry">{ind}</span>
                    ))}
                  </div>
                  <h3 className="case-card-title">{c.title}</h3>
                </div>
              </Link>
            ))}
          </div>
          <div className="section-more">
            <Link to="/case" className="view-all-link">事例一覧 →</Link>
          </div>
        </div>
      </section>

      {/* 5. Notable Cases */}
      <section className="section">
        <div className="section-inner">
          <h2 className="jp-section-title">注目事例</h2>
          <div className="case-grid case-grid-4">
            {notableCases.map(c => (
              <Link to={`/case/${c.slug}`} key={c.id} className="case-card">
                <div className="case-card-cover">
                  {c.coverImage && <img src={c.coverImage} alt="" />}
                </div>
                <div className="case-card-body">
                  <div className="case-card-tags">
                    {c.industries.slice(0, 2).map(ind => (
                      <span key={ind} className="case-card-tag industry">{ind}</span>
                    ))}
                  </div>
                  <h3 className="case-card-title">{c.title}</h3>
                </div>
              </Link>
            ))}
          </div>
          <div className="section-more">
            <Link to="/case" className="view-all-link">事例一覧 →</Link>
          </div>
        </div>
      </section>

      {/* 6. About */}
      <section className="section about-intro-section">
        <div className="section-inner">
          <h2 className="about-intro-title">NEW CHAIN LAB / ブロックチェーン新規事業事例サイト</h2>
          <p className="about-intro-body">
            このサイトは、ブロックチェーンの専門家集団であるアーリーワークスが、これまで培ってきた知見と実績をもとにブロックチェーンの社会実装を加速するべく、全業種全業態ありとあらゆるブロックチェーンの参考事例を広く共有する場として立ち上げました。
          </p>
          <p className="about-intro-body">
            近年注目を集めるAIと同様に、Web3・ブロックチェーンにも多彩な活用方法が存在します。本サイトが、ブロックチェーンに関する理解を深め、その可能性を探求する一助となれば幸いです。
          </p>
          <div className="about-intro-links">
            <Link to="/about" className="about-intro-link">Earlyworksについて</Link>
            <a href="https://gls.e-arly.works/ja" className="about-intro-link" target="_blank" rel="noopener noreferrer">GLSについて</a>
            <Link to="/contact" className="about-intro-link">お問い合わせ</Link>
          </div>
        </div>
      </section>

      {/* 7. GET IN TOUCH CTA */}
      <section className="about-footer-cta">
        <div className="about-footer-cta-inner">
          <h2 className="about-footer-cta-title">GET IN TOUCH</h2>
          <p className="about-footer-cta-desc">会員登録で限定コンテンツをご覧いただけます</p>
          <Link to="/registration" className="cta-btn">会員登録をする</Link>
        </div>
      </section>
    </>
  )
}
