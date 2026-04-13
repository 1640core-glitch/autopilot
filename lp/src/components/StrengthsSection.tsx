function StrengthsSection() {
  return (
    <section className="bg-alt zone-blue" id="strengths">
      <div className="w">
        <div className="rv">
          <div className="sec-badge">優位性 — Strengths</div>
          <h2 className="sec-title">Hellasの<span className="cy">6つの強み</span></h2>
          <div className="sec-sub">一般的なAI開発ツールでは解決できない課題を、Hellasは構造的に解決します。</div>
        </div>
        <div className="comp-cards">
          <div className="comp-card rv rv-d1">
            <div className="comp-card-head"><span className="comp-icon">📚</span><h3>学習コスト</h3></div>
            <div className="headline">導入初日から開発業務に使えます</div>
            <p>HellasはUIから操作可能で、自然な日本語で話すだけ。専用コマンドやプロンプト設計のスキルは不要です。</p>
          </div>
          <div className="comp-card rv rv-d2">
            <div className="comp-card-head"><span className="comp-icon">🎯</span><h3>指示の出し方</h3></div>
            <div className="headline">曖昧な指示でも的外れな結果を防ぎます</div>
            <p>タスクを整理・分割し最小単位にすることで精度を維持。一般的なAIツールでは分割したタスクの粒度を人間が管理する必要があります。</p>
          </div>
          <div className="comp-card rv rv-d3">
            <div className="comp-card-head"><span className="comp-icon">🗺️</span><h3>プロジェクト全体像</h3></div>
            <div className="headline">人間がAIの作業を監視・管理する必要はありません</div>
            <p>全体像を保持する機能を内蔵し整合性を担保。「今、何を、どこまで進めているのか」をHellas自身が管理します。</p>
          </div>
          <div className="comp-card rv rv-d4">
            <div className="comp-card-head"><span className="comp-icon">🧠</span><h3>記憶力</h3></div>
            <div className="headline">過去の会話・作業内容を忘れません</div>
            <p>一般的なAIツールでは会話が長くなると過去の情報が失われます。Hellasは修正内容を含め記憶を保持します。</p>
          </div>
          <div className="comp-card rv rv-d5">
            <div className="comp-card-head"><span className="comp-icon">✅</span><h3>完成までの手間</h3></div>
            <div className="headline">報告された内容を確認するのみです</div>
            <p>Hellasは調査・作業・レビュー・指摘を内部で完結。一般的なAIツールではレビュー・指摘は人間が実施する必要があります。</p>
          </div>
          <div className="comp-card rv rv-d6">
            <div className="comp-card-head"><span className="comp-icon">🔀</span><h3>タスク分割構造</h3></div>
            <div className="headline">作業を最小単位まで分割します</div>
            <p>一般的なAIのサブエージェントは1階層のみ。Hellasは複数階層に再帰的に分割し、各エージェントのコンテキストを常に小さく保ちます。</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default StrengthsSection
