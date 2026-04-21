<?php
require_once __DIR__ . '/../functions.php';
$currentPath = currentPath();
?>
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= h($pageTitle ?? SITE_NAME) ?></title>
    <meta name="description" content="<?= h($pageDescription ?? SITE_DESCRIPTION) ?>">
    <link rel="stylesheet" href="/assets/css/style.css">
</head>
<body>
<header class="site-header">
    <div class="header-inner">
        <a href="/" class="site-logo">
            <span class="logo-name"><?= h(SITE_NAME) ?></span>
            <span class="logo-badge"><?= h(SITE_TAGLINE) ?></span>
        </a>
        <nav class="site-nav">
            <ul class="nav-list">
                <li class="nav-item<?= isActivePath('/about') ? ' is-active' : '' ?>">
                    <a href="/about">Earlyworksについて</a>
                </li>
                <li class="nav-item<?= isActivePath('/case') ? ' is-active' : '' ?>">
                    <a href="/case">事例一覧</a>
                </li>
                <li class="nav-item<?= isActivePath('/contact') ? ' is-active' : '' ?>">
                    <a href="/contact">お問い合わせ</a>
                </li>
            </ul>
            <a href="/registration" class="btn-register">会員登録</a>
        </nav>
    </div>
</header>
<main class="site-main">
