<?php

require_once __DIR__ . '/../app/functions.php';

$pageTitle = SITE_NAME . ' | Earlyworksについて';
$pageDescription = 'ブロックチェーンの専門家集団アーリーワークスについてご紹介します。';

require TEMPLATE_ROOT . '/header.php';
?>
<section class="page-hero">
    <div class="page-hero-inner">
        <h1 class="page-hero-title">ABOUT</h1>
    </div>
</section>

<section class="about-message">
    <div class="section-inner">
        <p class="about-message-text">ブロックチェーンは業界の仕組みを根本から変える可能性を秘めている。多くの企業はその活用法やメリットが見えず、また既存ビジネスとの接続点も分からないまま時間が過ぎています。私たちEarlyworksは、Web3・ブロックチェーン技術の専門家集団として、企業が抱えるその課題に向き合い、新規事業創出の支援を行っています。</p>
    </div>
</section>

<section class="about-features">
    <div class="section-inner">
        <ul class="features-list">
            <li class="feature-item">
                <span class="feature-number">01</span>
                <div class="feature-body">
                    <p class="feature-title">あなたのデータや作品を、ずっと安全に持ち続ける</p>
                    <p class="feature-tags">デジタルトークン、所有者明確化</p>
                </div>
            </li>
            <li class="feature-item">
                <span class="feature-number">02</span>
                <div class="feature-body">
                    <p class="feature-title">みんなで管理するから安心できる新しいネットサービス</p>
                    <p class="feature-tags">分散型、仲介費用削減</p>
                </div>
            </li>
            <li class="feature-item">
                <span class="feature-number">03</span>
                <div class="feature-body">
                    <p class="feature-title">必要な情報だけを提供できる新しい本人確認の仕組み</p>
                    <p class="feature-tags">自己主権型ID、KYC</p>
                </div>
            </li>
            <li class="feature-item">
                <span class="feature-number">04</span>
                <div class="feature-body">
                    <p class="feature-title">参加すればするほどメリットが増える新しいコミュニティづくり</p>
                    <p class="feature-tags">トークン報酬、DAO</p>
                </div>
            </li>
            <li class="feature-item">
                <span class="feature-number">05</span>
                <div class="feature-body">
                    <p class="feature-title">企業間の壁を越えて簡単にデータを連携活用できる</p>
                    <p class="feature-tags">データポータビリティ</p>
                </div>
            </li>
            <li class="feature-item">
                <span class="feature-number">06</span>
                <div class="feature-body">
                    <p class="feature-title">NFTで始めるクリエイターが正当に評価される稼ぎ方</p>
                    <p class="feature-tags">二次流通ロイヤルティ</p>
                </div>
            </li>
        </ul>
    </div>
</section>

<section class="about-gls" id="gls">
    <div class="section-inner">
        <div class="gls-content">
            <div class="gls-text">
                <h2 class="gls-title">Web3を社会に実装するためのブロックチェーン「GLS」</h2>
                <p class="gls-desc">わずか0.2秒の承認速度、EVM互換、ファイナリティ実装。GLSはアーリーワークスが開発したエンタープライズ向けブロックチェーンです。</p>
                <ul class="gls-specs">
                    <li class="gls-spec-item"><span class="gls-spec-label">承認速度</span><span class="gls-spec-value">0.2秒</span></li>
                    <li class="gls-spec-item"><span class="gls-spec-label">互換性</span><span class="gls-spec-value">EVM互換</span></li>
                    <li class="gls-spec-item"><span class="gls-spec-label">ファイナリティ</span><span class="gls-spec-value">実装済み</span></li>
                </ul>
            </div>
            <div class="gls-image">
                <img src="/assets/images/gls-animation.gif" alt="GLS ブロックチェーン" class="gls-gif">
            </div>
        </div>
    </div>
</section>

<section class="about-cta">
    <div class="section-inner">
        <div class="cta-links">
            <a href="https://www.earlyworks.co.jp/" target="_blank" rel="noopener noreferrer" class="cta-link cta-link--primary">アーリーワークス公式サイト</a>
            <a href="/contact" class="cta-link cta-link--secondary">お問い合わせ</a>
            <a href="https://gls.earlyworks.co.jp/" target="_blank" rel="noopener noreferrer" class="cta-link cta-link--secondary">GLSサイト</a>
        </div>
    </div>
</section>
<?php require TEMPLATE_ROOT . '/footer.php'; ?>
