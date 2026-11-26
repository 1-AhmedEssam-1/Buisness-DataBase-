const express = require("express");

const app = express();

app.get("/", (req, res) => {
  res.send("Delivery website is running");
});

module.exports = app;