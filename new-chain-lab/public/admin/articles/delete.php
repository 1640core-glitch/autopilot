<?php

require_once __DIR__ . '/../includes/auth.php';
requireAdminLogin();

$id = (int)($_GET['id'] ?? 0);
if ($id <= 0) {
    redirect('/admin/articles/');
}

$article = DB::fetchOne('SELECT id, title FROM articles WHERE id = ?', [$id]);
if (!$article) {
    redirect('/admin/articles/');
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['confirm_delete'])) {
    DB::execute('DELETE FROM articles WHERE id = ?', [$id]);
    redirect('/admin/articles/?deleted=1');
}

$pageTitle = '記事削除確認';
require __DIR__ . '/../includes/header.php';
?>
<div class="row justify-content-center">
    <div class="col-md-6">
        <div class="card border-danger">
            <div class="card-header bg-danger text-white">削除の確認</div>
            <div class="card-body">
                <p>以下の記事を削除しますか？この操作は取り消せません。</p>
                <p class="fw-bold"><?= h($article['title']) ?></p>
                <form method="POST">
                    <div class="d-flex gap-2">
                        <button type="submit" name="confirm_delete" value="1"
                                class="btn btn-danger">削除する</button>
                        <a href="/admin/articles/edit.php?id=<?= (int)$id ?>"
                           class="btn btn-outline-secondary">キャンセル</a>
                    </div>
                </form>
            </div>
        </div>
    </div>
</div>
<?php require __DIR__ . '/../includes/footer.php'; ?>
