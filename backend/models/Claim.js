const mongoose = require('mongoose');

const aiStatusEnum = ['pending', 'processing', 'completed', 'error'];

const claimSchema = new mongoose.Schema(
  {
    claimNumber: {
      type: String,
      unique: true,
    },
    phase: {
      type: String,
      enum: ['pre_auth', 'final_claim'],
      required: true,
    },
    status: {
      type: String,
      enum: [
        'intake',
        'ai_processing',
        'pending_docs',
        'ready_for_review',
        'in_review',
        'query_raised',
        'approved',
        'rejected',
        'escalated',
        'pre_auth_approved',
        'settled',
      ],
      default: 'intake',
    },

    // Relationships
    insurerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Insurer',
      required: true,
    },
    policyProductId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PolicyProduct',
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
    },
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
    },
    linkedPreAuthClaimId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Claim',
      default: null,
    },

    // Assignment
    assignedProcessorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedAt: {
      type: Date,
    },
    submittedById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Patient Info
    patientInfo: {
      name: { type: String },
      age: { type: Number },
      gender: { type: String },
      policyNumber: { type: String },
      memberId: { type: String },
    },

    // Clinical Info
    clinicalInfo: {
      provisionalDiagnosis: { type: String },
      finalDiagnosis: { type: String },
      icdCodes: [
        {
          code: { type: String },
          description: { type: String },
        },
      ],
      procedureCodes: [
        {
          code: { type: String },
          description: { type: String },
        },
      ],
      admissionDate: { type: Date },
      dischargeDate: { type: Date },
      lengthOfStay: { type: Number },
      roomType: { type: String },
      treatingDoctor: { type: String },
    },

    // Financial Info
    financialInfo: {
      estimatedAmount: { type: Number },
      claimedAmount: { type: Number },
      approvedAmount: { type: Number },
      preAuthApprovedAmount: { type: Number },
      lineItems: [
        {
          description: { type: String },
          category: { type: String },
          amount: { type: Number },
          approvedAmount: { type: Number },
          remarks: { type: String },
        },
      ],
      coPay: {
        percentage: { type: Number },
        amount: { type: Number },
      },
      deductions: [
        {
          reason: { type: String },
          amount: { type: Number },
        },
      ],
      settlementAmount: { type: Number },
    },

    // AI Results
    aiResults: {
      omniOcr: {
        status: { type: String, enum: aiStatusEnum, default: 'pending' },
        extractedData: { type: Object },
        confidence: { type: Number },
        processedAt: { type: Date },
        latencyMs: { type: Number },
      },
      docComplete: {
        status: { type: String, enum: aiStatusEnum, default: 'pending' },
        classifiedDocuments: [
          {
            documentId: { type: mongoose.Schema.Types.ObjectId },
            classifiedType: { type: String },
            confidence: { type: Number },
          },
        ],
        checklist: [
          {
            docType: { type: String },
            required: { type: Boolean },
            present: { type: Boolean },
            documentId: { type: mongoose.Schema.Types.ObjectId },
          },
        ],
        missingDocuments: [String],
        completenessScore: { type: Number },
        processedAt: { type: Date },
        latencyMs: { type: Number },
      },
      policyBrain: {
        status: { type: String, enum: aiStatusEnum, default: 'pending' },
        verdict: {
          type: String,
          enum: ['covered', 'not_covered', 'partial', 'review_required'],
        },
        reasoning: { type: String },
        clauseReferences: [
          {
            clauseId: { type: String },
            text: { type: String },
          },
        ],
        applicableSubLimits: [
          {
            category: { type: String },
            limit: { type: mongoose.Schema.Types.Mixed },
          },
        ],
        waitingPeriodCheck: {
          passed: { type: mongoose.Schema.Types.Mixed },
          details: { type: String },
        },
        coPayApplicable: {
          applicable: { type: mongoose.Schema.Types.Mixed },
          percentage: { type: mongoose.Schema.Types.Mixed },
          reason: { type: String },
        },
        recommendedAmount: { type: Number },
        settlementBreakdown: [
          {
            lineItem: { type: String },
            claimed: { type: Number },
            allowed: { type: Number },
            reason: { type: String },
          },
        ],
        processedAt: { type: Date },
        latencyMs: { type: Number },
      },
      fraudShield: {
        status: { type: String, enum: aiStatusEnum, default: 'pending' },
        riskScore: { type: Number },
        riskLevel: {
          type: String,
          enum: ['low', 'medium', 'high', 'critical'],
        },
        triggeredRules: [
          {
            ruleId: { type: String },
            ruleName: { type: String },
            severity: {
              type: String,
              enum: ['low', 'medium', 'high', 'critical'],
            },
            details: { type: String },
          },
        ],
        processedAt: { type: Date },
        latencyMs: { type: Number },
      },
      summary: { type: String },
      recommendation: {
        action: {
          type: String,
          enum: ['approve', 'reject', 'review', 'query'],
        },
        amount: { type: Number },
        reasoning: { type: String },
      },
      pipelineStartedAt: { type: Date },
      pipelineCompletedAt: { type: Date },
      totalLatencyMs: { type: Number },
    },

    // SLA
    sla: {
      deadline: { type: Date },
      isBreached: { type: Boolean, default: false },
      breachedAt: { type: Date },
    },

    // Decision
    decision: {
      action: {
        type: String,
        enum: ['approved', 'rejected', 'adjusted', 'queried', 'escalated'],
      },
      decidedById: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      decidedAt: { type: Date },
      approvedAmount: { type: Number },
      rejectionReason: { type: String },
      comments: { type: String },
      isOverride: { type: Boolean, default: false },
    },

    // Queries
    queries: [
      {
        queryId: {
          type: mongoose.Schema.Types.ObjectId,
          default: () => new mongoose.Types.ObjectId(),
        },
        queryType: {
          type: String,
          enum: ['missing_doc', 'clarification', 'cost_justification'],
        },
        raisedById: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        raisedAt: { type: Date },
        message: { type: String },
        responses: [
          {
            respondedById: {
              type: mongoose.Schema.Types.ObjectId,
              ref: 'User',
            },
            respondedAt: { type: Date },
            message: { type: String },
            attachments: [
              {
                fileName: { type: String },
                filePath: { type: String },
              },
            ],
          },
        ],
        status: {
          type: String,
          enum: ['open', 'responded', 'resolved'],
          default: 'open',
        },
      },
    ],

    // Tags
    tags: [String],
  },
  { timestamps: true }
);

// Indexes
claimSchema.index({ insurerId: 1, status: 1 });
claimSchema.index({ assignedProcessorId: 1, status: 1 });
claimSchema.index({ submittedById: 1 });
claimSchema.index({ phase: 1, status: 1 });
claimSchema.index({ 'sla.deadline': 1 });
claimSchema.index({ linkedPreAuthClaimId: 1 });
claimSchema.index({ createdAt: -1 });
claimSchema.index({
  'patientInfo.name': 'text',
  'patientInfo.policyNumber': 'text',
  claimNumber: 'text',
});

module.exports = mongoose.model('Claim', claimSchema);
