const mongoose = require('mongoose');

// Schema = the shape of a User document in MongoDB
const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, minlength: 2 },
    // lowercase + trim: "A@x.com " and "a@x.com" are the same account
    // unique: MongoDB creates an index that rejects duplicate emails
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // only the bcrypt hash is stored, never the real password
    passwordHash: { type: String, required: true }
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

module.exports = mongoose.model('User', userSchema);
