const mongoose = require('mongoose');

module.exports = mongoose.model('Message', new mongoose.Schema({
  fullName: { type: String, required: true, maxlength: 100 },
  email: { type: String, required: true, maxlength: 254 },
  subject: { type: String, enum: ['general', 'booking', 'clinic'], required: true },
  message: { type: String, required: true, maxlength: 1500 }
}, { timestamps: true }));
