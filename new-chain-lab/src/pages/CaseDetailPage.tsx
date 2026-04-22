import { useParams, Link } from 'react-router-dom'
import { cases } from '../data/cases'

export default function CaseDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const c = cases.find((item) => item.slug === slug)

  if (!c) {
    return (
      <section className="section">
        <div className="section-inner" style={{ textAlign: 'center' }}>
          <h1>事例が見つかりません</h1>
          <Link to="/case">事例一覧に戻る</Link>
        </div>
      </section>
    )
  }

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-inner">
          <div className="detail-breadcrumb">
            <Link to="/case">CASE</Link>
            <span> / </span>
            <span>{c.title}</span>
          </div>
          <h1 className="page-title detail-title">{c.title}</h1>
          <div className="detail-hero-tags">
            {c.industries.map((ind) => (
              <span key={ind} className="case-card-tag industry">{ind}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="section detail-section">
        <div className="section-inner detail-content">
          <div className="detail-main">
            <div className="detail-block">
              <h2 className="detail-heading">概要</h2>
              <p>{c.clientSummary}</p>
            </div>

            {c.coverImage && (
              <div className="detail-block">
                <img src={c.coverImage} alt={c.title} style={{ width: '100%' }} />
              </div>
            )}

            <div className="detail-back">
              <Link to="/case" className="detail-back-link">
                ← 事例一覧に戻る
              </Link>
            </div>
          </div>

          <aside className="detail-sidebar">
            <div className="detail-sidebar-section">
              <p className="detail-sidebar-label">業界</p>
              <div className="detail-tags">
                {c.industries.map((ind) => (
                  <span key={ind} className="case-card-tag industry">{ind}</span>
                ))}
              </div>
            </div>

            {c.solutions.length > 0 && (
              <div className="detail-sidebar-section">
                <p className="detail-sidebar-label">ソリューション</p>
                <div className="detail-tags">
                  {c.solutions.map((s) => (
                    <span key={s} className="solution-tag">{s}</span>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>
    </>
  )
}
