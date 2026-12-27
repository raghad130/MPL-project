const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  clinicName: { type: String, required: true },
  specialty: { type: String, required: true },
  // A calendar day in Jordan, without a time or UTC conversion.
  preferredDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  patientAge: { type: Number, required: true, min: 0, max: 120 },
  contactEmail: { type: String, required: true, trim: true },
  notes: { type: String, maxlength: 400, default: '' },
  status: { type: String, default: 'Submitted' }
}, { timestamps: true });

bookingSchema.index({ userId: 1, createdAt: -1 });
module.exports = mongoose.model('Booking', bookingSchema);
