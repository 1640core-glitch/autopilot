<?php

require_once __DIR__ . '/../includes/auth.php';
requireAdminLogin();

$id = (int)($_GET['id'] ?? 0);
if ($id <= 0) {
    redirect('/admin/articles/');
}

$article = DB::fetchOne('SELECT * FROM articles WHERE id = ?', [$id]);
if (!$article) {
    redirect('/admin/articles/');
}

$industries = getCategories('industry');
$solutions  = getCategories('solution');
$errors     = [];

$selectedCatIds = array_column(
    DB::fetchAll('SELECT category_id FROM article_categories WHERE article_id = ?', [$id]),
    'category_id'
);
$selectedCatIds = array_map('intval', $selectedCatIds);

$data = [
    'title'          => $article['title'],
    'slug'           => $article['slug'],
    'body'           => $article['body'],
    'is_featured'    => (int)$article['is_featured'],
    'is_top5'        => (int)$article['is_top5'],
    'requires_login' => (int)$article['requires_login'],
    'status'         => $article['status'],
    'thumbnail_url'  => $article['thumbnail_url'],
    'category_ids'   => $selectedCatIds,
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data['title']          = trim($_POST['title'] ?? '');
    $data['slug']           = trim($_POST['slug'] ?? '');
    $data['body']           = $_POST['body'] ?? '';
    $data['is_featured']    = isset($_POST['is_featured']) ? 1 : 0;
    $data['is_top5']        = isset($_POST['is_top5']) ? 1 : 0;
    $data['requires_login'] = isset($_POST['requires_login']) ? 1 : 0;
    $data['status']         = in_array($_POST['status'] ?? '', ['published', 'draft']) ? $_POST['status'] : 'draft';
    $data['category_ids']   = array_map('intval', (array)($_POST['category_ids'] ?? []));

    if ($data['title'] === '') {
        $errors[] = 'タイトルは必須です。';
    }
    if ($data['slug'] === '') {
        $errors[] = 'スラッグは必須です。';
    } elseif (!preg_match('/^[a-z0-9\-]+$/', $data['slug'])) {
        $errors[] = 'スラッグは半角英小文字・数字・ハイフンのみ使用できます。';
    } else {
        $existing = DB::fetchOne('SELECT id FROM articles WHERE slug = ? AND id != ?', [$data['slug'], $id]);
        if ($existing) {
            $errors[] = 'このスラッグはすでに使用されています。';
        }
    }

    $newThumbnailUrl = $data['thumbnail_url'];
    if (!empty($_FILES['thumbnail']['name'])) {
        $file    = $_FILES['thumbnail'];
        $allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!in_array($file['type'], $allowed)) {
            $errors[] = 'サムネイル画像はJPEG/PNG/GIF/WebPのみ対応しています。';
        } elseif ($file['size'] > 5 * 1024 * 1024) {
            $errors[] = 'サムネイル画像は5MB以下にしてください。';
        } else {
            $ext        = pathinfo($file['name'], PATHINFO_EXTENSION);
            $filename   = uniqid('thumb_', true) . '.' . strtolower($ext);
            $uploadDir  = PUBLIC_ROOT . '/assets/images/articles/';
            $uploadPath = $uploadDir . $filename;
            if (move_uploaded_file($file['tmp_name'], $uploadPath)) {
                $newThumbnailUrl = '/assets/images/articles/' . $filename;
            } else {
                $errors[] = '画像のアップロードに失敗しました。';
            }
        }
    }

    if (empty($errors)) {
        DB::getInstance()->beginTransaction();
        try {
            DB::execute(
                'UPDATE articles SET title=?, slug=?, body=?, thumbnail_url=?,
                 is_featured=?, is_top5=?, requires_login=?, status=?
                 WHERE id=?',
                [
                    $data['title'],
                    $data['slug'],
                    $data['body'],
                    $newThumbnailUrl,
                    $data['is_featured'],
                    $data['is_top5'],
                    $data['requires_login'],
                    $data['status'],
                    $id,
                ]
            );

            DB::execute('DELETE FROM article_categories WHERE article_id = ?', [$id]);
            foreach ($data['category_ids'] as $catId) {
                DB::execute(
                    'INSERT IGNORE INTO article_categories (article_id, category_id) VALUES (?, ?)',
                    [$id, $catId]
                );
            }

            DB::getInstance()->commit();
            $data['thumbnail_url'] = $newThumbnailUrl;
            redirect('/admin/articles/?updated=1');
        } catch (\Throwable $e) {
            DB::getInstance()->rollBack();
            $errors[] = 'データベースエラーが発生しました: ' . h($e->getMessage());
        }
    }
}

$pageTitle = '記事編集';
require __DIR__ . '/../includes/header.php';
?>
<div class="mb-3">
    <a href="/admin/articles/" class="text-muted text-decoration-none">
        <i class="bi bi-arrow-left me-1"></i>記事一覧に戻る
    </a>
</div>

<?php if (!empty($errors)): ?>
    <div class="alert alert-danger">
        <ul class="mb-0">
            <?php foreach ($errors as $e): ?>
                <li><?= h($e) ?></li>
            <?php endforeach; ?>
        </ul>
    </div>
<?php endif; ?>

<form method="POST" enctype="multipart/form-data">
    <div class="row g-4">
        <div class="col-md-8">
            <div class="card mb-3">
                <div class="card-body">
                    <div class="mb-3">
                        <label for="title" class="form-label fw-semibold">タイトル <span class="text-danger">*</span></label>
                        <input type="text" id="title" name="title" class="form-control"
                               value="<?= h($data['title']) ?>" required>
                    </div>
                    <div class="mb-3">
                        <label for="slug" class="form-label fw-semibold">スラッグ <span class="text-danger">*</span></label>
                        <input type="text" id="slug" name="slug" class="form-control"
                               value="<?= h($data['slug']) ?>">
                        <div class="form-text">半角英小文字・数字・ハイフンのみ</div>
                    </div>
                    <div class="mb-3">
                        <label for="body" class="form-label fw-semibold">本文 (HTML直接入力)</label>
                        <textarea id="body" name="body" class="form-control font-monospace"
                                  rows="16"><?= h($data['body']) ?></textarea>
                    </div>
                </div>
            </div>
        </div>

        <div class="col-md-4">
            <div class="card mb-3">
                <div class="card-header">公開設定</div>
                <div class="card-body">
                    <div class="mb-3">
                        <label for="status" class="form-label fw-semibold">ステータス</label>
                        <select id="status" name="status" class="form-select">
                            <option value="draft"<?= $data['status'] === 'draft' ? ' selected' : '' ?>>下書き</option>
                            <option value="published"<?= $data['status'] === 'published' ? ' selected' : '' ?>>公開</option>
                        </select>
                    </div>
                    <div class="mb-2">
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="requires_login" name="requires_login"
                                   value="1"<?= $data['requires_login'] ? ' checked' : '' ?>>
                            <label class="form-check-label" for="requires_login">会員限定</label>
                        </div>
                    </div>
                    <div class="mb-2">
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="is_featured" name="is_featured"
                                   value="1"<?= $data['is_featured'] ? ' checked' : '' ?>>
                            <label class="form-check-label" for="is_featured">注目事例</label>
                        </div>
                    </div>
                    <div class="mb-2">
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="is_top5" name="is_top5"
                                   value="1"<?= $data['is_top5'] ? ' checked' : '' ?>>
                            <label class="form-check-label" for="is_top5">人気TOP5</label>
                        </div>
                    </div>
                </div>
            </div>

            <div class="card mb-3">
                <div class="card-header">サムネイル画像</div>
                <div class="card-body">
                    <?php if ($data['thumbnail_url']): ?>
                        <img src="<?= h($data['thumbnail_url']) ?>" alt="現在のサムネイル"
                             class="img-thumbnail mb-2" style="max-height:120px">
                        <div class="form-text mb-2">新しい画像を選択すると置き換えられます</div>
                    <?php endif; ?>
                    <input type="file" name="thumbnail" class="form-control" accept="image/*">
                    <div class="form-text">JPEG/PNG/GIF/WebP、5MB以下</div>
                </div>
            </div>

            <div class="card mb-3">
                <div class="card-header">カテゴリ (業界)</div>
                <div class="card-body" style="max-height:200px;overflow-y:auto">
                    <?php foreach ($industries as $cat): ?>
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" name="category_ids[]"
                                   id="cat_<?= (int)$cat['id'] ?>"
                                   value="<?= (int)$cat['id'] ?>"
                                   <?= in_array((int)$cat['id'], $data['category_ids']) ? 'checked' : '' ?>>
                            <label class="form-check-label" for="cat_<?= (int)$cat['id'] ?>">
                                <?= h($cat['name']) ?>
                            </label>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>

            <div class="card mb-3">
                <div class="card-header">ソリューション</div>
                <div class="card-body" style="max-height:200px;overflow-y:auto">
                    <?php foreach ($solutions as $cat): ?>
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" name="category_ids[]"
                                   id="sol_<?= (int)$cat['id'] ?>"
                                   value="<?= (int)$cat['id'] ?>"
                                   <?= in_array((int)$cat['id'], $data['category_ids']) ? 'checked' : '' ?>>
                            <label class="form-check-label" for="sol_<?= (int)$cat['id'] ?>">
                                <?= h($cat['name']) ?>
                            </label>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>
        </div>
    </div>

    <div class="d-flex gap-2">
        <button type="submit" class="btn btn-primary">更新</button>
        <a href="/admin/articles/" class="btn btn-outline-secondary">キャンセル</a>
        <a href="/admin/articles/delete.php?id=<?= (int)$id ?>"
           class="btn btn-outline-danger ms-auto">この記事を削除</a>
    </div>
</form>
<?php require __DIR__ . '/../includes/footer.php'; ?>
