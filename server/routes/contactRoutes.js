const express = require('express');
const router = express.Router();
const {
  submitContact,
  getAdminContacts,
  getAdminContactById,
  updateAdminContact,
  deleteAdminContact,
  exportContactsCSV
} = require('../controllers/contactController');
const { protect } = require('../middleware/auth');
const { contactLimiter } = require('../middleware/rateLimiter');

// Public route: submit form (rate limited + spam honeypot)
router.post('/contact', contactLimiter, submitContact);

// Protected admin routes
router.get('/admin/contacts', protect, getAdminContacts);
router.get('/admin/contacts/export/csv', protect, exportContactsCSV);
router.get('/admin/contacts/:id', protect, getAdminContactById);
router.patch('/admin/contacts/:id', protect, updateAdminContact);
router.delete('/admin/contacts/:id', protect, deleteAdminContact);

module.exports = router;
