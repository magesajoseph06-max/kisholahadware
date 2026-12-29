const router = require('express').Router();
const { pool } = require('../db');
const { managers } = require('../middleware/auth');
const { wrap, text, num } = require('../middleware/util');

router.use(managers);

router.get('/', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT id, type, amount, description, created_at FROM expenses ORDER BY id DESC LIMIT 50');
  res.json(rows);
}));

router.post('/', wrap(async (req, res) => {
  await pool.query('INSERT INTO expenses (type, amount, description, user_id) VALUES (?, ?, ?, ?)', [
    text(req.body.type, 'Type', 60),
    num(req.body.amount, 'Amount', 0.01),
    text(req.body.description, 'Description', 255, false),
    req.user.id
  ]);
  res.status(201).json({ ok: true });
}));

module.exports = router;
