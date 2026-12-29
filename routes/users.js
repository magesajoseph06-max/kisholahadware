const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { pool } = require('../db');
const { managers } = require('../middleware/auth');
const { wrap, fail, text } = require('../middleware/util');

router.use(managers);

router.get('/', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT id, name, username, email, role, status FROM users ORDER BY id');
  res.json(rows);
}));

function read(req) {
  const b = req.body;
  const u = {
    name: text(b.name, 'Name', 100),
    username: text(b.username, 'Username', 50),
    email: text(b.email, 'Email'),
    role: b.role,
    status: b.status === 'inactive' ? 'inactive' : 'active'
  };
  if (!/^[\w.-]+$/.test(u.username)) fail('Username: use letters, numbers, dot, dash or _');
  if (!/^\S+@\S+\.\S+$/.test(u.email)) fail('Email is not valid');
  if (!['superadmin', 'admin', 'cashier'].includes(u.role)) fail('Choose a role');
  if (u.role === 'superadmin' && req.user.role !== 'superadmin') fail('Only a Super Admin can give that role', 403);
  const password = typeof b.password === 'string' ? b.password : '';
  if (password && (password.length < 8 || password.length > 72)) fail('Password needs 8 to 72 characters');
  return { u, password };
}

async function target(req) {
  const [[t]] = await pool.query('SELECT id, role FROM users WHERE id = ?', [req.params.id]);
  if (!t) fail('User not found', 404);
  if (t.role === 'superadmin' && req.user.role !== 'superadmin') fail('Only a Super Admin can change this account', 403);
  return t;
}

router.post('/', wrap(async (req, res) => {
  const { u, password } = read(req);
  if (!password) fail('Password is required');
  await pool.query('INSERT INTO users SET ?', [{ ...u, password_hash: await bcrypt.hash(password, 10) }]);
  res.status(201).json({ ok: true });
}));

router.put('/:id', wrap(async (req, res) => {
  const t = await target(req);
  const { u, password } = read(req);
  if (t.id === req.user.id && (u.role !== t.role || u.status !== 'active')) fail('You cannot change your own role or status');
  if (t.id === req.user.id && password) fail('Change your own password in Settings');
  if (password) u.password_hash = await bcrypt.hash(password, 10);
  await pool.query('UPDATE users SET ? WHERE id = ?', [u, t.id]);
  res.json({ ok: true });
}));

// Delete = deactivate, so receipts keep the cashier's name
router.delete('/:id', wrap(async (req, res) => {
  const t = await target(req);
  if (t.id === req.user.id) fail('You cannot delete your own account');
  await pool.query("UPDATE users SET status = 'inactive' WHERE id = ?", [t.id]);
  res.json({ ok: true });
}));

module.exports = router;
