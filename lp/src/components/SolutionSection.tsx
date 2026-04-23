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
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${bgImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          mixBlendMode: 'hard-light',
        }}
      />
      <div className="relative flex items-center justify-between w-full" style={{ padding: '0 40px' }}>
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
        <div className="flex flex-col gap-3">
          {badges.map((b) => (
            <FeatureBadge key={b.icon} icon={b.icon} text={b.text} />
          ))}
        </div>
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

function ComparisonBox({
  label,
  items,
  variant,
}: {
  label: string
  items: string[]
  variant: 'human' | 'hellas'
}) {
  const isHuman = variant === 'human'
  return (
    <div
      className="rounded-lg p-4 flex-1"
      style={{
        background: isHuman
          ? '#f5f5f5'
          : 'linear-gradient(135deg, #002a72, #003d83)',
      }}
    >
      <p
        style={{
          fontFamily: "'Noto Sans JP', sans-serif",
          fontWeight: 500,
          fontSize: '14px',
          color: isHuman ? '#555' : '#fff',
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
            color: isHuman ? '#333' : 'rgba(255,255,255,0.85)',
            lineHeight: 1.6,
          }}
        >
          {item}
        </p>
      ))}
    </div>
  )
}

function PersonComparisonCard({
  title,
  humanItems,
  hellasItems,
}: {
  title: string
  humanItems: string[]
  hellasItems: string[]
}) {
  return (
    <div
      className="rounded-lg flex flex-col"
      style={{
        width: '634px',
        height: '328px',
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
      <div className="flex items-center gap-3">
        <ComparisonBox label="人" items={humanItems} variant="human" />
        <span
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontWeight: 500,
            fontSize: '24px',
            color: '#111',
            flexShrink: 0,
          }}
        >
          +
        </span>
        <ComparisonBox label="Hellas" items={hellasItems} variant="hellas" />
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
        height: '381px',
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
        <div className="relative flex flex-col items-center" style={{ marginBottom: '64px' }}>
          <img
            src="/assets/solution/sparkle-tl.svg"
            alt=""
            className="absolute"
            style={{ top: 0, left: 0 }}
          />
          <img
            src="/assets/solution/sparkle-br.svg"
            alt=""
            className="absolute"
            style={{ bottom: 0, right: 0 }}
          />

          <p
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontWeight: 300,
              fontSize: '56px',
              color: '#111',
              marginBottom: '24px',
            }}
          >
            人・時間・資金
          </p>

          <p
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontSize: '48px',
              color: '#333',
              textAlign: 'center',
              lineHeight: 1.4,
            }}
          >
            <span style={{ fontWeight: 300 }}>その</span>
            <span style={{ fontWeight: 500 }}>足りない</span>
            <span style={{ fontWeight: 300 }}>は、あなたの</span>
            <span style={{ fontWeight: 500 }}>作りたい</span>
            <span style={{ fontWeight: 300 }}> という情熱を奪う理由にならない。</span>
          </p>
        </div>

        {/* Solution banners */}
        <div
          className="flex flex-col items-center"
          style={{ gap: '24px', marginBottom: '64px' }}
        >
          <SolutionBanner
            bgImage="/assets/solution/banner2-bg.png"
            title="AIのマネジメントも、AIスキルの習得も不要"
            badges={BADGES_BANNER1}
          />
          <SolutionBanner
            bgImage="/assets/solution/banner1-bg.png"
            title="これまでのAIでは扱えなかった大規模の開発業務も任せられる"
            badges={BADGES_BANNER2}
          />
        </div>

        {/* Achievement section */}
        <div className="flex flex-col items-center" style={{ gap: '24px' }}>
          {/* Section title */}
          <div className="flex items-center gap-2" style={{ marginBottom: '8px' }}>
            <img
              src="/assets/solution/hellas-logo-inline.svg"
              alt="Hellas"
              style={{ height: '36px', objectFit: 'contain' }}
            />
            <span
              style={{
                fontFamily: "'Noto Sans JP', sans-serif",
                fontWeight: 400,
                fontSize: '32px',
                color: '#111',
              }}
            >
              の実績
            </span>
          </div>

          {/* Upper row */}
          <div className="flex" style={{ gap: '24px' }}>
            <PersonComparisonCard
              title="50人月（数千万）規模のプロジェクトを2名で担当し、開発はHellasで全自動"
              humanItems={['窓口担当: 1名', 'エンジニア: 1名']}
              hellasItems={['PM: 1名', 'Worker: 4名']}
            />
            <PersonComparisonCard
              title="10人月規模のプロジェクトを2名で担当し、開発はHellasで全自動"
              humanItems={['窓口担当: 1名', 'エンジニア: 1名']}
              hellasItems={['PM: 1名', 'Worker: 4名']}
            />
          </div>

          {/* Callout */}
          <div
            className="relative flex items-center justify-center"
            style={{ width: '1292px', height: 'auto' }}
          >
            <img
              src="/assets/solution/callout-shape.svg"
              alt=""
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
            />
            <p
              style={{
                position: 'relative',
                fontFamily: "'Noto Sans JP', sans-serif",
                fontWeight: 300,
                fontSize: '24px',
                color: '#fff',
                textAlign: 'center',
                padding: '24px 48px',
              }}
            >
              窓口担当とエンジニアは同一人物で、同じ期間に稼働し、遅延無し
            </p>
          </div>

          {/* Lower row */}
          <div className="flex" style={{ gap: '24px' }}>
            <PerformanceCard
              title="1044画面、332機能をエンジニア1名・2週間で完了"
              beforeItems={[
                '要件定義 1ヶ月 + 設計 1ヶ月',
                '実装からテスト 3ヶ月 + α',
              ]}
              afterItems={[
                '要件定義 → 実装完了まで数時間',
                '人間のマネジメント不要',
              ]}
              detail="1044画面、332機能、300万行のソースコードをエンジニア1名がHellasを使用し2週間で完了"
            />
            <PerformanceCard
              title="プログラムの知識が無いデザイナーがWebサイトを構築"
              beforeItems={[
                'エンジニア採用に 6〜12ヶ月',
                '月人件費 約50万円〜/人',
              ]}
              afterItems={[
                '採用 0日 / 即使用可能',
                '月額費用 20万円',
              ]}
              detail="HellasがFigma（デザインツール）と連動しWebサイトを構築。テストからレビューまで2度の指示で実装からレビュー、調整までを自走"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export default SolutionSection
