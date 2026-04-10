const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema(
  {
    insurerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Insurer',
      required: true,
    },
    policyProductId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PolicyProduct',
      required: true,
    },
    policyNumber: {
      type: String,
      required: true,
      trim: true,
    },
    customerId: {
      type: String,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    dob: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
    },
    relationship: {
      type: String,
      enum: ['self', 'spouse', 'child', 'parent', 'other'],
    },
    contactPhone: {
      type: String,
    },
    contactEmail: {
      type: String,
      lowercase: true,
      trim: true,
    },
    address: {
      type: String,
    },
    planName: {
      type: String,
    },
    sumInsured: {
      type: Number,
    },
    policyStartDate: {
      type: Date,
    },
    policyEndDate: {
      type: Date,
    },
    preExistingConditions: {
      type: [String],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

memberSchema.index({ insurerId: 1, policyNumber: 1 });
memberSchema.index({ name: 'text' });
memberSchema.index({ policyProductId: 1 });

module.exports = mongoose.model('Member', memberSchema);
