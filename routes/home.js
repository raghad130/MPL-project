const express = require('express');
const router = express.Router();

//home page
router.get('/', (req, res) => {
  res.render('home', {
    title: 'Home - Charity Clinics Booking',
    heading: 'Charity Clinics Booking Platform',
    description: 'Plan clinic visits in advance to reduce crowding and waiting times.',
  });
});



// Booking guide page
router.get('/booking-guide', (req, res) => {
  const steps = [
    {
      stepNumber: 1,
      title: 'Browse Available Clinics',
      description: 'Visit the Clinics page to check specialties and see which charity clinics are currently accepting visits.'
    },
    {
      stepNumber: 2,
      title: 'Review Clinic Details',
      description: 'Click View Details on your chosen clinic to confirm its specialty, hours, and visit availability.'
    },
    {
      stepNumber: 3,
      title: 'Plan Your Visit in Advance',
      description: 'Arrive during your scheduled window with any required documents to reduce waiting room crowding.'
    }
  ];

  res.render('booking-guide', {
    title: 'Booking Guide - Charity Clinics Booking',
    heading: 'How to Plan Your Clinic Visit',
    steps: steps
  });
});

const { body, matchedData, validationResult } = require('express-validator');
const Message = require('../models/Message');

router.get('/contactUs', (req, res) => {
  const saved = req.session.messageSaved;
  delete req.session.messageSaved;
  res.render('contactUs', { title: 'Clinic support', saved, errors: [], values: {} });
});

router.post('/contactUs', [
  body('fullName').isString().bail().trim().isLength({ min: 2, max: 100 }).withMessage('Enter a name of 2–100 characters.'),
  body('email').isString().bail().trim().isLength({ max: 254 }).isEmail().withMessage('Enter a valid email.'),
  body('subject').isString().bail().isIn(['general', 'booking', 'clinic']).withMessage('Select a topic.'),
  body('message').isString().bail().trim().isLength({ min: 1, max: 1500 }).withMessage('Enter a message of 1–1500 characters.')
], async (req, res) => {
  const errors = validationResult(req).array({ onlyFirstError: true });
  if (errors.length) {
    return res.status(400).render('contactUs', { title: 'Clinic support', errors, values: req.body, saved: false });
  }
  await Message.create(matchedData(req));
  req.session.messageSaved = true;
  res.redirect('/contactUs');
});

module.exports = router;
