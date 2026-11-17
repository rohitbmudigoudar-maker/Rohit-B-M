const Contact = require('../models/Contact');

// Helper to escape regex special characters
const escapeRegex = (text) => text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');

/**
 * @route   POST /api/contact
 * @desc    Submit public contact form
 * @access  Public
 */
exports.submitContact = async (req, res) => {
  try {
    const { fullName, email, phone, subject, message, consentGiven, hp_check } = req.body;

    // Honeypot spam trap
    if (hp_check && hp_check.trim().length > 0) {
      // Silently ignore bots
      return res.status(200).json({
        success: true,
        message: 'Message processed successfully.'
      });
    }

    // Backend field validations
    if (!fullName || !email || !phone || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'All fields (Full Name, Email, Phone, Subject, Message) are required.'
      });
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    // Extract client IP address
    const ipAddress =
      req.headers['x-forwarded-for'] ||
      req.connection?.remoteAddress ||
      req.socket?.remoteAddress ||
      null;

    // Check for duplicate submission within last 60 seconds
    const duplicate = await Contact.findOne({
      email: email.trim().toLowerCase(),
      message: message.trim(),
      createdAt: { $gte: new Date(Date.now() - 60 * 1000) }
    });

    if (duplicate) {
      return res.status(429).json({
        success: false,
        message: 'Duplicate submission detected. Please wait a minute before sending the same message.'
      });
    }

    // Create & save submission
    const newContact = await Contact.create({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      subject: subject.trim(),
      message: message.trim(),
      consentGiven: Boolean(consentGiven),
      ipAddress: typeof ipAddress === 'string' ? ipAddress.split(',')[0].trim() : null
    });

    return res.status(201).json({
      success: true,
      message: 'Thank you! Your message has been received and saved successfully.',
      submissionId: newContact._id,
      timestamp: newContact.createdAt
    });
  } catch (error) {
    console.error('[Contact Controller Error]', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Server encountered an error while saving your message. Please try again later.'
    });
  }
};

/**
 * @route   GET /api/admin/contacts
 * @desc    Get contacts list with search, filter, pagination & stats
 * @access  Private (Admin)
 */
exports.getAdminContacts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const { search, status, startDate, endDate, sort } = req.query;

    const query = {};

    // Status filter
    if (status && status !== 'All') {
      query.status = status;
    }

    // Date range filter
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    // Search query
    if (search && search.trim()) {
      const sanitized = escapeRegex(search.trim());
      const regex = new RegExp(sanitized, 'i');
      query.$or = [
        { fullName: regex },
        { email: regex },
        { subject: regex },
        { phone: regex }
      ];
    }

    // Sort order
    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

    // Execute queries in parallel
    const [contacts, totalContacts, stats] = await Promise.all([
      Contact.find(query).sort(sortOption).skip(skip).limit(limit).lean(),
      Contact.countDocuments(query),
      Contact.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    // Format statistics
    const counts = {
      total: 0,
      new: 0,
      read: 0,
      inProgress: 0,
      replied: 0,
      closed: 0
    };

    stats.forEach((item) => {
      counts.total += item.count;
      if (item._id === 'New') counts.new = item.count;
      if (item._id === 'Read') counts.read = item.count;
      if (item._id === 'In Progress') counts.inProgress = item.count;
      if (item._id === 'Replied') counts.replied = item.count;
      if (item._id === 'Closed') counts.closed = item.count;
    });

    return res.status(200).json({
      success: true,
      data: contacts,
      pagination: {
        page,
        limit,
        totalContacts,
        totalPages: Math.ceil(totalContacts / limit) || 1
      },
      stats: counts
    });
  } catch (error) {
    console.error('[Admin Get Contacts Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve contacts from database.',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/admin/contacts/:id
 * @desc    Get single contact details
 * @access  Private (Admin)
 */
exports.getAdminContactById = async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact submission not found.'
      });
    }

    // Automatically mark as "Read" if it was "New"
    if (contact.status === 'New') {
      contact.status = 'Read';
      await contact.save();
    }

    return res.status(200).json({
      success: true,
      data: contact
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve contact details.',
      error: error.message
    });
  }
};

/**
 * @route   PATCH /api/admin/contacts/:id
 * @desc    Update submission status and/or admin notes
 * @access  Private (Admin)
 */
exports.updateAdminContact = async (req, res) => {
  try {
    const { status, adminNotes } = req.body;

    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact submission not found.'
      });
    }

    if (status) {
      const allowedStatuses = ['New', 'Read', 'In Progress', 'Replied', 'Closed'];
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status. Must be one of: ${allowedStatuses.join(', ')}`
        });
      }
      contact.status = status;
    }

    if (typeof adminNotes === 'string') {
      contact.adminNotes = adminNotes;
    }

    await contact.save();

    return res.status(200).json({
      success: true,
      message: 'Contact submission updated successfully.',
      data: contact
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update contact submission.',
      error: error.message
    });
  }
};

/**
 * @route   DELETE /api/admin/contacts/:id
 * @desc    Delete a contact submission
 * @access  Private (Admin)
 */
exports.deleteAdminContact = async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact submission not found.'
      });
    }

    await Contact.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Contact submission deleted permanently.'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete contact submission.',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/admin/contacts/export/csv
 * @desc    Export filtered contacts as CSV
 * @access  Private (Admin)
 */
exports.exportContactsCSV = async (req, res) => {
  try {
    const { search, status, startDate, endDate } = req.query;
    const query = {};

    if (status && status !== 'All') query.status = status;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    if (search && search.trim()) {
      const sanitized = escapeRegex(search.trim());
      const regex = new RegExp(sanitized, 'i');
      query.$or = [
        { fullName: regex },
        { email: regex },
        { subject: regex },
        { phone: regex }
      ];
    }

    const contacts = await Contact.find(query).sort({ createdAt: -1 }).lean();

    // Generate CSV string
    const headers = [
      'ID',
      'Full Name',
      'Email',
      'Phone',
      'Subject',
      'Status',
      'Message',
      'Admin Notes',
      'Submitted At'
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvRows = [headers.join(',')];

    contacts.forEach((c) => {
      const row = [
        escapeCsv(c._id),
        escapeCsv(c.fullName),
        escapeCsv(c.email),
        escapeCsv(c.phone),
        escapeCsv(c.subject),
        escapeCsv(c.status),
        escapeCsv(c.message),
        escapeCsv(c.adminNotes || ''),
        escapeCsv(new Date(c.createdAt).toISOString())
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\r\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="contact-submissions-${Date.now()}.csv"`
    );
    return res.status(200).send(csvContent);
  } catch (error) {
    console.error('[CSV Export Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate CSV export.'
    });
  }
};
