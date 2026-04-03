<?php
header('Content-Type: application/json; charset=utf-8');

// === 設定 ===
$DB_PATH = __DIR__ . '/tasks.db';

// === 認証は .htaccess (Basic認証) で行う ===

// === GET /api/reflections ===
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $reflections_path = __DIR__ . '/../worker/reflections.json';
    $empty = json_encode(['entries' => []]);
    if (file_exists($reflections_path)) {
        $contents = file_get_contents($reflections_path);
        $decoded = json_decode($contents, true);
        if (!is_array($decoded) || !array_key_exists('entries', $decoded)) {
            echo $empty;
        } else {
            echo $contents;
        }
    } else {
        echo $empty;
    }
    exit;
}

// === リクエスト処理 ===
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$sql = $_POST['sql'] ?? '';
if (empty($sql)) {
    http_response_code(400);
    echo json_encode(['error' => 'SQL is required']);
    exit;
}

// === DB接続 ===
try {
    $pdo = new PDO(
        "sqlite:{$DB_PATH}",
        null,
        null,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}

// === SQL実行 ===
try {
    $stmt = $pdo->query($sql);

    // SELECT の場合は結果を返す
    if (stripos(trim($sql), 'SELECT') === 0) {
        $rows = $stmt->fetchAll();
        echo json_encode(['success' => true, 'data' => $rows]);
    } else {
        // INSERT/UPDATE/DELETE の場合
        $affected = $stmt->rowCount();
        $lastId = $pdo->lastInsertId();
        echo json_encode(['success' => true, 'affected' => $affected, 'lastId' => $lastId]);
    }
} catch (PDOException $e) {
    http_response_code(400);
    echo json_encode(['error' => 'SQL error: ' . $e->getMessage()]);
}
