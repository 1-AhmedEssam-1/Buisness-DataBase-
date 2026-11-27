const express = require("express");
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
  console.error("Request failed:", error.code || error.name);
  res.status(500).send("Something went wrong. Please try again.");
});
module.exports = app;
