const mongoose = require('mongoose');
const User = require('../models/User');
const Claim = require('../models/Claim');
const ApiResponse = require('../utils/apiResponse');

// ---------- getWorkload (all processors' current stats) ----------
exports.getWorkload = async (req, res) => {
  try {
    const processors = await User.find({ role: 'tpa_processor', isActive: true })
      .select('name email');

    const workloadData = await Promise.all(
      processors.map(async (processor) => {
        const [activeClaims, totalDecided, avgDecisionTime, slaBreaches] = await Promise.all([
          // Active claims count by status
          Claim.aggregate([
            {
              $match: {
                assignedProcessorId: processor._id,
                status: { $in: ['ready_for_review', 'in_review', 'pending_docs', 'query_raised'] },
              },
            },
            { $group: { _id: '$status', count: { $sum: 1 } } },
          ]),
          // Total decided
          Claim.countDocuments({
            assignedProcessorId: processor._id,
            status: { $in: ['approved', 'rejected', 'pre_auth_approved', 'settled'] },
          }),
          // Average decision time (last 30 days)
          Claim.aggregate([
            {
              $match: {
                assignedProcessorId: processor._id,
                'decision.decidedAt': {
                  $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
                },
              },
            },
            {
              $project: {
                decisionTimeMs: { $subtract: ['$decision.decidedAt', '$assignedAt'] },
              },
            },
            { $group: { _id: null, avgMs: { $avg: '$decisionTimeMs' } } },
          ]),
          // SLA breaches
          Claim.countDocuments({
            assignedProcessorId: processor._id,
            'sla.isBreached': true,
          }),
        ]);

        const statusMap = {};
        let totalActive = 0;
        activeClaims.forEach((s) => {
          statusMap[s._id] = s.count;
          totalActive += s.count;
        });

        return {
          processor: { _id: processor._id, name: processor.name, email: processor.email },
          activeClaims: totalActive,
          activeByStatus: statusMap,
          totalDecided,
          avgDecisionTimeHours: avgDecisionTime[0]
            ? Math.round(avgDecisionTime[0].avgMs / 3600000 * 10) / 10
            : 0,
          slaBreaches,
        };
      })
    );

    // Sort by active claims ascending (least loaded first)
    workloadData.sort((a, b) => a.activeClaims - b.activeClaims);

    return ApiResponse.success(res, workloadData);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getPerformance (single processor's detailed stats) ----------
exports.getPerformance = async (req, res) => {
  try {
    const processorId = req.params.id;
    const processor = await User.findOne({ _id: processorId, role: 'tpa_processor' })
      .select('name email');
    if (!processor) return ApiResponse.error(res, 'Processor not found', 404);

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalProcessed,
      last30Days,
      last7Days,
      byOutcome,
      byPhase,
      avgProcessingTime,
      slaCompliance,
      dailyTrend,
    ] = await Promise.all([
      // Total lifetime processed
      Claim.countDocuments({
        assignedProcessorId: processorId,
        status: { $in: ['approved', 'rejected', 'pre_auth_approved', 'settled'] },
      }),
      // Last 30 days
      Claim.countDocuments({
        assignedProcessorId: processorId,
        'decision.decidedAt': { $gte: thirtyDaysAgo },
      }),
      // Last 7 days
      Claim.countDocuments({
        assignedProcessorId: processorId,
        'decision.decidedAt': { $gte: sevenDaysAgo },
      }),
      // By outcome
      Claim.aggregate([
        {
          $match: {
            assignedProcessorId: new mongoose.Types.ObjectId(processorId),
            'decision.action': { $exists: true },
          },
        },
        { $group: { _id: '$decision.action', count: { $sum: 1 } } },
      ]),
      // By phase
      Claim.aggregate([
        {
          $match: {
            assignedProcessorId: new mongoose.Types.ObjectId(processorId),
            'decision.decidedAt': { $exists: true },
          },
        },
        { $group: { _id: '$phase', count: { $sum: 1 } } },
      ]),
      // Avg processing time
      Claim.aggregate([
        {
          $match: {
            assignedProcessorId: new mongoose.Types.ObjectId(processorId),
            'decision.decidedAt': { $gte: thirtyDaysAgo },
            assignedAt: { $exists: true },
          },
        },
        {
          $project: {
            processingTimeMs: { $subtract: ['$decision.decidedAt', '$assignedAt'] },
          },
        },
        {
          $group: {
            _id: null,
            avgMs: { $avg: '$processingTimeMs' },
            minMs: { $min: '$processingTimeMs' },
            maxMs: { $max: '$processingTimeMs' },
          },
        },
      ]),
      // SLA compliance rate
      Claim.aggregate([
        {
          $match: {
            assignedProcessorId: new mongoose.Types.ObjectId(processorId),
            'decision.decidedAt': { $gte: thirtyDaysAgo },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            breached: { $sum: { $cond: ['$sla.isBreached', 1, 0] } },
          },
        },
      ]),
      // Daily trend (last 14 days)
      Claim.aggregate([
        {
          $match: {
            assignedProcessorId: new mongoose.Types.ObjectId(processorId),
            'decision.decidedAt': { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$decision.decidedAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const outcomeMap = {};
    byOutcome.forEach((o) => { outcomeMap[o._id] = o.count; });

    const phaseMap = {};
    byPhase.forEach((p) => { phaseMap[p._id] = p.count; });

    const processingTime = avgProcessingTime[0] || { avgMs: 0, minMs: 0, maxMs: 0 };
    const sla = slaCompliance[0] || { total: 0, breached: 0 };

    return ApiResponse.success(res, {
      processor: { _id: processor._id, name: processor.name, email: processor.email },
      totalProcessed,
      last30Days,
      last7Days,
      byOutcome: outcomeMap,
      byPhase: phaseMap,
      processingTime: {
        avgHours: Math.round(processingTime.avgMs / 3600000 * 10) / 10,
        minHours: Math.round(processingTime.minMs / 3600000 * 10) / 10,
        maxHours: Math.round(processingTime.maxMs / 3600000 * 10) / 10,
      },
      slaCompliance: {
        total: sla.total,
        breached: sla.breached,
        complianceRate: sla.total > 0
          ? Math.round(((sla.total - sla.breached) / sla.total) * 100 * 10) / 10
          : 100,
      },
      dailyTrend,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};
