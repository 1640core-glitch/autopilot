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
            <span className="case-card-tag data-type">{c.dataType}</span>
            {c.industries.map((ind) => (
              <span key={ind} className="case-card-tag industry">{ind}</span>
            ))}
            {c.targets.map((t) => (
              <span key={t} className="case-card-tag target">{t}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="section detail-section">
        <div className="section-inner detail-content">
          <div className="detail-main">
            <div className="detail-block">
              <h2 className="detail-heading">クライアント概要</h2>
              <h3 className="detail-subheading">{c.clientSummary}</h3>
              <p>{c.clientDetail}</p>
            </div>

            <div className="detail-block">
              <h2 className="detail-heading">課題</h2>
              <ul className="detail-list">
                {c.challenges.map((ch, i) => (
                  <li key={i}>{ch}</li>
                ))}
              </ul>
            </div>

            <div className="detail-block">
              <h2 className="detail-heading">提案内容</h2>
              <ul className="detail-list">
                {c.proposals.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="detail-block highlight">
              <h2 className="detail-heading">GLSの優位性</h2>
              <p>{c.glsAdvantage}</p>
            </div>

            <div className="detail-back">
              <Link to="/case" className="detail-back-link">
                ← 事例一覧に戻る
              </Link>
            </div>
          </div>

          <aside className="detail-sidebar">
            <div className="detail-sidebar-section">
              <p className="detail-sidebar-label">ソリューション</p>
              <div className="detail-tags">
                {c.solutions.map((s) => (
                  <span key={s} className="solution-tag">{s}</span>
                ))}
              </div>
            </div>

            <div className="detail-sidebar-section">
              <p className="detail-sidebar-label">期待される効果</p>
              <div className="detail-tags">
                {c.outcomes.map((o) => (
                  <span key={o} className="outcome-tag">{o}</span>
                ))}
              </div>
            </div>

            <div className="detail-sidebar-section">
              <p className="detail-sidebar-label">ターゲット</p>
              <div className="detail-tags">
                {c.targets.map((t) => (
                  <span key={t} className="case-card-tag target">{t}</span>
                ))}
              </div>
            </div>

            <div className="detail-sidebar-section">
              <p className="detail-sidebar-label">データ種別</p>
              <div className="detail-tags">
                <span className="case-card-tag data-type">{c.dataType}</span>
              </div>
            </div>

            <div className="detail-sidebar-section">
              <p className="detail-sidebar-label">業界</p>
              <div className="detail-tags">
                {c.industries.map((ind) => (
                  <span key={ind} className="case-card-tag industry">{ind}</span>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  )
}
