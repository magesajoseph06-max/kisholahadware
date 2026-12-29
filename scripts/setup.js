// Creates the database and tables from database/kishola_hardware.sql (safe to run again)
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { config } = require('../db');

(async () => {
  if (!/^\w+$/.test(config.database)) throw new Error('DB_NAME may contain only letters, numbers and _');
  const conn = await mysql.createConnection({ ...config, database: undefined, multipleStatements: true });
  const sql = fs.readFileSync(path.join(__dirname, '..', 'database', 'kishola_hardware.sql'), 'utf8')
    .replace(/kishola_hardware/g, config.database);
  await conn.query(sql);
  await conn.end();
  console.log(`Database "${config.database}" is ready. Now run: npm start`);
})().catch((err) => {
  console.error('Setup failed:', err.message || err.code);
  process.exit(1);
});
