<?php

require_once __DIR__ . '/../includes/auth.php';
requireAdminLogin();

$errors  = [];
$success = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';

    if ($action === 'add') {
        $name = trim($_POST['name'] ?? '');
        $slug = trim($_POST['slug'] ?? '');
        $type = in_array($_POST['type'] ?? '', ['industry', 'solution']) ? $_POST['type'] : '';

        if ($name === '') {
            $errors[] = 'カテゴリ名は必須です。';
        }
        if ($slug === '' || !preg_match('/^[a-z0-9\-]+$/', $slug)) {
            $errors[] = 'スラッグは半角英小文字・数字・ハイフンで入力してください。';
        }
        if ($type === '') {
            $errors[] = 'タイプを選択してください。';
        }
        if (empty($errors)) {
            $existing = DB::fetchOne('SELECT id FROM categories WHERE slug = ?', [$slug]);
            if ($existing) {
                $errors[] = 'このスラッグはすでに使用されています。';
            } else {
                $maxOrder = DB::fetchOne(
                    'SELECT COALESCE(MAX(sort_order), 0) as m FROM categories WHERE type = ?',
                    [$type]
                )['m'] ?? 0;
                DB::execute(
                    'INSERT INTO categories (name, slug, type, sort_order) VALUES (?, ?, ?, ?)',
                    [$name, $slug, $type, (int)$maxOrder + 1]
                );
                $success = 'カテゴリを追加しました。';
            }
        }
    } elseif ($action === 'delete') {
        $delId = (int)($_POST['id'] ?? 0);
        if ($delId > 0) {
            DB::execute('DELETE FROM categories WHERE id = ?', [$delId]);
            $success = 'カテゴリを削除しました。';
        }
    } elseif ($action === 'reorder') {
        $orders = $_POST['order'] ?? [];
        foreach ($orders as $catId => $order) {
            DB::execute(
                'UPDATE categories SET sort_order = ? WHERE id = ?',
                [(int)$order, (int)$catId]
            );
        }
        $success = '並び順を更新しました。';
    }
}

$industries = getCategories('industry');
$solutions  = getCategories('solution');

$pageTitle = 'カテゴリ管理';
require __DIR__ . '/../includes/header.php';
?>
<?php if ($success !== ''): ?>
    <div class="alert alert-success"><?= h($success) ?></div>
<?php endif; ?>
<?php if (!empty($errors)): ?>
    <div class="alert alert-danger">
        <ul class="mb-0"><?php foreach ($errors as $e): ?><li><?= h($e) ?></li><?php endforeach; ?></ul>
    </div>
<?php endif; ?>

<div class="row g-4 mb-4">
    <?php foreach ([['業界カテゴリ', $industries], ['ソリューションカテゴリ', $solutions]] as [$label, $cats]): ?>
    <div class="col-md-6">
        <div class="card">
            <div class="card-header"><?= h($label) ?></div>
            <div class="card-body p-0">
                <form method="POST">
                    <input type="hidden" name="action" value="reorder">
                    <table class="table table-sm mb-0">
                        <thead class="table-light">
                            <tr>
                                <th>名前 / スラッグ</th>
                                <th style="width:80px">並び順</th>
                                <th style="width:70px"></th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($cats as $cat): ?>
                                <tr>
                                    <td>
                                        <?= h($cat['name']) ?><br>
                                        <small class="text-muted"><?= h($cat['slug']) ?></small>
                                    </td>
                                    <td>
                                        <input type="number" name="order[<?= (int)$cat['id'] ?>]"
                                               class="form-control form-control-sm"
                                               value="<?= (int)$cat['sort_order'] ?>">
                                    </td>
                                    <td>
                                        <button type="submit" form="del-<?= (int)$cat['id'] ?>"
                                                class="btn btn-sm btn-outline-danger">削除</button>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                    <div class="p-2">
                        <button type="submit" class="btn btn-sm btn-outline-primary">並び順を保存</button>
                    </div>
                </form>

                <?php foreach ($cats as $cat): ?>
                    <form id="del-<?= (int)$cat['id'] ?>" method="POST"
                          onsubmit="return confirm('「<?= h(addslashes($cat['name'])) ?>」を削除しますか？')">
                        <input type="hidden" name="action" value="delete">
                        <input type="hidden" name="id" value="<?= (int)$cat['id'] ?>">
                    </form>
                <?php endforeach; ?>
            </div>
        </div>
    </div>
    <?php endforeach; ?>
</div>

<div class="card">
    <div class="card-header">カテゴリを追加</div>
    <div class="card-body">
        <form method="POST" class="row g-3">
            <input type="hidden" name="action" value="add">
            <div class="col-md-4">
                <label class="form-label">カテゴリ名 <span class="text-danger">*</span></label>
                <input type="text" name="name" class="form-control" required>
            </div>
            <div class="col-md-3">
                <label class="form-label">スラッグ <span class="text-danger">*</span></label>
                <input type="text" name="slug" class="form-control" placeholder="例: fintech">
            </div>
            <div class="col-md-3">
                <label class="form-label">タイプ <span class="text-danger">*</span></label>
                <select name="type" class="form-select">
                    <option value="industry">業界</option>
                    <option value="solution">ソリューション</option>
                </select>
            </div>
            <div class="col-md-2 d-flex align-items-end">
                <button type="submit" class="btn btn-primary w-100">追加</button>
            </div>
        </form>
    </div>
</div>
<?php require __DIR__ . '/../includes/footer.php'; ?>
