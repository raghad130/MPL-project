// Adapted from the team's Phase 2 pages 14–15.
const router = require('express').Router();
const options = { httpOnly: true, sameSite: 'lax', maxAge: 30 * 86400000 };

router.get('/', (req, res) => {
  const notice = req.session.preferenceNotice;
  delete req.session.preferenceNotice;
  res.render('preferences', { title: 'Display preferences', notice });
});

router.post('/', (req, res) => {
  const { theme, textSize, action, page } = req.body || {};
  if (action === 'reset') {
    res.clearCookie('theme');
    res.clearCookie('textSize');
    req.session.preferenceNotice = 'Default settings restored.';
    return res.redirect('/preferences');
  }
  if (!['normal', 'large'].includes(textSize) ||
      (theme !== undefined && !['light', 'dark'].includes(theme))) {
    return res.status(400).send('Please choose a valid display setting.');
  }
  res.cookie('textSize', textSize, options);
  if (theme !== undefined) {
    res.cookie('theme', theme, options);
    req.session.preferenceNotice = 'Display preferences saved.';
    return res.redirect('/preferences');
  }
  // The quick text-size button leaves the theme untouched.
  if (req.get('Accept') === 'application/json') return res.json({ size: textSize });
  const safe = typeof page === 'string' && /^\/[a-zA-Z0-9/-]*$/.test(page) && !page.includes('//');
  res.redirect(safe ? page : '/');
});

module.exports = router;
