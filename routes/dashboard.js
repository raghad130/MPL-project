const express = require('express');
const { requireAuth } = require('../middleware/auth');
const tempBookings = require('../data/tempBookings');

const router = express.Router();

// GET /dashboard - requireAuth redirects to /login when nobody is logged in.
// The view reads the user from res.locals.currentUser, which app.js sets.
router.get('/', requireAuth, (req, res) => {
  const myBookings = tempBookings.filter(
    (booking) => booking.userId === req.session.user.id
  );

  // Dates are YYYY-MM-DD strings, so they can be compared and sorted as text
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = myBookings
    .filter((booking) => booking.preferredDate >= today)
    .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate));

  const flashSuccess = req.session.flashSuccess || null;
  delete req.session.flashSuccess;

  res.render('dashboard', {
    title: 'My Dashboard - Charity Clinics Booking',
    currentPage: 'dashboard',
    bookings: myBookings,
    nextDate: upcoming.length ? upcoming[0].preferredDate : 'None',
    flashSuccess,
    // Used by the shared booking form
    errors: {},
    formData: { from: 'dashboard', contactEmail: req.session.user.email }
  });
});

module.exports = router;
