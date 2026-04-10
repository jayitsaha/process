const mongoose = require('mongoose');

const onboardingSessionSchema = new mongoose.Schema(
  {
    insurerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Insurer',
    },
    policyProductId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PolicyProduct',
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'abandoned'],
      default: 'in_progress',
    },
    currentStep: {
      type: String,
      enum: [
        'company_details',
        'policy_upload',
        'rule_review',
        'configuration',
        'hospital_network',
        'member_upload',
        'confirmation',
      ],
      default: 'company_details',
    },
    chatHistory: [
      {
        role: {
          type: String,
          enum: ['assistant', 'user', 'system'],
        },
        content: {
          type: String,
        },
        timestamp: {
          type: Date,
        },
        metadata: {
          type: Object,
        },
      },
    ],
    extractedData: {
      companyDetails: {
        type: Object,
      },
      policyRules: {
        type: Object,
      },
      configuration: {
        type: Object,
      },
      hospitalNetwork: [
        {
          type: mongoose.Schema.Types.ObjectId,
        },
      ],
      memberCount: {
        type: Number,
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('OnboardingSession', onboardingSessionSchema);
