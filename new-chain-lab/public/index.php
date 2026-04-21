<?php

require_once __DIR__ . '/../app/functions.php';

$member = getLoggedInMember();

$heroSlides = DB::fetchAll(
    'SELECT a.id, a.title, a.slug, c.name AS category_name
     FROM articles a
     LEFT JOIN categories c ON a.category_id = c.id
     WHERE a.status = \'published\'
     ORDER BY a.created_at DESC LIMIT 8'
);

$top5Articles = DB::fetchAll(
    'SELECT a.*, c.name AS category_name, c.slug AS category_slug
     FROM articles a
     LEFT JOIN categories c ON a.category_id = c.id
     WHERE a.is_top5 = 1 AND a.status = \'published\'
     ORDER BY a.id LIMIT 5'
);

$industries = getCategories('industry');
$solutions  = getCategories('solution');

$recommendedArticles = DB::fetchAll(
    'SELECT a.*, c.name AS category_name, c.slug AS category_slug
     FROM articles a
     LEFT JOIN categories c ON a.category_id = c.id
     WHERE a.requires_login = 0 AND a.is_featured = 1 AND a.status = \'published\'
     ORDER BY a.created_at DESC LIMIT 6'
);

$featuredArticles = DB::fetchAll(
    'SELECT a.*, c.name AS category_name, c.slug AS category_slug
     FROM articles a
     LEFT JOIN categories c ON a.category_id = c.id
     WHERE a.is_featured = 1 AND a.status = \'published\'
     ORDER BY a.created_at DESC LIMIT 6'
);

$pageTitle       = SITE_NAME . ' | Web3事業のアイデアサイト';
$pageDescription = SITE_DESCRIPTION;
$isHomePage      = true;

require TEMPLATE_ROOT . '/header.php';
?>
<script src="https://unpkg.com/@lottiefiles/lottie-player@latest/dist/lottie-player.js"></script>

<!-- ===== Section 1: Hero ===== -->
<section class="home-hero">
    <div class="home-hero-lottie">
        <lottie-player
            src="/assets/lottie/nIihGOU1op.lottie"
            background="transparent"
            speed="1"
            loop
            autoplay
            class="lottie-player"
        ></lottie-player>
    </div>
    <div class="home-hero-inner">
        <?php if (!empty($heroSlides)): ?>
        <div class="hero-carousel" id="heroCarousel">
            <div class="hero-carousel-track" id="heroCarouselTrack">
                <?php foreach ($heroSlides as $slide): ?>
                <div class="hero-carousel-slide">
                    <a href="/case/<?= h($slide['slug']) ?>" class="hero-slide-link">
                        <span class="hero-slide-case-label">CASE</span>
                        <?php if ($slide['category_name']): ?>
                        <span class="hero-slide-category"><?= h($slide['category_name']) ?></span>
                        <?php endif; ?>
                        <p class="hero-slide-title"><?= h($slide['title']) ?></p>
                    </a>
                </div>
                <?php endforeach; ?>
            </div>
            <div class="hero-carousel-controls">
                <button class="hero-carousel-btn hero-carousel-btn--prev" id="heroPrev" aria-label="前へ">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                </button>
                <button class="hero-carousel-btn hero-carousel-btn--pause" id="heroPause" aria-label="一時停止">
                    <svg class="icon-pause" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>
                    <svg class="icon-play" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" style="display:none"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                </button>
                <button class="hero-carousel-btn hero-carousel-btn--next" id="heroNext" aria-label="次へ">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                </button>
            </div>
            <div class="hero-carousel-dots" id="heroCarouselDots">
                <?php foreach ($heroSlides as $i => $slide): ?>
                <button class="hero-dot<?= $i === 0 ? ' is-active' : '' ?>" data-index="<?= $i ?>" aria-label="スライド<?= $i + 1 ?>"></button>
                <?php endforeach; ?>
            </div>
        </div>
        <?php else: ?>
        <div class="hero-no-slides">
            <span class="hero-slide-case-label">CASE</span>
            <p class="hero-slide-title">事例を準備中です</p>
        </div>
        <?php endif; ?>
        <div class="home-hero-cta">
            <h1 class="home-hero-title"><?= h(SITE_NAME) ?></h1>
            <p class="home-hero-subtitle"><?= h(SITE_TAGLINE) ?></p>
            <a href="/registration" class="btn-register btn-register--large">無料会員登録</a>
        </div>
    </div>
</section>

<!-- ===== Section 2: 会員が選ぶ人気事例TOP5 ===== -->
<section class="home-top5">
    <div class="section-inner">
        <div class="home-section-header">
            <h2 class="home-section-title">会員が選ぶ人気事例<span class="home-section-title-accent">TOP5</span></h2>
        </div>
        <?php if (!$member): ?>
        <div class="top5-gate">
            <p class="top5-gate-message">この記事を確認するには会員登録が必要です</p>
            <a href="/registration" class="btn-register">会員登録をする</a>
        </div>
        <?php endif; ?>
        <?php if (!empty($top5Articles)): ?>
        <ol class="top5-list">
            <?php foreach ($top5Articles as $i => $article): ?>
            <li class="top5-item<?= (!$member) ? ' top5-item--locked' : '' ?>">
                <?php if ($member): ?>
                <a href="/case/<?= h($article['slug']) ?>" class="top5-item-inner">
                <?php else: ?>
                <div class="top5-item-inner">
                <?php endif; ?>
                    <span class="top5-rank"><?= $i + 1 ?></span>
                    <div class="top5-content">
                        <?php if ($article['thumbnail_url']): ?>
                        <img src="<?= h($article['thumbnail_url']) ?>" alt="" class="top5-thumbnail">
                        <?php else: ?>
                        <div class="top5-thumbnail top5-thumbnail--placeholder"></div>
                        <?php endif; ?>
                        <div class="top5-body">
                            <?php if ($article['category_name']): ?>
                            <span class="case-tag case-tag--category"><?= h($article['category_name']) ?></span>
                            <?php endif; ?>
                            <p class="top5-title"><?= h($article['title']) ?></p>
                        </div>
                    </div>
                    <?php if ($article['requires_login'] && !$member): ?>
                    <span class="lock-icon" aria-label="会員限定">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1C8.676 1 6 3.676 6 7v2H4a1 1 0 00-1 1v12a1 1 0 001 1h16a1 1 0 001-1V10a1 1 0 00-1-1h-2V7c0-3.324-2.676-6-6-6zm0 2c2.276 0 4 1.724 4 4v2H8V7c0-2.276 1.724-4 4-4zm0 9a2 2 0 110 4 2 2 0 010-4z"/></svg>
                    </span>
                    <?php endif; ?>
                <?php if ($member): ?>
                </a>
                <?php else: ?>
                </div>
                <?php endif; ?>
            </li>
            <?php endforeach; ?>
        </ol>
        <?php else: ?>
        <p class="home-empty-message">事例を準備中です。</p>
        <?php endif; ?>
    </div>
</section>

<!-- ===== Section 3: 事例検索 ===== -->
<section class="home-search">
    <div class="section-inner">
        <div class="home-section-header">
            <h2 class="home-section-title">事例を探す</h2>
        </div>

        <div class="search-block">
            <h3 class="search-block-title">業界から探す</h3>
            <ul class="search-tag-list">
                <?php foreach ($industries as $cat): ?>
                <li>
                    <a href="/category/<?= h($cat['slug']) ?>" class="search-tag">
                        <?= h($cat['name']) ?>
                    </a>
                </li>
                <?php endforeach; ?>
            </ul>
        </div>

        <div class="search-block">
            <h3 class="search-block-title">ソリューションから探す</h3>
            <ul class="search-tag-list">
                <?php foreach ($solutions as $cat): ?>
                <li>
                    <a href="/solution/<?= h($cat['slug']) ?>" class="search-tag search-tag--solution">
                        <?= h($cat['name']) ?>
                    </a>
                </li>
                <?php endforeach; ?>
            </ul>
        </div>

        <div class="search-block">
            <h3 class="search-block-title">キーワードから探す</h3>
            <form action="/case" method="get" class="search-form">
                <div class="search-form-inner">
                    <input
                        type="search"
                        name="q"
                        placeholder="例：NFT、決済、サプライチェーン…"
                        class="search-input"
                        aria-label="キーワード検索"
                    >
                    <button type="submit" class="search-submit">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                        <span>検索</span>
                    </button>
                </div>
            </form>
        </div>
    </div>
</section>

<!-- ===== Section 4: おすすめ事例 ===== -->
<section class="home-recommended">
    <div class="section-inner">
        <div class="home-section-header">
            <h2 class="home-section-title">おすすめ事例</h2>
            <span class="home-section-badge">会員登録不要でご覧いただけます</span>
        </div>
        <?php if (!empty($recommendedArticles)): ?>
        <div class="case-card-grid">
            <?php foreach ($recommendedArticles as $article): ?>
            <a href="/case/<?= h($article['slug']) ?>" class="case-card-item">
                <div class="case-card-thumbnail">
                    <?php if ($article['thumbnail_url']): ?>
                    <img src="<?= h($article['thumbnail_url']) ?>" alt="" loading="lazy">
                    <?php else: ?>
                    <div class="case-card-thumbnail-placeholder"></div>
                    <?php endif; ?>
                </div>
                <div class="case-card-body">
                    <?php if ($article['category_name']): ?>
                    <span class="case-tag case-tag--category"><?= h($article['category_name']) ?></span>
                    <?php endif; ?>
                    <p class="case-card-title"><?= h($article['title']) ?></p>
                </div>
            </a>
            <?php endforeach; ?>
        </div>
        <?php else: ?>
        <p class="home-empty-message">事例を準備中です。</p>
        <?php endif; ?>
        <div class="home-section-footer">
            <a href="/case" class="home-more-link">事例一覧 →</a>
        </div>
    </div>
</section>

<!-- ===== Section 5: 注目事例 ===== -->
<section class="home-featured">
    <div class="section-inner">
        <div class="home-section-header">
            <h2 class="home-section-title">注目事例</h2>
        </div>
        <?php if (!empty($featuredArticles)): ?>
        <div class="case-card-grid">
            <?php foreach ($featuredArticles as $article): ?>
            <a href="/case/<?= h($article['slug']) ?>" class="case-card-item<?= ($article['requires_login'] && !$member) ? ' case-card-item--locked' : '' ?>">
                <div class="case-card-thumbnail">
                    <?php if ($article['thumbnail_url']): ?>
                    <img src="<?= h($article['thumbnail_url']) ?>" alt="" loading="lazy">
                    <?php else: ?>
                    <div class="case-card-thumbnail-placeholder"></div>
                    <?php endif; ?>
                    <?php if ($article['requires_login'] && !$member): ?>
                    <span class="case-card-lock-badge">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1C8.676 1 6 3.676 6 7v2H4a1 1 0 00-1 1v12a1 1 0 001 1h16a1 1 0 001-1V10a1 1 0 00-1-1h-2V7c0-3.324-2.676-6-6-6zm0 2c2.276 0 4 1.724 4 4v2H8V7c0-2.276 1.724-4 4-4zm0 9a2 2 0 110 4 2 2 0 010-4z"/></svg>
                        会員限定
                    </span>
                    <?php endif; ?>
                </div>
                <div class="case-card-body">
                    <?php if ($article['category_name']): ?>
                    <span class="case-tag case-tag--category"><?= h($article['category_name']) ?></span>
                    <?php endif; ?>
                    <p class="case-card-title"><?= h($article['title']) ?></p>
                </div>
            </a>
            <?php endforeach; ?>
        </div>
        <?php else: ?>
        <p class="home-empty-message">事例を準備中です。</p>
        <?php endif; ?>
        <div class="home-section-footer">
            <a href="/case" class="home-more-link">事例一覧 →</a>
        </div>
    </div>
</section>

<?php require TEMPLATE_ROOT . '/footer.php'; ?>
