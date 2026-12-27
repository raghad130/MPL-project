const Booking = require('../models/Booking');
const available = require('../data/clinics').filter(c => c.open);
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Amman' });
const today = () => calendar.format(new Date());

async function dashboard(req, res, errors = {}) {
  const user = res.locals.currentUser;
  const owner = { userId: user.id };
  const day = today();
  const [total, upcoming] = await Promise.all([
    Booking.countDocuments(owner),
    Booking.findOne({ ...owner, preferredDate: { $gte: day } })
      .sort({ preferredDate: 1, createdAt: 1 })
  ]);
  const flashSuccess = req.session.flashSuccess;
  delete req.session.flashSuccess;
  res.render('account', {
    title: 'My account | Charity Clinics Booking',
    user, total, upcoming, available, today: day, errors, flashSuccess,
    formData: req.method === 'POST' ? req.body : { contactEmail: user.email },
    id: '', dashboard: true
  });
}

module.exports = { dashboard, available, today };
