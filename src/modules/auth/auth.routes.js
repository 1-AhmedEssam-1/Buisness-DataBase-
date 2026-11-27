const express = require("express");
const repository = require("./auth.repository");
const { rows } = require('../../utils/sql-access');
const input = require('../../utils/input');

const router = express.Router();
const roles = ["customer", "partner", "rider", "admin"];

function validRole(value) {
  return roles.includes(value) ? value : "customer";
}

async function showForm(res, mode, error = "", role = "customer") {
  const zones = mode === 'register' ? await rows('SELECT * FROM dbo.h_ZoneList') : [];
  return res.render("auth/access", {
    title: mode === "register"
      ? "Make yourself at home"
      : "Welcome back",
    role,
    register: mode === "register",
    icons: require("../../ui/icons"),
    error, zones
  });
}

router.get("/login", (req, res) => {
  return showForm(res, "login", "", validRole(req.query.role));
});

router.get("/register", (req, res) => {
  const role = validRole(req.query.role);
  return showForm(res, "register", "", role === 'admin' ? 'customer' : role);
});

router.post("/login", async (req, res, next) => {
  try {
    const { username, password, role } = req.body;

    if (!roles.includes(role)) {
      return showForm(
        res.status(400),
        "login",
        "Choose a valid account type."
      );
    }

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password ||
      username.length > 30 ||
      password.length > 30
    ) {
      return showForm(
        res.status(400),
        "login",
        "Enter a valid username and password.",
        role
      );
    }

    const user = await repository.loginUser(
      username.trim(),
      password,
      role
    );

    if (!user) {
      return showForm(
        res.status(401),
        "login",
        "Incorrect login details or inactive account.",
        role
      );
    }

    req.session.regenerate((error) => {
      if (error) return next(error);

      req.session.user = {
        id: user.user_id,
        name: user.first_name,
        fullName: `${user.first_name} ${user.last_name}`,
        role
      };

      req.session.save((error) => {
        if (error) return next(error);

        const destinations = {
          customer: "/customer",
          partner: "/partner",
          rider: "/rider",
          admin: "/admin"
        };

        res.redirect(destinations[role]);
      });
    });
  } catch (error) {
    next(error);
  }
});

router.post("/register", async (req, res, next) => {
  try {
    const role = input.choice(req.body.role, ['customer', 'partner', 'rider']);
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
        return showForm(res.status(400), "register", `Check ${name}.`, role);
      }
    }

    if (
      !/^[0-9]{11}$/.test(req.body.phone) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.body.email) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(req.body.dob || "") ||
      Number.isNaN(Date.parse(req.body.dob))
    ) {
      return showForm(res.status(400), "register", "Check your phone, email and birth date.", role);
    }
    input.date(req.body.dob);
    if (req.body.middle_name) input.text(req.body.middle_name, 30);
    if (role === 'rider') {
      input.text(req.body.vehicle_type, 30);
      input.text(req.body.plate_no, 15);
      input.text(req.body.license_no, 20);
      input.integer(req.body.zone_id);
    }
    const code = await repository.registerCustomer(req.body, role);

    if (code !== 0) {
      return showForm(
        res.status(400),
        "register",
        code === -2 ? "Some account details already exist." : "Check your account details.", role
      );
    }

    res.redirect(`/login?role=${role}`);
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
