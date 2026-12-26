const express = require('express');
const clinics = require('../data/clinics');

const router = express.Router();

// Query values are normally strings, but ?q=a&q=b arrives as an array
function readParam(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// GET /search?q=...&specialty=...&availability=...
router.get('/', (req, res) => {
  const filters = {
    q: readParam(req.query.q),
    specialty: readParam(req.query.specialty),
    availability: readParam(req.query.availability)
  };

  const searchText = filters.q.toLowerCase();

  // A clinic must match every filter the visitor filled in
  const results = clinics.filter((clinic) => {
    const matchesText = clinic.name.toLowerCase().includes(searchText);
    const matchesSpecialty = !filters.specialty || clinic.specialty === filters.specialty;
    const matchesAvailability =
      !filters.availability || clinic.open === (filters.availability === 'open');

    return matchesText && matchesSpecialty && matchesAvailability;
  });

  // Build the dropdown from the data, without repeats
  const specialties = [...new Set(clinics.map((clinic) => clinic.specialty))].sort();

  res.render('search', {
    title: 'Search Clinics - Charity Clinics Booking',
    currentPage: 'search',
    filters,
    specialties,
    results
  });
});

module.exports = router;
