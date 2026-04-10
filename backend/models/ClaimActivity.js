const mongoose = require('mongoose');

const claimActivitySchema = new mongoose.Schema({
  claimId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Claim',
    required: true,
  },
  activityType: {
    type: String,
    enum: [
      'claim_created',
      'documents_uploaded',
      'ai_pipeline_started',
      'ai_pipeline_completed',
      'omniocr_completed',
      'doccomplete_completed',
      'policybrain_completed',
      'fraudshield_completed',
      'auto_assigned',
      'manually_assigned',
      'reassigned',
      'status_changed',
      'phase_changed',
      'approved',
      'rejected',
      'adjusted',
      'queried',
      'query_responded',
      'escalated',
      'override_applied',
      'sla_warning',
      'sla_breached',
      'documents_added',
      'ai_rerun',
    ],
  },
  performedById: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  details: {
    type: Object,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

claimActivitySchema.index({ claimId: 1, timestamp: -1 });

module.exports = mongoose.model('ClaimActivity', claimActivitySchema);
