const express = require("express");
const repository = require("./auth.repository");

const router = express.Router();
function showForm(res, mode, error = "") {
  return res.render("auth/access", {
    title: mode === "register" ? "Make yourself at home" : "Welcome back",
    role: "customer",
    register: mode === "register",
    icons: require("../../ui/icons"),
    error
  });
}

router.get("/login", (req, res) => showForm(res, "login"));
router.get("/register", (req, res) => showForm(res, "register"));

router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password ||
      username.length > 30 ||
      password.length > 30
    ) {
      return showForm(res.status(400), "login", "Enter a valid username and password.");
    }

    const customer = await repository.loginCustomer(username.trim(), password);

    if (!customer) {
      return showForm(
        res.status(401),
        "login",
        "Incorrect login details or inactive account."
      );
    }

    req.session.regenerate((error) => {
      if (error) return next(error);

      req.session.user = {
        id: customer.user_id,
        name: customer.first_name,
        role: "customer"
      };

      req.session.save((error) => {
        if (error) return next(error);
        res.redirect("/customer/addresses");
      });
    });
  } catch (error) {
    next(error);
  }
});

router.post("/register", async (req, res, next) => {
  try {
    const fields = {
      first_name: 30,
      last_name: 30,
      username: 30,
      password: 30,
      email: 100,
      phone: 11
    };

    for (const [name, maximum] of Object.entries(fields)) {
      const value = req.body[name];

      if (typeof value !== "string" || !value.trim() || value.length > maximum) {
        return showForm(res.status(400), "register", `Check ${name}.`);
      }
    }

    if (
      !/^[0-9]{11}$/.test(req.body.phone) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.body.email) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(req.body.dob || "") ||
      Number.isNaN(Date.parse(req.body.dob))
    ) {
      return showForm(res.status(400), "register", "Check your phone, email and birth date.");
    }

    const code = await repository.registerCustomer(req.body);

    if (code !== 0) {
      return showForm(
        res.status(400),
        "register",
        code === -2 ? "Some account details already exist." : "Check your account details."
      );
    }

    res.redirect("/login");
  } catch (error) {
    next(error);
  }
});

router.post("/logout", (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie("connect.sid");
    res.redirect("/login");
  });
});

module.exports = router;