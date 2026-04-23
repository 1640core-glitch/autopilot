import CtaBanner from './CtaBanner'

function IntroductionSection() {
  return (
    <section
      id="introduction"
      style={{ background: '#111', width: '100%' }}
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
        {/* Sub-section 1: introduction-01 */}
        <div style={{ marginBottom: '80px' }}>
          {/* Header */}
          <div className="flex items-baseline gap-3 mb-10">
            <span
              style={{
                fontFamily: "'Noto Sans JP', sans-serif",
                fontWeight: 300,
                fontSize: '24px',
                color: '#ffffff',
              }}
            >
              人件費を減らす
            </span>
            <span
              style={{
                fontFamily: "'Noto Sans JP', sans-serif",
                fontWeight: 400,
                fontSize: '24px',
                color: '#aaaaaa',
              }}
            >
              開発組織の代替となる 唯一無二のシステム
            </span>
          </div>

          {/* Two cards */}
          <div className="flex gap-6">
            {/* Card 1 */}
            <div
              className="relative overflow-hidden rounded-lg flex-shrink-0"
              style={{
                width: '633px',
                height: '446px',
                border: '1px solid #3c3c3c',
                boxShadow: '0 0 40px rgba(0, 100, 200, 0.15)',
                background: '#1a1a1a',
              }}
            >
              {/* Right half background image with color-dodge */}
              <div
                className="absolute top-0 right-0 h-full"
                style={{
                  width: '50%',
                  backgroundImage: "url('/assets/introduction/card1-bg.png')",
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  mixBlendMode: 'color-dodge',
                }}
              />
              {/* Left content */}
              <div
                className="relative flex flex-col justify-between h-full"
                style={{ padding: '40px 36px' }}
              >
                <div>
                  <h3
                    style={{
                      fontFamily: "'Noto Sans JP', sans-serif",
                      fontWeight: 500,
                      fontSize: '40px',
                      color: '#ffffff',
                      lineHeight: '1.3',
                      marginBottom: '20px',
                      maxWidth: '300px',
                    }}
                  >
                    エンジニアの採用・育成不要
                  </h3>
                  <p
                    style={{
                      fontFamily: "'Noto Sans JP', sans-serif",
                      fontSize: '14px',
                      color: '#aaaaaa',
                      lineHeight: '1.8',
                      marginBottom: '12px',
                      maxWidth: '280px',
                    }}
                  >
                    エンジニア採用の手間・費用・リスクを丸ごと解消。優秀な人材を探し回る必要はもうありません。
                  </p>
                  <p
                    style={{
                      fontFamily: "'Noto Sans JP', sans-serif",
                      fontSize: '14px',
                      color: '#aaaaaa',
                      lineHeight: '1.8',
                      maxWidth: '280px',
                    }}
                  >
                    開発組織の構築・育成コストをゼロにしながら、即日から高品質なシステム開発を開始できます。
                  </p>
                </div>
                <a
                  href="#cta"
                  className="flex items-center gap-2"
                  style={{
                    fontFamily: "'Noto Sans JP', sans-serif",
                    fontSize: '18px',
                    color: '#ffffff',
                    textDecoration: 'none',
                  }}
                >
                  <span>今すぐ開発組織を創る</span>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M4 10h12M11 5l5 5-5 5" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Card 2 */}
            <div
              className="relative overflow-hidden rounded-lg flex-shrink-0"
              style={{
                width: '633px',
                height: '446px',
                border: '1px solid #3c3c3c',
                boxShadow: '0 0 40px rgba(0, 100, 200, 0.15)',
                background: '#1a1a1a',
              }}
            >
              {/* Right half background image with color-dodge */}
              <div
                className="absolute top-0 right-0 h-full"
                style={{
                  width: '50%',
                  backgroundImage: "url('/assets/introduction/card2-bg.png')",
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  mixBlendMode: 'color-dodge',
                }}
              />
              {/* Left content */}
              <div
                className="relative flex flex-col justify-between h-full"
                style={{ padding: '40px 36px' }}
              >
                <div>
                  <h3
                    style={{
                      fontFamily: "'Noto Sans JP', sans-serif",
                      fontWeight: 500,
                      fontSize: '40px',
                      color: '#ffffff',
                      lineHeight: '1.3',
                      marginBottom: '20px',
                      maxWidth: '300px',
                    }}
                  >
                    思いついて製品化まで数時間
                  </h3>
                  <p
                    style={{
                      fontFamily: "'Noto Sans JP', sans-serif",
                      fontSize: '14px',
                      color: '#aaaaaa',
                      lineHeight: '1.8',
                      marginBottom: '12px',
                      maxWidth: '280px',
                    }}
                  >
                    アイデアを思いついたその日に、製品として形にできます。
                  </p>
                  <p
                    style={{
                      fontFamily: "'Noto Sans JP', sans-serif",
                      fontSize: '14px',
                      color: '#aaaaaa',
                      lineHeight: '1.8',
                      maxWidth: '280px',
                    }}
                  >
                    通常は数ヶ月かかる開発期間を大幅に短縮。スピードを武器に市場へ先手を打てます。
                  </p>
                </div>
                <a
                  href="#cost"
                  className="flex items-center gap-2"
                  style={{
                    fontFamily: "'Noto Sans JP', sans-serif",
                    fontSize: '18px',
                    color: '#ffffff',
                    textDecoration: 'none',
                  }}
                >
                  <span>開発コストも5分の1以下に</span>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M4 10h12M11 5l5 5-5 5" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-section 2: introduction-02 */}
        <div className="flex items-center gap-12 mb-20">
          {/* Left */}
          <div className="flex-shrink-0" style={{ width: '548px' }}>
            <p
              style={{
                fontFamily: "'Noto Sans JP', sans-serif",
                fontWeight: 300,
                fontSize: '32px',
                color: '#ffffff',
                lineHeight: '1.5',
                marginBottom: '8px',
              }}
            >
              「経費精算の管理システム作って」
            </p>
            <p
              style={{
                fontFamily: "'Noto Sans JP', sans-serif",
                fontWeight: 500,
                fontSize: '40px',
                color: '#ffffff',
                lineHeight: '1.4',
                marginBottom: '40px',
              }}
            >
              この一言で製品化
            </p>
            {/* Gradient border button */}
            <div
              className="inline-block rounded-lg p-px"
              style={{
                background: 'linear-gradient(90deg, #004884, #6d0034)',
              }}
            >
              <a
                href="#cta"
                className="flex items-center gap-3 rounded-lg"
                style={{
                  padding: '16px 28px',
                  background: '#111',
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontSize: '18px',
                  color: '#ffffff',
                  textDecoration: 'none',
                }}
              >
                <span>実際の作成された製品はこちら</span>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M4 10h12M11 5l5 5-5 5" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </div>
          </div>

          {/* Right: video placeholder */}
          <div className="flex flex-col gap-3">
            <div
              className="relative flex items-center justify-center rounded-lg overflow-hidden flex-shrink-0"
              style={{
                width: '696px',
                height: '398px',
                background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #0a0a0a 100%)',
              }}
            >
              <img
                src="/assets/introduction/play-btn.svg"
                alt="再生"
                style={{ width: '72px', height: '72px' }}
              />
            </div>
            <p
              style={{
                fontFamily: "'Noto Sans JP', sans-serif",
                fontSize: '16px',
                color: '#aaaaaa',
              }}
            >
              ※最適化されたHellasが制作したデモです
            </p>
          </div>
        </div>

        {/* CTA Banner */}
        <CtaBanner />
      </div>
    </section>
  )
}

export default IntroductionSection
