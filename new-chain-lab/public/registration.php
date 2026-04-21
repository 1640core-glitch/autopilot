<?php

require_once __DIR__ . '/../app/functions.php';

if (getLoggedInMember()) {
    redirect('/');
}

sessionStart();

$errors = [];
$old    = [];

if (isset($_GET['reset'])) {
    unset($_SESSION['pending_member_id']);
    redirect('/registration');
}

$step = !empty($_SESSION['pending_member_id']) ? 'verify' : 'register';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';

    if ($action === 'register' && $step === 'register') {
        $name     = trim($_POST['name'] ?? '');
        $company  = trim($_POST['company'] ?? '');
        $position = trim($_POST['position'] ?? '');
        $email    = trim($_POST['email'] ?? '');
        $phone    = trim($_POST['phone'] ?? '');
        $purpose  = trim($_POST['purpose'] ?? '');
        $remarks  = trim($_POST['remarks'] ?? '');
        $agree    = !empty($_POST['agree']);
        $rcToken  = trim($_POST['recaptcha_token'] ?? '');

        $old = compact('name', 'company', 'position', 'email', 'phone', 'purpose', 'remarks');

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

        $validPurposes = [
            '情報収集のため',
            'ブロックチェーンの活用を検討している',
            '新規事業の立ち上げを検討している',
            '導入支援コンサルティングを相談したい',
            '具体的な案件について相談したい',
            'その他',
        ];
        if (!in_array($purpose, $validPurposes, true)) {
            $errors['purpose'] = '登録のきっかけを選択してください。';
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
            $existing = DB::fetchOne('SELECT id, is_verified FROM members WHERE email = ?', [$email]);

            if ($existing && (int)$existing['is_verified'] === 1) {
                $errors['email'] = 'このメールアドレスはすでに登録済みです。';
            } else {
                $passcode  = generatePasscode(6);
                $expiresAt = date('Y-m-d H:i:s', time() + PASSCODE_LIFETIME);

                if ($existing) {
                    DB::execute(
                        'UPDATE members SET name=?, company=?, position=?, phone=?, purpose=?, remarks=?,
                         passcode=?, passcode_expires_at=? WHERE id=?',
                        [
                            $name,
                            $company,
                            $position !== '' ? $position : null,
                            $phone,
                            $purpose,
                            $remarks !== '' ? $remarks : null,
                            $passcode,
                            $expiresAt,
                            $existing['id'],
                        ]
                    );
                    $memberId = (int)$existing['id'];
                } else {
                    DB::execute(
                        'INSERT INTO members (name, company, position, email, phone, purpose, remarks, passcode, passcode_expires_at)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                        [
                            $name,
                            $company,
                            $position !== '' ? $position : null,
                            $email,
                            $phone,
                            $purpose,
                            $remarks !== '' ? $remarks : null,
                            $passcode,
                            $expiresAt,
                        ]
                    );
                    $memberId = (int)DB::lastInsertId();
                }

                sendPasscodeEmail($email, $name, $passcode);

                $_SESSION['pending_member_id'] = $memberId;
                redirect('/registration');
            }
        }

    } elseif ($action === 'verify' && $step === 'verify') {
        $inputPasscode = trim($_POST['passcode'] ?? '');
        $memberId      = (int)$_SESSION['pending_member_id'];

        $member = DB::fetchOne(
            'SELECT * FROM members WHERE id = ? AND passcode = ? AND passcode_expires_at > NOW()',
            [$memberId, $inputPasscode]
        );

        if (!$member) {
            $errors['passcode'] = 'パスコードが正しくないか、有効期限が切れています。';
        } else {
            DB::execute(
                'UPDATE members SET is_verified = 1, passcode = NULL, passcode_expires_at = NULL WHERE id = ?',
                [$memberId]
            );

            $token     = generateToken(64);
            $expiresAt = date('Y-m-d H:i:s', time() + SESSION_LIFETIME);

            DB::execute(
                'INSERT INTO sessions (member_id, token, expires_at) VALUES (?, ?, ?)',
                [$memberId, $token, $expiresAt]
            );

            setcookie('member_token', $token, [
                'expires'  => time() + SESSION_LIFETIME,
                'path'     => '/',
                'secure'   => true,
                'httponly' => true,
                'samesite' => 'Lax',
            ]);

            unset($_SESSION['pending_member_id']);

            redirect('/');
        }
    }
}

$pageTitle       = SITE_NAME . ' | REGISTRATION';
$pageDescription = 'メールアドレス宛に送付されたパスコードを入力すると、全記事を無料で閲覧できます。';

require TEMPLATE_ROOT . '/header.php';

if (RECAPTCHA_SITE_KEY !== ''):
?>
<script src="https://www.google.com/recaptcha/api.js?render=<?= h(RECAPTCHA_SITE_KEY) ?>"></script>
<script>
grecaptcha.ready(function () {
    grecaptcha.execute('<?= h(RECAPTCHA_SITE_KEY) ?>', { action: 'registration' }).then(function (token) {
        var el = document.getElementById('recaptcha_token');
        if (el) { el.value = token; }
    });
});
</script>
<?php endif; ?>

<section class="page-hero">
    <div class="page-hero-inner">
        <h1 class="page-hero-title">REGISTRATION</h1>
    </div>
</section>

<section class="registration-page">
    <div class="section-inner">

        <?php if ($step === 'register'): ?>

        <div class="form-block">
            <p class="form-block-lead">メールアドレス宛に送付されたパスコードを入力すると、全記事を無料で閲覧できます。</p>

            <?php if (!empty($errors)): ?>
            <div class="form-error-banner" role="alert">
                <p>入力内容に誤りがあります。確認してください。</p>
            </div>
            <?php endif; ?>

            <form method="post" action="/registration" class="registration-form" novalidate>
                <input type="hidden" name="action" value="register">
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

                <div class="form-group<?= isset($errors['purpose']) ? ' has-error' : '' ?>">
                    <fieldset>
                        <legend class="form-label">
                            登録のきっかけ<span class="form-required">必須</span>
                        </legend>
                        <div class="form-radio-group">
                            <?php
                            $purposes = [
                                '情報収集のため',
                                'ブロックチェーンの活用を検討している',
                                '新規事業の立ち上げを検討している',
                                '導入支援コンサルティングを相談したい',
                                '具体的な案件について相談したい',
                                'その他',
                            ];
                            foreach ($purposes as $p):
                                $checked = (($old['purpose'] ?? '') === $p) ? ' checked' : '';
                            ?>
                            <label class="form-radio-label">
                                <input type="radio" name="purpose" value="<?= h($p) ?>"<?= $checked ?>>
                                <span><?= h($p) ?></span>
                            </label>
                            <?php endforeach; ?>
                        </div>
                    </fieldset>
                    <?php if (isset($errors['purpose'])): ?>
                    <p class="form-error"><?= h($errors['purpose']) ?></p>
                    <?php endif; ?>
                </div>

                <div class="form-group">
                    <label class="form-label" for="remarks">
                        ご意見ご要望<span class="form-optional">任意</span>
                    </label>
                    <textarea
                        id="remarks"
                        name="remarks"
                        class="form-textarea"
                        rows="4"
                        placeholder="ご自由にお書きください"
                    ><?= h($old['remarks'] ?? '') ?></textarea>
                </div>

                <div class="form-group<?= isset($errors['agree']) ? ' has-error' : '' ?>">
                    <label class="form-checkbox-label">
                        <input type="checkbox" name="agree" value="1"<?= (!empty($old) && $agree) ? ' checked' : '' ?>>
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

                <div class="form-submit-wrap">
                    <button type="submit" class="form-submit-btn">送信する</button>
                </div>
            </form>
        </div>

        <?php else: ?>

        <div class="form-block form-block--narrow">
            <h2 class="form-block-title">パスコードを入力してください</h2>
            <p class="form-block-lead">ご登録のメールアドレス宛にパスコードをお送りしました。<br>6桁のパスコードを入力してください（有効期限: <?= PASSCODE_LIFETIME / 60 ?>分）。</p>

            <?php if (isset($errors['passcode'])): ?>
            <div class="form-error-banner" role="alert">
                <p><?= h($errors['passcode']) ?></p>
            </div>
            <?php endif; ?>

            <form method="post" action="/registration" class="registration-form" novalidate>
                <input type="hidden" name="action" value="verify">

                <div class="form-group<?= isset($errors['passcode']) ? ' has-error' : '' ?>">
                    <label class="form-label" for="passcode">
                        パスコード（6桁）<span class="form-required">必須</span>
                    </label>
                    <input
                        type="text"
                        id="passcode"
                        name="passcode"
                        class="form-input form-input--passcode"
                        inputmode="numeric"
                        pattern="[0-9]{6}"
                        maxlength="6"
                        autocomplete="one-time-code"
                        placeholder="000000"
                    >
                </div>

                <div class="form-submit-wrap">
                    <button type="submit" class="form-submit-btn">認証する</button>
                </div>
            </form>

            <p class="form-resend-note">
                パスコードが届かない場合は<a href="/registration?reset=1" class="form-link">登録フォームに戻る</a>か、迷惑メールフォルダをご確認ください。
            </p>
        </div>

        <?php endif; ?>

    </div>
</section>

<?php require TEMPLATE_ROOT . '/footer.php'; ?>
