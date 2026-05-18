-- Task Scheduler Issue Table
CREATE TABLE IF NOT EXISTS issues (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT,
  status TEXT CHECK(status IN ('pending', 'assigned', 'review', 'backlog', 'closed')) DEFAULT 'pending',
  working_dir TEXT,
  parent_id INTEGER,
  autonomous INTEGER DEFAULT 0,
  activity TEXT,
  locked_until INTEGER,
  created_at TEXT DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- NOTE: SQLite does not support ALTER TABLE ... IF NOT EXISTS.
-- Before executing the statement below, check if the column already exists:
--   SELECT COUNT(*) FROM pragma_table_info('issues') WHERE name='activity';
-- Only run ALTER TABLE if the result is 0 (column does not exist yet).
ALTER TABLE issues ADD COLUMN activity TEXT;

-- 既存 DB 向け locked_until マイグレーション SQL (手動実行用):
-- admin 起点で pending に遷移した直後の N 秒間 (デフォルト 60 秒) はワーカー取得不可。
-- UNIX epoch 秒。pending 化時に strftime('%s','now') + 60 をセットする。
--   SELECT COUNT(*) FROM pragma_table_info('issues') WHERE name='locked_until';
-- 0 なら以下を実行:
--   ALTER TABLE issues ADD COLUMN locked_until INTEGER;

CREATE INDEX IF NOT EXISTS idx_status ON issues(status);
CREATE INDEX IF NOT EXISTS idx_parent_id ON issues(parent_id);
CREATE INDEX IF NOT EXISTS idx_updated_at ON issues(updated_at);

CREATE TRIGGER IF NOT EXISTS trg_issues_updated_at
AFTER UPDATE ON issues
FOR EACH ROW
BEGIN
  UPDATE issues SET updated_at = datetime('now', 'localtime') WHERE id = OLD.id;
END;

-- Issue Comments Table
CREATE TABLE IF NOT EXISTS issue_comments (
  id INTEGER PRIMARY KEY,
  issue_id INTEGER NOT NULL,
  body TEXT,
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_issue_id ON issue_comments(issue_id);

-- 偽 reject 防御トリガ: review 状態の issue に差し戻しキーワード入りコメントが
-- INSERT されたら自動で status=pending に遷移させる (#108)
CREATE TRIGGER IF NOT EXISTS trg_auto_reject_on_comment
AFTER INSERT ON issue_comments
FOR EACH ROW
WHEN EXISTS (
  SELECT 1 FROM issues WHERE id = NEW.issue_id AND status = 'review'
) AND (
  NEW.body LIKE '%差し戻し%' OR NEW.body LIKE '%差し戻す%'
  OR NEW.body LIKE '%リジェクト%' OR NEW.body LIKE '%reject%'
  OR NEW.body LIKE '%rejected%'
)
BEGIN
  UPDATE issues SET status = 'pending', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.issue_id;
END;

-- 既存 DB への一回限りのマイグレーション SQL (手動実行用):
-- DROP TRIGGER IF EXISTS trg_auto_reject_on_comment;
-- CREATE TRIGGER trg_auto_reject_on_comment
-- AFTER INSERT ON issue_comments
-- FOR EACH ROW
-- WHEN EXISTS (
--   SELECT 1 FROM issues WHERE id = NEW.issue_id AND status = 'review'
-- ) AND (
--   NEW.body LIKE '%差し戻し%' OR NEW.body LIKE '%差し戻す%'
--   OR NEW.body LIKE '%リジェクト%' OR NEW.body LIKE '%reject%'
--   OR NEW.body LIKE '%rejected%'
-- )
-- BEGIN
--   UPDATE issues SET status = 'pending', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.issue_id;
-- END;

-- Issue Links Table
CREATE TABLE IF NOT EXISTS issue_links (
  id INTEGER PRIMARY KEY,
  prev_id INTEGER NOT NULL,
  next_id INTEGER NOT NULL,
  created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_links_prev_id ON issue_links(prev_id);
CREATE INDEX IF NOT EXISTS idx_links_next_id ON issue_links(next_id);

-- Reflection Applied Tracking Table
CREATE TABLE IF NOT EXISTS issue_reflections_applied (
  id INTEGER PRIMARY KEY,
  issue_id INTEGER NOT NULL,
  reflection_ids TEXT NOT NULL,
  applied_at TEXT DEFAULT (datetime("now", "localtime"))
);
CREATE INDEX IF NOT EXISTS idx_ira_issue_id ON issue_reflections_applied(issue_id);

-- Worker Pool Instances Table
CREATE TABLE IF NOT EXISTS instances (
  id INTEGER PRIMARY KEY,
  external_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  status TEXT CHECK(status IN ('pending', 'running', 'stopped', 'terminated', 'error')) DEFAULT 'pending',
  ip_address TEXT,
  metadata TEXT,
  created_at TEXT DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_instances_provider ON instances(provider);
CREATE INDEX IF NOT EXISTS idx_instances_status ON instances(status);

CREATE TRIGGER IF NOT EXISTS trg_instances_updated_at
AFTER UPDATE ON instances
FOR EACH ROW
BEGIN
  UPDATE instances SET updated_at = datetime('now', 'localtime') WHERE id = OLD.id;
END;
