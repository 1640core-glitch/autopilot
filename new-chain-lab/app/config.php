<?php

define('DB_HOST', 'localhost');
define('DB_PORT', '3306');
define('DB_NAME', 'XSERVER_DB_NAME_HERE');
define('DB_USER', 'XSERVER_DB_USER_HERE');
define('DB_PASS', 'XSERVER_DB_PASS_HERE');
define('DB_CHARSET', 'utf8mb4');

define('SITE_NAME', 'NEW CHAIN LAB');
define('SITE_TAGLINE', 'Web3事業のアイデアサイト');
define('SITE_URL', 'https://new-chain-lab.com');
define('SITE_DESCRIPTION', 'ブロックチェーンの専門家集団であるアーリーワークスがWeb3・ブロックチェーンを活用した新規事業のアイデアを提供するサイトです。');

define('GTM_CONTAINER_ID', '');
define('OGP_DEFAULT_IMAGE', SITE_URL . '/assets/images/og-default.jpg');

define('OPERATOR_NAME', '株式会社CRESTIO');
define('OPERATOR_NAME_EN', 'CRESTIO Inc.');
define('OPERATOR_YEAR', '2025');

define('SESSION_LIFETIME', 2592000);
define('PASSCODE_LIFETIME', 900);

define('RECAPTCHA_SITE_KEY', '');
define('RECAPTCHA_SECRET_KEY', '');

define('MAIL_FROM', 'noreply@new-chain-lab.com');
define('MAIL_FROM_NAME', SITE_NAME);
define('ADMIN_EMAIL', 'admin@new-chain-lab.com');

define('APP_ROOT', dirname(__FILE__));
define('PUBLIC_ROOT', dirname(__FILE__) . '/../public');
define('TEMPLATE_ROOT', dirname(__FILE__) . '/templates');

// Admin credentials (default: admin / password — change before production)
define('ADMIN_USER', 'admin');
define('ADMIN_PASSWORD_HASH', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');
