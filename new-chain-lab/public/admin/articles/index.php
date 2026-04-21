<?php

require_once __DIR__ . '/../includes/auth.php';
requireAdminLogin();

$search = trim($_GET['q'] ?? '');
$page   = max(1, (int)($_GET['page'] ?? 1));
$limit  = 20;
$offset = ($page - 1) * $limit;

$where  = '';
$params = [];

if ($search !== '') {
    $where    = 'WHERE a.title LIKE ? OR a.slug LIKE ?';
    $params[] = '%' . $search . '%';
    $params[] = '%' . $search . '%';
}

$total = DB::fetchOne(
    "SELECT COUNT(*) as cnt FROM articles a $where",
    $params
)['cnt'] ?? 0;

$articles = DB::fetchAll(
    "SELECT a.id, a.title, a.slug, a.status, a.is_featured, a.is_top5, a.requires_login, a.created_at
     FROM articles a $where ORDER BY a.created_at DESC LIMIT $limit OFFSET $offset",
    $params
);

$totalPages = (int)ceil($total / $limit);

$pageTitle = '記事一覧';
require __DIR__ . '/../includes/header.php';
?>
<div class="d-flex justify-content-between align-items-center mb-3">
    <form class="d-flex gap-2" method="GET">
        <input type="search" name="q" class="form-control form-control-sm" placeholder="タイトル/スラッグで検索"
               value="<?= h($search) ?>" style="width:280px">
        <button class="btn btn-sm btn-outline-secondary" type="submit">検索</button>
        <?php if ($search !== ''): ?>
            <a href="/admin/articles/" class="btn btn-sm btn-outline-danger">クリア</a>
        <?php endif; ?>
    </form>
    <a href="/admin/articles/create.php" class="btn btn-primary btn-sm">
        <i class="bi bi-plus-lg me-1"></i>新規作成
    </a>
</div>

<div class="card">
    <div class="card-body p-0">
        <table class="table table-hover mb-0">
            <thead class="table-light">
                <tr>
                    <th style="width:50px">ID</th>
                    <th>タイトル</th>
                    <th>スラッグ</th>
                    <th>ステータス</th>
                    <th>フラグ</th>
                    <th>作成日</th>
                    <th style="width:120px">操作</th>
                </tr>
            </thead>
            <tbody>
                <?php if (empty($articles)): ?>
                    <tr><td colspan="7" class="text-center text-muted py-3">記事がありません</td></tr>
                <?php else: ?>
                    <?php foreach ($articles as $a): ?>
                        <tr>
                            <td><?= (int)$a['id'] ?></td>
                            <td><?= h($a['title']) ?></td>
                            <td><small class="text-muted"><?= h($a['slug']) ?></small></td>
                            <td>
                                <?php if ($a['status'] === 'published'): ?>
                                    <span class="badge text-bg-success">公開</span>
                                <?php else: ?>
                                    <span class="badge text-bg-secondary">下書き</span>
                                <?php endif; ?>
                            </td>
                            <td>
                                <?php if ($a['is_featured']): ?><span class="badge text-bg-warning me-1">注目</span><?php endif; ?>
                                <?php if ($a['is_top5']): ?><span class="badge text-bg-info me-1">TOP5</span><?php endif; ?>
                                <?php if ($a['requires_login']): ?><span class="badge text-bg-dark">会員限定</span><?php endif; ?>
                            </td>
                            <td><small><?= h(substr($a['created_at'], 0, 10)) ?></small></td>
                            <td>
                                <a href="/admin/articles/edit.php?id=<?= (int)$a['id'] ?>"
                                   class="btn btn-sm btn-outline-secondary">編集</a>
                                <a href="/admin/articles/delete.php?id=<?= (int)$a['id'] ?>"
                                   class="btn btn-sm btn-outline-danger">削除</a>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                <?php endif; ?>
            </tbody>
        </table>
    </div>
    <?php if ($totalPages > 1): ?>
        <div class="card-footer">
            <nav>
                <ul class="pagination pagination-sm mb-0">
                    <?php for ($i = 1; $i <= $totalPages; $i++): ?>
                        <li class="page-item<?= $i === $page ? ' active' : '' ?>">
                            <a class="page-link" href="?q=<?= h(urlencode($search)) ?>&page=<?= $i ?>"><?= $i ?></a>
                        </li>
                    <?php endfor; ?>
                </ul>
            </nav>
        </div>
    <?php endif; ?>
</div>
<p class="text-muted mt-2 small">全 <?= (int)$total ?> 件</p>
<?php require __DIR__ . '/../includes/footer.php'; ?>
