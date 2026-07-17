require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const SqliteStore = require('better-sqlite3-session-store')(session);
const Database = require('better-sqlite3');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const { redirectIfAuthenticated } = require('./middleware/auth');

// Ensure the main app DB (and schema) is initialized before anything else.
require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET) {
  console.error(
    'FATAL: SESSION_SECRET is not set. Copy .env.example to .env and set a strong secret (openssl rand -hex 32).'
  );
  process.exit(1);
}

// If deployed behind a reverse proxy (Heroku, nginx, etc.) this lets
// express-session correctly detect HTTPS for secure cookies.
if (IS_PRODUCTION) {
  app.set('trust proxy', 1);
}

// --- Security headers -------------------------------------------------------
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'], // data: needed for the TOTP QR code
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  })
);

// --- View engine -------------------------------------------------------------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// --- Body parsing & static assets --------------------------------------------
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Sessions -----------------------------------------------------------------
const sessionDb = new Database(path.join(__dirname, 'db', 'sessions.db'));

app.use(
  session({
    store: new SqliteStore({
      client: sessionDb,
      expired: {
        clear: true,
        intervalMs: 15 * 60 * 1000, // purge expired sessions every 15 min
      },
    }),
    name: 'connect.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: IS_PRODUCTION, // requires HTTPS in production
      maxAge: 1000 * 60 * 60 * 2, // 2 hours
    },
  })
);

// --- Routes ---------------------------------------------------------------
app.get('/', redirectIfAuthenticated, (req, res) => res.redirect('/login'));
app.use('/', authRoutes);
app.use('/', dashboardRoutes);

// --- 404 ---------------------------------------------------------------------
app.use((req, res) => {
  res.status(404).render('404');
});

// --- Error handler -------------------------------------------------------------
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Something went wrong.');
});

app.listen(PORT, () => {
  console.log(`Secure Login App running at http://localhost:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
