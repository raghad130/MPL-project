const express = require('express');
const clinics = require('../data/clinics');
const router = express.Router();

//browse page 
router.get('/', (req, res) => {
  res.render('clinics', {
    title: 'Clinics - Charity Clinics Booking',
    heading: 'Available Charity Clinics',
    clinics: clinics
  });
});

//specific clinic page
router.get('/:id', (req, res) => {
  const clinic = clinics.find((c) => c.id === req.params.id);

  if (!clinic) {
    return res.status(404).render('404', {
      title: 'Clinic Not Found',
      message: 'We could not find a clinic with that ID.'
    });
  }

  res.render('clinic-details', {
    title: `${clinic.name} - Charity Clinics Booking`,
    clinic: clinic
  });
});

module.exports = router;