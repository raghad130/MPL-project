const express = require('express');
const router = express.Router();

const clinics = require('../data/clinics');

router.get('/', require('../controllers/search'));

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