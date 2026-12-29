const router = require('express').Router();
const { pool } = require('../db');
const { managers } = require('../middleware/auth');
const { wrap, fail, text, num } = require('../middleware/util');

router.get('/', wrap(async (req, res) => {
  const cost = req.user.role === 'cashier' ? '' : ', cost_price';
  const [rows] = await pool.query(
    `SELECT id, name, category, unit, price, stock, reorder_level${cost} FROM products WHERE is_active = 1 ORDER BY id`
  );
  res.json(rows);
}));

const read = (b) => [
  text(b.name, 'Product name'),
  text(b.category, 'Category', 60),
  text(b.unit, 'Unit', 20),
  num(b.price, 'Selling price', 0.01),
  num(b.cost_price, 'Buying price'),
  num(b.stock, 'Stock'),
  num(b.reorder_level, 'Low stock level')
];

router.post('/', managers, wrap(async (req, res) => {
  const values = read(req.body);
  // A previously deleted product with the same name is restored
  const [r] = await pool.query(
    'UPDATE products SET name=?, category=?, unit=?, price=?, cost_price=?, stock=?, reorder_level=?, is_active=1 WHERE name=? AND is_active=0',
    [...values, values[0]]
  );
  if (!r.affectedRows) {
    await pool.query('INSERT INTO products (name, category, unit, price, cost_price, stock, reorder_level) VALUES (?)', [values]);
  }
  res.status(201).json({ ok: true });
}));

router.put('/:id', managers, wrap(async (req, res) => {
  const [r] = await pool.query(
    'UPDATE products SET name=?, category=?, unit=?, price=?, cost_price=?, stock=?, reorder_level=? WHERE id=? AND is_active=1',
    [...read(req.body), req.params.id]
  );
  if (!r.affectedRows) fail('Product not found', 404);
  res.json({ ok: true });
}));

// Soft delete, so old receipts and reports stay correct
router.delete('/:id', managers, wrap(async (req, res) => {
  const [r] = await pool.query('UPDATE products SET is_active = 0 WHERE id = ?', [req.params.id]);
  if (!r.affectedRows) fail('Product not found', 404);
  res.json({ ok: true });
}));

module.exports = router;
