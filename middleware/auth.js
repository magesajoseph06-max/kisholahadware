const { pool } = require('../db');
const { wrap, fail } = require('./util');

// Re-reads the user on every request, so a deactivated account loses access at once
const loadUser = wrap(async (req, res, next) => {
  if (!req.session.userId) fail('Please log in', 401);
  const [[user]] = await pool.query(
    "SELECT id, name, username, email, role, password_hash FROM users WHERE id = ? AND status = 'active'",
    [req.session.userId]
  );
  // A password change signs out every other session of that account
  if (!user || user.password_hash !== req.session.stamp) fail('Please log in', 401);
  delete user.password_hash;
  req.user = user;
  next();
});

const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'You do not have permission' });

const managers = allow('superadmin', 'admin');

module.exports = { loadUser, allow, managers };
