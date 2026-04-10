const cron = require('node-cron');
const Claim = require('../models/Claim');
const ClaimActivity = require('../models/ClaimActivity');
const socketEmitter = require('./socketEmitter');

function startSLATracker() {
  // Run every 30 seconds
  cron.schedule('*/30 * * * * *', async () => {
    try {
      const activeStatuses = ['ready_for_review', 'in_review'];
      const claims = await Claim.find({
        phase: 'pre_auth',
        status: { $in: activeStatuses },
        'sla.deadline': { $exists: true },
        'sla.isBreached': { $ne: true }
      });

      const now = new Date();

      for (const claim of claims) {
        const remaining = claim.sla.deadline - now;

        // SLA Warning at 15 minutes
        if (remaining < 15 * 60 * 1000 && remaining > 0) {
          if (!claim.tags?.includes('sla_critical')) {
            claim.tags = [...new Set([...(claim.tags || []), 'sla_critical'])];
            await claim.save();
            socketEmitter.emitSLAWarning(claim);
            await ClaimActivity.create({
              claimId: claim._id,
              activityType: 'sla_warning',
              details: { remainingMs: remaining }
            });
          }
        }

        // SLA Breach
        if (remaining <= 0) {
          claim.sla.isBreached = true;
          claim.sla.breachedAt = now;
          claim.tags = [...new Set([...(claim.tags || []), 'sla_breached'])];
          await claim.save();
          socketEmitter.emitSLABreached(claim);
          await ClaimActivity.create({
            claimId: claim._id,
            activityType: 'sla_breached',
            details: { deadline: claim.sla.deadline }
          });
        }
      }
    } catch (error) {
      console.error('SLA Tracker error:', error);
    }
  });

  console.log('SLA Tracker started (every 30s)');
}

module.exports = { startSLATracker };
