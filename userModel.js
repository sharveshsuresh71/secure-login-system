const db = require('./database');

/**
 * Every single query below uses `?` placeholders via better-sqlite3's
 * prepared statements. User-supplied values are NEVER concatenated or
 * interpolated into the SQL string, which is what makes this layer safe
 * from SQL injection regardless of what a caller passes in.
 */

const insertUserStmt = db.prepare(`
  INSERT INTO users (username, email, password_hash)
  VALUES (?, ?, ?)
`);

const findByUsernameStmt = db.prepare(`
  SELECT * FROM users WHERE username = ?
`);

const findByEmailStmt = db.prepare(`
  SELECT * FROM users WHERE email = ?
`);

const findByUsernameOrEmailStmt = db.prepare(`
  SELECT * FROM users WHERE username = ? OR email = ?
`);

const findByIdStmt = db.prepare(`
  SELECT * FROM users WHERE id = ?
`);

const incrementFailedAttemptsStmt = db.prepare(`
  UPDATE users SET failed_login_attempts = failed_login_attempts + 1
  WHERE id = ?
`);

const resetFailedAttemptsStmt = db.prepare(`
  UPDATE users SET failed_login_attempts = 0, locked_until = NULL
  WHERE id = ?
`);

const lockAccountStmt = db.prepare(`
  UPDATE users SET locked_until = ? WHERE id = ?
`);

const setTotpSecretStmt = db.prepare(`
  UPDATE users SET totp_secret = ? WHERE id = ?
`);

const enableTotpStmt = db.prepare(`
  UPDATE users SET totp_enabled = 1 WHERE id = ?
`);

const disableTotpStmt = db.prepare(`
  UPDATE users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?
`);

module.exports = {
  createUser(username, email, passwordHash) {
    const info = insertUserStmt.run(username, email, passwordHash);
    return findByIdStmt.get(info.lastInsertRowid);
  },

  findByUsername(username) {
    return findByUsernameStmt.get(username);
  },

  findByEmail(email) {
    return findByEmailStmt.get(email);
  },

  findByUsernameOrEmail(identifier) {
    return findByUsernameOrEmailStmt.get(identifier, identifier);
  },

  findById(id) {
    return findByIdStmt.get(id);
  },

  recordFailedLogin(id) {
    incrementFailedAttemptsStmt.run(id);
  },

  resetFailedLogins(id) {
    resetFailedAttemptsStmt.run(id);
  },

  lockAccount(id, lockedUntilIso) {
    lockAccountStmt.run(lockedUntilIso, id);
  },

  setTotpSecret(id, secret) {
    setTotpSecretStmt.run(secret, id);
  },

  enableTotp(id) {
    enableTotpStmt.run(id);
  },

  disableTotp(id) {
    disableTotpStmt.run(id);
  },
};
