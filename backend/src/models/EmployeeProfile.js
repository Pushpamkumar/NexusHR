const mongoose = require('mongoose');

const BankDetailsSchema = new mongoose.Schema({
  accountNumber: { type: String, required: true },
  ifscCode: { type: String, required: true },
  bankName: { type: String, required: true },
}, { _id: false });

const DocumentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, required: true }, // e.g. "PASSPORT", "PAN", "AADHAAR", "SSN", "OFFER_LETTER"
  cloudinaryUrl: { type: String, required: true },
  expiryDate: { type: Date },
}, { _id: false });

const EmergencyContactSchema = new mongoose.Schema({
  name: { type: String, required: true },
  relationship: { type: String, required: true },
  phone: { type: String, required: true }
}, { _id: false });

const WorkHistorySchema = new mongoose.Schema({
  company: { type: String, required: true },
  role: { type: String, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date }
}, { _id: false });

const ExitChecklistItemSchema = new mongoose.Schema({
  item: { type: String, required: true },
  assignedTo: { type: String, required: true }, // e.g. "MANAGER", "HR", "FINANCE"
  status: { type: String, enum: ['PENDING', 'COMPLETED'], default: 'PENDING' },
  completedAt: { type: Date }
}, { _id: false });

const EmployeeProfileSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, unique: true, index: true }, // References PostgreSQL User ID
  pan: { type: String, sparse: true, index: true }, // Indian PAN, unique but optional
  ssn: { type: String, sparse: true, index: true }, // SSN / National ID, sparse for remote/empty values
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  gender: { type: String, required: true },
  dateOfBirth: { type: Date, required: true },
  phone: { type: String, required: true },
  personalEmail: { type: String, required: true },
  
  department: { type: String, required: true, index: true },
  managerId: { type: String, required: true, index: true }, // References PostgreSQL User ID of manager
  status: {
    type: String,
    enum: ['ONBOARDING', 'ACTIVE', 'TRANSFER', 'PROMOTION', 'OFFBOARDING', 'TERMINATED'],
    default: 'ONBOARDING',
    index: true
  },
  
  joiningDate: { type: Date, required: true },
  terminationDate: { type: Date },
  
  bankDetails: { type: BankDetailsSchema, required: true },
  emergencyContacts: [EmergencyContactSchema],
  workHistory: [WorkHistorySchema],
  documents: [DocumentSchema],
  
  // Exit checklist metadata for the final working days
  exitChecklist: {
    isTriggered: { type: Boolean, default: false },
    triggeredAt: { type: Date },
    items: [ExitChecklistItemSchema]
  },
  
  // Field-level locking helper: track if certain PII fields are locked for editing
  lockedFields: { type: [String], default: [] }
}, {
  timestamps: true
});

// Compound unique detection to prevent duplicate PAN or SSN at database level
EmployeeProfileSchema.path('pan').validate(async function (value) {
  if (!value) return true;
  const count = await this.constructor.countDocuments({ pan: value, _id: { $ne: this._id } });
  return count === 0;
}, 'PAN number must be unique.');

EmployeeProfileSchema.path('ssn').validate(async function (value) {
  if (!value) return true;
  const count = await this.constructor.countDocuments({ ssn: value, _id: { $ne: this._id } });
  return count === 0;
}, 'SSN number must be unique.');

module.exports = mongoose.model('EmployeeProfile', EmployeeProfileSchema);
