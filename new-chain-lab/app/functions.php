<?php

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';

function h(string $str): string
{
    return htmlspecialchars($str, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function redirect(string $url): void
{
    header('Location: ' . $url);
    exit;
}

function currentUrl(): string
{
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    return $scheme . '://' . $_SERVER['HTTP_HOST'] . $_SERVER['REQUEST_URI'];
}

function currentPath(): string
{
    return strtok($_SERVER['REQUEST_URI'], '?');
}

function isActivePath(string $path): bool
{
    return currentPath() === $path;
}

function sessionStart(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
}

function getLoggedInMember(): array|false
{
    sessionStart();
    if (empty($_SESSION['member_token'])) {
        return false;
    }
    $token = $_SESSION['member_token'];
    $row = DB::fetchOne(
        'SELECT m.* FROM sessions s JOIN members m ON m.id = s.member_id
         WHERE s.token = ? AND s.expires_at > NOW() AND m.is_verified = 1',
        [$token]
    );
    return $row ?: false;
}

function requireLogin(): void
{
    if (!getLoggedInMember()) {
        redirect('/registration');
    }
}

function generateToken(int $length = 64): string
{
    return bin2hex(random_bytes($length / 2));
}

function generatePasscode(int $length = 6): string
{
    return str_pad((string) random_int(0, 10 ** $length - 1), $length, '0', STR_PAD_LEFT);
}

function getCategories(string $type = ''): array
{
    if ($type !== '') {
        return DB::fetchAll(
            'SELECT * FROM categories WHERE type = ? ORDER BY sort_order',
            [$type]
        );
    }
    return DB::fetchAll('SELECT * FROM categories ORDER BY type, sort_order');
}
