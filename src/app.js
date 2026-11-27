const express = require("express");
const path = require("path");
const previewRoutes = require("./routes/preview");

const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "../public")));

app.get("/", (req, res) => {
  res.render("home", { title: "Your neighborhood, delivered.", icons: require("./ui/icons") });
});
app.use(previewRoutes);

app.use((req, res) => {
  res.status(404).render("errors/not-found", { title: "Page not found", icons: require("./ui/icons") });
});

module.exports = app;
