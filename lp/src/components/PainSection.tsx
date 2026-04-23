const PAIN_COLUMNS = [
  {
    img: '/assets/pain/people.png',
    titleWhite: '優秀な人材が',
    titleGray: '足りない',
    bullets: [
      'AIを開発に使いこなす知見がない',
      '即戦力が不在で、教育できる人材もいない',
      '外注のスキルレベルを見極められず、採用しても定着しない',
    ],
  },
  {
    img: '/assets/pain/clock.png',
    titleWhite: '時間が',
    titleGray: '足りない',
    bullets: [
      'リリースまでの開発期間が確保できない',
      '適切な外注先を探す・選定する時間がない',
      'AI等の新技術を学習・習得する暇がない',
    ],
  },
  {
    img: '/assets/pain/coins.png',
    titleWhite: '資金が',
    titleGray: '足りない',
    bullets: [
      '費用対効果が不明確で、初期投資に踏み切れない',
      '失敗した際の金銭的ダメージを恐れ、新技術の導入を見送っている',
      'テスト開発に回せる余剰資金がなく構想段階で計画が頓挫している',
    ],
  },
]

const PAIN_CARDS = [
  {
    icon: '/assets/pain/icon-hire.png',
    title: '採用ができない',
    desc: '即戦力が市場にいないため採用まで長い',
  },
  {
    icon: '/assets/pain/icon-expectation.png',
    title: '期待値が合わない',
    desc: 'SES採用で費用と実力が見合わない',
  },
  {
    icon: '/assets/pain/icon-cost.png',
    title: '高額な費用',
    desc: '外注等の中間フィーが高額で利益を圧迫',
  },
  {
    icon: '/assets/pain/icon-fatigue.png',
    title: '現場の疲弊リスク',
    desc: '業務過多で品質低下・労働問題',
  },
  {
    icon: '/assets/pain/icon-communication.png',
    title: 'コミュニケーションコスト',
    desc: '仕様のズレで調整に時間',
  },
  {
    icon: '/assets/pain/icon-deadline.png',
    title: '締切とのトレードオフ',
    desc: '必要な機能を削りサービス価値が希薄化',
  },
]

function PainSection() {
  return (
    <section style={{ background: '#111', width: '100%' }}>
      <div
        style={{
          maxWidth: '1308px',
          margin: '0 auto',
          paddingLeft: '66px',
          paddingRight: '66px',
          paddingTop: '100px',
          paddingBottom: '100px',
        }}
      >
        {/* pain-01 */}
        <div style={{ marginBottom: '80px' }}>
          {/* Header row */}
          <div
            className="flex items-start justify-between"
            style={{ marginBottom: '48px' }}
          >
            {/* Left heading */}
            <div>
              <p
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontWeight: 400,
                  fontSize: '48px',
                  color: '#aaaaaa',
                  lineHeight: '1.4',
                  margin: 0,
                }}
              >
                あなたの挑戦を止めている、
              </p>
              <p
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontWeight: 400,
                  fontSize: '48px',
                  lineHeight: '1.4',
                  margin: 0,
                }}
              >
                <span style={{ color: '#aaaaaa' }}>3つの</span>
                <span style={{ color: '#ffffff' }}>足りない。</span>
              </p>
            </div>

            {/* Right sub-copy */}
            <div style={{ maxWidth: '420px', paddingTop: '8px' }}>
              <p
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontWeight: 300,
                  fontSize: '24px',
                  color: '#aaaaaa',
                  lineHeight: '1.7',
                  margin: 0,
                }}
              >
                その{' '}
                <span style={{ color: '#ffffff' }}>足りない</span>{' '}
                は、あなたの{' '}
                <span style={{ color: '#ffffff' }}>作りたい</span>{' '}
                という情熱を奪う理由にならない。
              </p>
            </div>
          </div>

          {/* Three columns */}
          <div className="flex">
            {PAIN_COLUMNS.map((col, i) => (
              <div
                key={i}
                className="flex-1"
                style={{
                  borderLeft: i === 0 ? 'none' : '1px solid #3c3c3c',
                  paddingLeft: i === 0 ? '0' : '40px',
                  paddingRight: i === PAIN_COLUMNS.length - 1 ? '0' : '40px',
                }}
              >
                <img
                  src={col.img}
                  alt=""
                  style={{ width: '80px', height: '80px', objectFit: 'contain', marginBottom: '24px' }}
                />
                <h3
                  style={{
                    fontFamily: "'Noto Sans JP', sans-serif",
                    fontWeight: 500,
                    fontSize: '24px',
                    lineHeight: '1.4',
                    marginBottom: '20px',
                  }}
                >
                  <span style={{ color: '#ffffff' }}>{col.titleWhite}</span>
                  <span style={{ color: '#aaaaaa' }}>{col.titleGray}</span>
                </h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {col.bullets.map((b, j) => (
                    <li
                      key={j}
                      style={{
                        fontFamily: "'Noto Sans JP', sans-serif",
                        fontWeight: 300,
                        fontSize: '13px',
                        color: '#ffffff',
                        lineHeight: '1.8',
                        paddingBottom: '8px',
                        paddingLeft: '12px',
                        position: 'relative',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: '0.15em',
                          color: '#aaaaaa',
                        }}
                      >
                        ·
                      </span>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* pain-02 */}
        <div>
          <h2
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontWeight: 400,
              fontSize: '24px',
              color: '#cccccc',
              marginBottom: '32px',
            }}
          >
            開発の現場で見続けてきた構造的な限界
          </h2>

          {/* 3x2 grid */}
          <div
            className="grid"
            style={{
              gridTemplateColumns: 'repeat(3, 400px)',
              gap: '32px 54px',
            }}
          >
            {PAIN_CARDS.map((card, i) => (
              <div
                key={i}
                className="flex items-center rounded-lg"
                style={{
                  width: '400px',
                  height: '120px',
                  border: '1px solid #3c3c3c',
                  padding: '20px 24px',
                  gap: '20px',
                }}
              >
                <img
                  src={card.icon}
                  alt=""
                  style={{
                    width: '56px',
                    height: '56px',
                    objectFit: 'contain',
                    opacity: 0.8,
                    flexShrink: 0,
                  }}
                />
                <div>
                  <p
                    style={{
                      fontFamily: "'Noto Sans JP', sans-serif",
                      fontWeight: 500,
                      fontSize: '18px',
                      color: '#ffffff',
                      margin: '0 0 6px',
                    }}
                  >
                    {card.title}
                  </p>
                  <p
                    style={{
                      fontFamily: "'Noto Sans JP', sans-serif",
                      fontWeight: 300,
                      fontSize: '13px',
                      color: '#ffffff',
                      margin: 0,
                      lineHeight: '1.6',
                    }}
                  >
                    {card.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default PainSection
