const router = require('express').Router();
const { body, validationResult, matchedData } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const Booking = require('../models/Booking');
const { dashboard, available, today } = require('../controllers/dashboard');

router.use(requireAuth);

const validate = [
  body('clinicName').isString().bail().isIn(available.map(c => c.name))
    .withMessage('Select a clinic accepting visits.'),
  body('preferredDate').isString().bail().matches(/^\d{4}-\d{2}-\d{2}$/)
    .isISO8601({ strict: true }).custom(value => value >= today())
    .withMessage('Choose today or a later day.'),
  body('patientAge').isInt({ min: 0, max: 120 }).withMessage('Enter an age from 0 to 120.').toInt(),
  body('contactEmail').isString().bail().trim().isLength({ max: 254 }).isEmail()
    .withMessage('Enter a valid email address.'),
  body('notes').optional().isString().bail().trim().isLength({ max: 400 })
    .withMessage('Use at most 400 characters.')
];

function form(res, formData, id = '', errors = {}) {
  res.render('bookings/new', {
    title: id ? 'Edit appointment' : 'Request a clinic visit',
    formData, id, errors, available, today: today()
  });
}

function missing(res) {
  return res.status(404).render('404', {
    title: 'Booking unavailable', message: 'This booking is unavailable.'
  });
}

// Scope every database operation to the signed-in account.
function owner(req) {
  return { _id: req.params.id, userId: req.session.userId };
}
router.param('id', (req, res, next, id) => {
  if (!/^[a-f0-9]{24}$/i.test(id)) return missing(res);
  next();
});

router.get('/new', (req, res) => {
  form(res, { clinicName: req.query.clinicName, contactEmail: res.locals.currentUser.email });
});

router.get('/my', async (req, res) => {
  const bookings = await Booking.find({ userId: req.session.userId }).sort({ createdAt: -1 });
  const flashSuccess = req.session.flashSuccess;
  delete req.session.flashSuccess;
  res.render('bookings/my', { title: 'My bookings', bookings, flashSuccess });
});

router.get('/:id/edit', async (req, res) => {
  const booking = await Booking.findOne(owner(req));
  if (!booking) return missing(res);
  form(res, booking, booking.id);
});

router.post(['/new', '/:id/edit'], validate, async (req, res) => {
  const fromDashboard = !req.params.id && req.body.from === 'dashboard';
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = {};
    for (const field of Object.keys(result.mapped())) {
      errors[field] = field === 'preferredDate' ? 'Select a valid date from today onwards.'
        : result.mapped()[field].msg;
    }
    if (fromDashboard) return dashboard(req, res.status(400), errors);
    return form(res.status(400), req.body, req.params.id, errors);
  }
  const data = matchedData(req);
  data.specialty = available.find(c => c.name === data.clinicName).specialty;
  if (req.params.id) {
    const updated = await Booking.findOneAndUpdate(owner(req), { $set: data }, { runValidators: true });
    if (!updated) return missing(res);
    req.session.flashSuccess = 'Appointment request updated.';
  } else {
    await Booking.create({ ...data, userId: req.session.userId });
    req.session.flashSuccess = 'Appointment request submitted.';
  }
  res.redirect(fromDashboard ? '/account' : '/bookings/my');
});

router.post('/:id/delete', async (req, res) => {
  const removed = await Booking.findOneAndDelete(owner(req));
  if (!removed) return missing(res);
  req.session.flashSuccess = 'Appointment request deleted.';
  res.redirect('/bookings/my');
});

module.exports = router;
