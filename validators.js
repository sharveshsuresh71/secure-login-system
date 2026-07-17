const { body } = require('express-validator');

// Shared password strength rule: 10+ chars, upper, lower, digit.
const passwordRule = body('password')
  .isLength({ min: 10 })
  .withMessage('Password must be at least 10 characters long.')
  .matches(/[a-z]/)
  .withMessage('Password must contain a lowercase letter.')
  .matches(/[A-Z]/)
  .withMessage('Password must contain an uppercase letter.')
  .matches(/[0-9]/)
  .withMessage('Password must contain a number.');

const registerValidators = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 32 })
    .withMessage('Username must be between 3 and 32 characters.')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores.'),

  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),

  passwordRule,

  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.'),
];

const loginValidators = [
  body('identifier')
    .trim()
    .notEmpty()
    .withMessage('Username or email is required.'),

  body('password')
    .notEmpty()
    .withMessage('Password is required.'),
];

const totpTokenValidator = [
  body('token')
    .trim()
    .isLength({ min: 6, max: 6 })
    .withMessage('Enter the 6-digit code from your authenticator app.')
    .isNumeric()
    .withMessage('The code must be numeric.'),
];

module.exports = {
  registerValidators,
  loginValidators,
  totpTokenValidator,
};
