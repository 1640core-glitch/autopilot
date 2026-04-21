<?php

require_once __DIR__ . '/../app/functions.php';

$member = getLoggedInMember();

$slug    = trim($_GET['slug'] ?? '');
$article = $slug !== '' ? DB::fetchOne(
    'SELECT a.*, c.name AS category_name, c.slug AS category_slug
     FROM articles a
     LEFT JOIN categories c ON a.category_id = c.id
     WHERE a.slug = ? AND a.status = ?',
    [$slug, 'published']
) : false;

if (!$article) {
    http_response_code(404);
    $pageTitle = SITE_NAME . ' | 404 Not Found';
    require TEMPLATE_ROOT . '/header.php';
    ?>
    <section class="page-hero">
        <div class="page-hero-inner">
            <h1 class="page-hero-title">404</h1>
        </div>
    </section>
    <section class="error-message">
        <div class="section-inner">
            <p>ページが見つかりませんでした。</p>
            <a href="/case" class="home-more-link">事例一覧へ戻る</a>
        </div>
    </section>
    <?php
    require TEMPLATE_ROOT . '/footer.php';
    exit;
}

$requiresLogin = (bool)(int)$article['requires_login'];
$canRead       = $member || !$requiresLogin;

$pageTitle       = SITE_NAME . ' | ' . $article['title'];
$pageDescription = mb_substr(strip_tags((string)$article['body']), 0, 160);
$ogType          = 'article';
$ogImage         = ($article['thumbnail_url'] !== '' && $article['thumbnail_url'] !== null)
    ? $article['thumbnail_url']
    : OGP_DEFAULT_IMAGE;

require TEMPLATE_ROOT . '/header.php';
?>

<section class="page-hero">
    <div class="page-hero-inner">
        <h1 class="page-hero-title">CASE STUDY</h1>
    </div>
</section>

<nav class="breadcrumb" aria-label="パンくずリスト">
    <div class="section-inner">
        <ol class="breadcrumb-list">
            <li class="breadcrumb-item"><a href="/case">事例一覧</a></li>
            <?php if ($article['category_name']): ?>
            <li class="breadcrumb-item">
                <a href="/category/<?= h($article['category_slug']) ?>"><?= h($article['category_name']) ?></a>
            </li>
            <?php endif; ?>
            <li class="breadcrumb-item breadcrumb-item--current" aria-current="page"><?= h($article['title']) ?></li>
        </ol>
    </div>
</nav>

<section class="article-detail">
    <div class="section-inner">

        <header class="article-header">
            <?php if ($article['category_name']): ?>
            <a href="/category/<?= h($article['category_slug']) ?>" class="case-tag case-tag--category">
                <?= h($article['category_name']) ?>
            </a>
            <?php endif; ?>
            <h1 class="article-title"><?= h($article['title']) ?></h1>
            <p class="article-meta"><?= h(date('Y年n月j日', strtotime($article['created_at']))) ?></p>
        </header>

        <?php if ($article['thumbnail_url']): ?>
        <div class="article-thumbnail">
            <img src="<?= h($article['thumbnail_url']) ?>" alt="<?= h($article['title']) ?>">
        </div>
        <?php endif; ?>

        <?php if (!$canRead): ?>
        <div class="article-gate-wrap">
            <div class="article-body article-body--blurred" aria-hidden="true">
                <?= $article['body'] ?>
            </div>
            <div class="article-gate">
                <div class="article-gate-inner">
                    <p class="article-gate-message">この記事を確認するには会員登録が必要です</p>
                    <a href="/registration" class="btn-register btn-register--large">会員登録をする（無料）</a>
                </div>
            </div>
        </div>
        <?php else: ?>
        <div class="article-body">
            <?= $article['body'] ?>
        </div>
        <?php endif; ?>

    </div>
</section>

<section class="article-related-cta">
    <div class="section-inner">
        <a href="/case" class="home-more-link">← 事例一覧へ戻る</a>
    </div>
</section>

<?php require TEMPLATE_ROOT . '/footer.php'; ?>
