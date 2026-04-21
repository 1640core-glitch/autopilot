<a href="/case/<?= h($article['slug']) ?>" class="case-card-item<?= ($article['requires_login'] && !$member) ? ' case-card-item--locked' : '' ?>">
    <div class="case-card-thumbnail">
        <?php if ($article['thumbnail_url']): ?>
        <img src="<?= h($article['thumbnail_url']) ?>" alt="" loading="lazy">
        <?php else: ?>
        <div class="case-card-thumbnail-placeholder"></div>
        <?php endif; ?>
        <?php if ($article['requires_login'] && !$member): ?>
        <span class="case-card-lock-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1C8.676 1 6 3.676 6 7v2H4a1 1 0 00-1 1v12a1 1 0 001 1h16a1 1 0 001-1V10a1 1 0 00-1-1h-2V7c0-3.324-2.676-6-6-6zm0 2c2.276 0 4 1.724 4 4v2H8V7c0-2.276 1.724-4 4-4zm0 9a2 2 0 110 4 2 2 0 010-4z"/></svg>
            会員限定
        </span>
        <?php endif; ?>
    </div>
    <div class="case-card-body">
        <?php if (!empty($article['category_name'])): ?>
        <span class="case-tag case-tag--category"><?= h($article['category_name']) ?></span>
        <?php endif; ?>
        <p class="case-card-title"><?= h($article['title']) ?></p>
    </div>
</a>
