require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const { pool, config } = require('./db');
const { loadUser } = require('./middleware/auth');

const secret = process.env.SESSION_SECRET;
if (!secret) {
  console.error('SESSION_SECRET is missing. Copy .env.example to .env first.');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
if (process.env.COOKIE_SECURE === 'true') app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' });
  next();
});
app.use(express.json({ limit: '100kb' }));
app.use(session({
  name: 'kishola.sid',
  secret,
  resave: false,
  saveUninitialized: false,
  store: new MySQLStore({ ...config, createDatabaseTable: true }),
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.COOKIE_SECURE === 'true', maxAge: 10 * 60 * 60 * 1000 }
}));

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api/auth', require('./routes/auth'));
app.use('/api', loadUser);
app.use('/api/products', require('./routes/products'));
app.use('/api/sales', require('./routes/sales'));
app.use('/api/purchases', require('./routes/purchases'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/users', require('./routes/users'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.use((err, req, res, next) => {
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That name, username or email already exists' });
  if (err.code === 'ER_WARN_DATA_OUT_OF_RANGE') return res.status(400).json({ error: 'Number is too large' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
});

const port = Number(process.env.PORT) || 3000;
pool.query('SELECT 1')
  .then(() => app.listen(port, () => console.log(`Kishola Hardware running on http://localhost:${port}`)))
  .catch((err) => {
    console.error('Cannot connect to MySQL:', err.message || err.code, '- check .env and run: npm run setup');
    process.exit(1);
  });
