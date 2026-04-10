const Insurer = require('../models/Insurer');
const Claim = require('../models/Claim');
const PolicyProduct = require('../models/PolicyProduct');

// GET /api/insurers — List insurers
// insurer_admin sees only their own, manager sees all
const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const filter = {};

    if (status) filter.status = status;

    // Insurer admin can only see their own insurer
    if (req.user.role === 'insurer_admin' && req.user.insurerId) {
      filter._id = req.user.insurerId;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [insurers, total] = await Promise.all([
      Insurer.find(filter)
        .sort({ name: 1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Insurer.countDocuments(filter),
    ]);

    // Enrich with active policy product ID
    const enriched = await Promise.all(insurers.map(async (ins) => {
      const product = await PolicyProduct.findOne({ insurerId: ins._id, status: 'active' }).select('_id name').lean();
      return { ...ins, policyProductId: product?._id || null, policyProductName: product?.name || null };
    }));

    res.json({
      success: true,
      data: enriched,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/insurers/:id — Get insurer by ID
const getById = async (req, res, next) => {
  try {
    // Insurer admins can only view their own insurer
    if (req.user.role === 'insurer_admin' && req.user.insurerId) {
      if (req.params.id !== req.user.insurerId.toString()) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }
    }

    const insurer = await Insurer.findById(req.params.id).lean();
    if (!insurer) {
      return res.status(404).json({ success: false, error: 'Insurer not found' });
    }

    res.json({ success: true, data: insurer });
  } catch (error) {
    next(error);
  }
};

// PUT /api/insurers/:id — Update insurer (manager only)
const update = async (req, res, next) => {
  try {
    const insurer = await Insurer.findById(req.params.id);
    if (!insurer) {
      return res.status(404).json({ success: false, error: 'Insurer not found' });
    }

    const allowedFields = [
      'name',
      'irdaiRegistration',
      'registeredAddress',
      'contactEmail',
      'contactPhone',
      'logoUrl',
      'status',
      'settings',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        insurer[field] = req.body[field];
      }
    });

    await insurer.save();

    res.json({ success: true, data: insurer });
  } catch (error) {
    next(error);
  }
};

// GET /api/insurers/:id/stats — Get claim statistics for an insurer
const getStats = async (req, res, next) => {
  try {
    const insurerId = req.params.id;

    // Insurer admins can only view their own stats
    if (req.user.role === 'insurer_admin' && req.user.insurerId) {
      if (insurerId !== req.user.insurerId.toString()) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }
    }

    const insurer = await Insurer.findById(insurerId).lean();
    if (!insurer) {
      return res.status(404).json({ success: false, error: 'Insurer not found' });
    }

    // Aggregate claim stats
    const [statusCounts, financials, monthlyClaims] = await Promise.all([
      // Count by status
      Claim.aggregate([
        { $match: { insurerId: insurer._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),

      // Financial totals
      Claim.aggregate([
        { $match: { insurerId: insurer._id } },
        {
          $group: {
            _id: null,
            totalClaimed: { $sum: '$financialInfo.claimedAmount' },
            totalApproved: { $sum: '$financialInfo.approvedAmount' },
            totalSettled: { $sum: '$financialInfo.settlementAmount' },
            totalEstimated: { $sum: '$financialInfo.estimatedAmount' },
            claimCount: { $sum: 1 },
          },
        },
      ]),

      // Monthly claim trend (last 6 months)
      Claim.aggregate([
        {
          $match: {
            insurerId: insurer._id,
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
            totalAmount: { $sum: '$financialInfo.claimedAmount' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ]);

    // Transform status counts into an object
    const statusBreakdown = {};
    statusCounts.forEach((s) => {
      statusBreakdown[s._id] = s.count;
    });

    const finance = financials[0] || {
      totalClaimed: 0,
      totalApproved: 0,
      totalSettled: 0,
      totalEstimated: 0,
      claimCount: 0,
    };

    // SLA breach count
    const slaBreaches = await Claim.countDocuments({
      insurerId: insurer._id,
      'sla.isBreached': true,
    });

    res.json({
      success: true,
      data: {
        insurer: { _id: insurer._id, name: insurer.name },
        claims: {
          total: finance.claimCount,
          statusBreakdown,
          slaBreaches,
        },
        financials: {
          totalClaimed: finance.totalClaimed,
          totalApproved: finance.totalApproved,
          totalSettled: finance.totalSettled,
          totalEstimated: finance.totalEstimated,
          approvalRate:
            finance.claimCount > 0
              ? ((statusBreakdown.approved || 0) + (statusBreakdown.settled || 0)) /
                finance.claimCount
              : 0,
        },
        monthlyTrend: monthlyClaims.map((m) => ({
          year: m._id.year,
          month: m._id.month,
          claimCount: m.count,
          totalAmount: m.totalAmount,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { list, getById, update, getStats };
