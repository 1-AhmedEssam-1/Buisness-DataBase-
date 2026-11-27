const express = require("express");
const liveRoutes = require("./routes/live");
const path = require("path");
const previewRoutes = require("./routes/preview");
const session = require("express-session");
const authRoutes = require("./modules/auth/auth.routes");
const customerRoutes = require("./modules/customer/customer.routes");
const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: false }));

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is missing from .env");
}

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 60 * 60 * 1000
  }
}));

app.use(authRoutes);
app.use(liveRoutes);
app.use("/customer", customerRoutes);

app.use(express.static(path.join(__dirname, "../public")));

app.get("/", (req, res) => {
  res.render("home", { title: "Your neighborhood, delivered.", icons: require("./ui/icons") });
});

app.use(previewRoutes);

app.use((req, res) => {
  res.status(404).render("errors/not-found", { title: "Page not found", icons: require("./ui/icons") });
});
app.use((error, req, res, next) => {
  if (!error.status || error.status >= 500) console.error('Request failed:', error.stack || error.message);
  if (req.get('accept')?.includes('application/json')) return res.status(error.status || 500).json({ message: error.status && error.status < 500 ? error.message : 'We could not save this change. Please try again.' });
  if (error.status && error.status < 500) {
    return res.status(error.status).render('errors/request', {
      title: 'Please check this action', message: error.message,
      icons: require('./ui/icons'), back: req.session.user ? `/${req.session.user.role}` : '/login'
    });
  }
  const duplicate = error.number === 2627 || error.number === 2601;
  res.status(duplicate ? 409 : 500).render('errors/request', {
    title: duplicate ? 'Already saved' : 'Something went wrong',
    message: duplicate ? 'This record already exists. Please use different details.' : 'Your request could not be completed. Please try again.',
    icons: require('./ui/icons'), back: req.session.user ? `/${req.session.user.role}` : '/login'
  });
});
module.exports = app;
