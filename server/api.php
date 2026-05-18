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

// === Evidence マーカー必須エージェント ===
$EVIDENCE_REQUIRED_AGENTS = ['dev', 'dev_frontend'];
$EVIDENCE_MARKER = 'Verification Evidence';
$FORCE_REVIEW_BYPASS = '/* hellas:force_review */';

/**
 * SQL が "UPDATE issues SET status = 'review' WHERE id = N AND status = 'assigned'" パターンか判定
 * 戻り値: マッチ時は N (int)、非マッチ時は null
 */
function _is_review_transition_sql($sql) {
    $pattern = "/^\s*UPDATE\s+issues\s+SET\s+status\s*=\s*'review'\s+WHERE\s+id\s*=\s*(\d+)\s+AND\s+status\s*=\s*'assigned'\s*;?\s*$/i";
    if (preg_match($pattern, $sql, $m)) {
        return (int)$m[1];
    }
    return null;
}

// === Evidence マーカー意味解析インターセプタ ===
$bypass_force_review = (strpos($sql, $FORCE_REVIEW_BYPASS) !== false);
$review_issue_id = _is_review_transition_sql(
    $bypass_force_review ? str_replace($FORCE_REVIEW_BYPASS, '', $sql) : $sql
);

if ($review_issue_id !== null && !$bypass_force_review) {
    try {
        $pdo_check = new PDO("sqlite:{$DB_PATH}", null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $st = $pdo_check->prepare("SELECT agent_type FROM issues WHERE id = ?");
        $st->execute([$review_issue_id]);
        $row = $st->fetch();
        if ($row && in_array(strtolower($row['agent_type'] ?? ''), $EVIDENCE_REQUIRED_AGENTS, true)) {
            $cst = $pdo_check->prepare("SELECT body FROM issue_comments WHERE issue_id = ? ORDER BY id DESC LIMIT 5");
            $cst->execute([$review_issue_id]);
            $found = false;
            foreach ($cst->fetchAll() as $c) {
                $body = $c['body'] ?? '';
                $trim = ltrim($body);
                if (strpos($trim, 'PROCESS_REPORT_JSON') === 0 || strpos($trim, 'WORKFLOW_STORY_JSON') === 0) {
                    continue;
                }
                if (preg_match('/Verification Evidence/m', $body)) {
                    $found = true;
                    break;
                }
            }
            if (!$found) {
                http_response_code(400);
                echo json_encode([
                    'error' => 'Verification Evidence marker required for review transition',
                    'issue_id' => $review_issue_id,
                ]);
                exit;
            }
        }
        if (isset($st)) { $st->closeCursor(); $st = null; }
        if (isset($cst)) { $cst->closeCursor(); $cst = null; }
        $pdo_check = null;
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Evidence check failed: ' . $e->getMessage()]);
        exit;
    }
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
