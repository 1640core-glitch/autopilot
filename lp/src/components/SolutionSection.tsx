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

function ComparisonBox({
  label,
  lines,
  isHellas,
  boxWidth,
}: {
  label: string
  lines: string[]
  isHellas: boolean
  boxWidth?: string
}) {
  return (
    <div
      className="flex-1 md:flex-none"
      style={{
        background: isHellas
          ? 'linear-gradient(135deg, #002a72, #00c3ff)'
          : 'linear-gradient(116deg, rgba(85,85,85,0.8), #333)',
        border: isHellas ? '1px solid #002a72' : undefined,
        borderRadius: '8px',
        padding: '16px',
        width: boxWidth,
        minWidth: 0,
      }}
    >
      <p style={{ fontSize: '12px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>
        {label}
      </p>
      {lines.map((line) => (
        <p
          key={line}
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontWeight: 300,
            fontSize: '14px',
            color: 'rgba(255,255,255,0.9)',
            lineHeight: 1.6,
          }}
        >
          {line}
        </p>
      ))}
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
        className="mx-auto px-4 md:px-4"
        style={{
          maxWidth: '1440px',
          paddingTop: '80px',
          paddingBottom: '100px',
          position: 'relative',
        }}
      >
        {/* Top branding area */}
        <div className="relative flex flex-col items-center" style={{ marginBottom: '64px', padding: '40px 0' }}>
          <img src="/assets/solution/sparkle-tl.svg" alt="" className="absolute" style={{ top: 0, left: 0 }} />
          <img src="/assets/solution/sparkle-br.svg" alt="" className="absolute" style={{ bottom: 0, right: 0 }} />
          <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontWeight: 300, fontSize: '56px', color: '#111', marginBottom: '24px', textAlign: 'center' }}>
            人・時間・資金
          </p>
          <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontWeight: 300, fontSize: '48px', color: '#333', textAlign: 'center', lineHeight: 2 }}>
            その<span style={{ fontWeight: 500, color: '#111' }}>足りない</span>は、あなたの<span style={{ fontWeight: 500, color: '#111' }}>作りたい</span>
            <br />という<span style={{ color: '#111' }}>情熱を奪う理由にならない。</span>
          </p>
        </div>

        {/* Solution banners */}
        <div
          className="flex flex-col items-center"
          style={{ gap: '24px', marginBottom: '64px' }}
        >
          <SolutionBanner
            bgImage="/assets/solution/banner1-bg.png"
            title="AIのマネジメントも、AIスキルの習得も不要"
            badges={BADGES_BANNER1}
          />
          <SolutionBanner
            bgImage="/assets/solution/banner2-bg.png"
            title="これまでのAIでは扱えなかった大規模の開発業務も任せられる"
            badges={BADGES_BANNER2}
          />
        </div>

        {/* Hellasの実績 heading */}
        <div className="flex items-center justify-center gap-3 mb-12">
          <img
            src="/assets/solution/hellas-logo-mask.png"
            alt="Hellas"
            style={{ height: '52px', objectFit: 'contain' }}
          />
          <p style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontWeight: 400,
            fontSize: '32px',
            color: '#111',
          }}>
            の実績
          </p>
        </div>

        {/* Performance cards row 1 */}
        <div className="flex flex-col md:flex-row justify-center" style={{ gap: '40px', marginBottom: '0' }}>
          {/* Card A */}
          <div
            className="rounded-lg flex flex-col w-full md:w-[634px]"
            style={{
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
              50人月（数千万）規模のプロジェクトを
              <br />2名で担当し、開発はHellasで全自動
            </p>
            <div className="flex items-center gap-3">
              <ComparisonBox
                label="従来"
                lines={['窓口担当：1名　エンジニア：1名']}
                isHellas={false}
                boxWidth="255px"
              />
              <span style={{ fontSize: '32px', color: '#111', flexShrink: 0 }}>+</span>
              <ComparisonBox
                label="Hellas"
                lines={['PM：1名　Worker：4名']}
                isHellas={true}
                boxWidth="255px"
              />
            </div>
          </div>

          {/* Card B */}
          <div
            className="rounded-lg flex flex-col w-full md:w-[634px]"
            style={{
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
              10人月規模のプロジェクトを
              <br />2名で担当し、開発はHellasで全自動
            </p>
            <div className="flex items-center gap-3">
              <ComparisonBox
                label="従来"
                lines={['窓口担当：1名　エンジニア：1名']}
                isHellas={false}
                boxWidth="255px"
              />
              <span style={{ fontSize: '32px', color: '#111', flexShrink: 0 }}>+</span>
              <ComparisonBox
                label="Hellas"
                lines={['PM：1名　Worker：1名']}
                isHellas={true}
                boxWidth="255px"
              />
            </div>
          </div>
        </div>

        {/* Between row 1 and row 2 banner */}
        <div style={{ textAlign: 'center', margin: '32px 0' }}>
          <span style={{
            display: 'inline-block',
            background: 'linear-gradient(135deg, #002a72, #00c3ff)',
            color: '#fff',
            padding: '12px 32px',
            borderRadius: '4px',
            fontFamily: "'Noto Sans JP', sans-serif",
            fontSize: '18px',
          }}>
            窓口担当とエンジニアは同一人物で、同じ期間に稼働し、遅延無し
          </span>
        </div>

        {/* Performance cards row 2 */}
        <div className="flex flex-col md:flex-row justify-center" style={{ gap: '40px' }}>
          {/* Card C */}
          <div
            className="rounded-lg flex flex-col w-full md:w-[634px]"
            style={{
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
              1044画面、332機能を
              <br />エンジニア1名・2週間で完了
            </p>
            <div className="flex items-center gap-3">
              <ComparisonBox
                label="従来"
                lines={['要件定義1ヶ月+設計1ヶ月', '実装からテスト3ヶ月 +α']}
                isHellas={false}
                boxWidth="208px"
              />
              <img src="/assets/cost/comparison-arrow.svg" alt="→" style={{ flexShrink: 0 }} />
              <ComparisonBox
                label="Hellas"
                lines={['要件定義→実装完了まで数時間', '人間のマネジメント不要']}
                isHellas={true}
                boxWidth="208px"
              />
            </div>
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
              1044画面、332機能、300万行のソースコードをエンジニア1名がHellasを使用し2週間で完了
            </p>
          </div>

          {/* Card D */}
          <div
            className="rounded-lg flex flex-col w-full md:w-[634px]"
            style={{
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
              プログラムの知識が無いデザイナーが
              <br />Webサイトを構築
            </p>
            <div className="flex items-center gap-3">
              <ComparisonBox
                label="従来"
                lines={['エンジニア採用に6〜12ヶ月', '月人件費 約50万円〜/人']}
                isHellas={false}
                boxWidth="208px"
              />
              <img src="/assets/cost/comparison-arrow.svg" alt="→" style={{ flexShrink: 0 }} />
              <ComparisonBox
                label="Hellas"
                lines={['採用0日 / 即使用可能', '月額費用20万円']}
                isHellas={true}
                boxWidth="208px"
              />
            </div>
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
              HellasがFigma（デザインツール）と連動しWebサイトを構築。テストからレビューまで2度の指示で実装からレビュー、調整までを自走
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default SolutionSection
