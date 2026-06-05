const mongoose = require('mongoose');

const JobPostingSchema = new mongoose.Schema({
  title: { type: String, required: true },
  department: { type: String, required: true, index: true },
  description: { type: String, required: true },
  requirements: { type: [String], required: true }, // Key skills required for resume screening similarity checks
  salaryRange: {
    min: { type: Number },
    max: { type: Number },
    currency: { type: String, default: 'INR' }
  },
  status: {
    type: String,
    enum: ['DRAFT', 'ACTIVE', 'CLOSED'],
    default: 'DRAFT',
    index: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('JobPosting', JobPostingSchema);
