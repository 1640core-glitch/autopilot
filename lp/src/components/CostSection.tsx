function CostSection() {
  return (
    <section className="bg-alt zone-blue" id="cost">
      <div className="w">
        <div className="rv">
          <div className="sec-badge">コスト比較 — Offer</div>
          <h2 className="sec-title"><span className="cy">コスト比較表</span></h2>
          <div className="sec-sub">新規で採用活動を行い、システム開発チームを組成した場合の費用を想定。工期は3カ月を想定。</div>
        </div>

        {/* 今まで */}
        <div className="cost-tbl-label old-l rv"><span className="dot"></span>今まで</div>
        <div className="cost-table-wrap rv">
          <table className="cost-tbl">
            <thead><tr><th>職種</th><th>人件費（月額）</th><th>人件費（3ヶ月）</th><th>人件費（年額）</th><th>採用フィー率</th><th>採用フィー額</th><th>合計</th></tr></thead>
            <tbody>
              <tr><td>PM</td><td>1,000,000円</td><td>3,000,000円</td><td>12,000,000円</td><td>35%</td><td>4,200,000円</td><td>7,200,000円</td></tr>
              <tr><td>テックリード</td><td>800,000円</td><td>2,400,000円</td><td>9,600,000円</td><td>35%</td><td>3,360,000円</td><td>5,760,000円</td></tr>
              <tr><td>エンジニアA（FE）</td><td>500,000円</td><td>1,500,000円</td><td>6,000,000円</td><td>35%</td><td>2,100,000円</td><td>3,600,000円</td></tr>
              <tr><td>エンジニアB（FE）</td><td>500,000円</td><td>1,500,000円</td><td>6,000,000円</td><td>35%</td><td>2,100,000円</td><td>3,600,000円</td></tr>
              <tr><td>エンジニアC（BE）</td><td>500,000円</td><td>1,500,000円</td><td>6,000,000円</td><td>35%</td><td>2,100,000円</td><td>3,600,000円</td></tr>
              <tr><td>エンジニアD（BE）</td><td>500,000円</td><td>1,500,000円</td><td>6,000,000円</td><td>35%</td><td>2,100,000円</td><td>3,600,000円</td></tr>
              <tr><td>人事担当</td><td>400,000円</td><td>-</td><td>-</td><td>-</td><td>-</td><td>400,000円</td></tr>
              <tr className="total-row"><td>合計</td><td>4,200,000円/月</td><td>11,800,000円</td><td>45,600,000円/年</td><td>-</td><td>15,960,000円</td><td>27,760,000円</td></tr>
            </tbody>
          </table>
        </div>

        {/* Hellasのあるこれから */}
        <div className="cost-tbl-label new-l rv"><span className="dot"></span>Hellasのあるこれから</div>
        <div className="cost-table-wrap rv">
          <table className="cost-tbl">
            <thead><tr><th>職種</th><th>人件費（月額）</th><th>人件費（3ヶ月）</th><th>人件費（年額）</th><th>採用フィー率</th><th>採用フィー額</th><th>合計</th></tr></thead>
            <tbody>
              <tr><td>PM（0.5人工稼働）</td><td>500,000円</td><td>1,500,000円</td><td>12,000,000円</td><td>0%</td><td>0円</td><td>1,500,000円</td></tr>
              <tr><td>テックリード（0.5人工稼働）</td><td>400,000円</td><td>1,200,000円</td><td>9,600,000円</td><td>0%</td><td>0円</td><td>1,200,000円</td></tr>
              <tr><td>Hellas A</td><td>200,000円</td><td>600,000円</td><td>2,400,000円</td><td>0%</td><td>0円</td><td>600,000円</td></tr>
              <tr><td>Hellas B</td><td>200,000円</td><td>600,000円</td><td>2,400,000円</td><td>0%</td><td>0円</td><td>600,000円</td></tr>
              <tr className="total-row"><td>合計</td><td>1,300,000円/月</td><td>3,900,000円</td><td>26,400,000円/年</td><td>-</td><td>0円</td><td>3,900,000円</td></tr>
            </tbody>
          </table>
        </div>

        <div className="cost-notes rv">
          ※1 PMとテックリードは社内の非エンジニアが稼働する想定のため採用フィーは0円を想定<br />
          ※2 PMとテックリードは「Hellas」利用時、プロジェクトに張り付く必要がないため、0.5人工での稼働を想定<br />
          ※3 Hellasは2アカウント契約
        </div>

        {/* Summary */}
        <div className="rv">
          <div className="cost-context" style={{ marginTop: '2rem' }}>3ヶ月プロジェクト ＋ 採用コスト</div>
          <div className="cost-summary">
            <div className="cost-sum-card old-s">
              <div className="cost-sum-label">一般的なコスト</div>
              <div className="cost-sum-val">27,760,000円</div>
            </div>
            <div className="cost-arrow">→</div>
            <div className="cost-sum-card new-s">
              <div className="cost-sum-label">Hellas</div>
              <div className="cost-sum-val">3,900,000円</div>
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '2rem' }} className="rv"><a href="#cta" className="btn-p">詳しい料金プランを相談する</a></div>
      </div>
    </section>
  )
}

export default CostSection
