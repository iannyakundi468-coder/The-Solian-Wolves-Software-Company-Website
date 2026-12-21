CREATE TABLE IF NOT EXISTS quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT, email TEXT, phone TEXT, company TEXT, type TEXT, budget TEXT, details TEXT, ip TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_quotes_ip ON quotes (ip, created_at);

-- Blog and sign-in (added for the blog writing area)
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, summary TEXT DEFAULT '',
  body_html TEXT DEFAULT '', cover_url TEXT DEFAULT '', author_name TEXT DEFAULT '', author_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP, published_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts (status, published_at);
CREATE TABLE IF NOT EXISTS login_codes (email TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS login_log (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, ip TEXT, created_at INTEGER);
CREATE INDEX IF NOT EXISTS idx_login_log ON login_log (email, created_at);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, content_type TEXT NOT NULL, data TEXT NOT NULL, uploader TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
