<?php

require_once __DIR__ . '/../app/functions.php';

header('Content-Type: application/xml; charset=utf-8');

$staticPages = [
    ['loc' => SITE_URL . '/',               'changefreq' => 'daily',   'priority' => '1.0'],
    ['loc' => SITE_URL . '/about',          'changefreq' => 'monthly', 'priority' => '0.8'],
    ['loc' => SITE_URL . '/case',           'changefreq' => 'daily',   'priority' => '0.9'],
    ['loc' => SITE_URL . '/contact',        'changefreq' => 'monthly', 'priority' => '0.6'],
    ['loc' => SITE_URL . '/privacy-policy', 'changefreq' => 'yearly',  'priority' => '0.3'],
    ['loc' => SITE_URL . '/security-policy','changefreq' => 'yearly',  'priority' => '0.3'],
];

$articles = DB::fetchAll(
    "SELECT slug, updated_at, created_at FROM articles WHERE status = 'published' ORDER BY created_at DESC"
);

$categories = DB::fetchAll(
    "SELECT slug, type FROM categories ORDER BY id"
);

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<?php foreach ($staticPages as $page): ?>
    <url>
        <loc><?= h($page['loc']) ?></loc>
        <changefreq><?= h($page['changefreq']) ?></changefreq>
        <priority><?= h($page['priority']) ?></priority>
    </url>
<?php endforeach; ?>
<?php foreach ($categories as $cat): ?>
    <url>
        <loc><?= h(SITE_URL . '/' . ($cat['type'] === 'solution' ? 'solution' : 'category') . '/' . $cat['slug']) ?></loc>
        <changefreq>weekly</changefreq>
        <priority>0.7</priority>
    </url>
<?php endforeach; ?>
<?php foreach ($articles as $article): ?>
    <url>
        <loc><?= h(SITE_URL . '/case/' . $article['slug']) ?></loc>
        <lastmod><?= h(substr($article['updated_at'] ?? $article['created_at'], 0, 10)) ?></lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.8</priority>
    </url>
<?php endforeach; ?>
</urlset>
