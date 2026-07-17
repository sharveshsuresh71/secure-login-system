const express = require('express');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');

const userModel = require('../db/userModel');
const { requireAuth } = require('../middleware/auth');
const { totpTokenValidator } = require('../utils/validators');
const { validationResult } = require('express-validator');

const router = express.Router();
const APP_NAME = process.env.APP_NAME || 'SecureLoginApp';

// ---------------------------------------------------------------------------
// GET /dashboard
// ---------------------------------------------------------------------------
router.get('/dashboard', requireAuth, (req, res) => {
  const user = userModel.findById(req.session.userId);
  if (!user) {
    return req.session.destroy(() => res.redirect('/login'));
  }
  res.render('dashboard', { user });
});

// ---------------------------------------------------------------------------
// GET /dashboard/2fa/setup  — generate secret + QR code, but don't enable
// 2FA until the user proves they can generate a valid code.
// ---------------------------------------------------------------------------
router.get('/dashboard/2fa/setup', requireAuth, async (req, res) => {
  const user = userModel.findById(req.session.userId);

  if (user.totp_enabled) {
    return res.redirect('/dashboard');
  }

  const secret = speakeasy.generateSecret({
    name: `${APP_NAME} (${user.username})`,
  });

  // Stash temporarily; only persisted as "enabled" after verification.
  userModel.setTotpSecret(user.id, secret.base32);

  try {
    const qrDataUrl = await qrcode.toDataURL(secret.otpauth_url);
    res.render('2fa-setup', {
      qrDataUrl,
      manualKey: secret.base32,
      errors: [],
    });
  } catch (err) {
    console.error('QR generation error:', err);
    res.status(500).render('dashboard', {
      user,
      error: 'Could not generate QR code. Please try again.',
    });
  }
});

// ---------------------------------------------------------------------------
// POST /dashboard/2fa/setup  — confirm the 6-digit code to activate 2FA
// ---------------------------------------------------------------------------
router.post(
  '/dashboard/2fa/setup',
  requireAuth,
  totpTokenValidator,
  async (req, res) => {
    const user = userModel.findById(req.session.userId);
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      const qrDataUrl = await qrcode.toDataURL(
        speakeasy.otpauthURL({
          secret: user.totp_secret,
          label: `${APP_NAME} (${user.username})`,
          encoding: 'base32',
        })
      );
      return res.status(400).render('2fa-setup', {
        qrDataUrl,
        manualKey: user.totp_secret,
        errors: errors.array(),
      });
    }

    const verified = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token: req.body.token,
      window: 1,
    });

    if (!verified) {
      const qrDataUrl = await qrcode.toDataURL(
        speakeasy.otpauthURL({
          secret: user.totp_secret,
          label: `${APP_NAME} (${user.username})`,
          encoding: 'base32',
        })
      );
      return res.status(400).render('2fa-setup', {
        qrDataUrl,
        manualKey: user.totp_secret,
        errors: [{ msg: 'That code did not match. Please try again.' }],
      });
    }

    userModel.enableTotp(user.id);
    res.redirect('/dashboard');
  }
);

// ---------------------------------------------------------------------------
// POST /dashboard/2fa/disable
// ---------------------------------------------------------------------------
router.post('/dashboard/2fa/disable', requireAuth, (req, res) => {
  userModel.disableTotp(req.session.userId);
  res.redirect('/dashboard');
});

module.exports = router;
