import { useState } from 'react'
import { Link } from 'react-router-dom'

const FEATURES = [
  {
    num: '01',
    title: 'あなたのデータや作品を、ずっと安全に持ち続ける',
    body: [
      'すべてのモノやコト（絵や音楽、ゲームアイテム、出来事など）がデジタルな「トークン」としてブロックチェーンに記録される',
      'その資産の所有者がはっきりするので、自分のものとして安心して使える',
      'サービス提供者が勝手にルールを変えたり、データがなくなったりするリスクを減らせる',
    ],
    img: '/images/about/s-2400x1549_v-frms_webp_b30a3cfc-8b65-4b18-b05a-f74108936afd_middle.webp',
  },
  {
    num: '02',
    title: '「みんなで管理する」から安心できる新しいネットサービス',
    body: [
      '一つの会社や管理者に頼らず、みんなで運営する仕組みのため、情報が隠されずに公開される',
      '市場（マーケットプレイス）や金融サービスなどで、仲介業者の費用を減らし、取引の信頼性を高められる',
      'みんなが平等に参加し、互いに信頼できる関係を築ける',
    ],
    img: '/images/about/s-2400x1549_v-frms_webp_f4f011cb-61a4-41a2-be4c-0471bef4efc3_middle.webp',
  },
  {
    num: '03',
    title: '必要な情報だけを提供できる、新しい本人確認の仕組み',
    body: [
      '自分の身分やデータを自分で管理できる仕組みがあり、必要なときだけ必要な情報だけを提供できる',
      '個人情報の漏えいや悪用のリスクを減らすことができる',
      'KYC（本人確認）などの手続きも安全に行える',
    ],
    img: '/images/about/s-2400x1549_v-frms_webp_4e7b2cd8-195b-4258-9c38-e11001a235b3_middle.webp',
  },
  {
    num: '04',
    title: '参加すればするほどメリットが増える、新しいコミュニティづくり',
    body: [
      'ユーザーがサービスに貢献すると、トークンなどの報酬がもらえる仕組みがある',
      '企業とユーザーが協力しながら、サービスやコミュニティを一緒に成長させられる',
      'ユーザーが積極的に参加し、より良い環境が作れる',
    ],
    img: '/images/about/s-2400x1549_v-frms_webp_be19e668-eadf-4caa-8ced-5d752d76968f_middle.webp',
  },
  {
    num: '05',
    title: '企業間の壁を越えて簡単にデータを連携・活用できる',
    body: [
      '異なるサービス間でも、ユーザーが自分のデータを許可すれば簡単に共有できる',
      '複数の企業やサービスが連携して、新しいビジネスモデルを作るチャンスが広がる',
      '今までは閉じ込められていたデータを、自由に使えるようになる',
    ],
    img: '/images/about/s-2400x1549_v-frms_webp_b1aebfd7-c946-4395-9bba-dc58e335e9f6_middle.webp',
  },
  {
    num: '06',
    title: 'NFTで始める、クリエイターが正当に評価される稼ぎ方',
    body: [
      'NFT（非代替性トークン）などで、デジタルな所有権が明確になることで新しいお金の稼ぎ方が生まれる',
      '二次流通市場で、クリエイターが作ったものが売買されるたびに報酬を得る仕組みが作れる',
      '自動化されたロイヤルティシステムで、クリエイターとユーザー双方にメリットがあるビジネスモデルが実現できる',
    ],
    img: '/images/about/s-2400x1549_v-frms_webp_ea86d807-d91d-42a4-a888-2924442f0477_middle.webp',
  },
]

export default function AboutPage() {
  const [activeFeature, setActiveFeature] = useState(0)
  const feature = FEATURES[activeFeature]

  return (
    <>
      <div className="about-breadcrumb">
        <div className="about-breadcrumb-inner">
          <Link to="/">TOP</Link>
          <span className="about-breadcrumb-sep">›</span>
          <span>Earlyworksについて</span>
        </div>
      </div>

      <section className="about-hero">
        <img
          className="about-hero-bg"
          src="/images/about/s-1440x480_c5d5913f-b52a-4439-a473-79c46f87d7aa.svg"
          alt=""
          aria-hidden="true"
        />
        <div className="about-hero-inner">
          <p className="about-hero-subtitle">ABOUT</p>
          <h1 className="about-hero-title">Earlyworksについて</h1>
        </div>
      </section>

      <section className="section about-message">
        <div className="section-inner about-message-inner">
          <div className="about-message-text">
            <div className="about-section-label">
              <span className="about-label-dot" />
              メッセージ
            </div>
            <img
              className="about-message-heading-img"
              src="/images/about/s-1053x451_33b5f158-7e24-4e35-a431-6c664b7d3e27.gif"
              alt="可能性を戦略に、不可能を可能に。"
            />
            <p className="about-message-body">
              データの改ざんができない透明性、中央集権を排した分散管理、契約を自動化するスマートコントラクト——ブロックチェーンは、業界の仕組みを根本から変える可能性を秘めています。しかし、多くの企業はその活用事例やメリットが見えず、「どう活用すればいいのか」「導入メリットは何か」が見えていないのが現状です。
            </p>
            <p className="about-message-body">
              このサイトは、株式会社アーリーワークスがWeb3・ブロックチェーンの社会実装を加速するため、これまで培ってきた知見と実績をもとに、参考事例を広く共有する場として立ち上げました。100以上の具体的な事例を公開し、業界ごとの最適なユースケースを提供します。このサイトに掲載している事例は、アーリーワークスが独自開発したブロックチェーン基盤「GLS」を活用する前提で構成されています。
            </p>
            <p className="about-message-body">
              アーリーワークスはブロックチェーンの技術提供にとどまらず、ビジネス視点での提案・開発・運用まで一貫して支援しています。実現したいアイデアがある方も、まだ漠然としている方も、お気軽にご相談ください。
            </p>
            <div className="about-message-ctas">
              <a
                href="https://e-arly.works/ja"
                target="_blank"
                rel="noopener noreferrer"
                className="about-cta-btn about-cta-btn--primary"
              >
                アーリーワークス公式サイト
                <img
                  src="/images/about/s-16x11_1e44c395-51dc-4525-a32c-89a66ac99125.svg"
                  alt=""
                  aria-hidden="true"
                />
              </a>
              <Link to="/contact" className="about-cta-btn about-cta-btn--secondary">
                お問い合わせ
                <img
                  src="/images/about/s-16x10_199da796-594f-4cda-8ed4-8b1b684a08d8.svg"
                  alt=""
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
          <div className="about-message-side">
            <img
              src="/images/about/s-500x500_1ae2c613-4d6a-4082-be28-d45415b56488.gif"
              alt=""
              className="about-message-side-img"
            />
          </div>
        </div>
      </section>

      <section className="section about-features">
        <div className="section-inner">
          <div className="about-section-label">
            <span className="about-label-dot" />
            特徴
          </div>
          <h2 className="about-section-title">事業成長を加速させるブロックチェーンの可能性</h2>
          <div className="about-features-layout">
            <nav className="about-features-nav">
              {FEATURES.map((f, i) => (
                <button
                  key={f.num}
                  className={`about-features-nav-item${i === activeFeature ? ' active' : ''}`}
                  onClick={() => setActiveFeature(i)}
                >
                  <span className="about-features-nav-num">{f.num}</span>
                  <span className="about-features-nav-title">{f.title}</span>
                </button>
              ))}
            </nav>
            <div className="about-features-content">
              <img
                src={feature.img}
                alt={feature.title}
                className="about-features-img"
              />
              <div className="about-features-detail">
                <span className="about-features-detail-num">{feature.num}</span>
                <h3 className="about-features-detail-title">{feature.title}</h3>
                <ul className="about-features-detail-list">
                  {feature.body.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section about-gls">
        <div className="section-inner about-gls-inner">
          <div className="about-gls-text">
            <div className="about-section-label">
              <span className="about-label-dot" />
              GLSについて
            </div>
            <h2 className="about-section-title about-section-title--left">
              Web3を社会に実装するためのブロックチェーン『GLS』
            </h2>
            <p className="about-gls-body">
              GLSは、従来のブロックチェーンが抱えるスケーラビリティ、処理能力、コストの課題を解決するため、ブロックチェーントータルソリューションプロバイダである株式会社アーリーワークスによって開発されました。各事例の詳細には、GLSを活用した場合のポイントを記載しています。わずか0.2秒の承認速度と圧倒的な処理件数、またファイナリティの実装やEVM互換を実現とし、極めて高いビジネス汎用性を特徴とする、エンタープライズのために発明された唯一無二のブロックチェーンです。
            </p>
            <a
              href="https://gls.e-arly.works/ja"
              target="_blank"
              rel="noopener noreferrer"
              className="about-cta-btn about-cta-btn--primary"
            >
              GLSサイト
              <img
                src="/images/about/s-16x11_1e44c395-51dc-4525-a32c-89a66ac99125.svg"
                alt=""
                aria-hidden="true"
              />
            </a>
          </div>
          <div className="about-gls-image">
            <img
              src="/images/about/s-675x683_v-fs_webp_e67e373d-501f-4da5-b3d8-ba53f08c7da7.webp"
              alt="GLS製品"
              className="about-gls-product-img"
            />
          </div>
        </div>
      </section>

      <section className="about-footer-cta">
        <div className="about-footer-cta-inner">
          <h2 className="about-footer-cta-title">GET IN TOUCH</h2>
          <p className="about-footer-cta-desc">
            無料会員登録をすると、ブロックチェーン新規事業事例の全記事を閲覧できます。
          </p>
          <Link to="/registration" className="cta-btn">
            無料会員登録
          </Link>
        </div>
      </section>
    </>
  )
}
