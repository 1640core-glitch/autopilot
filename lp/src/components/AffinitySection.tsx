function AffinitySection() {
  return (
    <section className="zone-problem" id="affinity">
      <div className="w">
        <div className="rv">
          <div className="sec-badge">共感 — Affinity</div>
          <p className="sec-pre">10年、現場で見続けてきた</p>
          <h2 className="sec-title"><span className="cy">構造的な限界</span></h2>
        </div>
        <div className="card-grid two">
          <div className="g-card rv rv-d1"><h3>🔍 採用できない</h3><p>即戦力が市場にいないため採用まで長い</p></div>
          <div className="g-card rv rv-d2"><h3>⚖️ 期待値が合わない</h3><p>SES採用で費用と実力が見合わない</p></div>
          <div className="g-card rv rv-d3"><h3>💸 高額な費用</h3><p>中間フィーが高額で利益を圧迫</p></div>
          <div className="g-card rv rv-d4"><h3>🔥 現場の疲弊リスク</h3><p>業務過多で品質低下・労働問題</p></div>
          <div className="g-card rv rv-d5"><h3>💬 コミュニケーションコスト</h3><p>仕様のズレで調整に時間</p></div>
          <div className="g-card rv rv-d6"><h3>⏳ 締切とのトレードオフ</h3><p>必要な機能を削りプロダクト価値を希薄化</p></div>
        </div>

        {/* AIの限界を統合 */}
        <div style={{ marginTop: '4rem' }} className="rv">
          <p className="sec-pre">AIは本当に</p>
          <h2 className="sec-title"><span className="cy">救世主なのか？</span></h2>
        </div>
        <div className="card-grid two">
          <div className="g-card blue-card rv rv-d1"><h3><span className="mark" style={{ color: 'var(--blue)' }}>✓</span> AIができること</h3><ul><li>個人の能力拡張</li><li>24時間365日稼働</li><li>圧倒的な実装速度</li><li>個人の生産性向上</li></ul></div>
          <div className="g-card neg rv rv-d2"><h3><span className="mark" style={{ color: 'var(--red)', opacity: 0.6 }}>✗</span> まだ難しいこと</h3><ul><li>自律性の欠如</li><li>安定性と品質のブレ</li><li>上流工程・意思決定は任せられない</li><li>組織の能力にならない</li></ul></div>
        </div>
        <div className="wall-grid rv">
          <div className="wall-card"><div className="wall-icon">🧩</div><h4>全体文脈を統合できない壁</h4><p>ハルシネーション（幻覚）が発生し、仕様と異なる実装をしてしまう</p></div>
          <div className="wall-card"><div className="wall-icon">⚠️</div><h4>自律性の壁</h4><p>80%はできるが残り20%の事故を防げない。人間の監視が必要</p></div>
          <div className="wall-card"><div className="wall-icon">🏢</div><h4>組織化の壁</h4><p>個人ツール止まりで、チーム・組織としては機能しない</p></div>
        </div>
        <div className="conclusion rv">AIは"優秀な部下"。しかし"組織"にはなれていない。</div>

        <div className="brand-reveal rv">
          <div className="brand-logo"><img src="/images/logo-brand.png" alt="Hellas" /></div>
          <div className="brand-sub">開発組織を再定義するAI統治モデル</div>
        </div>
      </div>
    </section>
  )
}

export default AffinitySection
