const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const { loadUser } = require('../middleware/auth');
const { wrap, fail, text } = require('../middleware/util');

// Blocks password guessing: 5 wrong tries lock that login for 15 minutes
const attempts = new Map();
const LOCK_MS = 15 * 60 * 1000;

router.post('/login', wrap(async (req, res) => {
  const login = text(req.body.login, 'Email or username');
  const password = text(req.body.password, 'Password', 100);
  const key = `${req.ip}|${login.toLowerCase()}`;
  let a = attempts.get(key);
  if (a && Date.now() - a.at > LOCK_MS) a = undefined;
  if (a && a.count >= 5) fail('Too many attempts. Try again in 15 minutes.', 429);

  const [[user]] = await pool.query(
    "SELECT id, password_hash FROM users WHERE (username = ? OR email = ?) AND status = 'active'",
    [login, login]
  );
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    attempts.set(key, { count: (a ? a.count : 0) + 1, at: Date.now() });
    fail('Wrong username or password', 401);
  }
  attempts.delete(key);
  await new Promise((ok, no) => req.session.regenerate((e) => (e ? no(e) : ok())));
  req.session.userId = user.id;
  req.session.stamp = user.password_hash;
  res.json({ ok: true });
}));

router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => (err ? next(err) : res.clearCookie('kishola.sid').json({ ok: true })));
});

router.get('/me', loadUser, wrap(async (req, res) => {
  const [[shop]] = await pool.query('SELECT shop_name, tagline, phone, address FROM settings WHERE id = 1');
  res.json({ user: req.user, shop });
}));

router.post('/password', loadUser, wrap(async (req, res) => {
  const current = text(req.body.current, 'Current password', 100);
  const next_ = text(req.body.next, 'New password', 72);
  if (next_.length < 8) fail('New password needs at least 8 characters');
  const [[row]] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(current, row.password_hash))) fail('Current password is wrong');
  const hash = await bcrypt.hash(next_, 10);
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  req.session.stamp = hash;
  res.json({ ok: true });
}));

module.exports = router;
