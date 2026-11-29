const jwt = require('jsonwebtoken');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const bad = (message, status = 400) => Object.assign(new Error(message), { status });

// auth('user') / auth('admin') / auth() for any signed-in account
const auth = (role) => (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please sign in' });
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET);
    if (role && p.role !== role) return res.status(403).json({ error: 'You do not have access to this' });
    req.user = p;
    next();
  } catch {
    res.status(401).json({ error: 'Your session expired. Please sign in again' });
  }
};

module.exports = { wrap, bad, auth };
