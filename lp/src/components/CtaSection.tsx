function CtaSection() {
  return (
    <section className="cta-sec bg-alt2 zone-blue" id="cta">
      <div className="w">
        <div className="rv">
          <div className="sec-badge">CTA — Action</div>
          <p className="sec-pre">Hellas 導入ステップと</p>
          <h2 className="sec-title"><span className="cy">限定パートナー募集</span></h2>
          <div className="cta-limit">先行パートナー枠は限定20社 / 導入サポート付き</div>
        </div>
        <div className="cta-steps rv">
          <div className="cta-step"><div className="label">Step 1</div><h3>無料相談</h3><p>30分のオンラインMTGで課題をヒアリング</p></div>
          <div className="cta-step"><div className="label">Step 2</div><h3>トライアル導入</h3><p>1プロジェクトでHellasの効果を体験</p></div>
          <div className="cta-step"><div className="label">Step 3</div><h3>本格運用</h3><p>専用のシステム開発部が稼働開始</p></div>
        </div>
        <div className="cta-btns rv">
          <a href="#" className="btn-p lg">無料相談を予約する</a>
          <a href="#" className="btn-outline">資料をダウンロードする</a>
        </div>
        <div className="cta-sub-links rv"><a href="./hellas-setup-guide.html">情シス向け 導入ガイド →</a><a href="#">技術仕様・詳細比較 →</a></div>
      </div>
    </section>
  )
}

export default CtaSection
