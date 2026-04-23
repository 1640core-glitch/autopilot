const BADGES_BANNER1 = [
  {
    icon: '/assets/solution/icon-accuracy.png',
    text: '曖昧な指示や長い会話でも精度が落ちない',
  },
  {
    icon: '/assets/solution/icon-memory.png',
    text: 'いつ何をなぜ行ったかをプロジェクト単位で記憶',
  },
]

const BADGES_BANNER2 = [
  {
    icon: '/assets/solution/icon-growth.png',
    text: '同じ失敗を繰り返さず人のように育っていく',
  },
  {
    icon: '/assets/solution/icon-ai-org.png',
    text: 'AIがAI組織を組成しマネジメントする',
  },
]

function FeatureBadge({ icon, text }: { icon: string; text: string }) {
  return (
    <div
      className="flex items-center gap-3 rounded-lg"
      style={{
        width: '332px',
        height: '80px',
        padding: '0 16px',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        background: 'rgba(0,0,0,0.5)',
        border: '1px solid rgba(255,255,255,0.5)',
        flexShrink: 0,
      }}
    >
      <img src={icon} alt="" width={64} height={64} style={{ flexShrink: 0 }} />
      <span
        style={{
          fontFamily: "'Noto Sans JP', sans-serif",
          fontWeight: 300,
          fontSize: '18px',
          color: '#fff',
          lineHeight: 1.4,
        }}
      >
        {text}
      </span>
    </div>
  )
}

function SolutionBanner({
  bgImage,
  title,
  badges,
}: {
  bgImage: string
  title: string
  badges: { icon: string; text: string }[]
}) {
  return (
    <div
      className="relative overflow-hidden rounded-lg flex items-center"
      style={{
        width: '1408px',
        height: '200px',
        background: 'linear-gradient(to right, #000, #003d83)',
        flexShrink: 0,
      }}
    >
      {/* Hard-light blend image overlay */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${bgImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          mixBlendMode: 'hard-light',
        }}
      />
      {/* Content */}
      <div className="relative flex items-center justify-between w-full" style={{ padding: '0 40px' }}>
        {/* Left title */}
        <p
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontWeight: 300,
            fontSize: '32px',
            color: '#fff',
            textShadow: '0 2px 12px rgba(0,0,0,0.6)',
            maxWidth: '560px',
            lineHeight: 1.4,
          }}
        >
          {title}
        </p>
        {/* Right badges */}
        <div className="flex flex-col gap-3">
          {badges.map((b) => (
            <FeatureBadge key={b.icon} icon={b.icon} text={b.text} />
          ))}
        </div>
        {/* Chevron */}
        <img
          src="/assets/solution/chevron.svg"
          alt=""
          width={32}
          height={32}
          style={{ flexShrink: 0, marginLeft: '24px' }}
        />
      </div>
    </div>
  )
}

function ComparisonRow({
  label,
  color,
  items,
}: {
  label: string
  color: string
  items: string[]
}) {
  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: color,
        marginBottom: '12px',
      }}
    >
      <p
        style={{
          fontFamily: "'Noto Sans JP', sans-serif",
          fontWeight: 500,
          fontSize: '14px',
          color: color === '#f5f5f5' ? '#555' : '#fff',
          marginBottom: '6px',
        }}
      >
        {label}
      </p>
      {items.map((item) => (
        <p
          key={item}
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontWeight: 300,
            fontSize: '14px',
            color: color === '#f5f5f5' ? '#333' : 'rgba(255,255,255,0.85)',
            lineHeight: 1.6,
          }}
        >
          {item}
        </p>
      ))}
    </div>
  )
}

function PerformanceCard({
  title,
  beforeItems,
  afterItems,
  detail,
}: {
  title: string
  beforeItems: string[]
  afterItems: string[]
  detail: string
}) {
  return (
    <div
      className="rounded-lg flex flex-col"
      style={{
        width: '634px',
        minHeight: '428px',
        border: '1px solid #eee',
        padding: '32px',
        flexShrink: 0,
      }}
    >
      <p
        style={{
          fontFamily: "'Noto Sans JP', sans-serif",
          fontWeight: 400,
          fontSize: '32px',
          color: '#111',
          lineHeight: 1.4,
          marginBottom: '24px',
        }}
      >
        {title}
      </p>
      <ComparisonRow
        label="従来"
        color="#f5f5f5"
        items={beforeItems}
      />
      <ComparisonRow
        label="Hellas"
        color="linear-gradient(135deg, #002a72, #003d83)"
        items={afterItems}
      />
      {detail && (
        <p
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontWeight: 300,
            fontSize: '16px',
            color: '#111',
            lineHeight: 1.7,
            marginTop: '16px',
          }}
        >
          {detail}
        </p>
      )}
    </div>
  )
}

function SolutionSection() {
  return (
    <section
      id="solution"
      style={{
        background: '#fff',
        width: '100%',
      }}
    >
      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          paddingLeft: '16px',
          paddingRight: '16px',
          paddingTop: '80px',
          paddingBottom: '100px',
          position: 'relative',
        }}
      >
        {/* Top branding area */}
        <div className="relative flex flex-col items-center" style={{ marginBottom: '64px' }}>
          {/* Sparkle top-left */}
          <img
            src="/assets/solution/sparkle-tl.svg"
            alt=""
            className="absolute"
            style={{ top: 0, left: 0 }}
          />
          {/* Sparkle bottom-right */}
          <img
            src="/assets/solution/sparkle-br.svg"
            alt=""
            className="absolute"
            style={{ bottom: 0, right: 0 }}
          />

          {/* Tag line */}
          <p
            style={{
              fontFamily: "'Roboto Mono', monospace",
              fontWeight: 400,
              fontSize: '16px',
              color: '#333',
              letterSpacing: '0.05em',
              marginBottom: '32px',
            }}
          >
            Self-Governing AI Development Team
          </p>

          {/* Hellas logo */}
          <img
            src="/assets/solution/hellas-logo-mask.png"
            alt="Hellas"
            style={{
              width: '857px',
              height: '164px',
              objectFit: 'contain',
              marginBottom: '32px',
            }}
          />

          {/* Description */}
          <p
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontWeight: 300,
              fontSize: '24px',
              color: '#111',
              textAlign: 'center',
            }}
          >
            人材・時間・資金が障壁となりできなかったことを、誰でも可能にするAI開発組織
          </p>
        </div>

        {/* Solution banners */}
        <div
          className="flex flex-col items-center"
          style={{ gap: '24px', marginBottom: '64px' }}
        >
          <SolutionBanner
            bgImage="/assets/solution/banner1-bg.png"
            title="これまでのAIでは扱えなかった大規模の開発業務も任せられる"
            badges={BADGES_BANNER1}
          />
          <SolutionBanner
            bgImage="/assets/solution/banner2-bg.png"
            title="AIのマネジメントも、AIスキルの習得も不要"
            badges={BADGES_BANNER2}
          />
        </div>

        {/* Performance comparison cards */}
        <div className="flex justify-center" style={{ gap: '24px' }}>
          <PerformanceCard
            title="50人月（数千万）規模のプロジェクトをHellasで全自動開発"
            beforeItems={[
              '要件定義 1ヶ月 + 設計 1ヶ月',
              '実装からテスト 3ヶ月 + α',
            ]}
            afterItems={[
              '要件定義 → 実装完了まで数時間',
              '人間のマネジメント不要',
            ]}
            detail="1044画面、332機能、300万行のソースコード"
          />
          <PerformanceCard
            title="プログラムの知識が無いデザイナーでも開発が可能に"
            beforeItems={[
              'エンジニア採用に 6〜12ヶ月',
              '月人件費 約50万円〜/人',
            ]}
            afterItems={[
              '採用 0日 / 即使用可能',
              '月額費用 20万円',
            ]}
            detail=""
          />
        </div>
      </div>
    </section>
  )
}

export default SolutionSection
