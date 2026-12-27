const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();

const User = require('../models/User');
const { requireAuth, redirectIfLoggedIn } = require('../middleware/auth');

const { body, validationResult } = require('express-validator');
const registration = [
  body('fullName').isString().bail().trim().isLength({ min: 2, max: 100 }).withMessage('Enter a name of 2–100 characters.'),
  body('email').isString().bail().trim().isEmail().withMessage('Please enter a valid email.'),
  body('password').isString().bail().isLength({ min: 8 }).withMessage('Use at least 8 characters.')
    .custom(value => Buffer.byteLength(value) <= 72).withMessage('Use at most 72 bytes for the password.'),
  body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match.')
];

//registration page
router.get('/register', redirectIfLoggedIn, (req, res) => {
  res.render('register', {
    title: 'Register - Charity Clinics Booking',
    heading: 'Create Your Account',
    errors: [],
    values: {}
  });
});

//process registration
router.post('/register', redirectIfLoggedIn, registration, async (req, res, next) => {
  try {
    const { fullName, email, password } = req.body;
    const errors = validationResult(req).array({ onlyFirstError: true }).map(e => e.msg);

    // Only check the database if the input itself is valid
    if (errors.length === 0 && (await User.findOne({ email: email.trim().toLowerCase() }))) {
      errors.push('This email is already registered.');
    }

    if (errors.length === 0) {
      try {
        const passwordHash = await bcrypt.hash(password, 10);
        await User.create({ fullName, email, passwordHash });
        return res.redirect('/login?registered=1');
      } catch (err) {
        // 11000 = MongoDB duplicate key (two people registered the same email at once)
        if (err.code === 11000) {
          errors.push('This email is already registered.');
        } else {
          throw err;
        }
      }
    }

    // Send the form back with the errors; the password is never sent back
    res.status(400).render('register', {
      title: 'Register - Charity Clinics Booking',
      heading: 'Create Your Account',
      errors: errors,
      values: { fullName, email }
    });
  } catch (err) {
    next(err);
  }
});

//login page
router.get('/login', redirectIfLoggedIn, (req, res) => {
  res.render('login', {
    title: 'Login - Charity Clinics Booking',
    heading: 'Login to Your Account',
    error: null,
    success: req.query.registered ? 'Account created successfully. Please log in.' : null,
    values: {}
  });
});

//process login
router.post('/login', redirectIfLoggedIn, async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body;

    const user = typeof email === 'string' && email.trim() && typeof password === 'string' && password ? await User.findOne({ email: email.trim().toLowerCase() }) : null;
    const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!passwordOk) {
      // Same message for "no such email" and "wrong password" (do not reveal which one)
      return res.status(401).render('login', {
        title: 'Login - Charity Clinics Booking',
        heading: 'Login to Your Account',
        error: 'Invalid email or password.',
        success: null,
        values: { email }
      });
    }

    // New session id after login (prevents session fixation)
    const returnTo = req.session.returnTo;
    const target = typeof returnTo === 'string' && /^\/bookings\/(new|my)(\?|$)/.test(returnTo)
      ? returnTo : '/account';

    req.session.regenerate(err => {
      if (err) return next(err);
      req.session.userId = user.id;
      req.session.save(err => {
        if (err) return next(err);
        res.redirect(target);
      });
    });
  } catch (err) {
    next(err);
  }
});

const { dashboard } = require('../controllers/dashboard');
router.get('/account', requireAuth, (req, res) => dashboard(req, res));
router.get('/dashboard', requireAuth, (req, res) => res.redirect('/account'));

//logout
router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.redirect('/login');
  });
});

module.exports = router;
