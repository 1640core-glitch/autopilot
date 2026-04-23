import CtaBanner from './CtaBanner'

const TAGS_ROW1 = [
  '優秀な人材が必須',
  '様々な手段を使った採用',
  '教育コスト',
  '多額の開発資金',
  '長期の開発期間',
]

const TAGS_ROW2 = [
  '高いコミュニケーションコスト',
  '早期離職リスク',
  '採用し続けるコスト',
  'メンタルケア',
]

function TagItem({ label }: { label: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '8px 20px',
        border: '1px solid #fff',
        borderRadius: '9999px',
        color: '#afafaf',
        fontSize: '18px',
        fontFamily: "'Noto Sans JP', sans-serif",
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  )
}

function CostSection() {
  return (
    <section
      id="cost"
      style={{ background: '#111', width: '100%', minHeight: '1150px' }}
    >
      <div
        className="mx-auto px-4 md:px-[66px]"
        style={{
          maxWidth: '1440px',
          paddingTop: '80px',
          paddingBottom: '80px',
        }}
      >
        {/* cost-01 */}
        <div style={{ marginBottom: '48px' }}>
          {/* Dark bar + tags row with crossed-lines overlay */}
          <div style={{ position: 'relative', marginBottom: '32px' }}>
            {/* Dark bar */}
            <div style={{ background: '#0b0b0b', border: '1px solid #333', borderRadius: '8px', padding: '24px 40px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontSize: '24px',
                  color: '#afafaf',
                }}
              >
                エンジニア1名採用で月額
              </span>
              <span
                style={{
                  fontFamily: "'Roboto Mono', monospace",
                  fontSize: '40px',
                  fontWeight: 700,
                  color: '#afafaf',
                }}
              >
                80-100
              </span>
              <span
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontSize: '24px',
                  color: '#afafaf',
                }}
              >
                万円
              </span>
            </div>

            {/* Tags row: scrollable on mobile */}
            <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-12">
              <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '24px', color: '#aaa', flexShrink: 0, whiteSpace: 'nowrap' }}>
                採用にかかるリスク
              </p>
              <div className="overflow-x-auto w-full md:w-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 'max-content' }}>
                  <div style={{ display: 'flex', gap: '32px', alignItems: 'center' }}>
                    {TAGS_ROW1.map(label => (
                      <TagItem key={label} label={label} />
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: '32px', alignItems: 'center' }}>
                    {TAGS_ROW2.map(label => (
                      <TagItem key={label} label={label} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Crossed lines overlay covering both bar and tags */}
            <img src="/assets/cost/crossed-lines.svg" alt="" aria-hidden="true"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} />
          </div>

          {/* Down arrow */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '32px' }}>
            <img src="/assets/cost/down-arrow.svg" alt="" aria-hidden="true" style={{ height: '48px' }} />
          </div>

          {/* Hellas logo + pricing */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '16px',
              marginBottom: '32px',
            }}
          >
            <img
              src="/assets/cost/hellas-logo.svg"
              alt="Hellas"
              className="w-full max-w-[490px]"
            />

            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <span
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontSize: '35px',
                  color: '#fff',
                }}
              >
                月額
              </span>
              <span
                style={{
                  fontFamily: "'Roboto Mono', monospace",
                  fontSize: '82px',
                  fontWeight: 500,
                  color: '#fff',
                  lineHeight: 1,
                }}
              >
                20
              </span>
              <span
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontSize: '35px',
                  color: '#fff',
                }}
              >
                万円〜
              </span>
              <span
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontSize: '20px',
                  color: '#fff',
                  marginLeft: '8px',
                }}
              >
                （税抜）/1ユーザー
              </span>
            </div>
          </div>

          {/* Role tags: what Hellas replaces */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px', marginBottom: '32px' }}>
            {['マネージャー', '開発エンジニア', 'レビュア', '人事担当', '保守エンジニア', '夜中に働く自分'].map((label) => (
              <span
                key={label}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '6px 16px',
                  border: '1px solid rgba(0, 195, 255, 0.5)',
                  borderRadius: '9999px',
                  color: '#fff',
                  fontSize: '16px',
                  fontFamily: "'Noto Sans JP', sans-serif",
                  whiteSpace: 'nowrap',
                }}
              >
                {label}
              </span>
            ))}
          </div>

          {/* Blue gradient line */}
          <div
            style={{
              width: '100%',
              height: '18px',
              background: 'linear-gradient(90deg, #002a72, #00c3ff)',
              mixBlendMode: 'hard-light',
              borderRadius: '2px',
              marginBottom: '48px',
            }}
          />
        </div>

        {/* CtaBanner between cost-01 and cost-02 */}
        <div style={{ marginBottom: '48px' }}>
          <CtaBanner />
        </div>

        {/* cost-02 */}
        <div>
          {/* Heading: responsive row */}
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-12" style={{ marginBottom: '40px' }}>
            <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '32px', fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', flexShrink: 0 }}>
              コスト比較
            </p>
            <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '16px', color: '#fff' }}>
              新規で採用活動を行い、システム開発チームを組成した場合の費用を想定。工期は3カ月を想定。
            </p>
          </div>

          {/* Gradient comparison card with right sidebar */}
          <div style={{ display: 'flex', marginBottom: '24px' }}>
            {/* Main gradient card */}
            <div
              className="flex flex-col md:flex-row"
              style={{
                flex: 1,
                background: 'linear-gradient(90deg, #002a72, #00c3ff)',
                mixBlendMode: 'hard-light',
                borderRadius: '8px 0 0 8px',
                padding: '24px',
                gap: '24px',
                alignItems: 'flex-start',
              }}
            >
              {/* Left: project description */}
              <div style={{ flexShrink: 0 }}>
                <p
                  style={{
                    fontFamily: "'Noto Sans JP', sans-serif",
                    fontSize: '24px',
                    fontWeight: 700,
                    color: '#fff',
                    marginBottom: '8px',
                  }}
                >
                  3ヶ月プロジェクト + 採用コスト
                </p>
                <p
                  style={{
                    fontFamily: "'Noto Sans JP', sans-serif",
                    fontSize: '16px',
                    color: '#fff',
                  }}
                >
                  PM / TL / FE×2 / BE×2 / 人事
                </p>
              </div>

              {/* Center-left: general cost */}
              <div style={{ flex: 1 }}>
                <p
                  style={{
                    fontFamily: "'Noto Sans JP', sans-serif",
                    fontSize: '28px',
                    color: '#fff',
                    marginBottom: '8px',
                  }}
                >
                  一般的なコスト
                </p>
                <p
                  style={{
                    fontFamily: "'Roboto Mono', monospace",
                    fontSize: '40px',
                    fontWeight: 700,
                    color: '#fff',
                    lineHeight: 1,
                  }}
                >
                  2,776万円
                </p>
              </div>

              {/* Arrow */}
              <div className="hidden md:block" style={{ flexShrink: 0 }}>
                <img src="/assets/cost/comparison-arrow.svg" alt="" aria-hidden="true" style={{ width: '48px' }} />
              </div>

              {/* Center-right: Hellas cost */}
              <div style={{ flex: 1 }}>
                <p
                  style={{
                    fontFamily: "'Noto Sans JP', sans-serif",
                    fontSize: '28px',
                    color: '#fff',
                    marginBottom: '8px',
                  }}
                >
                  Hellas
                </p>
                <p
                  style={{
                    fontFamily: "'Roboto Mono', monospace",
                    fontSize: '48px',
                    fontWeight: 700,
                    color: '#fff',
                    lineHeight: 1,
                  }}
                >
                  390万円
                </p>
              </div>
            </div>
            {/* Right sidebar */}
            <div style={{
              width: '80px',
              background: 'linear-gradient(90deg, #002a72, #1a8bef)',
              mixBlendMode: 'hard-light',
              borderLeft: '1px solid #fff',
              borderRadius: '0 8px 8px 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: 0.8,
            }}>
              <img src="/assets/cost/expand-icon.svg" alt="" aria-hidden="true" style={{ width: '24px', transform: 'rotate(180deg)' }} />
            </div>
          </div>

          {/* Footnotes */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '12px', color: '#aaa' }}>
              ※1 PMとテックリードは社内の非エンジニアが稼働する想定のため採用フィーは0円を想定
            </p>
            <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '12px', color: '#aaa' }}>
              ※2 PMとテックリードは「Hellas」利用時、プロジェクトに張り付く必要がないため、0.5人工での稼働を想定
            </p>
            <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '12px', color: '#aaa' }}>
              ※3 Hellasは2アカウント契約
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default CostSection
