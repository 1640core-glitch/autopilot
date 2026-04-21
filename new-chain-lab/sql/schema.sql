-- NEW CHAIN LAB Database Schema
-- MySQL

CREATE TABLE IF NOT EXISTS categories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    type ENUM('industry', 'solution') NOT NULL,
    sort_order INT UNSIGNED NOT NULL DEFAULT 0,
    INDEX idx_type (type),
    INDEX idx_sort_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS articles (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    body MEDIUMTEXT NOT NULL,
    thumbnail_url VARCHAR(500) DEFAULT NULL,
    category_id INT UNSIGNED DEFAULT NULL,
    is_featured TINYINT(1) NOT NULL DEFAULT 0,
    is_top5 TINYINT(1) NOT NULL DEFAULT 0,
    requires_login TINYINT(1) NOT NULL DEFAULT 0,
    status ENUM('published', 'draft') NOT NULL DEFAULT 'draft',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_slug (slug),
    INDEX idx_category_id (category_id),
    INDEX idx_is_featured (is_featured),
    INDEX idx_is_top5 (is_top5),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS article_categories (
    article_id INT UNSIGNED NOT NULL,
    category_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (article_id, category_id),
    FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS members (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    company VARCHAR(200) DEFAULT NULL,
    position VARCHAR(100) DEFAULT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(50) DEFAULT NULL,
    purpose TEXT DEFAULT NULL,
    remarks TEXT DEFAULT NULL,
    passcode VARCHAR(8) DEFAULT NULL,
    passcode_expires_at DATETIME DEFAULT NULL,
    is_verified TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_is_verified (is_verified)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contacts (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    company VARCHAR(200) DEFAULT NULL,
    position VARCHAR(100) DEFAULT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) DEFAULT NULL,
    inquiry_type VARCHAR(100) DEFAULT NULL,
    message TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    member_id INT UNSIGNED NOT NULL,
    token VARCHAR(64) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    INDEX idx_token (token),
    INDEX idx_member_id (member_id),
    INDEX idx_expires_at (expires_at),
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Initial data: categories (industry)
INSERT INTO categories (name, slug, type, sort_order) VALUES
('ファイナンス', 'finance', 'industry', 1),
('決済', 'payment', 'industry', 2),
('チケット・クーポン', 'ticket', 'industry', 3),
('広告', 'ad', 'industry', 4),
('小売・飲食', 'retail', 'industry', 5),
('エンタメ', 'entertainment', 'industry', 6),
('観光・旅行', 'travel', 'industry', 7),
('不動産', 'realestate', 'industry', 8),
('ロジスティクス', 'logistics', 'industry', 9),
('インフラ', 'infrastructure', 'industry', 10),
('教育・健康・環境', 'wellbeing', 'industry', 11);

-- Initial data: categories (solution)
INSERT INTO categories (name, slug, type, sort_order) VALUES
('toB', 'tob', 'solution', 1),
('toC', 'toc', 'solution', 2),
('コスト削減', 'costcut', 'solution', 3),
('オペレーション効率化', 'opboost', 'solution', 4),
('エンゲージメント向上', 'engageup', 'solution', 5),
('新規顧客獲得', 'newcatch', 'solution', 6),
('顧客単価アップ', 'upsellmax', 'solution', 7);
