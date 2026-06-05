const mongoose = require('mongoose');

const CandidateApplicationSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'JobPosting', required: true, index: true },
  email: { type: String, required: true, index: true },
  phone: { type: String, required: true, index: true },
  fullName: { type: String, required: true },
  resumeUrl: { type: String, required: true },
  resumeText: { type: String }, // Extracted text for RAG/keyword parsing fallback
  aiScore: {
    overall: { type: Number, default: 0 },
    skills: { type: Number, default: 0 },
    experience: { type: Number, default: 0 },
    education: { type: Number, default: 0 }
  },
  aiFeedback: { type: String }, // AI qualitative summary
  status: {
    type: String,
    enum: ['APPLIED', 'SCREENING', 'INTERVIEWING', 'OFFERED', 'REJECTED', 'WITHDRAWN'],
    default: 'APPLIED',
    index: true
  },
  hrRejectionReason: { type: String }, // Closed-loop user feedback for model analysis
  interviewSchedule: {
    dateTime: { type: Date },
    meetingLink: { type: String },
    interviewerId: { type: String } // References PostgreSQL User ID
  }
}, {
  timestamps: true
});

// Compound index to help search/deduplicate candidates applying multiple times
CandidateApplicationSchema.index({ email: 1, phone: 1 });

module.exports = mongoose.model('CandidateApplication', CandidateApplicationSchema);
