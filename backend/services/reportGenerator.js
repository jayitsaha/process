const Claim = require('../models/Claim');
const aiService = require('./aiService');

async function generateInsurerReport(insurerId, period) {
  const match = { insurerId };

  // Get stats
  const [statusCounts, financials, monthly] = await Promise.all([
    Claim.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Claim.aggregate([
      { $match: { ...match, status: { $in: ['approved', 'settled'] } } },
      { $group: { _id: null, totalApproved: { $sum: '$financialInfo.approvedAmount' }, totalClaimed: { $sum: '$financialInfo.claimedAmount' }, avgApproved: { $avg: '$financialInfo.approvedAmount' } } }
    ]),
    Claim.aggregate([
      { $match: match },
      { $group: { _id: { $month: '$createdAt' }, count: { $sum: 1 } } },
      { $sort: { '_id': 1 } }
    ])
  ]);

  const reportData = {
    statusBreakdown: statusCounts,
    financials: financials[0] || {},
    monthlyTrend: monthly
  };

  return reportData;
}

module.exports = { generateInsurerReport };
