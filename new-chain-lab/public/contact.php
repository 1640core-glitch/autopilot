<?php

require_once __DIR__ . '/../app/functions.php';

sessionStart();

$sent   = false;
$errors = [];
$old    = [];

if (isset($_SESSION['contact_sent'])) {
    $sent = true;
    unset($_SESSION['contact_sent']);
}

if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$validInquiryTypes = [
    '情報収集のため',
    'ブロックチェーンの活用を検討している',
    '新規事業の立ち上げを検討している',
    '導入支援コンサルティングを相談したい',
    '具体的な案件について相談したい',
    'その他',
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrfToken   = $_POST['csrf_token'] ?? '';
    $name        = trim($_POST['name'] ?? '');
    $company     = trim($_POST['company'] ?? '');
    $position    = trim($_POST['position'] ?? '');
    $email       = trim($_POST['email'] ?? '');
    $phone       = trim($_POST['phone'] ?? '');
    $inquiryType = trim($_POST['inquiry_type'] ?? '');
    $message     = trim($_POST['message'] ?? '');
    $agree       = !empty($_POST['agree']);
    $rcToken     = trim($_POST['recaptcha_token'] ?? '');

    $old = compact('name', 'company', 'position', 'email', 'phone', 'inquiryType', 'message');

    if (!hash_equals($_SESSION['csrf_token'] ?? '', $csrfToken)) {
        $errors['csrf'] = '不正なリクエストです。再度送信してください。';
    }

    if (empty($errors)) {
        if ($name === '') {
            $errors['name'] = '氏名を入力してください。';
        } elseif (mb_strlen($name) > 100) {
            $errors['name'] = '氏名は100文字以内で入力してください。';
        }

        if ($company === '') {
            $errors['company'] = '会社名/組織名を入力してください。';
        } elseif (mb_strlen($company) > 200) {
            $errors['company'] = '会社名/組織名は200文字以内で入力してください。';
        }

        if ($position !== '' && mb_strlen($position) > 100) {
            $errors['position'] = '役職は100文字以内で入力してください。';
        }

        if ($email === '') {
            $errors['email'] = 'メールアドレスを入力してください。';
        } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = '有効なメールアドレスを入力してください。';
        }

        if ($phone === '') {
            $errors['phone'] = '電話番号を入力してください。';
        }

        if (!in_array($inquiryType, $validInquiryTypes, true)) {
            $errors['inquiry_type'] = 'お問い合わせの種類を選択してください。';
        }

        if (!$agree) {
            $errors['agree'] = 'プライバシーポリシーへの同意が必要です。';
        }

        if (empty($errors) && RECAPTCHA_SECRET_KEY !== '') {
            if (!verifyRecaptcha($rcToken)) {
                $errors['recaptcha'] = 'reCAPTCHAの検証に失敗しました。再度お試しください。';
            }
        }

        if (empty($errors)) {
            DB::execute(
                'INSERT INTO contacts (name, company, position, email, phone, inquiry_type, message)
                 VALUES (?, ?, ?, ?, ?, ?, ?)',
                [
                    $name,
                    $company,
                    $position !== '' ? $position : null,
                    $email,
                    $phone,
                    $inquiryType,
                    $message,
                ]
            );

            sendContactNotificationEmail([
                'name'         => $name,
                'company'      => $company,
                'position'     => $position,
                'email'        => $email,
                'phone'        => $phone,
                'inquiry_type' => $inquiryType,
                'message'      => $message,
            ]);

            unset($_SESSION['csrf_token']);
            $_SESSION['contact_sent'] = true;
            redirect('/contact');
        }
    }
}

$pageTitle       = SITE_NAME . ' | CONTACT US';
$pageDescription = 'NEW CHAIN LABへのお問い合わせはこちらから。';

require TEMPLATE_ROOT . '/header.php';

if (RECAPTCHA_SITE_KEY !== ''):
?>
<script src="https://www.google.com/recaptcha/api.js?render=<?= h(RECAPTCHA_SITE_KEY) ?>"></script>
<script>
grecaptcha.ready(function () {
    grecaptcha.execute('<?= h(RECAPTCHA_SITE_KEY) ?>', { action: 'contact' }).then(function (token) {
        var el = document.getElementById('recaptcha_token');
        if (el) { el.value = token; }
    });
});
</script>
<?php endif; ?>

<section class="page-hero">
    <div class="page-hero-inner">
        <h1 class="page-hero-title">CONTACT US</h1>
    </div>
</section>

<section class="registration-page">
    <div class="section-inner">

        <?php if ($sent): ?>

        <div class="form-block form-block--narrow">
            <h2 class="form-block-title">お問い合わせありがとうございます</h2>
            <p class="form-block-lead">お問い合わせを受け付けました。内容を確認のうえ、担当者よりご連絡いたします。</p>
        </div>

        <?php else: ?>

        <div class="form-block">

            <?php if (!empty($errors)): ?>
            <div class="form-error-banner" role="alert">
                <p>入力内容に誤りがあります。確認してください。</p>
            </div>
            <?php endif; ?>

            <form method="post" action="/contact" class="registration-form" novalidate>
                <input type="hidden" name="csrf_token" value="<?= h($_SESSION['csrf_token']) ?>">
                <input type="hidden" name="recaptcha_token" id="recaptcha_token">

                <div class="form-group<?= isset($errors['name']) ? ' has-error' : '' ?>">
                    <label class="form-label" for="name">
                        氏名<span class="form-required">必須</span>
                    </label>
                    <input
                        type="text"
                        id="name"
                        name="name"
                        class="form-input"
                        value="<?= h($old['name'] ?? '') ?>"
                        autocomplete="name"
                        placeholder="山田 太郎"
                    >
                    <?php if (isset($errors['name'])): ?>
                    <p class="form-error"><?= h($errors['name']) ?></p>
                    <?php endif; ?>
                </div>

                <div class="form-group<?= isset($errors['company']) ? ' has-error' : '' ?>">
                    <label class="form-label" for="company">
                        会社名/組織名<span class="form-required">必須</span>
                    </label>
                    <input
                        type="text"
                        id="company"
                        name="company"
                        class="form-input"
                        value="<?= h($old['company'] ?? '') ?>"
                        autocomplete="organization"
                        placeholder="株式会社〇〇"
                    >
                    <?php if (isset($errors['company'])): ?>
                    <p class="form-error"><?= h($errors['company']) ?></p>
                    <?php endif; ?>
                </div>

                <div class="form-group<?= isset($errors['position']) ? ' has-error' : '' ?>">
                    <label class="form-label" for="position">
                        役職<span class="form-optional">任意</span>
                    </label>
                    <input
                        type="text"
                        id="position"
                        name="position"
                        class="form-input"
                        value="<?= h($old['position'] ?? '') ?>"
                        autocomplete="organization-title"
                        placeholder="部長"
                    >
                    <?php if (isset($errors['position'])): ?>
                    <p class="form-error"><?= h($errors['position']) ?></p>
                    <?php endif; ?>
                </div>

                <div class="form-group<?= isset($errors['email']) ? ' has-error' : '' ?>">
                    <label class="form-label" for="email">
                        メールアドレス<span class="form-required">必須</span>
                    </label>
                    <input
                        type="email"
                        id="email"
                        name="email"
                        class="form-input"
                        value="<?= h($old['email'] ?? '') ?>"
                        autocomplete="email"
                        placeholder="example@company.com"
                    >
                    <?php if (isset($errors['email'])): ?>
                    <p class="form-error"><?= h($errors['email']) ?></p>
                    <?php endif; ?>
                </div>

                <div class="form-group<?= isset($errors['phone']) ? ' has-error' : '' ?>">
                    <label class="form-label" for="phone">
                        電話番号<span class="form-required">必須</span>
                    </label>
                    <input
                        type="tel"
                        id="phone"
                        name="phone"
                        class="form-input"
                        value="<?= h($old['phone'] ?? '') ?>"
                        autocomplete="tel"
                        placeholder="03-0000-0000"
                    >
                    <?php if (isset($errors['phone'])): ?>
                    <p class="form-error"><?= h($errors['phone']) ?></p>
                    <?php endif; ?>
                </div>

                <div class="form-group<?= isset($errors['inquiry_type']) ? ' has-error' : '' ?>">
                    <fieldset>
                        <legend class="form-label">
                            お問い合わせの種類<span class="form-required">必須</span>
                        </legend>
                        <div class="form-radio-group">
                            <?php foreach ($validInquiryTypes as $type):
                                $checked = (($old['inquiryType'] ?? '') === $type) ? ' checked' : '';
                            ?>
                            <label class="form-radio-label">
                                <input type="radio" name="inquiry_type" value="<?= h($type) ?>"<?= $checked ?>>
                                <span><?= h($type) ?></span>
                            </label>
                            <?php endforeach; ?>
                        </div>
                    </fieldset>
                    <?php if (isset($errors['inquiry_type'])): ?>
                    <p class="form-error"><?= h($errors['inquiry_type']) ?></p>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label class="form-label" for="message">
                        お問い合わせ内容<span class="form-optional">任意</span>
                    </label>
                    <textarea
                        id="message"
                        name="message"
                        class="form-textarea"
                        rows="6"
                        placeholder="ご自由にお書きください"
                    ><?= h($old['message'] ?? '') ?></textarea>
                </div>

                <div class="form-group<?= isset($errors['agree']) ? ' has-error' : '' ?>">
                    <label class="form-checkbox-label">
                        <input type="checkbox" name="agree" value="1">
                        <span>
                            <a href="/privacy-policy" target="_blank" rel="noopener" class="form-link">プライバシーポリシー</a>に同意する
                        </span>
                    </label>
                    <?php if (isset($errors['agree'])): ?>
                    <p class="form-error"><?= h($errors['agree']) ?></p>
                    <?php endif; ?>
                </div>

                <?php if (isset($errors['recaptcha'])): ?>
                <div class="form-group has-error">
                    <p class="form-error"><?= h($errors['recaptcha']) ?></p>
                </div>
                <?php endif; ?>

                <?php if (isset($errors['csrf'])): ?>
                <div class="form-group has-error">
                    <p class="form-error"><?= h($errors['csrf']) ?></p>
                </div>
                <?php endif; ?>

                <div class="form-submit-wrap">
                    <button type="submit" class="form-submit-btn">送信する</button>
                </div>
            </form>
        </div>

        <?php endif; ?>

    </div>
</section>

<?php require TEMPLATE_ROOT . '/footer.php'; ?>
