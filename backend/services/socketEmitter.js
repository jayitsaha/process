let io = null;

const socketEmitter = {
  setIO(socketIO) {
    io = socketIO;
  },

  emitToUser(userId, event, data) {
    try { if (io) io.to(`user:${userId}`).emit(event, data); } catch(e) {}
  },

  emitToRole(role, event, data) {
    try { if (io) io.to(`role:${role}`).emit(event, data); } catch(e) {}
  },

  emitClaimCreated(claim) {
    this.emitToRole('tpa_manager', 'claim:created', {
      claimId: claim._id, claimNumber: claim.claimNumber,
      phase: claim.phase, status: claim.status,
      insurerId: claim.insurerId
    });
  },

  emitProcessingStarted(claim) {
    this.emitToUser(claim.submittedById, 'claim:processing_started', {
      claimId: claim._id, claimNumber: claim.claimNumber, status: 'ai_processing'
    });
  },

  emitProcessingCompleted(claim) {
    this.emitToUser(claim.submittedById, 'claim:processing_completed', {
      claimId: claim._id, claimNumber: claim.claimNumber, status: claim.status
    });
    this.emitToRole('tpa_manager', 'claim:processing_completed', {
      claimId: claim._id, claimNumber: claim.claimNumber, status: claim.status
    });
  },

  emitClaimAssigned(claim, processorId) {
    this.emitToUser(processorId, 'claim:assigned', {
      claimId: claim._id, claimNumber: claim.claimNumber,
      phase: claim.phase, status: claim.status
    });
  },

  emitStatusChanged(claim, oldStatus, newStatus) {
    if (claim.assignedProcessorId) {
      this.emitToUser(claim.assignedProcessorId, 'claim:status_changed', {
        claimId: claim._id, claimNumber: claim.claimNumber, oldStatus, newStatus
      });
    }
    this.emitToRole('tpa_manager', 'claim:status_changed', {
      claimId: claim._id, claimNumber: claim.claimNumber, oldStatus, newStatus
    });
  },

  emitSLAWarning(claim) {
    if (claim.assignedProcessorId) {
      this.emitToUser(claim.assignedProcessorId, 'claim:sla_warning', {
        claimId: claim._id, claimNumber: claim.claimNumber
      });
    }
    this.emitToRole('tpa_manager', 'claim:sla_warning', {
      claimId: claim._id, claimNumber: claim.claimNumber
    });
  },

  emitSLABreached(claim) {
    this.emitToRole('tpa_manager', 'claim:sla_breached', {
      claimId: claim._id, claimNumber: claim.claimNumber
    });
  },

  emitQueryRaised(claim, intakeOperatorId) {
    this.emitToUser(intakeOperatorId, 'claim:query_raised', {
      claimId: claim._id, claimNumber: claim.claimNumber
    });
  },

  emitQueryResponded(claim, processorId) {
    this.emitToUser(processorId, 'claim:query_responded', {
      claimId: claim._id, claimNumber: claim.claimNumber
    });
  },

  emitEscalated(claim) {
    this.emitToRole('tpa_manager', 'claim:escalated', {
      claimId: claim._id, claimNumber: claim.claimNumber
    });
  },

  emitDecision(claim) {
    this.emitToRole('tpa_manager', 'claim:decision', {
      claimId: claim._id, claimNumber: claim.claimNumber,
      decision: claim.decision
    });
    if (claim.submittedById) {
      this.emitToUser(claim.submittedById, 'claim:decision', {
        claimId: claim._id, claimNumber: claim.claimNumber,
        decision: claim.decision
      });
    }
  },

  emitDashboardUpdate(stats) {
    this.emitToRole('tpa_manager', 'dashboard:update', stats);
  },

  // Aliases used by claim controller
  claimCreated(claim) { this.emitClaimCreated(claim); },
  claimUpdated(claim) { this.emitStatusChanged(claim, '', claim.status); this.emitDecision(claim); },
  claimAssigned(claim, processorId) { this.emitClaimAssigned(claim, processorId); },
  claimEscalated(claim) { this.emitEscalated(claim); },
  queryRaised(claim, query) { if (claim.submittedById) this.emitQueryRaised(claim, claim.submittedById.toString()); },
  toUser(userId, event, data) { this.emitToUser(userId, event, data); },
};

module.exports = socketEmitter;
