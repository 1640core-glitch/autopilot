<?php

require_once __DIR__ . '/../includes/auth.php';
requireAdminLogin();

$page   = max(1, (int)($_GET['page'] ?? 1));
$limit  = 25;
$offset = ($page - 1) * $limit;

$total    = DB::fetchOne('SELECT COUNT(*) as cnt FROM contacts')['cnt'] ?? 0;
$contacts = DB::fetchAll(
    'SELECT id, name, company, email, inquiry_type, created_at FROM contacts
     ORDER BY created_at DESC LIMIT ' . $limit . ' OFFSET ' . $offset
);
$totalPages = (int)ceil($total / $limit);

$detail = null;
if (isset($_GET['id'])) {
    $detail = DB::fetchOne('SELECT * FROM contacts WHERE id = ?', [(int)$_GET['id']]);
}

$pageTitle = '問い合わせ一覧';
require __DIR__ . '/../includes/header.php';
?>
<?php if ($detail): ?>
    <div class="card mb-4">
        <div class="card-header d-flex justify-content-between">
            <span>問い合わせ詳細: #<?= (int)$detail['id'] ?></span>
            <a href="/admin/contacts/" class="btn btn-sm btn-outline-secondary">一覧に戻る</a>
        </div>
        <div class="card-body">
            <dl class="row mb-0">
                <dt class="col-sm-3">氏名</dt>
                <dd class="col-sm-9"><?= h($detail['name']) ?></dd>
                <dt class="col-sm-3">会社名</dt>
                <dd class="col-sm-9"><?= h($detail['company'] ?? '') ?></dd>
                <dt class="col-sm-3">役職</dt>
                <dd class="col-sm-9"><?= h($detail['position'] ?? '') ?></dd>
                <dt class="col-sm-3">メールアドレス</dt>
                <dd class="col-sm-9"><?= h($detail['email']) ?></dd>
                <dt class="col-sm-3">電話番号</dt>
                <dd class="col-sm-9"><?= h($detail['phone'] ?? '') ?></dd>
                <dt class="col-sm-3">問い合わせ種別</dt>
                <dd class="col-sm-9"><?= h($detail['inquiry_type'] ?? '') ?></dd>
                <dt class="col-sm-3">メッセージ</dt>
                <dd class="col-sm-9"><?= nl2br(h($detail['message'])) ?></dd>
                <dt class="col-sm-3">受信日時</dt>
                <dd class="col-sm-9"><?= h($detail['created_at']) ?></dd>
            </dl>
        </div>
    </div>
<?php endif; ?>

<div class="card">
    <div class="card-body p-0">
        <table class="table table-hover mb-0">
            <thead class="table-light">
                <tr>
                    <th>ID</th>
                    <th>氏名</th>
                    <th>会社名</th>
                    <th>メールアドレス</th>
                    <th>種別</th>
                    <th>受信日</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>
                <?php if (empty($contacts)): ?>
                    <tr><td colspan="7" class="text-center text-muted py-3">問い合わせがありません</td></tr>
                <?php else: ?>
                    <?php foreach ($contacts as $c): ?>
                        <tr>
                            <td><?= (int)$c['id'] ?></td>
                            <td><?= h($c['name']) ?></td>
                            <td><?= h($c['company'] ?? '') ?></td>
                            <td><?= h($c['email']) ?></td>
                            <td><small><?= h($c['inquiry_type'] ?? '') ?></small></td>
                            <td><small><?= h(substr($c['created_at'], 0, 10)) ?></small></td>
                            <td>
                                <a href="/admin/contacts/?id=<?= (int)$c['id'] ?>"
                                   class="btn btn-sm btn-outline-secondary">詳細</a>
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
                            <a class="page-link" href="?page=<?= $i ?>"><?= $i ?></a>
                        </li>
                    <?php endfor; ?>
                </ul>
            </nav>
        </div>
    <?php endif; ?>
</div>
<p class="text-muted mt-2 small">全 <?= (int)$total ?> 件</p>
<?php require __DIR__ . '/../includes/footer.php'; ?>
