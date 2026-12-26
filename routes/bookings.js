const express = require('express');
const { body, validationResult } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const tempBookings = require('../data/tempBookings');

const router = express.Router();

// --- Validation Rules ---
const bookingValidation = [
  body('clinicName')
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Clinic name must be between 3 and 100 characters.'),
  body('specialty')
    .trim()
    .notEmpty()
    .withMessage('Please select a clinic specialty.'),
  body('preferredDate')
    .notEmpty()
    .withMessage('Preferred date is required.'),
  body('patientAge')
    .isInt({ min: 0, max: 120 })
    .withMessage('Patient age must be a number between 0 and 120.'),
  body('contactEmail')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid contact email.'),
  body('notes')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 400 })
    .withMessage('Notes cannot exceed 400 characters.')
];

// --- Helpers ---
function mapValidationErrors(result) {
  const errors = {};
  result.array().forEach((err) => {
    if (!errors[err.path]) {
      errors[err.path] = err.msg;
    }
  });
  return errors;
}

// Forms on the dashboard send from=dashboard, so return the user there
function returnPage(req) {
  return req.body.from === 'dashboard' ? '/dashboard' : '/bookings/my';
}

// --- Routes ---

// GET /bookings/new — Display request form (with optional clinic prefill)
router.get('/new', requireAuth, (req, res) => {
  const formData = {
    clinicName: req.query.clinicName || '',
    specialty: req.query.specialty || ''
  };

  res.render('bookings/new', {
    title: 'Request Clinic Appointment',
    currentPage: 'submit-booking',
    errors: {},
    formData,
    flashMessage: null
  });
});

// POST /bookings/new — Validate, store temporarily, redirect (PRG)
router.post('/new', requireAuth, bookingValidation, (req, res) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    return res.status(400).render('bookings/new', {
      title: 'Request Clinic Appointment',
      currentPage: 'submit-booking',
      errors: mapValidationErrors(result),
      formData: req.body,
      flashMessage: null
    });
  }

  const newBooking = {
    id: `BK-${Date.now().toString().slice(-4)}`,
    userId: req.session.user.id,
    clinicName: req.body.clinicName,
    specialty: req.body.specialty,
    preferredDate: req.body.preferredDate,
    patientAge: Number(req.body.patientAge),
    contactEmail: req.body.contactEmail,
    notes: req.body.notes || '',
    status: 'Submitted (Temp)',
    createdAt: new Date().toISOString().slice(0, 10)
  };

  tempBookings.push(newBooking);
  req.session.flashSuccess = `Appointment request ${newBooking.id} submitted.`;

  return res.redirect(returnPage(req));
});

// GET /bookings/my — List bookings for the logged-in user
router.get('/my', requireAuth, (req, res) => {
  const userId = req.session.user.id;
  const myBookings = tempBookings.filter((booking) => booking.userId === userId);

  const flashSuccess = req.session.flashSuccess || null;
  delete req.session.flashSuccess;

  res.render('bookings/my', {
    title: 'My Clinic Submissions',
    currentPage: 'my-submissions',
    bookings: myBookings,
    flashSuccess
  });
});

// POST /bookings/:id/delete — Remove a booking owned by the logged-in user
router.post('/:id/delete', requireAuth, (req, res) => {
  const userId = req.session.user.id;
  const bookingIndex = tempBookings.findIndex(
    (booking) => booking.id === req.params.id && booking.userId === userId
  );

  if (bookingIndex === -1) {
    req.session.flashSuccess = 'Booking not found or already removed.';
    return res.redirect(returnPage(req));
  }

  const [removed] = tempBookings.splice(bookingIndex, 1);
  req.session.flashSuccess = `Appointment request ${removed.id} deleted.`;

  return res.redirect(returnPage(req));
});
module.exports = router;