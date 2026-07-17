# Secure Login System

A Node.js/Express web application implementing a secure authentication system:
hashed passwords, input validation, SQL-injection-safe database access, session
management with logout, and optional TOTP-based two-factor authentication (2FA).

## Features

- **Password hashing** — bcrypt with a configurable cost factor (default: 12 rounds). Plaintext passwords are never stored.
- **SQL injection protection** — all database queries use parameterized statements (`better-sqlite3` prepared statements with `?` placeholders). No string concatenation with user input, anywhere.
- **Input validation** — `express-validator` enforces username/email format, password strength (length + mixed case + digit), and matching password confirmation, both client- and server-side.
- **Session management** — server-side sessions stored in SQLite (`express-session` + `better-sqlite3-session-store`), with:
  - `httpOnly`, `sameSite=lax` cookies
  - `secure` cookies enforced automatically in production
  - Session regeneration on login (prevents session fixation)
  - Full session destruction on logout
- **Brute-force protection** — rate limiting on auth endpoints (`express-rate-limit`) plus account lockout after 5 failed login attempts (15-minute lock).
- **Two-Factor Authentication (2FA)** — optional TOTP (Google Authenticator / Authy / 1Password compatible), with QR code enrollment (`speakeasy` + `qrcode`).
- **Security headers** — `helmet` sets sensible defaults (CSP, X-Frame-Options, etc.).
- **Generic error messages** — login failures never reveal whether a username exists.

## Requirements

- Node.js 18+ (tested on Node 22)
- npm

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
cp .env.example .env

# 3. Generate a strong session secret and put it in .env
openssl rand -hex 32
# paste the output as SESSION_SECRET= in .env

# 4. Start the app
npm start
```

The app will be available at `http://localhost:3000`.

The SQLite database files (`db/app.db`, `db/sessions.db`) are created automatically
on first run — no manual database setup required.

## Project Structure

```
secure-login-app/
├── server.js              # App entry point, middleware, security config
├── routes/
│   ├── auth.js             # register / login / logout / 2FA login step
│   └── dashboard.js        # protected dashboard + 2FA setup/disable
├── middleware/
│   └── auth.js             # requireAuth / redirectIfAuthenticated guards
├── db/
│   ├── database.js         # SQLite connection + schema
│   └── userModel.js        # All user queries (parameterized)
├── utils/
│   └── validators.js       # express-validator rules
├── views/                   # EJS templates
├── public/css/style.css     # Styling
└── .env.example
```

## How Each Requirement Is Met

| Requirement | Implementation |
|---|---|
| Hashed passwords | `bcrypt.hash(password, 12)` in `routes/auth.js`; verified with `bcrypt.compare` |
| SQL injection protection | All queries in `db/userModel.js` use `?` placeholders via `better-sqlite3` prepared statements |
| Input validation | `utils/validators.js` — length, character set, email format, password strength |
| Session management | `express-session` with SQLite-backed store, `httpOnly`/`sameSite` cookies, session regeneration on login |
| Logout | `POST /logout` destroys the session and clears the cookie |
| 2FA (optional) | TOTP via `speakeasy`, QR enrollment via `qrcode`, verified with a time-window tolerance of ±30s |

## Security Notes / Production Checklist

- Always run behind HTTPS in production — set `NODE_ENV=production` so cookies get the `secure` flag.
- Rotate `SESSION_SECRET` if it's ever exposed, and never commit `.env`.
- Consider adding email verification and password-reset flows for a full production system (not included here to keep scope focused on the requested features).
- The included rate limiting is in-memory per process; for multi-instance deployments, back it with Redis.
- Review `npm audit` output periodically and keep dependencies patched.

## Testing It Yourself

1. Go to `/register` and create an account (password must be 10+ characters with upper/lowercase and a number).
2. Log in at `/login`.
3. From the dashboard, click **Enable Two-Factor Authentication**, scan the QR code with an authenticator app, and confirm with the 6-digit code.
4. Log out and log back in — you'll now be prompted for your 2FA code after your password.
