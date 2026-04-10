const axios = require('axios');
const mongoose = require('mongoose');
const Claim = require('../models/Claim');
const ApiResponse = require('../utils/apiResponse');
const { AI_SERVICE_URL } = require('../config/env');

// ---------- assistantChat ----------
exports.assistantChat = async (req, res) => {
  try {
    const { message, claimId, conversationHistory } = req.body;
    if (!message) return ApiResponse.error(res, 'Message is required', 400);

    // Fetch full claim with populated references
    let claimContext = {};
    let policyConfig = {};
    if (claimId) {
      const ClaimDocument = require('../models/ClaimDocument');
      const PolicyConfig = require('../models/PolicyConfig');

      const claim = await Claim.findById(claimId)
        .populate('insurerId', 'name code')
        .populate('hospitalId', 'name city rohiniCode')
        .populate('policyProductId', 'name planVariant sumInsured')
        .populate('memberId', 'fullName memberId policyNumber dateOfBirth gender')
        .populate('assignedProcessorId', 'name')
        .lean();

      if (claim) {
        const docs = await ClaimDocument.find({ claimId }).select('docType fileName extractedFields aiClassification').lean();
        const pc = claim.policyProductId
          ? await PolicyConfig.findOne({ policyProductId: claim.policyProductId._id }).lean()
          : null;

        claimContext = {
          claimNumber: claim.claimNumber,
          phase: claim.phase,
          status: claim.status,
          insurer: claim.insurerId,
          hospital: claim.hospitalId,
          policyProduct: claim.policyProductId,
          member: claim.memberId,
          patientInfo: claim.patientInfo,
          clinicalInfo: claim.clinicalInfo,
          financialInfo: claim.financialInfo,
          aiResults: claim.aiResults,
          sla: claim.sla,
          decision: claim.decision,
          documents: docs,
        };
        if (pc) policyConfig = pc;
      }
    }

    try {
      const aiResponse = await axios.post(`${AI_SERVICE_URL}/api/ai/chat/assistant`, {
        messages: [
          ...(conversationHistory || []),
          { role: 'user', content: message },
        ],
        claimContext,
        policyConfig,
      });

      const aiMsg = aiResponse.data?.data?.message || aiResponse.data?.message || '';
      return ApiResponse.success(res, {
        message: aiMsg,
        latency_ms: aiResponse.data?.data?.latency_ms || 0,
      });
    } catch (aiErr) {
      console.error('AI assistant error:', aiErr.message);
      return ApiResponse.success(res, {
        message: 'I apologize, the AI assistant is currently unavailable. Please try again shortly or use the manual tools.',
      });
    }
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- suggestDocuments ----------
exports.suggestDocuments = async (req, res) => {
  try {
    const { claimId, diagnosis, phase, existingDocTypes } = req.body;
    if (!claimId) return ApiResponse.error(res, 'claimId is required', 400);

    const claim = await Claim.findById(claimId)
      .populate('policyProductId', 'name')
      .populate('insurerId', 'name');
    if (!claim) return ApiResponse.error(res, 'Claim not found', 404);

    try {
      const aiResponse = await axios.post(`${AI_SERVICE_URL}/api/documents/suggest`, {
        claimId: claim._id.toString(),
        diagnosis: diagnosis || claim.clinicalInfo?.provisionalDiagnosis,
        phase: phase || claim.phase,
        existingDocTypes: existingDocTypes || [],
        policyProduct: claim.policyProductId?.name,
        insurerName: claim.insurerId?.name,
      });

      return ApiResponse.success(res, {
        suggestions: aiResponse.data.suggestions || [],
        requiredDocs: aiResponse.data.requiredDocs || [],
        optionalDocs: aiResponse.data.optionalDocs || [],
      });
    } catch (aiErr) {
      console.error('AI document suggestion error:', aiErr.message);
      // Fallback with standard document suggestions
      const standardPreAuth = [
        { docType: 'pre_auth_form', required: true, reason: 'Required for all pre-auth claims' },
        { docType: 'hospital_bill', required: true, reason: 'Estimated cost details' },
        { docType: 'id_proof', required: true, reason: 'Identity verification' },
        { docType: 'policy_card', required: true, reason: 'Policy verification' },
      ];
      const standardFinal = [
        { docType: 'claim_form', required: true, reason: 'Required for all final claims' },
        { docType: 'hospital_bill', required: true, reason: 'Final bill details' },
        { docType: 'discharge_summary', required: true, reason: 'Treatment summary' },
        { docType: 'investigation_report', required: false, reason: 'If investigations were done' },
        { docType: 'prescription', required: false, reason: 'Medication details' },
      ];

      const suggestions = (phase || claim.phase) === 'pre_auth' ? standardPreAuth : standardFinal;

      return ApiResponse.success(res, {
        suggestions,
        requiredDocs: suggestions.filter((d) => d.required),
        optionalDocs: suggestions.filter((d) => !d.required),
        aiGenerated: false,
      });
    }
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getTrends ----------
exports.getTrends = async (req, res) => {
  try {
    const { insurerId, days = 30 } = req.query;
    const startDate = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    const matchStage = { createdAt: { $gte: startDate } };
    if (insurerId) matchStage.insurerId = new mongoose.Types.ObjectId(insurerId);
    if (req.user.role === 'insurer_admin') {
      matchStage.insurerId = new mongoose.Types.ObjectId(req.user.insurerId);
    }

    const [dailyVolume, statusTransitions, avgAmounts, aiAccuracy] = await Promise.all([
      // Daily claim volume
      Claim.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
            totalClaimed: { $sum: '$financialInfo.claimedAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Status distribution over time
      Claim.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              status: '$status',
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.date': 1 } },
      ]),

      // Average amounts trend
      Claim.aggregate([
        { $match: { ...matchStage, 'financialInfo.claimedAmount': { $gt: 0 } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%W', date: '$createdAt' },
            },
            avgClaimed: { $avg: '$financialInfo.claimedAmount' },
            avgApproved: { $avg: '$financialInfo.approvedAmount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // AI recommendation accuracy
      Claim.aggregate([
        {
          $match: {
            ...matchStage,
            'aiResults.recommendation.action': { $exists: true },
            'decision.action': { $exists: true },
          },
        },
        {
          $project: {
            aiAction: '$aiResults.recommendation.action',
            humanAction: '$decision.action',
            matched: {
              $cond: [
                { $eq: ['$aiResults.recommendation.action', '$decision.action'] },
                1,
                0,
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            matched: { $sum: '$matched' },
          },
        },
      ]),
    ]);

    const accuracy = aiAccuracy[0] || { total: 0, matched: 0 };

    return ApiResponse.success(res, {
      dailyVolume,
      statusTransitions,
      avgAmounts,
      aiAccuracy: {
        total: accuracy.total,
        matched: accuracy.matched,
        rate: accuracy.total > 0
          ? Math.round((accuracy.matched / accuracy.total) * 100 * 10) / 10
          : 0,
      },
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getFraudPatterns ----------
exports.getFraudPatterns = async (req, res) => {
  try {
    const { insurerId, days = 90 } = req.query;
    const startDate = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    const matchStage = {
      createdAt: { $gte: startDate },
      'aiResults.fraudShield.status': 'completed',
    };
    if (insurerId) matchStage.insurerId = new mongoose.Types.ObjectId(insurerId);
    if (req.user.role === 'insurer_admin') {
      matchStage.insurerId = new mongoose.Types.ObjectId(req.user.insurerId);
    }

    const [riskDistribution, topRules, highRiskHospitals, riskTrend] = await Promise.all([
      // Risk level distribution
      Claim.aggregate([
        { $match: matchStage },
        { $group: { _id: '$aiResults.fraudShield.riskLevel', count: { $sum: 1 } } },
      ]),

      // Top triggered fraud rules
      Claim.aggregate([
        { $match: matchStage },
        { $unwind: '$aiResults.fraudShield.triggeredRules' },
        {
          $group: {
            _id: '$aiResults.fraudShield.triggeredRules.ruleName',
            count: { $sum: 1 },
            avgSeverity: {
              $avg: {
                $switch: {
                  branches: [
                    { case: { $eq: ['$aiResults.fraudShield.triggeredRules.severity', 'critical'] }, then: 4 },
                    { case: { $eq: ['$aiResults.fraudShield.triggeredRules.severity', 'high'] }, then: 3 },
                    { case: { $eq: ['$aiResults.fraudShield.triggeredRules.severity', 'medium'] }, then: 2 },
                    { case: { $eq: ['$aiResults.fraudShield.triggeredRules.severity', 'low'] }, then: 1 },
                  ],
                  default: 0,
                },
              },
            },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 15 },
      ]),

      // High-risk hospitals
      Claim.aggregate([
        {
          $match: {
            ...matchStage,
            'aiResults.fraudShield.riskLevel': { $in: ['high', 'critical'] },
          },
        },
        {
          $group: {
            _id: '$hospitalId',
            highRiskCount: { $sum: 1 },
            avgRiskScore: { $avg: '$aiResults.fraudShield.riskScore' },
            totalClaimed: { $sum: '$financialInfo.claimedAmount' },
          },
        },
        { $sort: { highRiskCount: -1 } },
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
            highRiskCount: 1,
            avgRiskScore: { $round: ['$avgRiskScore', 1] },
            totalClaimed: 1,
          },
        },
      ]),

      // Risk level trend (weekly)
      Claim.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: {
              week: { $dateToString: { format: '%Y-%W', date: '$createdAt' } },
              riskLevel: '$aiResults.fraudShield.riskLevel',
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.week': 1 } },
      ]),
    ]);

    const riskMap = {};
    riskDistribution.forEach((r) => { riskMap[r._id] = r.count; });

    return ApiResponse.success(res, {
      riskDistribution: riskMap,
      topTriggeredRules: topRules,
      highRiskHospitals,
      riskTrend,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};
