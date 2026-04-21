<?php
$currentCategorySlug = $currentCategorySlug ?? '';
$currentSolutionSlug = $currentSolutionSlug ?? '';
$searchQuery         = $searchQuery ?? '';
?>
<section class="case-search">
    <div class="section-inner">
        <div class="search-block">
            <h3 class="search-block-title">業界から探す</h3>
            <ul class="search-tag-list">
                <?php foreach ($industries as $cat): ?>
                <li>
                    <a href="/category/<?= h($cat['slug']) ?>" class="search-tag<?= $currentCategorySlug === $cat['slug'] ? ' search-tag--active' : '' ?>">
                        <?= h($cat['name']) ?>
                    </a>
                </li>
                <?php endforeach; ?>
            </ul>
        </div>

        <div class="search-block">
            <h3 class="search-block-title">ソリューションから探す</h3>
            <ul class="search-tag-list">
                <?php foreach ($solutions as $cat): ?>
                <li>
                    <a href="/solution/<?= h($cat['slug']) ?>" class="search-tag search-tag--solution<?= $currentSolutionSlug === $cat['slug'] ? ' search-tag--active' : '' ?>">
                        <?= h($cat['name']) ?>
                    </a>
                </li>
                <?php endforeach; ?>
            </ul>
        </div>

        <div class="search-block">
            <h3 class="search-block-title">キーワードから探す</h3>
            <form action="/case" method="get" class="search-form">
                <div class="search-form-inner">
                    <input
                        type="search"
                        name="q"
                        value="<?= h($searchQuery) ?>"
                        placeholder="例：NFT、決済、サプライチェーン…"
                        class="search-input"
                        aria-label="キーワード検索"
                    >
                    <button type="submit" class="search-submit">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                        <span>検索</span>
                    </button>
                </div>
            </form>
        </div>
    </div>
</section>
