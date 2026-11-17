const rateLimit = require('express-rate-limit');

// Rate limiter for contact submission (max 5 submissions per 15 minutes per IP)
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many submissions sent from this IP. Please wait 15 minutes before submitting again.'
  }
});

// Rate limiter for admin login attempts (max 5 attempts per 15 minutes)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Account temporarily locked for 15 minutes.'
  }
});

module.exports = { contactLimiter, loginLimiter };
