function requireRole(role) {
  return (req, res, next) => {
    if (req.session.user.role !== role) {
      return res.status(403).send("You cannot access this page.");
    }

    next();
  };
}

module.exports = requireRole;