const router = require('express').Router();
const { pool } = require('../db');
const { managers } = require('../middleware/auth');
const { wrap, fail } = require('../middleware/util');

async function summary(from, to) {
  const range = 'created_at >= ? AND created_at < DATE_ADD(?, INTERVAL 1 DAY)';
  const one = async (sql, params) => (await pool.query(sql, params))[0][0].v;
  const sales = await one(`SELECT COALESCE(SUM(total),0) v FROM sales WHERE ${range}`, [from, to]);
  const cost = await one(
    `SELECT COALESCE(SUM(i.quantity * i.cost_price),0) v FROM sale_items i JOIN sales s ON s.id = i.sale_id
     WHERE s.created_at >= ? AND s.created_at < DATE_ADD(?, INTERVAL 1 DAY)`, [from, to]);
  const expenses = await one(`SELECT COALESCE(SUM(amount),0) v FROM expenses WHERE ${range}`, [from, to]);
  const stock = await one('SELECT COALESCE(SUM(stock),0) v FROM products WHERE is_active = 1', []);
  return { sales, cost, expenses, profit: sales - cost - expenses, stock };
}

const today = async () => (await pool.query('SELECT CURDATE() AS d'))[0][0].d;
const addDays = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);

router.get('/dashboard', wrap(async (req, res) => {
  const now = await today();
  const [low] = await pool.query(
    'SELECT name, stock, unit FROM products WHERE is_active = 1 AND stock <= reorder_level ORDER BY stock LIMIT 10'
  );
  const out = { today: now, low };
  // Cashiers see their own sales today, not shop money figures
  if (req.user.role === 'cashier') {
    const [[mine]] = await pool.query(
      'SELECT COALESCE(SUM(total),0) v, COUNT(*) c FROM sales WHERE user_id = ? AND created_at >= CURDATE()', [req.user.id]);
    const [[stock]] = await pool.query('SELECT COALESCE(SUM(stock),0) v FROM products WHERE is_active = 1');
    return res.json({ ...out, stock: stock.v, mySales: mine.v, myCount: mine.c });
  }
  const t = await summary(now, now);
  res.json({ ...out, stock: t.stock, sales: t.sales, expenses: t.expenses, profit: t.profit });
}));

router.get('/', managers, wrap(async (req, res) => {
  const valid = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && addDays(d, 0) === d;
  const { from, to } = req.query;
  if (!valid(from) || !valid(to) || from > to) fail('Choose a valid From and To date');
  res.json(await summary(from, to));
}));

module.exports = router;
