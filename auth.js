/**
 * Requires a fully authenticated session (password verified, and if 2FA is
 * enabled for the account, the TOTP step has also been completed).
 */
function requireAuth(req, res, next) {
  if (req.session && req.session.userId && !req.session.pending2FA) {
    return next();
  }
  return res.redirect('/login');
}

/**
 * Requires that a first-factor (password) login has happened and the
 * account is waiting on a TOTP code. Used to guard the /login/2fa route.
 */
function require2FAPending(req, res, next) {
  if (req.session && req.session.pending2FA) {
    return next();
  }
  return res.redirect('/login');
}

/**
 * Bounces already-logged-in users away from /login and /register.
 */
function redirectIfAuthenticated(req, res, next) {
  if (req.session && req.session.userId && !req.session.pending2FA) {
    return res.redirect('/dashboard');
  }
  return next();
}

module.exports = { requireAuth, require2FAPending, redirectIfAuthenticated };
