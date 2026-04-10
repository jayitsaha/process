const axios = require('axios');
const PolicyProduct = require('../models/PolicyProduct');
const PolicyConfig = require('../models/PolicyConfig');
const Member = require('../models/Member');
const Claim = require('../models/Claim');
const ApiResponse = require('../utils/apiResponse');
const { AI_SERVICE_URL } = require('../config/env');

// ---------- list ----------
exports.list = async (req, res) => {
  try {
    const { page = 1, limit = 20, insurerId, status, search } = req.query;

    const filter = {};
    if (req.user.role === 'insurer_admin') {
      filter.insurerId = req.user.insurerId;
    } else if (insurerId) {
      filter.insurerId = insurerId;
    }
    if (status) filter.status = status;
    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [policies, total] = await Promise.all([
      PolicyProduct.find(filter)
        .populate('insurerId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      PolicyProduct.countDocuments(filter),
    ]);

    // Enrich with member count and claim count
    const enriched = await Promise.all(
      policies.map(async (policy) => {
        const [memberCount, claimCount] = await Promise.all([
          Member.countDocuments({ policyProductId: policy._id }),
          Claim.countDocuments({ policyProductId: policy._id }),
        ]);
        return { ...policy, memberCount, claimCount };
      })
    );

    return ApiResponse.paginated(res, enriched, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getById ----------
exports.getById = async (req, res) => {
  try {
    const policy = await PolicyProduct.findById(req.params.id).populate('insurerId').lean();
    if (!policy) return ApiResponse.error(res, 'Policy not found', 404);

    // Scope check for insurer admins
    if (req.user.role === 'insurer_admin' &&
        policy.insurerId._id.toString() !== req.user.insurerId?.toString()) {
      return ApiResponse.error(res, 'Access denied', 403);
    }

    // Fetch active config
    const config = await PolicyConfig.findOne({
      policyProductId: policy._id,
      isActive: true,
    }).sort({ version: -1 }).lean();

    // Fetch members for this policy
    const members = await Member.find({ policyProductId: policy._id }).lean();

    // Fetch claim count
    const claimCount = await Claim.countDocuments({ policyProductId: policy._id });

    // Merge everything into a single response object
    const result = {
      ...policy,
      config,
      rules: config?.rules || null,
      policyRules: config?.rules || null,
      members,
      memberCount: members.length,
      claimCount,
      confirmedByInsurer: config?.confirmedByInsurer || false,
    };

    return ApiResponse.success(res, result);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- create ----------
exports.create = async (req, res) => {
  try {
    const { insurerId, name, policyType } = req.body;

    // Insurer admins can only create for themselves
    const effectiveInsurerId = req.user.role === 'insurer_admin'
      ? req.user.insurerId
      : insurerId;

    if (!effectiveInsurerId) {
      return ApiResponse.error(res, 'insurerId is required', 400);
    }

    const policy = await PolicyProduct.create({
      insurerId: effectiveInsurerId,
      name,
      policyType,
      status: 'extracting',
    });

    return ApiResponse.success(res, policy, 'Policy product created', 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- updateConfig ----------
exports.updateConfig = async (req, res) => {
  try {
    const { rules, confirmedByInsurer } = req.body;
    const policy = await PolicyProduct.findById(req.params.id);
    if (!policy) return ApiResponse.error(res, 'Policy not found', 404);

    // Scope check
    if (req.user.role === 'insurer_admin' &&
        policy.insurerId.toString() !== req.user.insurerId?.toString()) {
      return ApiResponse.error(res, 'Access denied', 403);
    }

    // Find existing active config or create new one
    let config = await PolicyConfig.findOne({
      policyProductId: policy._id,
      isActive: true,
    });

    if (config) {
      // Create new version
      config.isActive = false;
      await config.save();

      config = await PolicyConfig.create({
        policyProductId: policy._id,
        insurerId: policy.insurerId,
        version: config.version + 1,
        isActive: true,
        rules: rules || config.rules,
        confirmedByInsurer: confirmedByInsurer || false,
        confirmedAt: confirmedByInsurer ? new Date() : undefined,
      });
    } else {
      config = await PolicyConfig.create({
        policyProductId: policy._id,
        insurerId: policy.insurerId,
        version: 1,
        isActive: true,
        rules,
        confirmedByInsurer: confirmedByInsurer || false,
        confirmedAt: confirmedByInsurer ? new Date() : undefined,
      });
    }

    // Update policy status
    if (confirmedByInsurer) {
      policy.status = 'active';
      await policy.save();
    } else if (policy.status === 'extracting') {
      policy.status = 'review';
      await policy.save();
    }

    return ApiResponse.success(res, { policy, config }, 'Policy config updated');
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- uploadPdf ----------
exports.uploadPdf = async (req, res) => {
  try {
    const policy = await PolicyProduct.findById(req.params.id);
    if (!policy) return ApiResponse.error(res, 'Policy not found', 404);

    if (!req.file) return ApiResponse.error(res, 'No file uploaded', 400);

    policy.policyPdfPath = req.file.path;
    policy.policyPdfOriginalName = req.file.originalname;
    policy.status = 'extracting';
    await policy.save();

    // Trigger AI extraction asynchronously
    setImmediate(async () => {
      try {
        const response = await axios.post(`${AI_SERVICE_URL}/api/policy/extract`, {
          policyProductId: policy._id.toString(),
          filePath: req.file.path,
        });

        if (response.data?.extractedRules) {
          await PolicyConfig.create({
            policyProductId: policy._id,
            insurerId: policy.insurerId,
            version: 1,
            isActive: true,
            rules: response.data.extractedRules,
            rawExtractionJson: response.data,
          });
          policy.status = 'review';
          await policy.save();
        }
      } catch (err) {
        console.error(`Policy PDF extraction failed for ${policy._id}:`, err.message);
        policy.status = 'review'; // Still move to review, manual config possible
        await policy.save();
      }
    });

    return ApiResponse.success(res, policy, 'Policy PDF uploaded, extraction started');
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- uploadAmendment ----------
exports.uploadAmendment = async (req, res) => {
  try {
    const policy = await PolicyProduct.findById(req.params.id);
    if (!policy) return ApiResponse.error(res, 'Policy not found', 404);

    if (!req.file) return ApiResponse.error(res, 'No amendment file uploaded', 400);

    // Trigger AI to extract amendment changes
    setImmediate(async () => {
      try {
        const response = await axios.post(`${AI_SERVICE_URL}/api/policy/extract-amendment`, {
          policyProductId: policy._id.toString(),
          filePath: req.file.path,
        });

        if (response.data?.updatedRules) {
          // Deactivate current config
          await PolicyConfig.updateMany(
            { policyProductId: policy._id, isActive: true },
            { isActive: false }
          );

          // Fetch latest version
          const latest = await PolicyConfig.findOne({ policyProductId: policy._id })
            .sort({ version: -1 });

          await PolicyConfig.create({
            policyProductId: policy._id,
            insurerId: policy.insurerId,
            version: (latest?.version || 0) + 1,
            isActive: true,
            rules: response.data.updatedRules,
            rawExtractionJson: response.data,
            confirmedByInsurer: false,
          });

          policy.status = 'review';
          policy.version = (policy.version || 1) + 1;
          await policy.save();
        }
      } catch (err) {
        console.error(`Amendment extraction failed for ${policy._id}:`, err.message);
      }
    });

    return ApiResponse.success(res, policy, 'Amendment uploaded, extraction started');
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};
