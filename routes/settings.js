const router = require('express').Router();
const { pool } = require('../db');
const { allow, managers } = require('../middleware/auth');
const { wrap, text } = require('../middleware/util');

router.put('/', managers, wrap(async (req, res) => {
  await pool.query('UPDATE settings SET shop_name=?, tagline=?, phone=?, address=? WHERE id=1', [
    text(req.body.shop_name, 'Shop name', 100),
    text(req.body.tagline, 'Tagline', 150, false),
    text(req.body.phone, 'Phone', 30, false),
    text(req.body.address, 'Address', 255, false)
  ]);
  res.json({ ok: true });
}));

// Downloads the whole database as a .sql file (login sessions are left out)
router.get('/backup', allow('superadmin'), wrap(async (req, res) => {
  const db = await pool.getConnection();
  try {
    await db.query('START TRANSACTION WITH CONSISTENT SNAPSHOT');
    const [tables] = await db.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
    let sql = 'SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\n';
    for (const row of tables) {
      const name = Object.values(row)[0];
      if (name === 'sessions') continue;
      const [[create]] = await db.query('SHOW CREATE TABLE ??', [name]);
      sql += `\nDROP TABLE IF EXISTS \`${name}\`;\n${create['Create Table']};\n`;
      const [rows] = await db.query('SELECT * FROM ??', [name]);
      for (const r of rows) {
        sql += `INSERT INTO \`${name}\` VALUES (${Object.values(r).map((v) => db.escape(v)).join(',')});\n`;
      }
    }
    sql += 'SET FOREIGN_KEY_CHECKS=1;\n';
    await db.query('COMMIT');
    const stamp = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
    res.attachment(`kishola-backup-${stamp}.sql`).type('application/sql').send(sql);
  } finally {
    db.release();
  }
}));

module.exports = router;
