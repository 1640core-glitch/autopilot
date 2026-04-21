<?php
require_once __DIR__ . '/../functions.php';
$currentPath  = currentPath();
$canonicalUrl = SITE_URL . $currentPath;
$ogTitle      = $pageTitle ?? SITE_NAME;
$ogDesc       = $pageDescription ?? SITE_DESCRIPTION;
$ogImage      = $ogImage ?? OGP_DEFAULT_IMAGE;
$ogType       = $ogType ?? 'website';
?>
<!DOCTYPE html>
<html lang="ja">
<head>
    <?php if (GTM_CONTAINER_ID !== ''): ?>
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','<?= h(GTM_CONTAINER_ID) ?>');</script>
    <?php endif; ?>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= h($pageTitle ?? SITE_NAME) ?></title>
    <meta name="description" content="<?= h($pageDescription ?? SITE_DESCRIPTION) ?>">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="<?= h($canonicalUrl) ?>">
    <meta property="og:title" content="<?= h($ogTitle) ?>">
    <meta property="og:description" content="<?= h($ogDesc) ?>">
    <meta property="og:image" content="<?= h($ogImage) ?>">
    <meta property="og:url" content="<?= h($canonicalUrl) ?>">
    <meta property="og:type" content="<?= h($ogType) ?>">
    <meta property="og:site_name" content="<?= h(SITE_NAME) ?>">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="<?= h($ogTitle) ?>">
    <meta name="twitter:description" content="<?= h($ogDesc) ?>">
    <meta name="twitter:image" content="<?= h($ogImage) ?>">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="/assets/css/style.css">
    <?php if (!empty($isHomePage)): ?>
    <script type="application/ld+json">
    <?= json_encode([
        '@context'    => 'https://schema.org',
        '@type'       => 'Organization',
        'name'        => SITE_NAME,
        'url'         => SITE_URL,
        'description' => SITE_DESCRIPTION,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>
    </script>
    <?php endif; ?>
    <?php if (!empty($breadcrumbs)): ?>
    <script type="application/ld+json">
    <?= json_encode([
        '@context'        => 'https://schema.org',
        '@type'           => 'BreadcrumbList',
        'itemListElement' => array_map(function ($item, $pos) {
            return [
                '@type'    => 'ListItem',
                'position' => $pos + 1,
                'name'     => $item['name'],
                'item'     => $item['url'],
            ];
        }, $breadcrumbs, array_keys($breadcrumbs)),
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>
    </script>
    <?php endif; ?>
</head>
<body>
<?php if (GTM_CONTAINER_ID !== ''): ?>
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=<?= h(GTM_CONTAINER_ID) ?>"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<?php endif; ?>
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
        <button class="nav-toggle" aria-label="メニュー">
            <span></span>
            <span></span>
            <span></span>
        </button>
    </div>
</header>
<main class="site-main">
