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
    $token = $_COOKIE['member_token'] ?? '';
    if ($token === '') {
        return false;
    }
    $row = DB::fetchOne(
        'SELECT m.* FROM sessions s JOIN members m ON m.id = s.member_id
         WHERE s.token = ? AND s.expires_at > NOW() AND m.is_verified = 1',
        [$token]
    );
    return $row ?: false;
}

function is_logged_in(): bool
{
    return getLoggedInMember() !== false;
}

function get_current_member(): array|false
{
    return getLoggedInMember();
}

function requireLogin(): void
{
    if (!getLoggedInMember()) {
        redirect('/registration');
    }
}

function sendPasscodeEmail(string $email, string $name, string $passcode): bool
{
    $subject = '【' . SITE_NAME . '】パスコードのご案内';
    $body    = $name . ' 様' . "\n\n"
        . SITE_NAME . 'へのご登録ありがとうございます。' . "\n\n"
        . '以下の6桁パスコードを入力して、会員登録を完了してください。' . "\n\n"
        . 'パスコード: ' . $passcode . "\n\n"
        . '※このパスコードは' . (PASSCODE_LIFETIME / 60) . '分間有効です。' . "\n\n"
        . '---' . "\n"
        . SITE_NAME . "\n"
        . SITE_URL;

    $headers = implode("\r\n", [
        'From: ' . MAIL_FROM_NAME . ' <' . MAIL_FROM . '>',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
    ]);

    return mail(
        $email,
        '=?UTF-8?B?' . base64_encode($subject) . '?=',
        base64_encode($body),
        $headers
    );
}

function verifyRecaptcha(string $token): bool
{
    if (RECAPTCHA_SECRET_KEY === '' || $token === '') {
        return false;
    }
    $payload = http_build_query(['secret' => RECAPTCHA_SECRET_KEY, 'response' => $token]);
    $ctx     = stream_context_create([
        'http' => [
            'method'  => 'POST',
            'header'  => 'Content-Type: application/x-www-form-urlencoded',
            'content' => $payload,
            'timeout' => 5,
        ],
    ]);
    $result = @file_get_contents('https://www.google.com/recaptcha/api/siteverify', false, $ctx);
    if ($result === false) {
        return false;
    }
    $json = json_decode($result, true);
    return isset($json['success']) && $json['success'] === true && ($json['score'] ?? 0) >= 0.5;
}

function generateToken(int $length = 64): string
{
    return bin2hex(random_bytes($length / 2));
}

function generatePasscode(int $length = 6): string
{
    return str_pad((string) random_int(0, 10 ** $length - 1), $length, '0', STR_PAD_LEFT);
}

function sendContactNotificationEmail(array $data): bool
{
    $subject = '【' . SITE_NAME . '】お問い合わせがありました';
    $body    = 'お問い合わせを受け付けました。' . "\n\n"
        . '氏名: ' . $data['name'] . "\n"
        . '会社名/組織名: ' . $data['company'] . "\n"
        . '役職: ' . ($data['position'] !== '' ? $data['position'] : '（未入力）') . "\n"
        . 'メールアドレス: ' . $data['email'] . "\n"
        . '電話番号: ' . $data['phone'] . "\n"
        . 'お問い合わせの種類: ' . $data['inquiry_type'] . "\n"
        . 'お問い合わせ内容:' . "\n" . ($data['message'] !== '' ? $data['message'] : '（未入力）') . "\n\n"
        . '---' . "\n"
        . SITE_NAME . "\n"
        . SITE_URL;

    $headers = implode("\r\n", [
        'From: ' . MAIL_FROM_NAME . ' <' . MAIL_FROM . '>',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
    ]);

    return mail(
        ADMIN_EMAIL,
        '=?UTF-8?B?' . base64_encode($subject) . '?=',
        base64_encode($body),
        $headers
    );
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
