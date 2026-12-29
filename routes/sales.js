const router = require('express').Router();
const { pool, transaction } = require('../db');
const { wrap, fail, num } = require('../middleware/util');

// Prices always come from the database, never from the browser
router.post('/', wrap(async (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  if (!items.length || items.length > 100) fail('Add at least one product');

  const wanted = new Map();
  for (const item of items) {
    const id = Number(item && item.product_id);
    if (!Number.isInteger(id)) fail('Invalid product');
    wanted.set(id, (wanted.get(id) || 0) + num(item.quantity, 'Quantity', 0.01));
  }

  const id = await transaction(async (db) => {
    const lines = [];
    // Locking in id order stops two cashiers selling the same stock or deadlocking
    for (const productId of [...wanted.keys()].sort((a, b) => a - b)) {
      const [[p]] = await db.query('SELECT * FROM products WHERE id = ? AND is_active = 1 FOR UPDATE', [productId]);
      if (!p) fail('Product not found', 404);
      const qty = Math.round(wanted.get(productId) * 100) / 100;
      if (qty > p.stock) fail(`Not enough stock for ${p.name}. Available: ${p.stock} ${p.unit}`);
      lines.push({ p, qty, total: Math.round(p.price * qty * 100) / 100 });
    }
    const total = lines.reduce((sum, l) => sum + l.total, 0);

    await db.query(
      'INSERT INTO receipt_counters (day, last_no) VALUES (CURDATE(), LAST_INSERT_ID(1)) ON DUPLICATE KEY UPDATE last_no = LAST_INSERT_ID(last_no + 1)'
    );
    const [[n]] = await db.query("SELECT LAST_INSERT_ID() AS no, DATE_FORMAT(CURDATE(), '%Y%m%d') AS day");
    const receiptNo = `REC-${n.day}-${String(n.no).padStart(4, '0')}`;

    const [sale] = await db.query('INSERT INTO sales (receipt_no, user_id, total) VALUES (?, ?, ?)', [receiptNo, req.user.id, total]);
    for (const { p, qty, total: lineTotal } of lines) {
      await db.query(
        'INSERT INTO sale_items (sale_id, product_id, product_name, unit, quantity, price, cost_price, total) VALUES (?)',
        [[sale.insertId, p.id, p.name, p.unit, qty, p.price, p.cost_price, lineTotal]]
      );
      await db.query('UPDATE products SET stock = stock - ? WHERE id = ?', [qty, p.id]);
    }
    return sale.insertId;
  });
  res.status(201).json({ id });
}));

router.get('/:id', wrap(async (req, res) => {
  const [[sale]] = await pool.query(
    'SELECT s.id, s.receipt_no, s.total, s.created_at, s.user_id, u.name AS cashier FROM sales s JOIN users u ON u.id = s.user_id WHERE s.id = ?',
    [req.params.id]
  );
  // A cashier can open only their own receipts
  if (!sale || (req.user.role === 'cashier' && sale.user_id !== req.user.id)) fail('Receipt not found', 404);
  const [items] = await pool.query('SELECT product_name, unit, quantity, price, total FROM sale_items WHERE sale_id = ? ORDER BY id', [sale.id]);
  res.json({ ...sale, items });
}));

module.exports = router;
