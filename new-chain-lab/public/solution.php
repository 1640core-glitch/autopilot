<?php

require_once __DIR__ . '/../app/functions.php';

$member = getLoggedInMember();

$slug     = trim($_GET['slug'] ?? '');
$solution = $slug !== '' ? DB::fetchOne(
    'SELECT * FROM categories WHERE slug = ? AND type = ?',
    [$slug, 'solution']
) : false;

if (!$solution) {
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

$page    = max(1, (int)($_GET['page'] ?? 1));
$perPage = 12;
$offset  = ($page - 1) * $perPage;

$total = (int)(DB::fetchOne(
    'SELECT COUNT(*) AS cnt FROM articles a
     JOIN article_categories ac ON ac.article_id = a.id
     WHERE ac.category_id = ? AND a.status = ?',
    [$solution['id'], 'published']
)['cnt'] ?? 0);

$totalPages = (int)ceil($total / $perPage);

$articles = DB::fetchAll(
    "SELECT a.*, c.name AS category_name, c.slug AS category_slug
     FROM articles a
     LEFT JOIN categories c ON a.category_id = c.id
     JOIN article_categories ac ON ac.article_id = a.id
     WHERE ac.category_id = ? AND a.status = 'published'
     ORDER BY a.created_at DESC LIMIT $perPage OFFSET $offset",
    [$solution['id']]
);

$industries          = getCategories('industry');
$solutions           = getCategories('solution');
$currentSolutionSlug = $slug;

$pageTitle       = SITE_NAME . ' | ソリューション別事例一覧 - ' . $solution['name'];
$pageDescription = $solution['name'] . 'に関するWeb3・ブロックチェーン事例一覧です。';
$breadcrumbs     = [
    ['name' => 'TOP', 'url' => SITE_URL . '/'],
    ['name' => '事例一覧', 'url' => SITE_URL . '/case'],
    ['name' => $solution['name'], 'url' => SITE_URL . '/solution/' . $solution['slug']],
];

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
            <li class="breadcrumb-item"><a href="/case">ソリューション別事例一覧</a></li>
            <li class="breadcrumb-item breadcrumb-item--current" aria-current="page"><?= h($solution['name']) ?></li>
        </ol>
    </div>
</nav>

<?php require TEMPLATE_ROOT . '/search-ui.php'; ?>

<section class="case-list">
    <div class="section-inner">
        <div class="case-list-header">
            <h2 class="case-list-title"><?= h($solution['name']) ?></h2>
            <p class="case-list-count"><?= $total ?>件</p>
        </div>

        <?php if (!empty($articles)): ?>
        <div class="case-card-grid">
            <?php foreach ($articles as $article): ?>
            <?php require TEMPLATE_ROOT . '/article-card.php'; ?>
            <?php endforeach; ?>
        </div>

        <?php if ($totalPages > 1): ?>
        <nav class="pagination" aria-label="ページナビゲーション">
            <ul class="pagination-list">
                <?php if ($page > 1): ?>
                <li class="pagination-item">
                    <?php
                    $prevPage = $page - 1;
                    $prevUrl  = '/solution/' . h($slug) . ($prevPage > 1 ? '?page=' . $prevPage : '');
                    ?>
                    <a href="<?= $prevUrl ?>" class="pagination-link pagination-link--prev" aria-label="前のページ">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                    </a>
                </li>
                <?php endif; ?>

                <?php for ($i = 1; $i <= $totalPages; $i++): ?>
                <li class="pagination-item">
                    <?php $pageUrl = '/solution/' . h($slug) . ($i > 1 ? '?page=' . $i : ''); ?>
                    <a href="<?= $pageUrl ?>" class="pagination-link<?= $i === $page ? ' pagination-link--active' : '' ?>" aria-current="<?= $i === $page ? 'page' : 'false' ?>">
                        <?= $i ?>
                    </a>
                </li>
                <?php endfor; ?>

                <?php if ($page < $totalPages): ?>
                <li class="pagination-item">
                    <a href="/solution/<?= h($slug) ?>?page=<?= $page + 1 ?>" class="pagination-link pagination-link--next" aria-label="次のページ">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </a>
                </li>
                <?php endif; ?>
            </ul>
        </nav>
        <?php endif; ?>

        <?php else: ?>
        <p class="case-empty-message">このソリューションの事例はまだありません。</p>
        <?php endif; ?>
    </div>
</section>

<?php require TEMPLATE_ROOT . '/get-in-touch.php'; ?>
<?php require TEMPLATE_ROOT . '/footer.php'; ?>
