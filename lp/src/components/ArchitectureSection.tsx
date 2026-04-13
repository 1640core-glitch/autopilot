function ArchitectureSection() {
  return (
    <section className="arch-section zone-blue" id="sec-arch">
      <div className="w">
        <div className="rv">
          <div className="sec-badge">特徴 — Architecture</div>
          <h2 className="sec-title">他のAIと<span className="cy">Hellasの違い</span></h2>
          <div className="sec-sub">AIは仕様上、文脈が多ければ多いほど「気を利かせ」ようとします。その結果、ハルシネーション（幻覚）を起こしたり、仕様に含まれない余計な機能を実装してしまいます。</div>
        </div>
        <div className="arch-grid rv">
          <div className="arch-block old">
            <span className="arch-label">一般的なAIの場合</span>
            <h3>「役に立とう」としてやりすぎる</h3>
            <p>PO → PM → タスク分解 → AI が大量の文脈を受け取り、文脈の誤解釈・気を利かせて機能追加・誤った解釈や機能の整理…と人間の調整作業が発生。</p>
            <div className="arch-flow" style={{ marginTop: '1rem' }}>
              <div className="arch-flow-item"><span className="dot red"></span>文脈の誤解釈が発生</div>
              <div className="arch-flow-item"><span className="dot red"></span>気を利かせて余計な機能を追加</div>
              <div className="arch-flow-item"><span className="dot red"></span>PMが誤った解釈や機能を整理</div>
              <div className="arch-flow-item"><span className="dot red"></span>上手くいかず調整作業の繰り返し…</div>
            </div>
          </div>
          <div className="arch-block new">
            <span className="arch-label">Hellasの場合</span>
            <h3>「短いゴールの連鎖」で余地をなくす</h3>
            <p>Hellasは役割をPM（管理者）とWorker（作業者）に分離。PMがタスクを細分化し、Workerには極めて短いゴールと限定的なコンテキストのみを渡します。</p>
            <div className="arch-flow" style={{ marginTop: '1rem' }}>
              <div className="arch-flow-item"><span className="dot cyan"></span>PMがタスクを最小単位に細分化</div>
              <div className="arch-flow-item"><span className="dot blue"></span>調査・分析 Worker（AI）</div>
              <div className="arch-flow-item"><span className="dot blue"></span>設計・開発 Worker（AI）</div>
              <div className="arch-flow-item"><span className="dot blue"></span>調整・レビュー Worker（AI）</div>
              <div className="arch-flow-item"><span className="dot cyan"></span>→ 望んだ成果物</div>
            </div>
          </div>
        </div>
        <div className="arch-img rv" style={{ marginTop: '2rem' }}><img src="/images/arch-diagram.jpg" alt="他のAIとHellasの違い" style={{ width: '100%', borderRadius: '12px', border: '1px solid var(--border)' }} /></div>
        <p className="sec-footer rv" style={{ marginTop: '1.5rem' }}>Workerは人と異なり、<span style={{ color: '#5b9cff', fontWeight: 500 }}>秒単位で人事異動できる存在</span>。PM担当が荒いイシューを細分化しプランニングし、各エージェントが細分化後のイシューを1個ずつこなす。</p>
      </div>
    </section>
  )
}

export default ArchitectureSection
