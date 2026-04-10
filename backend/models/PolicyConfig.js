const mongoose = require('mongoose');

const policyConfigSchema = new mongoose.Schema(
  {
    policyProductId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PolicyProduct',
      required: true,
    },
    insurerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Insurer',
      required: true,
    },
    version: {
      type: Number,
      default: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    rules: {
      sumInsuredTiers: [
        {
          tierName: String,
          minAmount: Number,
          maxAmount: Number,
        },
      ],
      roomRentLimits: [
        {
          tierName: String,
          limitType: String,
          value: Number,
          icuMultiplier: Number,
        },
      ],
      coPay: [
        {
          condition: String,
          percentage: Number,
        },
      ],
      waitingPeriods: [
        {
          condition: String,
          durationMonths: Number,
          details: String,
        },
      ],
      exclusions: [
        {
          code: String,
          description: String,
          category: {
            type: String,
            // AI may return varying values, so no strict enum
          },
        },
      ],
      subLimits: [
        {
          procedureCategory: String,
          maxAmount: Number,
          percentage: Number,
          details: String,
        },
      ],
      daycareProcedures: [
        {
          code: String,
          name: String,
          maxAmount: Number,
        },
      ],
      preAuthRequirements: {
        mandatoryForAll: Boolean,
        bypassThreshold: Number,
        documentsRequired: [String],
      },
      claimDocumentChecklist: {
        preAuth: [
          {
            docType: String,
            mandatory: Boolean,
          },
        ],
        finalClaim: [
          {
            docType: String,
            mandatory: Boolean,
          },
        ],
      },
    },
    rawExtractionJson: {
      type: Object,
    },
    confirmedByInsurer: {
      type: Boolean,
      default: false,
    },
    confirmedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

policyConfigSchema.index({ policyProductId: 1, isActive: 1 });
policyConfigSchema.index({ insurerId: 1 });

module.exports = mongoose.model('PolicyConfig', policyConfigSchema);
