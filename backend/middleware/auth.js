
const jwt = require('jsonwebtoken');

// Verify user authentication
exports.auth = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Please sign in to continue'
    });
  }

  const token = header.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.id,
      role: decoded.role
    };

    next();
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired session. Please sign in again.'
    });
  }
};

// Allow only administrators
exports.admin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      message: 'Access restricted to administrators'
    });
  }

  next();
};

// Allow only students
exports.student = (req, res, next) => {
  if (!req.user || req.user.role !== 'student') {
    return res.status(403).json({
      message: 'Student access only'
    });
  }

  next();
};

// Allow only club representatives
exports.club = (req, res, next) => {
  if (!req.user || req.user.role !== 'club') {
    return res.status(403).json({
      message: 'Club representative access only'
    });
  }

  next();
};

// Allow only mentors
exports.mentor = (req, res, next) => {
  if (!req.user || req.user.role !== 'mentor') {
    return res.status(403).json({
      message: 'Mentor access only'
    });
  }

  next();
};
