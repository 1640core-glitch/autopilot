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
          className="hidden md:block object-contain"
          style={{ flexShrink: 0, marginLeft: '24px' }}
        />
      </div>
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
          <img src="/assets/solution/sparkle-tl.svg" alt="" className="absolute object-contain" width={84} height={16} style={{ top: 0, left: 0 }} />
          <img src="/assets/solution/sparkle-br.svg" alt="" className="absolute object-contain" width={84} height={16} style={{ bottom: 0, right: 0 }} />
          <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontWeight: 300, fontSize: '56px', color: '#111', textAlign: 'center', marginBottom: '24px' }}>
            人・時間・資金
          </p>
          <div style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '48px', color: '#333', textAlign: 'center', lineHeight: 1.6 }}>
            <p style={{ marginBottom: 0 }}>
              <span style={{ fontWeight: 300 }}>その</span>
              <span style={{ fontWeight: 500, color: '#111' }}>足りない</span>
              <span style={{ fontWeight: 300 }}>は、あなたの</span>
              <span style={{ fontWeight: 500, color: '#111' }}>作りたい</span>
            </p>
            <p style={{ fontWeight: 300 }}>
              という情熱を奪う理由にならない。
            </p>
          </div>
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

        {/* Hellas の実績 */}
        <div className="flex flex-col items-center" style={{ gap: '48px' }}>
          <div className="flex items-center gap-3">
            <img src="/assets/solution/hellas-logo-inline.svg" alt="Hellas" className="object-contain" style={{ height: '51px', width: '268px' }} />
            <span style={{ fontFamily: "'Noto Sans JP', sans-serif", fontWeight: 400, fontSize: '32px', color: '#111' }}>の実績</span>
          </div>

          {/* Row 1: Person comparison cards */}
          <div className="flex flex-col md:flex-row" style={{ gap: '40px' }}>
            <div className="rounded-lg w-full md:w-[634px]" style={{ border: '1px solid #eee', padding: '32px', minHeight: '328px' }}>
              <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '32px', color: '#111', lineHeight: 1.4, marginBottom: '24px' }}>
                50人月<span style={{ fontSize: '24px' }}>（数千万）</span>規模のプロジェクトを2名で担当し、開発はHellasで全自動
              </p>
              <div className="flex items-center gap-4">
                <div className="rounded-lg p-4" style={{ width: '255px', background: 'linear-gradient(117deg, rgba(85,85,85,0.8), #333)' }}>
                  <p style={{ fontSize: '12px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>人</p>
                  <p style={{ fontSize: '13px', color: '#fff' }}>窓口担当：<span style={{ fontSize: '24px' }}>1</span>名　エンジニア：<span style={{ fontSize: '24px' }}>1</span>名</p>
                </div>
                <span style={{ fontSize: '32px', color: '#111', fontWeight: 300 }}>+</span>
                <div className="rounded-lg p-4" style={{ width: '255px', background: 'linear-gradient(90deg, #002a72, #00c3ff)', border: '1px solid #002a72' }}>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>Hellas</p>
                  <p style={{ fontSize: '16px', color: '#fff' }}>PM：<span style={{ fontSize: '24px' }}>1</span>名　Worker：<span style={{ fontSize: '24px' }}>4</span>名</p>
                </div>
              </div>
            </div>
            <div className="rounded-lg w-full md:w-[634px]" style={{ border: '1px solid #eee', padding: '32px', minHeight: '328px' }}>
              <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '32px', color: '#111', lineHeight: 1.4, marginBottom: '24px' }}>
                10人月規模のプロジェクトを2名で担当し、開発はHellasで全自動
              </p>
              <div className="flex items-center gap-4">
                <div className="rounded-lg p-4" style={{ width: '255px', background: 'linear-gradient(117deg, rgba(85,85,85,0.8), #333)' }}>
                  <p style={{ fontSize: '12px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>人</p>
                  <p style={{ fontSize: '13px', color: '#fff' }}>窓口担当：<span style={{ fontSize: '24px' }}>1</span>名　エンジニア：<span style={{ fontSize: '24px' }}>1</span>名</p>
                </div>
                <span style={{ fontSize: '32px', color: '#111', fontWeight: 300 }}>+</span>
                <div className="rounded-lg p-4" style={{ width: '255px', background: 'linear-gradient(90deg, #002a72, #00c3ff)', border: '1px solid #002a72' }}>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>Hellas</p>
                  <p style={{ fontSize: '16px', color: '#fff' }}>PM：<span style={{ fontSize: '24px' }}>1</span>名　Worker：<span style={{ fontSize: '24px' }}>4</span>名</p>
                </div>
              </div>
            </div>
          </div>

          {/* Callout */}
          <div className="relative flex items-center justify-center" style={{ width: '100%', maxWidth: '771px' }}>
            <img src="/assets/solution/callout-shape.svg" alt="" className="object-contain" style={{ width: '100%', height: '63px' }} />
            <p className="absolute" style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '24px', color: '#fff', whiteSpace: 'nowrap' }}>
              窓口担当とエンジニアは同一人物で、同じ期間に稼働し、遅延無し
            </p>
          </div>

          {/* Row 2: Traditional comparison cards */}
          <div className="flex flex-col md:flex-row" style={{ gap: '40px' }}>
            <div className="rounded-lg w-full md:w-[634px]" style={{ border: '1px solid #eee', padding: '32px', minHeight: '381px' }}>
              <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '32px', color: '#111', lineHeight: 1.4, marginBottom: '24px' }}>
                1044画面、332機能をエンジニア1名・2週間で完了
              </p>
              <div className="flex items-start gap-4 mb-6">
                <div className="rounded-lg p-4" style={{ width: '208px', background: 'linear-gradient(113deg, rgba(85,85,85,0.8), #333)' }}>
                  <p style={{ fontSize: '12px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>従来</p>
                  <p style={{ fontSize: '13px', color: '#fff', lineHeight: 1.4 }}>要件定義 <span style={{ fontFamily: "'Roboto Mono', monospace", fontWeight: 700, fontSize: '16px' }}>1</span>ヶ月+設計 <span style={{ fontFamily: "'Roboto Mono', monospace", fontWeight: 700, fontSize: '16px' }}>1</span>ヶ月<br/>実装からテスト <span style={{ fontFamily: "'Roboto Mono', monospace", fontWeight: 700, fontSize: '16px' }}>3</span>ヶ月 +α</p>
                </div>
                <img src="/assets/common/arrow-right.svg" alt="" className="object-contain" style={{ width: '30px', marginTop: '40px' }} />
                <div className="rounded-lg p-4" style={{ width: '255px', background: 'linear-gradient(90deg, #002a72, #00c3ff)', border: '1px solid #002a72' }}>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>Hellas</p>
                  <p style={{ fontSize: '16px', color: '#fff', lineHeight: 1.5 }}>要件定義→実装完了まで数時間<br/><span style={{ fontWeight: 700 }}>人間のマネジメント不要</span></p>
                </div>
              </div>
              <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '16px', color: '#111', lineHeight: 1.6 }}>
                1044画面、332機能、300万行のソースコードをエンジニア1名がHellasを使用し2週間で完了
              </p>
            </div>
            <div className="rounded-lg w-full md:w-[634px]" style={{ border: '1px solid #eee', padding: '32px', minHeight: '381px' }}>
              <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '32px', color: '#111', lineHeight: 1.4, marginBottom: '24px' }}>
                プログラムの知識が無いデザイナーがWebサイトを構築
              </p>
              <div className="flex items-start gap-4 mb-6">
                <div className="rounded-lg p-4" style={{ width: '208px', background: 'linear-gradient(113deg, rgba(85,85,85,0.8), #333)' }}>
                  <p style={{ fontSize: '12px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>従来</p>
                  <p style={{ fontSize: '13px', color: '#fff', lineHeight: 1.4 }}>エンジニア採用に <span style={{ fontFamily: "'Roboto Mono', monospace", fontWeight: 700, fontSize: '16px' }}>6〜12</span>ヶ月<br/>月人件費 約<span style={{ fontFamily: "'Roboto Mono', monospace", fontWeight: 700, fontSize: '16px' }}>50</span>万円〜/人</p>
                </div>
                <img src="/assets/common/arrow-right.svg" alt="" className="object-contain" style={{ width: '30px', marginTop: '40px' }} />
                <div className="rounded-lg p-4" style={{ width: '206px', background: 'linear-gradient(90deg, #002a72, #00c3ff)', border: '1px solid #002a72' }}>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>Hellas</p>
                  <p style={{ fontSize: '16px', color: '#fff', lineHeight: 1.5 }}>採用 <span style={{ fontWeight: 700 }}>0</span>日 / <span style={{ fontWeight: 700 }}>即使用可能</span><br/>月額費用 <span style={{ fontWeight: 700 }}>20</span>万円</p>
                </div>
              </div>
              <p style={{ fontFamily: "'Noto Sans JP', sans-serif", fontSize: '16px', color: '#111', lineHeight: 1.6 }}>
                HellasがFigma（デザインツール）と連動しWebサイトを構築。テストからレビューまで2度の指示で実装からレビュー、調整までを自走
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default SolutionSection
