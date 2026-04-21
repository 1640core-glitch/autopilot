</main>
<footer class="site-footer">
    <div class="footer-inner">
        <div class="footer-main">
            <div class="footer-brand">
                <p class="footer-site-name"><?= h(SITE_NAME) ?> ブロックチェーン新規事業事例サイト</p>
                <p class="footer-description"><?= h(SITE_DESCRIPTION) ?></p>
                <p class="footer-operator">運営者: <?= h(OPERATOR_NAME) ?></p>
            </div>
            <nav class="footer-nav">
                <ul class="footer-nav-list">
                    <li><a href="/about">Earlyworksについて</a></li>
                    <li><a href="/case">事例一覧</a></li>
                    <li><a href="/contact">お問い合わせ</a></li>
                </ul>
                <ul class="footer-nav-list footer-nav-sub">
                    <li><a href="/about">Earlyworksについて</a></li>
                    <li><a href="/about#gls">GLSについて</a></li>
                    <li><a href="/contact">お問い合わせ</a></li>
                </ul>
            </nav>
        </div>
        <div class="footer-cta">
            <div class="footer-cta-inner">
                <p class="footer-cta-label">GET IN TOUCH</p>
                <p class="footer-cta-text">無料で会員登録して、Web3・ブロックチェーンの最新事例をご覧ください。</p>
                <a href="/registration" class="btn-register">無料会員登録</a>
            </div>
        </div>
        <div class="footer-bottom">
            <ul class="footer-policy-links">
                <li><a href="/privacy-policy">プライバシーポリシー</a></li>
                <li><a href="/security-policy">セキュリティポリシー</a></li>
            </ul>
            <p class="footer-copyright">&copy; <?= h(OPERATOR_YEAR) ?> <?= h(OPERATOR_NAME_EN) ?> All Rights Reserved.</p>
        </div>
    </div>
</footer>
<script src="/assets/js/main.js"></script>
</body>
</html>
