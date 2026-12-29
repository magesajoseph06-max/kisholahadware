const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

function fail(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

function text(value, label, max = 120, required = true) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (required && !s) fail(`${label} is required`);
  if (s.length > max) fail(`${label} is too long`);
  return s;
}

function num(value, label, min = 0) {
  const n = typeof value === 'number' || (typeof value === 'string' && value.trim() !== '') ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < min || n > 1e9) fail(`${label} is not valid`);
  return Math.round(n * 100) / 100;
}

module.exports = { wrap, fail, text, num };
