const mongoose = require('mongoose');

const policyProductSchema = new mongoose.Schema(
  {
    insurerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Insurer',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    policyType: {
      type: String,
      enum: ['individual', 'family_floater', 'group'],
    },
    policyPdfPath: {
      type: String,
    },
    policyPdfOriginalName: {
      type: String,
    },
    status: {
      type: String,
      enum: ['extracting', 'review', 'active', 'inactive'],
      default: 'extracting',
    },
    version: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true }
);

policyProductSchema.index({ insurerId: 1 });

module.exports = mongoose.model('PolicyProduct', policyProductSchema);
