require('dotenv').config();
const mysql = require('mysql2/promise');

const config = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'kishola_hardware',
  decimalNumbers: true,
  dateStrings: true
};

const pool = mysql.createPool({ ...config, connectionLimit: 10 });
// All dates are recorded in East Africa Time
pool.pool.on('connection', (conn) => conn.query("SET time_zone = '+03:00'"));

async function transaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { pool, config, transaction };
