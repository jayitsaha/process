const axios = require('axios');
const Claim = require('../models/Claim');
const ApiResponse = require('../utils/apiResponse');
const { AI_SERVICE_URL } = require('../config/env');

// ---------- nlSearch (natural language search via AI) ----------
exports.nlSearch = async (req, res) => {
  try {
    const { query, page = 1, limit = 20 } = req.body;
    if (!query) return ApiResponse.error(res, 'Search query is required', 400);

    let mongoFilter = {};

    try {
      // Ask AI to convert natural language to Mongo filter
      const aiResponse = await axios.post(`${AI_SERVICE_URL}/api/search/nl-to-query`, {
        query,
        schema: {
          statuses: ['intake', 'ai_processing', 'pending_docs', 'ready_for_review', 'in_review', 'query_raised', 'approved', 'rejected', 'escalated', 'pre_auth_approved', 'settled'],
          phases: ['pre_auth', 'final_claim'],
          fields: ['claimNumber', 'patientInfo.name', 'patientInfo.policyNumber', 'clinicalInfo.provisionalDiagnosis', 'financialInfo.claimedAmount', 'status', 'phase', 'createdAt'],
        },
      });

      if (aiResponse.data?.mongoFilter) {
        mongoFilter = aiResponse.data.mongoFilter;
      }
    } catch (aiErr) {
      console.error('AI NL search error:', aiErr.message);
      // Fallback to text search
      mongoFilter = {
        $or: [
          { claimNumber: { $regex: query, $options: 'i' } },
          { 'patientInfo.name': { $regex: query, $options: 'i' } },
          { 'patientInfo.policyNumber': { $regex: query, $options: 'i' } },
          { 'clinicalInfo.provisionalDiagnosis': { $regex: query, $options: 'i' } },
        ],
      };
    }

    // Scope claims based on user role
    if (req.user.role === 'insurer_admin') {
      mongoFilter.insurerId = req.user.insurerId;
    } else if (req.user.role === 'tpa_intake') {
      mongoFilter.submittedById = req.user._id;
    } else if (req.user.role === 'tpa_processor') {
      mongoFilter.assignedProcessorId = req.user._id;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [claims, total] = await Promise.all([
      Claim.find(mongoFilter)
        .populate('insurerId', 'name')
        .populate('hospitalId', 'name city')
        .populate('assignedProcessorId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Claim.countDocuments(mongoFilter),
    ]);

    return ApiResponse.paginated(res, claims, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- textSearch (simple text search) ----------
exports.textSearch = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    if (!q) return ApiResponse.error(res, 'Search query (q) is required', 400);

    const filter = {
      $or: [
        { claimNumber: { $regex: q, $options: 'i' } },
        { 'patientInfo.name': { $regex: q, $options: 'i' } },
        { 'patientInfo.policyNumber': { $regex: q, $options: 'i' } },
        { 'patientInfo.memberId': { $regex: q, $options: 'i' } },
        { 'clinicalInfo.provisionalDiagnosis': { $regex: q, $options: 'i' } },
        { 'clinicalInfo.finalDiagnosis': { $regex: q, $options: 'i' } },
      ],
    };

    // Scope based on role
    if (req.user.role === 'insurer_admin') {
      filter.insurerId = req.user.insurerId;
    } else if (req.user.role === 'tpa_intake') {
      filter.submittedById = req.user._id;
    } else if (req.user.role === 'tpa_processor') {
      filter.assignedProcessorId = req.user._id;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .populate('insurerId', 'name')
        .populate('hospitalId', 'name city')
        .populate('assignedProcessorId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Claim.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, claims, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};
