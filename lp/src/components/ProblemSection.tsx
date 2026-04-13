function ProblemSection() {
  return (
    <section className="bg-alt zone-problem" id="problem">
      <div className="w">
        <div className="rv">
          <div className="sec-badge">問題提起 — Problem</div>
          <h2 className="sec-title">あなたの挑戦を止めている<br /><span className="cy">3つの足りない</span></h2>
        </div>
        <div className="card-grid three">
          <div className="g-card pain-card rv rv-d1">
            <div className="pain-img"><img src="/images/pain-talent.png" alt="" /></div>
            <h3 className="pain-title">優秀な人材が足りない</h3>
            <ul>
              <li>AIを開発に使いこなす知見がない</li>
              <li>即戦力が不在で、教育できる人材もいない</li>
              <li>外注のスキルレベルを見極められず、採用しても定着しない</li>
            </ul>
          </div>
          <div className="g-card pain-card rv rv-d2">
            <div className="pain-img"><img src="/images/pain-time.png" alt="" /></div>
            <h3 className="pain-title">時間が足りない</h3>
            <ul>
              <li>リリースまでの開発期間が確保できない</li>
              <li>適切な外注先を探す・選定する時間がない</li>
              <li>AI等の新技術を学習・習得する暇がない</li>
            </ul>
          </div>
          <div className="g-card pain-card rv rv-d3">
            <div className="pain-img"><img src="/images/pain-money.png" alt="" /></div>
            <h3 className="pain-title">資金が足りない</h3>
            <ul>
              <li>費用対効果が不明確で、初期投資に踏み切れない</li>
              <li>失敗した際の金銭的ダメージを恐れ、新技術の導入を見送っている</li>
              <li>テスト開発に回せる余剰資金がなく構想段階で計画が頓挫している</li>
            </ul>
          </div>
        </div>
        <p className="sec-footer rv">その「足りない」は、あなたの「作りたい」という情熱を奪う理由にならない。</p>
      </div>
    </section>
  )
}

export default ProblemSection
