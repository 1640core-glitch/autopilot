import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { cases } from '../data/cases'

const categorySlugToLabel: Record<string, string> = {
  finance: 'ファイナンス',
  payment: '決済',
  ticket: 'チケット・クーポン',
  ad: '広告',
  retail: '小売・飲食',
  entertainment: 'エンタメ',
  travel: '観光・旅行',
  realestate: '不動産',
  logistics: 'ロジスティクス',
  infrastructure: 'インフラ',
  wellbeing: '教育・健康・環境',
}

const solutionSlugToLabel: Record<string, string> = {
  tob: 'toB',
  toc: 'toC',
  costcut: 'コスト削減',
  opBoost: 'オペレーション効率化',
  engageup: 'エンゲージメント向上',
  newcatch: '新規顧客獲得',
  upsellmax: '顧客単価アップ',
}

const industryCategories = [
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

const solutionCategories = [
  { slug: 'tob', label: 'toB' },
  { slug: 'toc', label: 'toC' },
  { slug: 'costcut', label: 'コスト削減' },
  { slug: 'opBoost', label: 'オペレーション効率化' },
  { slug: 'engageup', label: 'エンゲージメント向上' },
  { slug: 'newcatch', label: '新規顧客獲得' },
  { slug: 'upsellmax', label: '顧客単価アップ' },
]

const popularSlugs = [
  'melon-supply-chain',
  'digital-diploma',
  'local-railway-ecosystem',
  'forest-carbon-credit',
  'ai-dev-revenue',
]

interface CasePageProps {
  filterType?: 'category' | 'solution'
}

export default function CasePage({ filterType }: CasePageProps) {
  const { slug } = useParams<{ slug: string }>()
  const [keyword, setKeyword] = useState('')
  const [searchKeyword, setSearchKeyword] = useState('')

  const activeIndustry =
    filterType === 'category' && slug ? (categorySlugToLabel[slug] ?? '') : ''

  const activeSolution =
    filterType === 'solution' && slug ? (solutionSlugToLabel[slug] ?? '') : ''

  const allCases = cases.filter(
    (c) => c.status === 'published' || c.status === 'gated'
  )

  const filtered = allCases.filter((c) => {
    if (activeIndustry && !c.industries.includes(activeIndustry)) return false
    if (activeSolution && !c.solutions.includes(activeSolution)) return false
    if (searchKeyword && !c.title.includes(searchKeyword)) return false
    return true
  })

  const popularCases = popularSlugs
    .map((s) => cases.find((c) => c.slug === s))
    .filter((c): c is NonNullable<typeof c> => c !== undefined)

  const handleSearch = () => {
    setSearchKeyword(keyword)
  }

  return (
    <>
      <nav className="case-breadcrumb">
        <div className="case-breadcrumb-inner">
          <Link to="/">TOP</Link>
          <span className="breadcrumb-sep">›</span>
          <span>事例一覧</span>
        </div>
      </nav>

      <section className="case-hero">
        <svg
          className="case-hero-svg"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1440 320"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="caseHeroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1E3A5F" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <rect width="1440" height="320" fill="url(#caseHeroGrad)" />
          <circle cx="200" cy="80" r="120" fill="none" stroke="rgba(59,130,246,0.15)" strokeWidth="1" />
          <circle cx="200" cy="80" r="70" fill="none" stroke="rgba(59,130,246,0.1)" strokeWidth="1" />
          <circle cx="1240" cy="240" r="180" fill="none" stroke="rgba(59,130,246,0.12)" strokeWidth="1" />
          <circle cx="1240" cy="240" r="100" fill="none" stroke="rgba(59,130,246,0.08)" strokeWidth="1" />
          <circle cx="720" cy="160" r="200" fill="none" stroke="rgba(59,130,246,0.07)" strokeWidth="1" />
          <line x1="200" y1="80" x2="720" y2="160" stroke="rgba(59,130,246,0.12)" strokeWidth="1" />
          <line x1="720" y1="160" x2="1240" y2="240" stroke="rgba(59,130,246,0.12)" strokeWidth="1" />
          <line x1="200" y1="80" x2="450" y2="200" stroke="rgba(59,130,246,0.08)" strokeWidth="1" />
          <line x1="450" y1="200" x2="720" y2="160" stroke="rgba(59,130,246,0.08)" strokeWidth="1" />
          <line x1="720" y1="160" x2="900" y2="60" stroke="rgba(59,130,246,0.08)" strokeWidth="1" />
          <line x1="900" y1="60" x2="1240" y2="240" stroke="rgba(59,130,246,0.08)" strokeWidth="1" />
          <circle cx="200" cy="80" r="5" fill="rgba(59,130,246,0.5)" />
          <circle cx="720" cy="160" r="5" fill="rgba(59,130,246,0.5)" />
          <circle cx="1240" cy="240" r="5" fill="rgba(59,130,246,0.5)" />
          <circle cx="450" cy="200" r="3" fill="rgba(59,130,246,0.35)" />
          <circle cx="900" cy="60" r="3" fill="rgba(59,130,246,0.35)" />
        </svg>
        <div className="case-hero-inner">
          <p className="case-hero-subtitle">CASE STUDY</p>
          <h1 className="case-hero-title">事例一覧</h1>
        </div>
      </section>

      <section className="section cases-layout-section">
        <div className="section-inner cases-layout-inner">
          <aside className="cases-sidebar">
            <div className="sidebar-group">
              <h3 className="sidebar-group-title">業界から探す</h3>
              <ul className="sidebar-link-list">
                {industryCategories.map(({ slug: s, label }) => (
                  <li key={s}>
                    <Link
                      to={`/category/${s}`}
                      className={`sidebar-link${activeIndustry === label ? ' active' : ''}`}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="sidebar-group">
              <h3 className="sidebar-group-title">ソリューションから探す</h3>
              <ul className="sidebar-link-list">
                {solutionCategories.map(({ slug: s, label }) => (
                  <li key={s}>
                    <Link
                      to={`/solution/${s}`}
                      className={`sidebar-link${activeSolution === label ? ' active' : ''}`}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="sidebar-group">
              <h3 className="sidebar-group-title">事例検索</h3>
              <div className="sidebar-search">
                <input
                  type="text"
                  className="sidebar-search-input"
                  placeholder="キーワードを入力"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSearch()
                  }}
                />
                <button className="sidebar-search-btn" onClick={handleSearch}>
                  検索
                </button>
              </div>
            </div>
          </aside>

          <div className="cases-main">
            <p className="case-count">{filtered.length} 件の事例</p>
            <div className="case-list">
              {filtered.map((c) => (
                <Link to={`/case/${c.slug}`} key={c.id} className="case-card">
                  <div className="case-card-cover">
                    {c.coverImage && <img src={c.coverImage} alt="" />}
                    {c.status === 'gated' && (
                      <div className="case-card-gated-badge">会員限定</div>
                    )}
                  </div>
                  <div className="case-card-body">
                    <div className="case-card-tags">
                      {c.industries.map((ind) => (
                        <span key={ind} className="case-card-tag industry">
                          {ind}
                        </span>
                      ))}
                    </div>
                    <h3 className="case-card-title">{c.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section popular-section">
        <div className="section-inner">
          <div className="popular-header">
            <span className="popular-label">POPULAR</span>
            <h2 className="popular-title">会員が選ぶ人気事例TOP5</h2>
          </div>
          <ol className="popular-list">
            {popularCases.map((c, i) => (
              <li key={c.id} className="popular-item">
                <span className={`popular-rank popular-rank-${i + 1}`}>{i + 1}</span>
                <div className="popular-content">
                  <div className="popular-tags">
                    {c.industries.map((ind) => (
                      <span key={ind} className="case-card-tag industry">
                        {ind}
                      </span>
                    ))}
                  </div>
                  {c.status === 'gated' ? (
                    <div className="popular-gated">
                      <span className="popular-case-title">{c.title}</span>
                      <span className="popular-gate-msg">会員限定コンテンツです</span>
                      <Link to="/contact" className="popular-register-btn">
                        会員登録
                      </Link>
                    </div>
                  ) : (
                    <Link to={`/case/${c.slug}`} className="popular-case-title">
                      {c.title}
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="cta section">
        <div className="section-inner">
          <h2 className="cta-title">GET IN TOUCH</h2>
          <p className="cta-description">
            Web3・ブロックチェーン活用について、お気軽にご相談ください。
          </p>
          <Link to="/contact" className="cta-btn">
            お問い合わせ
          </Link>
        </div>
      </section>
    </>
  )
}
