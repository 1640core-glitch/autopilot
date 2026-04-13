import { useState, useEffect, useRef, type RefObject } from 'react'
import { useCanvasAnimation } from '../hooks/useCanvasAnimation'

type CanvasType = 'cycle' | 'timeline' | 'tree'

function CanvasAnimator({ type }: { type: CanvasType }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useCanvasAnimation(canvasRef as RefObject<HTMLCanvasElement>, type)
  return <canvas ref={canvasRef} className="feat-canvas" />
}

function FeaturesSlider() {
  const [activeSlide, setActiveSlide] = useState(0)
  const slidesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = slidesRef.current
    if (!container) return
    const activeEl = container.querySelector(`.feat-slide[data-slide="${activeSlide}"]`)
    if (!activeEl) return
    activeEl.querySelectorAll('.rv').forEach((el) => el.classList.add('v'))
  }, [activeSlide])

  return (
    <section className="bg-alt zone-blue feat-slider-section" id="features">
      <div className="w">
        <div className="feat-slider-nav rv">
          <button className={`feat-tab${activeSlide === 0 ? ' active' : ''}`} data-idx="0" onClick={() => setActiveSlide(0)}><span className="ft-num">1</span> 自己改善エンジン</button>
          <button className={`feat-tab${activeSlide === 1 ? ' active' : ''}`} data-idx="1" onClick={() => setActiveSlide(1)}><span className="ft-num">2</span> 24時間フルオート開発</button>
          <button className={`feat-tab${activeSlide === 2 ? ' active' : ''}`} data-idx="2" onClick={() => setActiveSlide(2)}><span className="ft-num">3</span> 無限分割アーキテクチャ</button>
        </div>
        <div className="feat-slides" ref={slidesRef}>

          {/* Slide 1: 自己改善エンジン */}
          <div className={`feat-slide${activeSlide === 0 ? ' active' : ''}`} data-slide="0">
            <div className="rv">
              <div className="feat-header"><span className="feat-num-badge">機能 1</span></div>
              <div className="feat-title"><span className="cy">自己改善エンジン</span></div>
              <div className="feat-kills"><span className="x">✕</span> 人手がかかる を解消</div>
            </div>
            <div className="feat-body">
              <div className="feat-text rv">
                <div className="feat-row"><span className="feat-label">仕組み</span><div className="feat-desc">AIが仕事でミスしたとき、<strong>自動で原因を分析</strong>して、自分の作業マニュアルを書き換えます。</div></div>
                <div className="feat-row"><span className="feat-label">できること</span><div className="feat-desc">一度やったミスは、<strong>二度と繰り返しません</strong>。</div></div>
                <div className="feat-row"><span className="feat-label">起きること</span><div className="feat-desc">使えば使うほど、<strong className="red">あなたの会社専用に最適化</strong>されていきます。先月より今月、今月より来月、<strong>勝手に品質が上がり続けます</strong>。</div></div>
                <div className="feat-row"><span className="feat-label">ベネフィット</span><div className="feat-desc">人間のチームなら「教育」「引き継ぎ」「ナレッジ共有」に膨大な時間がかかる。<br />Hellasは<strong>教育コストゼロ</strong>で、<strong>勝手に育つ開発チーム</strong>です。</div></div>
              </div>
              <div className="feat-visual rv rv-d2">
                <CanvasAnimator type="cycle" />
              </div>
            </div>
            <div className="feat-bottom rv">
              <div className="feat-bottom-card"><h4>人とHellasの作業内容に差は無い</h4><p>経験が浅いプロジェクトマネージャーに管理させてもHellasが「設計・実装」するので品質がブレにくい</p></div>
              <div className="feat-bottom-card"><h4>「人」が対応してきた業務を代行</h4><p>PMやエンジニアは「人がやらなくて良い作業（WBS作成管理、実装、調整、レビュー等）」から解放され結果を見るだけ</p></div>
            </div>
          </div>

          {/* Slide 2: 24時間フルオート開発 */}
          <div className={`feat-slide${activeSlide === 1 ? ' active' : ''}`} data-slide="1">
            <div className="rv">
              <div className="feat-header"><span className="feat-num-badge">機能 2</span></div>
              <div className="feat-title"><span className="cy">24時間フルオート開発</span></div>
              <div className="feat-kills"><span className="x">✕</span> 時間がかかる を解消</div>
            </div>
            <div className="feat-body">
              <div className="feat-text rv">
                <div className="feat-row"><span className="feat-label">仕組み</span><div className="feat-desc">PM（管理AI）がワーカー（作業AI）に指示を出し、成果物をレビューし、問題があれば差し戻す。この<strong>管理サイクル全体をAIだけで回す</strong>。</div></div>
                <div className="feat-row"><span className="feat-label">できること</span><div className="feat-desc">あなたが指示を出したら、あとは<strong className="red">寝てる間も、休日も、開発が自動で進む</strong>。</div></div>
                <div className="feat-row"><span className="feat-label">起きること</span><div className="feat-desc">朝起きたら「ここまでできました、確認してください」と結果が届いている。<br />あなたがやることは<strong>結果を見てOKかNGかを判断するだけ</strong>。</div></div>
                <div className="feat-row"><span className="feat-label">ベネフィット</span><div className="feat-desc">他のAIツールは「あなたが指示を出し続ける」必要がある。<br /><strong>Hellasは指示を出す側もAI</strong>。あなたは経営判断と意思決定に集中できる。</div></div>
              </div>
              <div className="feat-visual rv rv-d2">
                <CanvasAnimator type="timeline" />
              </div>
            </div>
            <div className="feat-bottom rv">
              <div className="feat-bottom-card"><h4>Hellasなら夜も土日も開発が進む</h4><p>24時間365日、打ち合わせの間や移動時間、休日でも、隙間時間なく自立稼働する。</p></div>
              <div className="feat-bottom-card"><h4>サボらない、文句も言わない</h4><p>24時間365日休まない。褒められなくても毎日ちゃんと働く。打ち合わせ1時間終わると、システムが出来上がってる。</p></div>
            </div>
          </div>

          {/* Slide 3: 無限分割アーキテクチャ */}
          <div className={`feat-slide${activeSlide === 2 ? ' active' : ''}`} data-slide="2">
            <div className="rv">
              <div className="feat-header"><span className="feat-num-badge">機能 3</span></div>
              <div className="feat-title"><span className="cy">無限分割アーキテクチャ</span></div>
              <div className="feat-kills"><span className="x">✕</span> お金がかかる を解消</div>
            </div>
            <div className="feat-body">
              <div className="feat-text rv">
                <div className="feat-row"><span className="feat-label">仕組み</span><div className="feat-desc">大きな仕事を受けると<strong>自動で小さなタスクに分割</strong>して、それぞれ別のAIに割り振る。タスクが大きすぎればさらに分割。孫、ひ孫と必要な深さまで<strong>自動で組織を作る</strong>。</div></div>
                <div className="feat-row"><span className="feat-label">できること</span><div className="feat-desc">1つのAIでは絶対に処理できない大規模プロジェクトを、<strong>構造を崩さずに処理</strong>できる。</div></div>
                <div className="feat-row"><span className="feat-label">起きること</span><div className="feat-desc">50人月規模のプロジェクトでも、<strong className="red">採用・人事コスト0</strong>でAIが自分でチーム編成して、自分で進捗管理して、自分でレビューする。</div></div>
                <div className="feat-row"><span className="feat-label">ベネフィット</span><div className="feat-desc">他のAIツールは「小さい仕事は得意だけど大きくなると破綻する」。<br />Hellasは<strong>プロジェクトの規模に上限がない</strong>。やりたいことが大きくてもそのまま任せられる。</div></div>
              </div>
              <div className="feat-visual rv rv-d2">
                <CanvasAnimator type="tree" />
              </div>
            </div>
            <div className="feat-bottom rv">
              <div className="feat-bottom-card"><h4>コストを肥大化させず組織を最適化</h4><p>ワーカーの数だけ並列作業が可能であり、受注が増えてもリソースを最小限に進捗します</p></div>
              <div className="feat-bottom-card"><h4>経験の浅いPMでも品質がブレにくい</h4><p>経験が浅いプロジェクトマネージャーであっても「Hellas」が「設計・実装」するので品質がブレにくい</p></div>
            </div>
          </div>

        </div>{/* end feat-slides */}
      </div>
    </section>
  )
}

export default FeaturesSlider
