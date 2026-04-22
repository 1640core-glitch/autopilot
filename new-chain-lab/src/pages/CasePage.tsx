import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cases, allIndustries, allSolutions } from '../data/cases'

export default function CasePage() {
  const [filterIndustry, setFilterIndustry] = useState('')
  const [filterSolution, setFilterSolution] = useState('')

  const published = cases.filter((c) => c.status === 'published')

  const filtered = published.filter((c) => {
    if (filterIndustry && !c.industries.includes(filterIndustry)) return false
    if (filterSolution && !c.solutions.includes(filterSolution)) return false
    return true
  })

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-inner">
          <h1 className="page-title">CASE</h1>
          <p className="page-subtitle">
            Web3・ブロックチェーン活用事例集
          </p>
        </div>
      </section>

      <section className="section cases">
        <div className="section-inner">
          <div className="case-filters">
            <div className="filter-group">
              <span className="filter-group-label">ソリューション</span>
              {allSolutions.map((sol) => (
                <button
                  key={sol}
                  className={`filter-tag-btn${filterSolution === sol ? ' active' : ''}`}
                  onClick={() => setFilterSolution(filterSolution === sol ? '' : sol)}
                >
                  {sol}
                </button>
              ))}
            </div>
            <div className="filter-group">
              <span className="filter-group-label">業界</span>
              {allIndustries.map((ind) => (
                <button
                  key={ind}
                  className={`filter-tag-btn${filterIndustry === ind ? ' active' : ''}`}
                  onClick={() => setFilterIndustry(filterIndustry === ind ? '' : ind)}
                >
                  {ind}
                </button>
              ))}
            </div>
          </div>

          <p className="case-count">{filtered.length} 件の事例</p>

          <div className="case-list">
            {filtered.map((c) => (
              <Link to={`/case/${c.slug}`} key={c.id} className="case-card">
                <div className="case-card-cover">
                  {c.coverImage && <img src={c.coverImage} alt="" />}
                </div>
                <div className="case-card-body">
                  <div className="case-card-tags">
                    {c.industries.map((ind) => (
                      <span key={ind} className="case-card-tag industry">{ind}</span>
                    ))}
                  </div>
                  <h3 className="case-card-title">{c.title}</h3>
                  <p className="case-card-client">{c.clientSummary}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
