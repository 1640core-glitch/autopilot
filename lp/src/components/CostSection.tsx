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
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          paddingLeft: '66px',
          paddingRight: '66px',
          paddingTop: '80px',
          paddingBottom: '80px',
        }}
      >
        {/* cost-01 */}
        <div style={{ marginBottom: '48px' }}>
          {/* Label */}
          <p
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontSize: '24px',
              color: '#aaa',
              marginBottom: '40px',
              textAlign: 'center',
            }}
          >
            システム開発の常識
          </p>

          {/* Tags with crossed lines overlay */}
          <div
            style={{
              position: 'relative',
              display: 'inline-block',
              width: '100%',
              marginBottom: '32px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px',
              }}
            >
              {/* Row 1 */}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '16px' }}>
                {TAGS_ROW1.map((label) => (
                  <TagItem key={label} label={label} />
                ))}
              </div>
              {/* Row 2 */}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '16px' }}>
                {TAGS_ROW2.map((label) => (
                  <TagItem key={label} label={label} />
                ))}
              </div>
            </div>

            {/* Crossed lines overlay */}
            <img
              src="/assets/cost/crossed-lines.svg"
              alt=""
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                pointerEvents: 'none',
              }}
            />
          </div>

          {/* Dark bar */}
          <div
            style={{
              background: '#0b0b0b',
              border: '1px solid #333',
              borderRadius: '8px',
              padding: '24px 40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginBottom: '32px',
            }}
          >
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
              style={{ width: '490px' }}
            />

            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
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
          {/* Heading */}
          <p
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontSize: '32px',
              fontWeight: 700,
              color: '#fff',
              textAlign: 'center',
              marginBottom: '12px',
            }}
          >
            コスト比較
          </p>
          <p
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontSize: '16px',
              color: '#fff',
              textAlign: 'center',
              marginBottom: '40px',
            }}
          >
            新規で採用活動を行い、システム開発チームを組成した場合の費用を想定。工期は3カ月を想定。
          </p>

          {/* Gradient comparison card */}
          <div
            style={{
              background: 'linear-gradient(90deg, #002a72, #00c3ff)',
              mixBlendMode: 'hard-light',
              borderRadius: '8px',
              padding: '40px 48px',
              display: 'flex',
              alignItems: 'center',
              gap: '24px',
              marginBottom: '24px',
            }}
          >
            {/* Left: project description */}
            <div style={{ flexShrink: 0, maxWidth: '200px' }}>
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
            <div style={{ flexShrink: 0 }}>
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

            {/* Right: expand icon */}
            <div style={{ flexShrink: 0 }}>
              <img src="/assets/cost/expand-icon.svg" alt="" aria-hidden="true" style={{ width: '32px' }} />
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
