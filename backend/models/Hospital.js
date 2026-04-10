const mongoose = require('mongoose');

const hospitalSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    rohiniId: {
      type: String,
      unique: true,
      sparse: true,
    },
    address: {
      type: String,
    },
    city: {
      type: String,
    },
    state: {
      type: String,
    },
    pincode: {
      type: String,
    },
    type: {
      type: String,
      enum: ['private', 'government', 'trust'],
    },
    tier: {
      type: String,
      enum: ['tier1', 'tier2', 'tier3'],
    },
    specialities: [String],
    bedCount: {
      type: Number,
    },
    avgBillingPerDay: {
      type: Number,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    empanelledInsurers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Insurer',
      },
    ],
  },
  { timestamps: true }
);

hospitalSchema.index({ name: 'text', city: 'text' });
hospitalSchema.index({ empanelledInsurers: 1 });

module.exports = mongoose.model('Hospital', hospitalSchema);
