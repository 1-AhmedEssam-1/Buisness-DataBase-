require('dotenv').config();
const express = require("express");
const liveRoutes = require("./routes/live");
const path = require("path");
const previewRoutes = require("./routes/preview");
const session = require("express-session");
const authRoutes = require("./modules/auth/auth.routes");
const customerRoutes = require("./modules/customer/customer.routes");
const { connect, cloud } = require('./config/database');
const SqlSessionStore = require('./config/sql-session-store');
const app = express();
// Process liveness only: no session/database access, and no private configuration is exposed.
app.get('/healthz', (req, res) => res.status(200).json({ status: 'ok' }));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '../public')));

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is missing from .env");
}

const production = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
const persistent = cloud || production || process.env.SESSION_STORE === 'sql';
if (production) app.set('trust proxy', 1);

// Vercel imports this file without starting server.js. Connect lazily before sessions/routes.
app.use(async (req, res, next) => {
  try {
    if (persistent || /^\/(login|register|logout|customer|partner|rider|admin)(\/|\?|$)/.test(req.path)) await connect();
    next();
  } catch (error) { next(error); }
});

app.use(session({
  ...(persistent ? { store: new SqlSessionStore() } : {}),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: production,
    maxAge: 60 * 60 * 1000
  }
}));

app.use(authRoutes);
app.use(liveRoutes);
app.use("/customer", customerRoutes);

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
      icons: require('./ui/icons'), back: req.session?.user ? `/${req.session.user.role}` : '/login'
    });
  }
  const duplicate = error.number === 2627 || error.number === 2601;
  res.status(duplicate ? 409 : 500).render('errors/request', {
    title: duplicate ? 'Already saved' : 'Something went wrong',
    message: duplicate ? 'This record already exists. Please use different details.' : 'Your request could not be completed. Please try again.',
    icons: require('./ui/icons'), back: req.session?.user ? `/${req.session.user.role}` : '/login'
  });
});
module.exports = app;
