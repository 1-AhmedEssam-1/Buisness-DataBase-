const express = require("express");
const pages = require("../ui/pages");
const router = express.Router();

// Old design bookmarks now lead to the real routes, where login/role checks apply.
router.get('/preview', (req, res) => res.redirect('/customer'));
for (const role of Object.keys(pages)) {
  router.get(`/preview/${role}`, (req, res) => res.redirect(`/${role}`));
  router.get(`/preview/${role}/:page`, (req, res, next) => {
    if (!Object.hasOwn(pages[role], req.params.page)) return next();
    const query = req.originalUrl.includes('?') ? '?' + req.originalUrl.split('?').slice(1).join('?') : '';
    res.redirect(`/${role}/${req.params.page}${query}`);
  });
}

module.exports = router;
