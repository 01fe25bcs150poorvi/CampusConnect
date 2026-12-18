const jwt = require('jsonwebtoken');
exports.auth = (req, res, next) => {
  const h = req.headers.authorization || '';
  try { const p = jwt.verify(h.replace('Bearer ', ''), process.env.JWT_SECRET); req.user = { id: p.id, role: p.role }; next(); }
  catch { res.status(401).json({ message: 'Please sign in again' }); }
};
exports.admin = (req, res, next) => req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Admins only' });
