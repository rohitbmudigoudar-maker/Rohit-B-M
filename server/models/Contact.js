const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full Name is required'],
      trim: true,
      minlength: [2, 'Full Name must be at least 2 characters'],
      maxlength: [100, 'Full Name cannot exceed 100 characters']
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        'Please provide a valid email address'
      ],
      maxlength: [150, 'Email cannot exceed 150 characters']
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [
        /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/,
        'Please enter a valid phone number (e.g. +91 9876543210 or 6360508638)'
      ],
      maxlength: [25, 'Phone number cannot exceed 25 characters']
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      minlength: [2, 'Subject must be at least 2 characters'],
      maxlength: [200, 'Subject cannot exceed 200 characters']
    },
    message: {
      type: String,
      required: [true, 'Message content is required'],
      trim: true,
      minlength: [10, 'Message must be at least 10 characters'],
      maxlength: [5000, 'Message cannot exceed 5000 characters']
    },
    status: {
      type: String,
      enum: ['New', 'Read', 'In Progress', 'Replied', 'Closed'],
      default: 'New',
      index: true
    },
    adminNotes: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2000, 'Admin notes cannot exceed 2000 characters']
    },
    ipAddress: {
      type: String,
      default: null
    },
    consentGiven: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Indexes for fast search, filter, and sorting
contactSchema.index({ createdAt: -1 });
contactSchema.index({ status: 1, createdAt: -1 });
contactSchema.index({
  fullName: 'text',
  email: 'text',
  subject: 'text',
  phone: 'text'
});

const Contact = mongoose.model('Contact', contactSchema);

module.exports = Contact;
