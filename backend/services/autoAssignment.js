const User = require('../models/User');
const Claim = require('../models/Claim');
const ClaimActivity = require('../models/ClaimActivity');
const socketEmitter = require('./socketEmitter');

async function autoAssignClaim(claim) {
  try {
    // Get all active processors
    const processors = await User.find({ role: 'tpa_processor', isActive: true });
    if (processors.length === 0) return null;

    // Count active claims per processor
    const activeStatuses = ['ready_for_review', 'in_review', 'query_raised'];
    const processorLoads = await Promise.all(
      processors.map(async (proc) => {
        const activeClaims = await Claim.countDocuments({
          assignedProcessorId: proc._id,
          status: { $in: activeStatuses }
        });
        const slaCritical = await Claim.countDocuments({
          assignedProcessorId: proc._id,
          status: { $in: activeStatuses },
          phase: 'pre_auth',
          tags: 'sla_critical'
        });
        return {
          processor: proc,
          loadScore: activeClaims * 1 + slaCritical * 3
        };
      })
    );

    // Sort by load score (lowest first)
    processorLoads.sort((a, b) => a.loadScore - b.loadScore);

    // Check if fraud-flagged - assign to manager or senior
    const fraudScore = claim.aiResults?.fraudShield?.riskScore || 0;
    let assignee;

    if (fraudScore >= 70) {
      // Assign to manager
      const manager = await User.findOne({ role: 'tpa_manager', isActive: true });
      assignee = manager || processorLoads[0].processor;
    } else {
      assignee = processorLoads[0].processor;
    }

    // Update claim
    claim.assignedProcessorId = assignee._id;
    claim.assignedAt = new Date();
    await claim.save();

    // Log activity
    await ClaimActivity.create({
      claimId: claim._id,
      activityType: 'auto_assigned',
      details: {
        processorId: assignee._id,
        processorName: assignee.name,
        loadScore: processorLoads.find(p => p.processor._id.equals(assignee._id))?.loadScore || 0
      }
    });

    // Emit socket event
    socketEmitter.emitClaimAssigned(claim, assignee._id.toString());

    return assignee;
  } catch (error) {
    console.error('Auto-assignment error:', error);
    return null;
  }
}

module.exports = { autoAssignClaim };
