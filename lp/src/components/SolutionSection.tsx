const BADGES_BANNER1 = [
  {
    icon: '/assets/solution/icon-growth.png',
    text: '同じ失敗を繰り返さず人のように育っていく',
  },
  {
    icon: '/assets/solution/icon-ai-org.png',
    text: 'AIがAI組織を組成しマネジメントする',
  },
]

const BADGES_BANNER2 = [
  {
    icon: '/assets/solution/icon-accuracy.png',
    text: '曖昧な指示や長い会話でも精度が落ちない',
  },
  {
    icon: '/assets/solution/icon-memory.png',
    text: 'いつ何をなぜ行ったかをプロジェクト単位で記憶',
  },
]

function FeatureBadge({ icon, text }: { icon: string; text: string }) {
  return (
    <div
      className="flex items-center gap-3 rounded-lg w-full md:w-[332px]"
      style={{
        minHeight: '80px',
        padding: '12px 16px',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        background: 'rgba(0,0,0,0.5)',
        border: '1px solid rgba(255,255,255,0.5)',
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
      className="relative overflow-hidden rounded-lg w-full"
      style={{
        background: 'linear-gradient(to right, #000, #003d83)',
        minHeight: '200px',
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${bgImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          mixBlendMode: 'hard-light',
        }}
      />
      <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between w-full gap-4 md:gap-0 px-6 md:px-10 py-6 md:py-0" style={{ minHeight: '200px' }}>
        <p
          className="md:max-w-[560px]"
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontWeight: 300,
            fontSize: '32px',
            color: '#fff',
            textShadow: '0 2px 12px rgba(0,0,0,0.6)',
            lineHeight: 1.4,
          }}
        >
          {title}
        </p>
        <div className="flex flex-col gap-3 w-full md:w-auto">
          {badges.map((b) => (
            <FeatureBadge key={b.icon} icon={b.icon} text={b.text} />
          ))}
        </div>
        <img
          src="/assets/solution/chevron.svg"
          alt=""
          width={32}
          height={32}
          className="hidden md:block"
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
      className="rounded-lg flex flex-col w-full md:w-[634px]"
      style={{
        minHeight: '428px',
        border: '1px solid #eee',
        padding: '32px',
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
      <ComparisonRow label="従来" color="#f5f5f5" items={beforeItems} />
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
        <div className="relative flex flex-col items-center" style={{ marginBottom: '64px', padding: '40px 0' }}>
          <img src="/assets/solution/sparkle-tl.svg" alt="" className="absolute" style={{ top: 0, left: 0 }} />
          <img src="/assets/solution/sparkle-br.svg" alt="" className="absolute" style={{ bottom: 0, right: 0 }} />
          <p style={{ fontFamily: "'Roboto Mono', monospace", fontWeight: 400, fontSize: '16px', color: '#333', marginBottom: '24px' }}>
            Self-Governing AI Development Team
          </p>
          <img
            src="/assets/solution/hellas-logo-mask.png"
            alt="Hellas"
            style={{ width: '857px', maxWidth: '100%', height: '164px', objectFit: 'contain', marginBottom: '32px' }}
          />
          <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontWeight: 300, fontSize: '24px', color: '#111', textAlign: 'center' }}>
            人材・時間・資金が障壁となりできなかったことを、誰でも可能にするAI開発組織
          </p>
        </div>

        {/* Solution banners */}
        <div
          className="flex flex-col items-center"
          style={{ gap: '24px', marginBottom: '64px' }}
        >
          {/* Banner 1 first (Figma order) */}
          <SolutionBanner
            bgImage="/assets/solution/banner1-bg.png"
            title="これまでのAIでは扱えなかった大規模の開発業務も任せられる"
            badges={BADGES_BANNER2}
          />
          {/* Banner 2 second */}
          <SolutionBanner
            bgImage="/assets/solution/banner2-bg.png"
            title="AIのマネジメントも、AIスキルの習得も不要"
            badges={BADGES_BANNER1}
          />
        </div>

        {/* Performance comparison cards */}
        <div className="flex flex-col md:flex-row" style={{ gap: '24px' }}>
          <PerformanceCard
            title="50人月（数千万）規模のプロジェクトをHellasで全自動開発"
            beforeItems={['要件定義 1ヶ月 + 設計 1ヶ月', '実装からテスト 3ヶ月 + α']}
            afterItems={['要件定義 → 実装完了まで数時間', '人間のマネジメント不要']}
            detail="1044画面、332機能、300万行のソースコードをエンジニア1名がHellasを使用し2週間で完了"
          />
          <PerformanceCard
            title="プログラムの知識が無いデザイナーでも開発が可能に"
            beforeItems={['エンジニア採用に 6〜12ヶ月', '月人件費 約50万円〜/人']}
            afterItems={['採用 0日 / 即使用可能', '月額費用 20万円']}
            detail="HellasがFigma（デザインツール）と連動しWebサイトを構築。テストからレビューまで2度の指示で実装からレビュー、調整までを自走"
          />
        </div>
      </div>
    </section>
  )
}

export default SolutionSection
