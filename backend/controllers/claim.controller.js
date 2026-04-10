const mongoose = require('mongoose');
const axios = require('axios');
const Claim = require('../models/Claim');
const ClaimActivity = require('../models/ClaimActivity');
const ClaimDocument = require('../models/ClaimDocument');
const Member = require('../models/Member');
const User = require('../models/User');
const Insurer = require('../models/Insurer');
const ApiResponse = require('../utils/apiResponse');
const socketEmitter = require('../services/socketEmitter');
const { runClaimPipeline } = require('../services/claimPipeline');
const { AI_SERVICE_URL } = require('../config/env');

// ---------- helpers ----------

function calculateSLADeadline(phase) {
  const hours = phase === 'pre_auth' ? 1 : 48;
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

async function generateClaimNumber() {
  const year = new Date().getFullYear();
  const prefix = `CLF-${year}-`;
  const lastClaim = await Claim.findOne({ claimNumber: { $regex: `^${prefix}` } })
    .sort({ claimNumber: -1 })
    .select('claimNumber');
  let seq = 1;
  if (lastClaim) {
    const lastSeq = parseInt(lastClaim.claimNumber.split('-').pop(), 10);
    seq = lastSeq + 1;
  }
  return `${prefix}${String(seq).padStart(5, '0')}`;
}

async function logActivity(claimId, activityType, performedById, details) {
  return ClaimActivity.create({ claimId, activityType, performedById, details });
}

async function triggerAIPipeline(claimId) {
  try {
    await axios.post(`${AI_SERVICE_URL}/api/pipeline/process`, { claimId: claimId.toString() });
  } catch (err) {
    console.error(`AI pipeline trigger failed for claim ${claimId}:`, err.message);
    // non-blocking — claim still created
  }
}

async function autoAssignProcessor(claim) {
  // Find least-loaded active processor
  const processors = await User.find({ role: 'tpa_processor', isActive: true }).select('_id');
  if (processors.length === 0) return null;

  const workloads = await Promise.all(
    processors.map(async (p) => {
      const count = await Claim.countDocuments({
        assignedProcessorId: p._id,
        status: { $in: ['ready_for_review', 'in_review', 'pending_docs'] },
      });
      return { processorId: p._id, count };
    })
  );

  workloads.sort((a, b) => a.count - b.count);
  const chosen = workloads[0];

  claim.assignedProcessorId = chosen.processorId;
  claim.assignedAt = new Date();
  await claim.save();

  await logActivity(claim._id, 'auto_assigned', null, {
    processorId: chosen.processorId,
    currentLoad: chosen.count,
  });

  socketEmitter.claimAssigned(claim, chosen.processorId);
  return chosen.processorId;
}

// ---------- createClaim ----------
exports.createClaim = async (req, res) => {
  try {
    const {
      phase, insurerId, policyProductId, hospitalId, memberId,
      claimType, linkedPreAuthClaimId,
    } = req.body;

    // Parse JSON fields that may come as strings from FormData
    let patientInfo, clinicalInfo, financialInfo;
    try { patientInfo = req.body.patientInfo ? JSON.parse(req.body.patientInfo) : undefined; } catch(e) { patientInfo = undefined; }
    try { clinicalInfo = req.body.clinicalInfo ? JSON.parse(req.body.clinicalInfo) : undefined; } catch(e) { clinicalInfo = undefined; }
    try { financialInfo = req.body.financialInfo ? JSON.parse(req.body.financialInfo) : undefined; } catch(e) { financialInfo = undefined; }

    const claimPhase = phase || claimType || 'pre_auth';
    const claimNumber = await generateClaimNumber();
    const slaDeadline = calculateSLADeadline(claimPhase);

    // Auto-lookup policyProductId if not provided
    let resolvedPolicyProductId = policyProductId;
    if (!resolvedPolicyProductId && insurerId) {
      const PolicyProduct = require('../models/PolicyProduct');
      const product = await PolicyProduct.findOne({ insurerId, status: 'active' }).select('_id');
      if (product) resolvedPolicyProductId = product._id;
    }

    const claim = await Claim.create({
      claimNumber,
      phase: claimPhase,
      status: 'intake',
      insurerId,
      policyProductId: resolvedPolicyProductId || undefined,
      hospitalId,
      memberId: memberId || undefined,
      linkedPreAuthClaimId: linkedPreAuthClaimId || undefined,
      submittedById: req.user._id,
      patientInfo,
      clinicalInfo,
      financialInfo,
      sla: { deadline: slaDeadline },
    });

    // Save uploaded documents as ClaimDocument records
    const ClaimDocument = require('../models/ClaimDocument');
    if (req.files && req.files.length > 0) {
      const docs = req.files.map(file => ({
        claimId: claim._id,
        fileName: file.filename,
        originalName: file.originalname,
        filePath: file.path,
        mimeType: file.mimetype,
        fileSize: file.size,
        documentType: 'unclassified',
        uploadedById: req.user._id,
        uploadPhase: claimPhase,
      }));
      await ClaimDocument.insertMany(docs);

      await logActivity(claim._id, 'documents_uploaded', req.user._id, {
        count: docs.length,
        fileNames: docs.map(d => d.originalName),
      });
    }

    await logActivity(claim._id, 'claim_created', req.user._id, {
      claimNumber: claim.claimNumber,
      phase: claim.phase,
    });

    if (typeof socketEmitter.emitClaimCreated === 'function') {
      socketEmitter.emitClaimCreated(claim);
    }

    // Trigger AI pipeline asynchronously
    setImmediate(async () => {
      try {
        await runClaimPipeline(claim._id);
      } catch (err) {
        console.error('[ClaimPipeline] Error:', err.message);
      }
    });

    return ApiResponse.success(res, claim, 'Claim created successfully', 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getAllClaims (manager) ----------
exports.getAllClaims = async (req, res) => {
  try {
    const {
      page = 1, limit = 20, status, phase, insurerId,
      search, dateFrom, dateTo, assignedProcessorId, sortBy = 'createdAt', sortOrder = 'desc',
    } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (phase) filter.phase = phase;
    if (insurerId) filter.insurerId = insurerId;
    if (assignedProcessorId) filter.assignedProcessorId = assignedProcessorId;
    if (search) {
      filter.$or = [
        { claimNumber: { $regex: search, $options: 'i' } },
        { 'patientInfo.name': { $regex: search, $options: 'i' } },
        { 'patientInfo.policyNumber': { $regex: search, $options: 'i' } },
      ];
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .populate('insurerId', 'name')
        .populate('hospitalId', 'name city')
        .populate('assignedProcessorId', 'name email')
        .populate('submittedById', 'name')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      Claim.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, claims, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getMyQueue (processor) ----------
exports.getMyQueue = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, phase } = req.query;
    const filter = {
      assignedProcessorId: req.user._id,
      status: { $in: ['ready_for_review', 'in_review', 'pending_docs', 'query_raised'] },
    };
    if (status) filter.status = status;
    if (phase) filter.phase = phase;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .populate('insurerId', 'name')
        .populate('hospitalId', 'name city')
        .populate('submittedById', 'name')
        .sort({ 'sla.deadline': 1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Claim.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, claims, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getMySubmissions (intake) ----------
exports.getMySubmissions = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const filter = { submittedById: req.user._id };
    if (status) filter.status = status;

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

// ---------- getMyQueries (intake — claims with open queries) ----------
exports.getMyQueries = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const filter = {
      submittedById: req.user._id,
      'queries.status': 'open',
    };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .populate('insurerId', 'name')
        .populate('hospitalId', 'name city')
        .sort({ 'queries.raisedAt': -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Claim.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, claims, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getPreAuthQueue (processor) ----------
exports.getPreAuthQueue = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const filter = {
      assignedProcessorId: req.user._id,
      phase: 'pre_auth',
      status: { $in: ['ready_for_review', 'in_review', 'pending_docs', 'query_raised'] },
    };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .populate('insurerId', 'name')
        .populate('hospitalId', 'name city')
        .populate('submittedById', 'name')
        .sort({ 'sla.deadline': 1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Claim.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, claims, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getFinalClaimsQueue (processor) ----------
exports.getFinalClaimsQueue = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const filter = {
      assignedProcessorId: req.user._id,
      phase: 'final_claim',
      status: { $in: ['ready_for_review', 'in_review', 'pending_docs', 'query_raised'] },
    };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .populate('insurerId', 'name')
        .populate('hospitalId', 'name city')
        .populate('submittedById', 'name')
        .sort({ 'sla.deadline': 1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Claim.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, claims, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getEscalated (manager) ----------
exports.getEscalated = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const filter = { status: 'escalated' };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .populate('insurerId', 'name')
        .populate('hospitalId', 'name city')
        .populate('assignedProcessorId', 'name email')
        .populate('submittedById', 'name')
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

// ---------- getHistory (processor — past decided claims) ----------
exports.getHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const filter = {
      assignedProcessorId: req.user._id,
      status: { $in: ['approved', 'rejected', 'pre_auth_approved', 'settled'] },
    };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [claims, total] = await Promise.all([
      Claim.find(filter)
        .populate('insurerId', 'name')
        .populate('hospitalId', 'name city')
        .sort({ 'decision.decidedAt': -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Claim.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, claims, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getClaimById ----------
exports.getClaimById = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id)
      .populate('insurerId')
      .populate('hospitalId')
      .populate('policyProductId')
      .populate('memberId')
      .populate('assignedProcessorId', 'name email')
      .populate('submittedById', 'name email')
      .populate('linkedPreAuthClaimId', 'claimNumber status')
      .populate('decision.decidedById', 'name email')
      .populate('queries.raisedById', 'name email')
      .populate('queries.responses.respondedById', 'name email');

    if (!claim) return ApiResponse.error(res, 'Claim not found', 404);

    // Scope check
    const { role, _id, insurerId } = req.user;
    if (role === 'insurer_admin' && claim.insurerId._id.toString() !== insurerId?.toString()) {
      return ApiResponse.error(res, 'Access denied', 403);
    }
    if (role === 'tpa_intake' && claim.submittedById._id.toString() !== _id.toString()) {
      return ApiResponse.error(res, 'Access denied', 403);
    }
    if (role === 'tpa_processor' && claim.assignedProcessorId?._id?.toString() !== _id.toString()) {
      return ApiResponse.error(res, 'Access denied', 403);
    }

    // Fetch documents
    const documents = await ClaimDocument.find({ claimId: claim._id }).sort({ createdAt: -1 });

    return ApiResponse.success(res, { claim, documents });
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- makeDecision ----------
exports.makeDecision = async (req, res) => {
  try {
    const { action, approvedAmount, rejectionReason, comments } = req.body;

    if (!['approved', 'rejected', 'adjusted'].includes(action)) {
      return ApiResponse.error(res, 'Invalid action. Must be approved, rejected, or adjusted', 400);
    }

    const claim = await Claim.findById(req.params.id);
    if (!claim) return ApiResponse.error(res, 'Claim not found', 404);

    // Only assigned processor can decide
    if (req.user.role === 'tpa_processor' &&
        claim.assignedProcessorId?.toString() !== req.user._id.toString()) {
      return ApiResponse.error(res, 'You are not assigned to this claim', 403);
    }

    // Map action to status
    let newStatus;
    if (action === 'approved') {
      newStatus = claim.phase === 'pre_auth' ? 'pre_auth_approved' : 'approved';
    } else if (action === 'rejected') {
      newStatus = 'rejected';
    } else {
      newStatus = claim.phase === 'pre_auth' ? 'pre_auth_approved' : 'approved';
    }

    claim.status = newStatus;
    claim.decision = {
      action,
      decidedById: req.user._id,
      decidedAt: new Date(),
      approvedAmount: approvedAmount || claim.financialInfo?.claimedAmount,
      rejectionReason,
      comments,
      isOverride: false,
    };

    if (action !== 'rejected' && approvedAmount) {
      claim.financialInfo.approvedAmount = approvedAmount;
      if (claim.phase === 'pre_auth') {
        claim.financialInfo.preAuthApprovedAmount = approvedAmount;
      }
    }

    await claim.save();

    await logActivity(claim._id, action, req.user._id, {
      approvedAmount,
      rejectionReason,
      comments,
      previousStatus: claim.status,
    });

    socketEmitter.claimUpdated(claim);

    return ApiResponse.success(res, claim, `Claim ${action} successfully`);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- raiseQuery ----------
exports.raiseQuery = async (req, res) => {
  try {
    const { queryType, message } = req.body;
    const claim = await Claim.findById(req.params.id);
    if (!claim) return ApiResponse.error(res, 'Claim not found', 404);

    const query = {
      queryType: queryType || 'clarification',
      raisedById: req.user._id,
      raisedAt: new Date(),
      message,
      responses: [],
      status: 'open',
    };

    claim.queries.push(query);
    claim.status = 'query_raised';
    await claim.save();

    const savedQuery = claim.queries[claim.queries.length - 1];

    await logActivity(claim._id, 'queried', req.user._id, {
      queryId: savedQuery.queryId,
      queryType,
      message,
    });

    socketEmitter.queryRaised(claim, savedQuery);

    return ApiResponse.success(res, { claim, query: savedQuery }, 'Query raised successfully');
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- respondToQuery ----------
exports.respondToQuery = async (req, res) => {
  try {
    const { message } = req.body;
    const claim = await Claim.findById(req.params.id);
    if (!claim) return ApiResponse.error(res, 'Claim not found', 404);

    const query = claim.queries.id(req.params.queryId);
    if (!query) return ApiResponse.error(res, 'Query not found', 404);

    // Build attachments from uploaded files if any
    const attachments = (req.files || []).map((f) => ({
      fileName: f.originalname,
      filePath: f.path,
    }));

    query.responses.push({
      respondedById: req.user._id,
      respondedAt: new Date(),
      message,
      attachments,
    });
    query.status = 'responded';

    // Check if all open queries are now responded
    const openQueries = claim.queries.filter((q) => q.status === 'open');
    if (openQueries.length === 0) {
      claim.status = claim.assignedProcessorId ? 'in_review' : 'ready_for_review';
    }

    await claim.save();

    await logActivity(claim._id, 'query_responded', req.user._id, {
      queryId: query.queryId,
      message,
    });

    socketEmitter.claimUpdated(claim);

    return ApiResponse.success(res, claim, 'Query response submitted');
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- escalateClaim ----------
exports.escalateClaim = async (req, res) => {
  try {
    const { reason } = req.body;
    const claim = await Claim.findById(req.params.id);
    if (!claim) return ApiResponse.error(res, 'Claim not found', 404);

    claim.status = 'escalated';
    claim.decision = {
      action: 'escalated',
      decidedById: req.user._id,
      decidedAt: new Date(),
      comments: reason,
      isOverride: false,
    };
    await claim.save();

    await logActivity(claim._id, 'escalated', req.user._id, { reason });

    socketEmitter.claimEscalated(claim);

    return ApiResponse.success(res, claim, 'Claim escalated to manager');
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- assignClaim (manager) ----------
exports.assignClaim = async (req, res) => {
  try {
    const { processorId } = req.body;
    if (!processorId) return ApiResponse.error(res, 'processorId is required', 400);

    const processor = await User.findOne({ _id: processorId, role: 'tpa_processor', isActive: true });
    if (!processor) return ApiResponse.error(res, 'Valid active processor not found', 404);

    const claim = await Claim.findById(req.params.id);
    if (!claim) return ApiResponse.error(res, 'Claim not found', 404);

    claim.assignedProcessorId = processorId;
    claim.assignedAt = new Date();
    if (claim.status === 'ready_for_review') {
      claim.status = 'in_review';
    }
    await claim.save();

    await logActivity(claim._id, 'manually_assigned', req.user._id, {
      processorId,
      processorName: processor.name,
    });

    socketEmitter.claimAssigned(claim, processorId);

    return ApiResponse.success(res, claim, `Claim assigned to ${processor.name}`);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- reassignClaim (manager) ----------
exports.reassignClaim = async (req, res) => {
  try {
    const { processorId, reason } = req.body;
    if (!processorId) return ApiResponse.error(res, 'processorId is required', 400);

    const processor = await User.findOne({ _id: processorId, role: 'tpa_processor', isActive: true });
    if (!processor) return ApiResponse.error(res, 'Valid active processor not found', 404);

    const claim = await Claim.findById(req.params.id);
    if (!claim) return ApiResponse.error(res, 'Claim not found', 404);

    const previousProcessorId = claim.assignedProcessorId;
    claim.assignedProcessorId = processorId;
    claim.assignedAt = new Date();
    await claim.save();

    await logActivity(claim._id, 'reassigned', req.user._id, {
      previousProcessorId,
      newProcessorId: processorId,
      newProcessorName: processor.name,
      reason,
    });

    // Notify both old and new processors
    if (previousProcessorId) {
      socketEmitter.toUser(previousProcessorId.toString(), 'claim:reassigned', { claim, action: 'removed' });
    }
    socketEmitter.claimAssigned(claim, processorId);

    return ApiResponse.success(res, claim, `Claim reassigned to ${processor.name}`);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- uploadDocuments ----------
exports.uploadDocuments = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return ApiResponse.error(res, 'Claim not found', 404);

    if (!req.files || req.files.length === 0) {
      return ApiResponse.error(res, 'No files uploaded', 400);
    }

    const documents = await Promise.all(
      req.files.map((file) =>
        ClaimDocument.create({
          claimId: claim._id,
          fileName: file.filename,
          originalName: file.originalname,
          filePath: file.path,
          mimeType: file.mimetype,
          fileSize: file.size,
          documentType: 'unclassified',
          uploadedById: req.user._id,
          uploadPhase: claim.phase,
        })
      )
    );

    await logActivity(claim._id, 'documents_uploaded', req.user._id, {
      count: documents.length,
      fileNames: documents.map((d) => d.originalName),
    });

    socketEmitter.claimUpdated(claim);

    return ApiResponse.success(res, documents, `${documents.length} document(s) uploaded`);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- overrideDecision (manager) ----------
exports.overrideDecision = async (req, res) => {
  try {
    const { action, approvedAmount, comments } = req.body;

    if (!['approved', 'rejected', 'adjusted'].includes(action)) {
      return ApiResponse.error(res, 'Invalid action', 400);
    }

    const claim = await Claim.findById(req.params.id);
    if (!claim) return ApiResponse.error(res, 'Claim not found', 404);

    const previousDecision = { ...claim.decision?.toObject?.() || claim.decision };

    let newStatus;
    if (action === 'approved' || action === 'adjusted') {
      newStatus = claim.phase === 'pre_auth' ? 'pre_auth_approved' : 'approved';
    } else {
      newStatus = 'rejected';
    }

    claim.status = newStatus;
    claim.decision = {
      action,
      decidedById: req.user._id,
      decidedAt: new Date(),
      approvedAmount: approvedAmount || claim.financialInfo?.claimedAmount,
      comments,
      isOverride: true,
    };

    if (action !== 'rejected' && approvedAmount) {
      claim.financialInfo.approvedAmount = approvedAmount;
    }

    await claim.save();

    await logActivity(claim._id, 'override_applied', req.user._id, {
      previousDecision,
      newAction: action,
      approvedAmount,
      comments,
    });

    socketEmitter.claimUpdated(claim);

    return ApiResponse.success(res, claim, `Decision overridden — claim ${action}`);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- convertToFinal ----------
exports.convertToFinal = async (req, res) => {
  try {
    const preAuthClaim = await Claim.findById(req.params.id);
    if (!preAuthClaim) return ApiResponse.error(res, 'Claim not found', 404);

    if (preAuthClaim.phase !== 'pre_auth' || preAuthClaim.status !== 'pre_auth_approved') {
      return ApiResponse.error(res, 'Only pre-auth approved claims can be converted', 400);
    }

    const claimNumber = await generateClaimNumber();
    const slaDeadline = calculateSLADeadline('final_claim');

    const finalClaim = await Claim.create({
      claimNumber,
      phase: 'final_claim',
      status: 'intake',
      insurerId: preAuthClaim.insurerId,
      policyProductId: preAuthClaim.policyProductId,
      hospitalId: preAuthClaim.hospitalId,
      memberId: preAuthClaim.memberId,
      linkedPreAuthClaimId: preAuthClaim._id,
      submittedById: req.user._id,
      patientInfo: preAuthClaim.patientInfo,
      clinicalInfo: preAuthClaim.clinicalInfo,
      financialInfo: {
        ...preAuthClaim.financialInfo?.toObject?.() || preAuthClaim.financialInfo,
        preAuthApprovedAmount: preAuthClaim.financialInfo?.approvedAmount,
        approvedAmount: undefined,
        settlementAmount: undefined,
      },
      sla: { deadline: slaDeadline },
    });

    await logActivity(finalClaim._id, 'claim_created', req.user._id, {
      claimNumber: finalClaim.claimNumber,
      phase: 'final_claim',
      linkedPreAuth: preAuthClaim.claimNumber,
    });

    await logActivity(preAuthClaim._id, 'phase_changed', req.user._id, {
      message: `Converted to final claim ${finalClaim.claimNumber}`,
      finalClaimId: finalClaim._id,
    });

    socketEmitter.claimCreated(finalClaim);

    return ApiResponse.success(res, finalClaim, 'Final claim created from pre-auth', 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getActivities ----------
exports.getActivities = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [activities, total] = await Promise.all([
      ClaimActivity.find({ claimId: req.params.id })
        .populate('performedById', 'name email role')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      ClaimActivity.countDocuments({ claimId: req.params.id }),
    ]);

    return ApiResponse.paginated(res, activities, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getStats (manager dashboard) ----------
exports.getStats = async (req, res) => {
  try {
    const { insurerId, dateFrom, dateTo } = req.query;
    const matchStage = {};
    if (insurerId) matchStage.insurerId = new mongoose.Types.ObjectId(insurerId);
    if (dateFrom || dateTo) {
      matchStage.createdAt = {};
      if (dateFrom) matchStage.createdAt.$gte = new Date(dateFrom);
      if (dateTo) matchStage.createdAt.$lte = new Date(dateTo);
    }

    const [
      statusCounts,
      phaseCounts,
      totalClaims,
      avgProcessingTime,
      slaBreaches,
      recentClaims,
    ] = await Promise.all([
      // Status distribution
      Claim.aggregate([
        { $match: matchStage },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      // Phase distribution
      Claim.aggregate([
        { $match: matchStage },
        { $group: { _id: '$phase', count: { $sum: 1 } } },
      ]),
      // Total
      Claim.countDocuments(matchStage),
      // Avg processing time for decided claims
      Claim.aggregate([
        {
          $match: {
            ...matchStage,
            'decision.decidedAt': { $exists: true },
          },
        },
        {
          $project: {
            processingTimeMs: { $subtract: ['$decision.decidedAt', '$createdAt'] },
          },
        },
        { $group: { _id: null, avgMs: { $avg: '$processingTimeMs' } } },
      ]),
      // SLA breaches
      Claim.countDocuments({ ...matchStage, 'sla.isBreached': true }),
      // Recent 5 claims
      Claim.find(matchStage)
        .populate('insurerId', 'name')
        .populate('hospitalId', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .select('claimNumber status phase patientInfo.name createdAt financialInfo.claimedAmount'),
    ]);

    const statusMap = {};
    statusCounts.forEach((s) => { statusMap[s._id] = s.count; });

    const phaseMap = {};
    phaseCounts.forEach((p) => { phaseMap[p._id] = p.count; });

    const avgHours = avgProcessingTime[0]
      ? Math.round(avgProcessingTime[0].avgMs / 3600000 * 10) / 10
      : 0;

    return ApiResponse.success(res, {
      total: totalClaims,
      byStatus: statusMap,
      byPhase: phaseMap,
      avgProcessingTimeHours: avgHours,
      slaBreaches,
      recentClaims,
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getSLAStatus (manager) ----------
exports.getSLAStatus = async (req, res) => {
  try {
    const now = new Date();
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

    const [breached, atRisk, onTrack] = await Promise.all([
      Claim.find({
        'sla.isBreached': true,
        status: { $nin: ['approved', 'rejected', 'pre_auth_approved', 'settled'] },
      })
        .populate('assignedProcessorId', 'name')
        .populate('insurerId', 'name')
        .select('claimNumber status phase sla assignedProcessorId insurerId patientInfo.name')
        .sort({ 'sla.deadline': 1 })
        .limit(50),

      Claim.find({
        'sla.isBreached': false,
        'sla.deadline': { $lte: oneHourFromNow, $gt: now },
        status: { $nin: ['approved', 'rejected', 'pre_auth_approved', 'settled'] },
      })
        .populate('assignedProcessorId', 'name')
        .populate('insurerId', 'name')
        .select('claimNumber status phase sla assignedProcessorId insurerId patientInfo.name')
        .sort({ 'sla.deadline': 1 })
        .limit(50),

      Claim.countDocuments({
        'sla.isBreached': false,
        'sla.deadline': { $gt: oneHourFromNow },
        status: { $nin: ['approved', 'rejected', 'pre_auth_approved', 'settled'] },
      }),
    ]);

    return ApiResponse.success(res, {
      breached: { count: breached.length, claims: breached },
      atRisk: { count: atRisk.length, claims: atRisk },
      onTrack: { count: onTrack },
    });
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};
