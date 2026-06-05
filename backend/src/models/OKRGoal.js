const mongoose = require('mongoose');

const KeyResultSchema = new mongoose.Schema({
  title: { type: String, required: true },
  targetValue: { type: Number, required: true },
  currentValue: { type: Number, default: 0 },
  unit: { type: String, default: '%' }
}, { _id: true });

const OKRGoalSchema = new mongoose.Schema({
  title: { type: String, required: true },
  level: {
    type: String,
    enum: ['COMPANY', 'TEAM', 'INDIVIDUAL'],
    required: true,
    index: true
  },
  ownerId: { type: String, required: true, index: true }, // References PostgreSQL User ID
  department: { type: String, index: true }, // If level is TEAM, this specifies the department
  
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'OKRGoal',
    default: null,
    index: true
  }, // For cascading company -> team -> individual goals
  
  keyResults: [KeyResultSchema],
  reviewCycle: { type: String, required: true, index: true }, // e.g. "Q1_2026", "H1_2026"
  progress: { type: Number, default: 0, min: 0, max: 100 }
}, {
  timestamps: true
});

// Auto-calculate total OKR progress based on Key Results before saving
OKRGoalSchema.pre('save', function (next) {
  if (this.keyResults && this.keyResults.length > 0) {
    let totalProgress = 0;
    this.keyResults.forEach(kr => {
      if (kr.targetValue > 0) {
        const krProgress = Math.min((kr.currentValue / kr.targetValue) * 100, 100);
        totalProgress += krProgress;
      }
    });
    this.progress = Math.round(totalProgress / this.keyResults.length);
  } else {
    this.progress = 0;
  }
  next();
});

module.exports = mongoose.model('OKRGoal', OKRGoalSchema);
