<?php

require_once __DIR__ . '/../app/functions.php';

$member = getLoggedInMember();

$q       = trim($_GET['q'] ?? '');
$page    = max(1, (int)($_GET['page'] ?? 1));
$perPage = 12;
$offset  = ($page - 1) * $perPage;

$where  = "WHERE a.status = 'published'";
$params = [];

if ($q !== '') {
    $where   .= ' AND a.title LIKE ?';
    $params[] = '%' . $q . '%';
}

$total = (int)(DB::fetchOne(
    "SELECT COUNT(*) AS cnt FROM articles a $where",
    $params
)['cnt'] ?? 0);

$totalPages = (int)ceil($total / $perPage);

$articles = DB::fetchAll(
    "SELECT a.*, c.name AS category_name, c.slug AS category_slug
     FROM articles a
     LEFT JOIN categories c ON a.category_id = c.id
     $where ORDER BY a.created_at DESC LIMIT $perPage OFFSET $offset",
    $params
);

$industries = getCategories('industry');
$solutions  = getCategories('solution');

$searchQuery = $q;

$pageTitle       = SITE_NAME . ' | CASE STUDY';
$pageDescription = 'Web3・ブロックチェーンを活用した新規事業の事例一覧です。';

require TEMPLATE_ROOT . '/header.php';
?>

<section class="page-hero">
    <div class="page-hero-inner">
        <h1 class="page-hero-title">CASE STUDY</h1>
    </div>
</section>

<?php require TEMPLATE_ROOT . '/search-ui.php'; ?>

<section class="case-list">
    <div class="section-inner">
        <?php if ($q !== ''): ?>
        <p class="case-list-meta">「<?= h($q) ?>」の検索結果: <?= $total ?>件</p>
        <?php endif; ?>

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
                    $prevParams = $q !== '' ? ['q' => $q, 'page' => $page - 1] : ['page' => $page - 1];
                    if ($page - 1 === 1) unset($prevParams['page']);
                    $prevUrl = '/case' . (!empty($prevParams) ? '?' . http_build_query($prevParams) : '');
                    ?>
                    <a href="<?= h($prevUrl) ?>" class="pagination-link pagination-link--prev" aria-label="前のページ">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
                    </a>
                </li>
                <?php endif; ?>

                <?php for ($i = 1; $i <= $totalPages; $i++): ?>
                <li class="pagination-item">
                    <?php
                    $pageParams = $q !== '' ? ['q' => $q, 'page' => $i] : ['page' => $i];
                    if ($i === 1) unset($pageParams['page']);
                    $pageUrl = '/case' . (!empty($pageParams) ? '?' . http_build_query($pageParams) : '');
                    ?>
                    <a href="<?= h($pageUrl) ?>" class="pagination-link<?= $i === $page ? ' pagination-link--active' : '' ?>" aria-current="<?= $i === $page ? 'page' : 'false' ?>">
                        <?= $i ?>
                    </a>
                </li>
                <?php endfor; ?>

                <?php if ($page < $totalPages): ?>
                <li class="pagination-item">
                    <?php
                    $nextParams = $q !== '' ? ['q' => $q, 'page' => $page + 1] : ['page' => $page + 1];
                    $nextUrl = '/case?' . http_build_query($nextParams);
                    ?>
                    <a href="<?= h($nextUrl) ?>" class="pagination-link pagination-link--next" aria-label="次のページ">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </a>
                </li>
                <?php endif; ?>
            </ul>
        </nav>
        <?php endif; ?>

        <?php else: ?>
        <p class="case-empty-message">
            <?= $q !== '' ? '検索結果が見つかりませんでした。' : '事例を準備中です。' ?>
        </p>
        <?php endif; ?>
    </div>
</section>

<?php require TEMPLATE_ROOT . '/get-in-touch.php'; ?>
<?php require TEMPLATE_ROOT . '/footer.php'; ?>
