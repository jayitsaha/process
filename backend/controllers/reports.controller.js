const mongoose = require('mongoose');
const axios = require('axios');
const Claim = require('../models/Claim');
const Insurer = require('../models/Insurer');
const Member = require('../models/Member');
const PolicyProduct = require('../models/PolicyProduct');
const ApiResponse = require('../utils/apiResponse');
const { AI_SERVICE_URL } = require('../config/env');

// ---------- getInsurerReport ----------
exports.getInsurerReport = async (req, res) => {
  try {
    const { insurerId } = req.params;
    const { dateFrom, dateTo } = req.query;

    const insurer = await Insurer.findById(insurerId);
    if (!insurer) return ApiResponse.error(res, 'Insurer not found', 404);

    // Scope check for insurer admins
    if (req.user.role === 'insurer_admin' &&
        insurerId !== req.user.insurerId?.toString()) {
      return ApiResponse.error(res, 'Access denied', 403);
    }

    const dateFilter = {};
    if (dateFrom) dateFilter.$gte = new Date(dateFrom);
    if (dateTo) dateFilter.$lte = new Date(dateTo);
    const matchStage = { insurerId: new mongoose.Types.ObjectId(insurerId) };
    if (dateFrom || dateTo) matchStage.createdAt = dateFilter;

    const [
      totalClaims,
      statusBreakdown,
      financialSummary,
      topHospitals,
      topDiagnoses,
      monthlyTrend,
      avgTat,
      slaStats,
    ] = await Promise.all([
      Claim.countDocuments(matchStage),

      Claim.aggregate([
        { $match: matchStage },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),

      Claim.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalClaimed: { $sum: '$financialInfo.claimedAmount' },
            totalApproved: { $sum: '$financialInfo.approvedAmount' },
            totalSettled: { $sum: '$financialInfo.settlementAmount' },
            avgClaimedAmount: { $avg: '$financialInfo.claimedAmount' },
            avgApprovedAmount: { $avg: '$financialInfo.approvedAmount' },
          },
        },
      ]),

      Claim.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$hospitalId',
            count: { $sum: 1 },
            totalClaimed: { $sum: '$financialInfo.claimedAmount' },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'hospitals',
            localField: '_id',
            foreignField: '_id',
            as: 'hospital',
          },
        },
        { $unwind: '$hospital' },
        {
          $project: {
            hospitalName: '$hospital.name',
            city: '$hospital.city',
            count: 1,
            totalClaimed: 1,
          },
        },
      ]),

      Claim.aggregate([
        { $match: { ...matchStage, 'clinicalInfo.provisionalDiagnosis': { $exists: true, $ne: '' } } },
        {
          $group: {
            _id: '$clinicalInfo.provisionalDiagnosis',
            count: { $sum: 1 },
            totalClaimed: { $sum: '$financialInfo.claimedAmount' },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      Claim.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
            totalClaimed: { $sum: '$financialInfo.claimedAmount' },
            totalApproved: { $sum: '$financialInfo.approvedAmount' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),

      Claim.aggregate([
        {
          $match: {
            ...matchStage,
            'decision.decidedAt': { $exists: true },
          },
        },
        {
          $project: {
            tatMs: { $subtract: ['$decision.decidedAt', '$createdAt'] },
          },
        },
        {
          $group: {
            _id: null,
            avgTatMs: { $avg: '$tatMs' },
            minTatMs: { $min: '$tatMs' },
            maxTatMs: { $max: '$tatMs' },
          },
        },
      ]),

      Claim.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            breached: { $sum: { $cond: ['$sla.isBreached', 1, 0] } },
          },
        },
      ]),
    ]);

    const statusMap = {};
    statusBreakdown.forEach((s) => { statusMap[s._id] = s.count; });

    const financial = financialSummary[0] || {
      totalClaimed: 0, totalApproved: 0, totalSettled: 0,
      avgClaimedAmount: 0, avgApprovedAmount: 0,
    };

    const tat = avgTat[0] || { avgTatMs: 0, minTatMs: 0, maxTatMs: 0 };
    const sla = slaStats[0] || { total: 0, breached: 0 };

    return ApiResponse.success(res, {
      insurer: { _id: insurer._id, name: insurer.name },
      totalClaims,
      byStatus: statusMap,
      financial: {
        totalClaimed: financial.totalClaimed,
        totalApproved: financial.totalApproved,
        totalSettled: financial.totalSettled,
        avgClaimedAmount: Math.round(financial.avgClaimedAmount || 0),
        avgApprovedAmount: Math.round(financial.avgApprovedAmount || 0),
        claimRatio: financial.totalClaimed > 0
          ? Math.round((financial.totalApproved / financial.totalClaimed) * 100 * 10) / 10
          : 0,
      },
      topHospitals,
      topDiagnoses,
      monthlyTrend,
      turnaroundTime: {
        avgHours: Math.round(tat.avgTatMs / 3600000 * 10) / 10,
        minHours: Math.round(tat.minTatMs / 3600000 * 10) / 10,
        maxHours: Math.round(tat.maxTatMs / 3600000 * 10) / 10,
      },
      slaCompliance: {
        total: sla.total,
        breached: sla.breached,
        complianceRate: sla.total > 0
          ? Math.round(((sla.total - sla.breached) / sla.total) * 100 * 10) / 10
          : 100,
      },
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getPipelineData ----------
exports.getPipelineData = async (req, res) => {
  try {
    const { insurerId, dateFrom, dateTo } = req.query;
    const matchStage = {};
    if (insurerId) matchStage.insurerId = new mongoose.Types.ObjectId(insurerId);
    if (dateFrom || dateTo) {
      matchStage.createdAt = {};
      if (dateFrom) matchStage.createdAt.$gte = new Date(dateFrom);
      if (dateTo) matchStage.createdAt.$lte = new Date(dateTo);
    }

    const pipeline = await Claim.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$financialInfo.claimedAmount' },
        },
      },
    ]);

    // Define the funnel stages
    const funnelOrder = [
      'intake', 'ai_processing', 'pending_docs', 'ready_for_review',
      'in_review', 'query_raised', 'escalated',
      'approved', 'pre_auth_approved', 'rejected', 'settled',
    ];

    const pipelineMap = {};
    pipeline.forEach((p) => { pipelineMap[p._id] = p; });

    const funnel = funnelOrder.map((status) => ({
      status,
      count: pipelineMap[status]?.count || 0,
      totalAmount: pipelineMap[status]?.totalAmount || 0,
    }));

    // AI pipeline latency stats
    const aiLatency = await Claim.aggregate([
      {
        $match: {
          ...matchStage,
          'aiResults.pipelineCompletedAt': { $exists: true },
        },
      },
      {
        $group: {
          _id: null,
          avgTotalMs: { $avg: '$aiResults.totalLatencyMs' },
          avgOcrMs: { $avg: '$aiResults.omniOcr.latencyMs' },
          avgDocMs: { $avg: '$aiResults.docComplete.latencyMs' },
          avgPolicyMs: { $avg: '$aiResults.policyBrain.latencyMs' },
          avgFraudMs: { $avg: '$aiResults.fraudShield.latencyMs' },
          count: { $sum: 1 },
        },
      },
    ]);

    const latency = aiLatency[0] || {};

    return ApiResponse.success(res, {
      funnel,
      aiPipelineLatency: {
        avgTotalMs: Math.round(latency.avgTotalMs || 0),
        avgOcrMs: Math.round(latency.avgOcrMs || 0),
        avgDocCompleteMs: Math.round(latency.avgDocMs || 0),
        avgPolicyBrainMs: Math.round(latency.avgPolicyMs || 0),
        avgFraudShieldMs: Math.round(latency.avgFraudMs || 0),
        sampleSize: latency.count || 0,
      },
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getOverview ----------
exports.getOverview = async (req, res) => {
  try {
    const [
      totalClaims,
      totalInsurers,
      totalMembers,
      totalPolicies,
      claimsByMonth,
      revenueByInsurer,
    ] = await Promise.all([
      Claim.countDocuments(),
      Insurer.countDocuments({ status: 'active' }),
      Member.countDocuments({ isActive: true }),
      PolicyProduct.countDocuments({ status: 'active' }),

      // Claims trend (last 6 months)
      Claim.aggregate([
        {
          $match: {
            createdAt: { $gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
            totalClaimed: { $sum: '$financialInfo.claimedAmount' },
            totalApproved: { $sum: '$financialInfo.approvedAmount' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),

      // Revenue by insurer
      Claim.aggregate([
        {
          $group: {
            _id: '$insurerId',
            totalClaims: { $sum: 1 },
            totalClaimed: { $sum: '$financialInfo.claimedAmount' },
            totalApproved: { $sum: '$financialInfo.approvedAmount' },
          },
        },
        { $sort: { totalClaims: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'insurers',
            localField: '_id',
            foreignField: '_id',
            as: 'insurer',
          },
        },
        { $unwind: '$insurer' },
        {
          $project: {
            insurerName: '$insurer.name',
            totalClaims: 1,
            totalClaimed: 1,
            totalApproved: 1,
          },
        },
      ]),
    ]);

    return ApiResponse.success(res, {
      totals: {
        claims: totalClaims,
        insurers: totalInsurers,
        members: totalMembers,
        policies: totalPolicies,
      },
      claimsByMonth,
      revenueByInsurer,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- generateNarrative ----------
exports.generateNarrative = async (req, res) => {
  try {
    const { insurerId, reportType, dateFrom, dateTo } = req.body;

    // Gather summary data
    const matchStage = {};
    if (insurerId) matchStage.insurerId = new mongoose.Types.ObjectId(insurerId);
    if (dateFrom || dateTo) {
      matchStage.createdAt = {};
      if (dateFrom) matchStage.createdAt.$gte = new Date(dateFrom);
      if (dateTo) matchStage.createdAt.$lte = new Date(dateTo);
    }

    const [statusBreakdown, financialSummary, claimCount] = await Promise.all([
      Claim.aggregate([
        { $match: matchStage },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Claim.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalClaimed: { $sum: '$financialInfo.claimedAmount' },
            totalApproved: { $sum: '$financialInfo.approvedAmount' },
            avgAmount: { $avg: '$financialInfo.claimedAmount' },
          },
        },
      ]),
      Claim.countDocuments(matchStage),
    ]);

    const summaryData = {
      claimCount,
      statusBreakdown: Object.fromEntries(statusBreakdown.map((s) => [s._id, s.count])),
      financial: financialSummary[0] || {},
      reportType: reportType || 'monthly',
      dateRange: { from: dateFrom, to: dateTo },
    };

    // Call AI service for narrative generation
    try {
      const aiResponse = await axios.post(`${AI_SERVICE_URL}/api/reports/narrative`, {
        summaryData,
        insurerId,
      });

      return ApiResponse.success(res, {
        narrative: aiResponse.data.narrative,
        summaryData,
      });
    } catch (aiErr) {
      // Fallback: return raw data if AI service unavailable
      return ApiResponse.success(res, {
        narrative: `Report Summary: ${claimCount} claims processed. Total claimed: INR ${Math.round((financialSummary[0]?.totalClaimed || 0) / 100000)} Lakhs. Total approved: INR ${Math.round((financialSummary[0]?.totalApproved || 0) / 100000)} Lakhs.`,
        summaryData,
        aiGenerated: false,
      });
    }
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};
