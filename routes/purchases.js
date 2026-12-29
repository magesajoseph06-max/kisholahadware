const router = require('express').Router();
const { pool, transaction } = require('../db');
const { managers } = require('../middleware/auth');
const { wrap, fail, text, num } = require('../middleware/util');

router.use(managers);

router.get('/', wrap(async (req, res) => {
  const [suppliers] = await pool.query('SELECT id, name FROM suppliers ORDER BY name');
  const [recent] = await pool.query(
    `SELECT pu.id, s.name AS supplier, p.name AS product, pu.quantity, pu.buying_price, pu.created_at
     FROM purchases pu JOIN suppliers s ON s.id = pu.supplier_id JOIN products p ON p.id = pu.product_id
     ORDER BY pu.id DESC LIMIT 20`
  );
  res.json({ suppliers, recent });
}));

router.post('/', wrap(async (req, res) => {
  const supplier = text(req.body.supplier, 'Supplier');
  const productId = num(req.body.product_id, 'Product', 1);
  const qty = num(req.body.quantity, 'Quantity', 0.01);
  const price = num(req.body.buying_price, 'Buying price', 0.01);

  await transaction(async (db) => {
    const [[p]] = await db.query('SELECT stock, cost_price FROM products WHERE id = ? AND is_active = 1 FOR UPDATE', [productId]);
    if (!p) fail('Product not found', 404);
    const [s] = await db.query('INSERT INTO suppliers (name) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)', [supplier]);
    await db.query(
      'INSERT INTO purchases (supplier_id, product_id, user_id, quantity, buying_price) VALUES (?, ?, ?, ?, ?)',
      [s.insertId, productId, req.user.id, qty, price]
    );
    // Weighted average buying price of old and new stock
    const average = (p.stock * p.cost_price + qty * price) / (p.stock + qty);
    await db.query('UPDATE products SET stock = stock + ?, cost_price = ? WHERE id = ?', [qty, average.toFixed(2), productId]);
  });
  res.status(201).json({ ok: true });
}));

module.exports = router;
