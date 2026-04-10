const mongoose = require('mongoose');

const insurerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    irdaiRegistration: {
      type: String,
      unique: true,
      sparse: true,
    },
    registeredAddress: {
      type: String,
    },
    contactEmail: {
      type: String,
      lowercase: true,
      trim: true,
    },
    contactPhone: {
      type: String,
    },
    logoUrl: {
      type: String,
    },
    status: {
      type: String,
      enum: ['onboarding', 'active', 'inactive'],
      default: 'onboarding',
    },
    onboardingSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'OnboardingSession',
    },
    settings: {
      autoApproveThreshold: {
        type: Number,
      },
      minFraudScoreForEscalation: {
        type: Number,
      },
      escalationAmountThreshold: {
        type: Number,
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Insurer', insurerSchema);
