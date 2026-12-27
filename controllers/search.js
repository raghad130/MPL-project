const clinics = require('../data/clinics');

module.exports = function search(req, res) {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const availability = ['open', 'full'].includes(req.query.availability) ? req.query.availability : '';
  const specialties = [...new Set(clinics.map(c => c.specialty))].sort();
  const specialty = specialties.includes(req.query.specialty) ? req.query.specialty : '';
  const results = clinics.filter(c =>
    (c.name + ' ' + c.specialty).toLowerCase().includes(q.toLowerCase()) &&
    (!specialty || c.specialty === specialty) &&
    (!availability || c.open === (availability === 'open'))
  );
  const standalone = req.baseUrl !== '/clinics';
  res.render(standalone ? 'search' : 'clinics', { title: standalone ? 'Search clinics' : 'Find a clinic', clinics: results, q, availability, specialty, specialties });
};
