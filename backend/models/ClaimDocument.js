const mongoose = require('mongoose');

const claimDocumentSchema = new mongoose.Schema(
  {
    claimId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Claim',
      required: true,
    },
    fileName: {
      type: String,
    },
    originalName: {
      type: String,
    },
    filePath: {
      type: String,
    },
    mimeType: {
      type: String,
    },
    fileSize: {
      type: Number,
    },
    documentType: {
      type: String,
      enum: [
        'hospital_bill',
        'discharge_summary',
        'investigation_report',
        'prescription',
        'id_proof',
        'policy_card',
        'referral_letter',
        'pre_auth_form',
        'claim_form',
        'fir_copy',
        'medico_legal_report',
        'other',
        'unclassified',
      ],
      default: 'unclassified',
    },
    classificationConfidence: {
      type: Number,
    },
    ocrExtractedText: {
      type: String,
    },
    ocrStructuredData: {
      type: Object,
    },
    uploadedById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    uploadPhase: {
      type: String,
      enum: ['pre_auth', 'final_claim', 'query_response'],
    },
  },
  { timestamps: true }
);

claimDocumentSchema.index({ claimId: 1 });

module.exports = mongoose.model('ClaimDocument', claimDocumentSchema);
