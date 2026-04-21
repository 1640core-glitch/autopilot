<?php

require_once __DIR__ . '/../app/functions.php';

$pageTitle = SITE_NAME . ' | Web3事業のアイデアサイト';
$pageDescription = SITE_DESCRIPTION;

require TEMPLATE_ROOT . '/header.php';
?>
<section class="hero">
    <div class="hero-inner">
        <h1 class="hero-title"><?= h(SITE_NAME) ?></h1>
        <p class="hero-subtitle"><?= h(SITE_TAGLINE) ?></p>
        <a href="/registration" class="btn-register btn-register--large">無料会員登録</a>
    </div>
</section>
<?php require TEMPLATE_ROOT . '/footer.php'; ?>
