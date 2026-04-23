import { useState } from 'react'

const FAQ_ITEMS = [
  {
    q: 'プログラミングの知識がなくても使えますか？',
    a: 'はい。Hellasはプログラミングの知識がなくても利用できます。自然言語でタスクを指示するだけで、AIが実装から品質確認まで代行します。',
  },
  {
    q: '他のAIサブエージェントと何が違いますか？',
    a: '多くのAIサブエージェントは1階層のフラットな分割のみです。Hellasは必要に応じて複数階層に再帰的に分割し、各エージェントが扱う範囲を常に小さく保つことで精度を維持します。',
  },
  {
    q: '既存の開発チームと併用できますか？',
    a: 'はい。Hellasは既存チームを補完するモデルです。既存メンバーがPMとして指示を出し、Hellasのワーカーが実装を担当する形で共存できます。',
  },
  {
    q: '進捗はどのように確認できますか？',
    a: 'Hellasの管理画面からリアルタイムで各タスクの進捗・ステータスを確認できます。詳細なログや成果物もダッシュボード上で随時確認可能です。',
  },
  {
    q: '情報漏洩のリスクについて、コードは外部に送信されますか？',
    a: 'コードの実行環境は完全に分離されており、クライアント固有のセキュリティポリシーに準拠した運用が可能です。詳しくは情シス向け導入ガイドをご確認ください。',
  },
]

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        transform: open ? 'rotate(90deg)' : 'rotate(0deg)',
        transition: 'transform 0.2s ease',
        flexShrink: 0,
      }}
    >
      <path d="M7 5L12 10L7 15" stroke="#aaa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <section style={{ background: '#111', padding: '80px 0' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 32px' }}>
        <h2
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontSize: '32px',
            fontWeight: 700,
            color: '#fff',
            marginBottom: '40px',
          }}
        >
          よくある質問
        </h2>

        <div>
          {FAQ_ITEMS.map((item, i) => (
            <div
              key={i}
              style={{ borderBottom: '1px solid #3c3c3c' }}
            >
              <button
                type="button"
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '20px 0',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  gap: '16px',
                }}
              >
                <span
                  style={{
                    fontFamily: "'Noto Sans JP', sans-serif",
                    fontSize: '16px',
                    color: '#fff',
                  }}
                >
                  Q. {item.q}
                </span>
                <ChevronIcon open={openIndex === i} />
              </button>

              {openIndex === i && (
                <div style={{ paddingBottom: '20px' }}>
                  <p
                    style={{
                      fontFamily: "'Noto Sans JP', sans-serif",
                      fontSize: '14px',
                      color: '#aaa',
                      lineHeight: 1.8,
                    }}
                  >
                    {item.a}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default FaqAccordion
