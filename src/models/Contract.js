const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const contractSchema = new mongoose.Schema({
  contractNumber: {
    type: String,
    unique: true,
    default: () => `AGR-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`
  },
  landId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Land',
    required: true
  },
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Contract terms
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required'],
    validate: {
      validator: function(v) {
        return v > this.startDate;
      },
      message: 'End date must be after start date'
    }
  },
  totalAmount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'NGN'
  },
  paymentTerms: {
    type: String,
    enum: ['full_upfront', 'half_upfront', 'quarterly', 'monthly'],
    default: 'full_upfront'
  },
  intendedCrop: String,
  specialConditions: String,
  // Status lifecycle
  status: {
    type: String,
    enum: ['pending', 'approved', 'active', 'completed', 'rejected', 'disputed', 'cancelled'],
    default: 'pending'
  },
  // Approval tracking
  approvedAt: Date,
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectedAt: Date,
  rejectionReason: String,
  // Dispute tracking
  dispute: {
    isDisputed: { type: Boolean, default: false },
    filedAt: Date,
    filedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: String,
    resolution: String,
    resolvedAt: Date,
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  // Payment tracking
  payments: [{
    amount: Number,
    paidAt: { type: Date, default: Date.now },
    method: { type: String, enum: ['bank_transfer', 'cash', 'mobile_money', 'online'] },
    reference: String,
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],
  // Activity log
  activityLog: [{
    action: String,
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
    note: String
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
contractSchema.index({ farmerId: 1, status: 1 });
contractSchema.index({ ownerId: 1, status: 1 });
contractSchema.index({ landId: 1, status: 1 });

// Virtual: duration in months
contractSchema.virtual('durationMonths').get(function() {
  if (!this.startDate || !this.endDate) return null;
  const diff = this.endDate - this.startDate;
  return Math.round(diff / (1000 * 60 * 60 * 24 * 30));
});

// Virtual: total paid
contractSchema.virtual('totalPaid').get(function() {
  return this.payments.reduce((sum, p) => sum + (p.amount || 0), 0);
});

// Method: log an activity
contractSchema.methods.addActivity = function(action, userId, note = '') {
  this.activityLog.push({ action, performedBy: userId, note });
};

module.exports = mongoose.model('Contract', contractSchema);
