const express = require("express");
const icons = require("../ui/icons");
const data = require("../ui/data");
const pages = require("../ui/pages");
const router = express.Router();

router.get(["/login", "/register"], (req, res) => {
  const role = Object.hasOwn(data.people, req.query.role) ? req.query.role : "customer";
  const register = req.path === "/register" && role !== "admin";
  res.render("auth/access", { title: register ? "Make yourself at home" : "Welcome back", role, register, icons });
});

router.get("/preview", (req, res) => res.redirect("/preview/customer"));
for (const role of Object.keys(pages)) {
  router.get(`/${role}`, (req, res) => res.redirect(`/preview/${role}`));
  router.get(`/preview/${role}`, (req, res) => renderPage(role, "home", req, res));
  router.get(`/preview/${role}/:page`, (req, res, next) => {
    if (!Object.hasOwn(pages[role], req.params.page)) return next();
    renderPage(role, req.params.page, req, res);
  });
}

function renderPage(role, page, req, res) {
  let [title, eyebrow, subtitle, kind] = pages[role][page];
  const selectedBusiness = data.businesses.find(business => business.id === Number(req.query.business)) || data.businesses[0];
  if (kind === "business-details") title = selectedBusiness.name;
  res.render("workspace", { title, eyebrow, subtitle, kind, role, page, icons, data,
    selectedBusiness,
    person: data.people[role], navigation: data.nav[role], base: `/preview/${role}` });
}
module.exports = router;
