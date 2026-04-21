<?php

require_once __DIR__ . '/includes/auth.php';
requireAdminLogin();

$articleCount = DB::fetchOne('SELECT COUNT(*) as cnt FROM articles')['cnt'] ?? 0;
$memberCount  = DB::fetchOne('SELECT COUNT(*) as cnt FROM members')['cnt'] ?? 0;
$contactCount = DB::fetchOne('SELECT COUNT(*) as cnt FROM contacts')['cnt'] ?? 0;

$recentArticles = DB::fetchAll(
    'SELECT id, title, status, created_at FROM articles ORDER BY created_at DESC LIMIT 5'
);

$pageTitle = 'ダッシュボード';
require __DIR__ . '/includes/header.php';
?>
<div class="row g-4 mb-4">
    <div class="col-md-4">
        <div class="card text-bg-primary">
            <div class="card-body">
                <h6 class="card-title">記事数</h6>
                <p class="card-text fs-3 fw-bold mb-0"><?= (int)$articleCount ?></p>
            </div>
        </div>
    </div>
    <div class="col-md-4">
        <div class="card text-bg-success">
            <div class="card-body">
                <h6 class="card-title">会員数</h6>
                <p class="card-text fs-3 fw-bold mb-0"><?= (int)$memberCount ?></p>
            </div>
        </div>
    </div>
    <div class="col-md-4">
        <div class="card text-bg-warning">
            <div class="card-body">
                <h6 class="card-title">問い合わせ数</h6>
                <p class="card-text fs-3 fw-bold mb-0"><?= (int)$contactCount ?></p>
            </div>
        </div>
    </div>
</div>

<div class="card">
    <div class="card-header d-flex justify-content-between align-items-center">
        <span>最近の記事</span>
        <a href="/admin/articles/create.php" class="btn btn-sm btn-primary">新規作成</a>
    </div>
    <div class="card-body p-0">
        <table class="table table-hover mb-0">
            <thead class="table-light">
                <tr>
                    <th>ID</th>
                    <th>タイトル</th>
                    <th>ステータス</th>
                    <th>作成日</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>
                <?php if (empty($recentArticles)): ?>
                    <tr><td colspan="5" class="text-center text-muted py-3">記事がありません</td></tr>
                <?php else: ?>
                    <?php foreach ($recentArticles as $a): ?>
                        <tr>
                            <td><?= (int)$a['id'] ?></td>
                            <td><?= h($a['title']) ?></td>
                            <td>
                                <?php if ($a['status'] === 'published'): ?>
                                    <span class="badge text-bg-success">公開</span>
                                <?php else: ?>
                                    <span class="badge text-bg-secondary">下書き</span>
                                <?php endif; ?>
                            </td>
                            <td><?= h($a['created_at']) ?></td>
                            <td>
                                <a href="/admin/articles/edit.php?id=<?= (int)$a['id'] ?>" class="btn btn-sm btn-outline-secondary">編集</a>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                <?php endif; ?>
            </tbody>
        </table>
    </div>
</div>
<?php require __DIR__ . '/includes/footer.php'; ?>
