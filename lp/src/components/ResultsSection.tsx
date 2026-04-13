function ResultsSection() {
  return (
    <section className="zone-blue" id="results">
      <div className="w">
        <div className="rv">
          <div className="sec-badge">実績 — Offer</div>
          <h2 className="sec-title"><span className="cy">Hellasの実績</span></h2>
        </div>
        <div className="stat-grid rv">
          <div className="stat-card"><div className="stat-val">80%<span className="unit">圧縮</span></div><p>50人月 → 10人月</p><div className="detail">50人月（4500万円）規模のプロジェクトを全自動開発</div></div>
          <div className="stat-card"><div className="stat-val">FE+D</div><p>デザイナーがフロントエンド開発</p><div className="detail">プログラムの知識がないデザイナーでもFEエンジニアになれる</div></div>
        </div>

        <div style={{ marginTop: '3rem' }} className="rv">
          <h3 style={{ fontFamily: 'var(--f-en)', fontSize: '1rem', fontWeight: 600, marginBottom: '.3rem' }}>具体的な成果物</h3>
          <p style={{ fontSize: '.82rem', color: 'var(--text-2)' }}>Hellasが実際に開発した成果物の一部をご紹介します。</p>
        </div>
        <div className="deliv-grid rv">
          <div className="deliv-card">
            <div className="deliv-type">Web App</div>
            <h4>SaaS管理ダッシュボード</h4>
            <p>ユーザー管理・課金・分析機能を含むマルチテナント対応の管理画面。React + Node.js構成。</p>
          </div>
          <div className="deliv-card">
            <div className="deliv-type">API / Backend</div>
            <h4>ECサイト基盤API</h4>
            <p>商品管理・注文処理・在庫連携・決済統合を含むREST API。50エンドポイント規模。</p>
          </div>
          <div className="deliv-card">
            <div className="deliv-type">Mobile</div>
            <h4>社内業務アプリ</h4>
            <p>日報・承認フロー・工数管理を統合したモバイルアプリ。Flutter構成でiOS/Android同時対応。</p>
          </div>
          <div className="deliv-card">
            <div className="deliv-type">Migration</div>
            <h4>レガシーシステム移行</h4>
            <p>VB.NET製の基幹システムをクラウドネイティブ構成に全面リプレース。データ移行含む。</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default ResultsSection
