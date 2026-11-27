function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.session.user) {
      return res.redirect("/login");
    }

    if (!allowedRoles.includes(req.session.user.role)) {
      return res.status(403).send(
        "You cannot access this page."
      );
    }

    next();
  };
}

module.exports = requireRole;