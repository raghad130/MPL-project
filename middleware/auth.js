const mongoose = require('mongoose');
const User = require('../models/User');

// Load the logged-in user
async function loadCurrentUser(req, res, next) {
  try {
    res.locals.currentUser = null;

    if (req.session && mongoose.isValidObjectId(req.session.userId)) {
      res.locals.currentUser = await User.findById(req.session.userId);
    }

    next();
  } catch (err) {
    next(err);
  }
}

// Protect pages that require login
function requireAuth(req, res, next) {
  if (!res.locals.currentUser) {
    if (req.session && req.method === 'GET') {
      req.session.returnTo = req.originalUrl;
    }

    return res.redirect('/login');
  }

  next();
}

// Redirect logged-in users to their account
function redirectIfLoggedIn(req, res, next) {
  if (res.locals.currentUser) {
    return res.redirect('/account');
  }

  next();
}

module.exports = {
  loadCurrentUser,
  requireAuth,
  redirectIfLoggedIn
};