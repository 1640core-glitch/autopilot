<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= h($pageTitle ?? 'Admin') ?> | NEW CHAIN LAB 管理画面</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css" rel="stylesheet">
    <style>
        body { background-color: #f8f9fa; }
        .sidebar { min-height: 100vh; background-color: #212529; }
        .sidebar .nav-link { color: #adb5bd; }
        .sidebar .nav-link:hover, .sidebar .nav-link.active { color: #fff; background-color: #343a40; }
        .sidebar .nav-section { color: #6c757d; font-size: .75rem; text-transform: uppercase; padding: .5rem 1rem; margin-top: .5rem; }
        .sidebar-brand { font-weight: bold; font-size: 1rem; color: #fff; padding: 1rem; border-bottom: 1px solid #343a40; }
        .main-content { min-height: 100vh; }
        .top-bar { background: #fff; border-bottom: 1px solid #dee2e6; padding: .75rem 1.5rem; }
    </style>
</head>
<body>
<div class="container-fluid p-0">
    <div class="row g-0">
        <nav class="col-md-2 col-lg-2 sidebar d-flex flex-column">
            <div class="sidebar-brand">NCL 管理画面</div>
            <ul class="nav flex-column mt-2 flex-grow-1">
                <li class="nav-item">
                    <a class="nav-link<?= str_contains($_SERVER['REQUEST_URI'] ?? '', '/admin/index') || ($_SERVER['REQUEST_URI'] ?? '') === '/admin/' ? ' active' : '' ?>" href="/admin/">
                        <i class="bi bi-speedometer2 me-2"></i>ダッシュボード
                    </a>
                </li>
                <div class="nav-section">コンテンツ</div>
                <li class="nav-item">
                    <a class="nav-link<?= str_contains($_SERVER['REQUEST_URI'] ?? '', '/admin/articles') ? ' active' : '' ?>" href="/admin/articles/">
                        <i class="bi bi-file-earmark-text me-2"></i>記事管理
                    </a>
                </li>
                <li class="nav-item">
                    <a class="nav-link<?= str_contains($_SERVER['REQUEST_URI'] ?? '', '/admin/categories') ? ' active' : '' ?>" href="/admin/categories/">
                        <i class="bi bi-tags me-2"></i>カテゴリ管理
                    </a>
                </li>
                <div class="nav-section">ユーザー</div>
                <li class="nav-item">
                    <a class="nav-link<?= str_contains($_SERVER['REQUEST_URI'] ?? '', '/admin/members') ? ' active' : '' ?>" href="/admin/members/">
                        <i class="bi bi-people me-2"></i>会員一覧
                    </a>
                </li>
                <li class="nav-item">
                    <a class="nav-link<?= str_contains($_SERVER['REQUEST_URI'] ?? '', '/admin/contacts') ? ' active' : '' ?>" href="/admin/contacts/">
                        <i class="bi bi-envelope me-2"></i>問い合わせ
                    </a>
                </li>
                <li class="nav-item mt-auto">
                    <a class="nav-link text-danger" href="/admin/logout.php">
                        <i class="bi bi-box-arrow-right me-2"></i>ログアウト
                    </a>
                </li>
            </ul>
        </nav>
        <div class="col-md-10 col-lg-10 main-content">
            <div class="top-bar d-flex align-items-center justify-content-between">
                <h5 class="mb-0"><?= h($pageTitle ?? '') ?></h5>
                <small class="text-muted">ログイン中: <?= h(ADMIN_USER) ?></small>
            </div>
            <div class="p-4">
