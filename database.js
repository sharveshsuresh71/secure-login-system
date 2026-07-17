const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

// Ensure the db directory exists
const dbDir = path.join(__dirname);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'app.db');
const db = new Database(dbPath);

// Sensible pragmas for a small single-file app
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// --- Schema ---------------------------------------------------------------
// All access to this schema happens exclusively through parameterized
// prepared statements in db/userModel.js. Nowhere in this codebase is user
// input concatenated into a SQL string.

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    username              TEXT NOT NULL UNIQUE,
    email                 TEXT NOT NULL UNIQUE,
    password_hash         TEXT NOT NULL,
    created_at            TEXT NOT NULL DEFAULT (datetime('now')),

    -- Brute-force protection
    failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until           TEXT,

    -- Two-Factor Authentication (TOTP)
    totp_secret           TEXT,
    totp_enabled          INTEGER NOT NULL DEFAULT 0
  );
`);

module.exports = db;
