const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  });
};

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate admin & return token
 * @access  Public (Rate-limited)
 */
exports.loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password'
      });
    }

    const admin = await Admin.findOne({ email: email.trim().toLowerCase() });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const isMatch = await admin.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const token = generateToken(admin._id);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    console.error('[Admin Login Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication failed due to server error'
    });
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Get currently logged in admin
 * @access  Private (Admin)
 */
exports.getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    admin: req.admin
  });
};

/**
 * @desc    Seed initial Admin account from environment variables if none exists
 */
exports.seedAdmin = async () => {
  try {
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      const email = process.env.ADMIN_EMAIL || 'admin@rohitportfolio.com';
      const password = process.env.ADMIN_PASSWORD || 'AdminSecurePass2026!';
      const name = 'Rohit Mudigoudar (Admin)';

      await Admin.create({
        email: email.toLowerCase(),
        password,
        name,
        role: 'admin'
      });

      console.log(`[Admin Seed] Default admin created: ${email}`);
    }
  } catch (error) {
    console.warn(`[Admin Seed Error] ${error.message}`);
  }
};
