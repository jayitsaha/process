const fs = require('fs');
const path = require('path');
const Member = require('../models/Member');
const PolicyProduct = require('../models/PolicyProduct');
const ApiResponse = require('../utils/apiResponse');

// ---------- list ----------
exports.list = async (req, res) => {
  try {
    const { page = 1, limit = 20, insurerId, policyProductId, search, isActive } = req.query;

    const filter = {};
    // Insurer admins only see their own members
    if (req.user.role === 'insurer_admin') {
      filter.insurerId = req.user.insurerId;
    } else if (insurerId) {
      filter.insurerId = insurerId;
    }
    if (policyProductId) filter.policyProductId = policyProductId;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { policyNumber: { $regex: search, $options: 'i' } },
        { customerId: { $regex: search, $options: 'i' } },
        { contactEmail: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [members, total] = await Promise.all([
      Member.find(filter)
        .populate('insurerId', 'name')
        .populate('policyProductId', 'name policyType')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Member.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, members, total, page, limit);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- getById ----------
exports.getById = async (req, res) => {
  try {
    const member = await Member.findById(req.params.id)
      .populate('insurerId')
      .populate('policyProductId');

    if (!member) return ApiResponse.error(res, 'Member not found', 404);

    // Scope check
    if (req.user.role === 'insurer_admin' &&
        member.insurerId._id.toString() !== req.user.insurerId?.toString()) {
      return ApiResponse.error(res, 'Access denied', 403);
    }

    return ApiResponse.success(res, member);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};

// ---------- bulkUpload ----------
exports.bulkUpload = async (req, res) => {
  try {
    if (!req.file) return ApiResponse.error(res, 'No file uploaded', 400);

    const { insurerId, policyProductId } = req.body;
    const effectiveInsurerId = req.user.role === 'insurer_admin'
      ? req.user.insurerId
      : insurerId;

    if (!effectiveInsurerId) {
      return ApiResponse.error(res, 'insurerId is required', 400);
    }
    if (!policyProductId) {
      return ApiResponse.error(res, 'policyProductId is required', 400);
    }

    // Verify policy product exists and belongs to insurer
    const policy = await PolicyProduct.findOne({
      _id: policyProductId,
      insurerId: effectiveInsurerId,
    });
    if (!policy) {
      return ApiResponse.error(res, 'Policy product not found for this insurer', 404);
    }

    // Parse CSV
    const fileContent = fs.readFileSync(req.file.path, 'utf8');
    const lines = fileContent.split('\n').filter((l) => l.trim());
    if (lines.length < 2) {
      return ApiResponse.error(res, 'CSV must have a header row and at least one data row', 400);
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const requiredHeaders = ['name', 'policynumber'];
    const missing = requiredHeaders.filter((h) => !headers.includes(h));
    if (missing.length > 0) {
      return ApiResponse.error(res, `Missing required columns: ${missing.join(', ')}`, 400);
    }

    const results = { created: 0, updated: 0, errors: [] };

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = lines[i].split(',').map((v) => v.trim());
        const row = {};
        headers.forEach((h, idx) => { row[h] = values[idx] || ''; });

        const memberData = {
          insurerId: effectiveInsurerId,
          policyProductId,
          name: row.name,
          policyNumber: row.policynumber,
          customerId: row.customerid || row.customer_id || undefined,
          dob: row.dob ? new Date(row.dob) : undefined,
          gender: row.gender || undefined,
          relationship: row.relationship || 'self',
          contactPhone: row.phone || row.contactphone || undefined,
          contactEmail: row.email || row.contactemail || undefined,
          address: row.address || undefined,
          planName: row.planname || row.plan || undefined,
          sumInsured: row.suminsured ? parseFloat(row.suminsured) : undefined,
          policyStartDate: row.startdate || row.policystartdate
            ? new Date(row.startdate || row.policystartdate)
            : undefined,
          policyEndDate: row.enddate || row.policyenddate
            ? new Date(row.enddate || row.policyenddate)
            : undefined,
          preExistingConditions: row.preexisting
            ? row.preexisting.split(';').map((c) => c.trim())
            : [],
        };

        // Upsert by policyNumber + insurerId + name
        const existing = await Member.findOne({
          insurerId: effectiveInsurerId,
          policyNumber: memberData.policyNumber,
          name: memberData.name,
        });

        if (existing) {
          await Member.findByIdAndUpdate(existing._id, memberData);
          results.updated++;
        } else {
          await Member.create(memberData);
          results.created++;
        }
      } catch (rowError) {
        results.errors.push({ row: i + 1, error: rowError.message });
      }
    }

    return ApiResponse.success(res, results, `Bulk upload complete: ${results.created} created, ${results.updated} updated`);
  } catch (error) {
    return ApiResponse.error(res, error.message, 500);
  }
};
