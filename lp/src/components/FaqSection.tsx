import { useState } from 'react'

const faqs = [
  {
    q: '既存の開発チームと併用できますか？',
    a: 'はい。Hellasは既存チームを補完するモデルです。既存メンバーがPMとして指示を出し、Hellasのワーカーが実装を担当する形で共存できます。',
  },
  {
    q: '他のAI開発ツールとは何が違うの？',
    a: '一般的なAI開発ツールは「コードを生成する」ことに特化しており、タスク管理・全体像の把握・品質レビューは人間が行う前提です。Hellasはこれらのマネジメント業務ごとAIが代行するため、作業量が増えても人間の負担が増えません。',
  },
  {
    q: 'セキュリティは大丈夫ですか？',
    a: 'コードの実行環境は完全に分離されており、クライアント固有のセキュリティポリシーに準拠した運用が可能です。詳しくは情シス向け導入ガイドをご確認ください。',
  },
  {
    q: 'どのくらいの期間で効果が出ますか？',
    a: 'トライアル導入から2〜4週間で最初の成果物が納品されます。本格運用では1〜2ヶ月で統合が完了します。',
  },
  {
    q: 'Workerを増やすとコストはどうなりますか？',
    a: 'Worker追加は月額10万円/Workerです。規模に応じてスケールでき、必要な時だけ増減可能です。',
  },
  {
    q: 'サブエージェントがあるツールとは何が違う？',
    a: '多くのツールのサブエージェントは1階層のフラットな分割のみです。Hellasは必要に応じて複数階層に再帰的に分割し、各エージェントが扱う範囲を常に小さく保つことで精度を維持します。',
  },
]

function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <section className="zone-blue" id="faq">
      <div className="w">
        <div className="rv"><div className="sec-badge">FAQ — Action</div><h2 className="sec-title"><span className="cy">よくある質問</span></h2></div>
        <div className="faq-list">
          {faqs.map((faq, i) => (
            <div key={i} className={`faq-i rv${openIndex === i ? ' open' : ''}`}>
              <div className="faq-q" onClick={() => setOpenIndex(openIndex === i ? null : i)}>{faq.q}</div>
              <div className="faq-a"><p>{faq.a}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default FaqSection
