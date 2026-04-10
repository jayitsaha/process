const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const upload = require('../middleware/upload');
const claimCtrl = require('../controllers/claim.controller');

// All routes require authentication
router.use(auth);

// Stats & SLA — must be before /:id routes
router.get('/stats', rbac(['tpa_manager']), claimCtrl.getStats);
router.get('/sla-status', rbac(['tpa_manager']), claimCtrl.getSLAStatus);

// Queue endpoints (support both URL patterns)
router.get('/queue/my', rbac(['tpa_processor']), claimCtrl.getMyQueue);
router.get('/my-queue', rbac(['tpa_processor']), claimCtrl.getMyQueue);
router.get('/queue/pre-auth', rbac(['tpa_processor']), claimCtrl.getPreAuthQueue);
router.get('/pre-auth-queue', rbac(['tpa_processor']), claimCtrl.getPreAuthQueue);
router.get('/queue/final', rbac(['tpa_processor']), claimCtrl.getFinalClaimsQueue);
router.get('/final-claims-queue', rbac(['tpa_processor']), claimCtrl.getFinalClaimsQueue);
router.get('/queue/escalated', rbac(['tpa_manager']), claimCtrl.getEscalated);
router.get('/escalated', rbac(['tpa_manager']), claimCtrl.getEscalated);
router.get('/queue/history', rbac(['tpa_processor']), claimCtrl.getHistory);
router.get('/history', rbac(['tpa_processor']), claimCtrl.getHistory);

// Intake endpoints
router.get('/my-submissions', rbac(['tpa_intake']), claimCtrl.getMySubmissions);
router.get('/my-queries', rbac(['tpa_intake']), claimCtrl.getMyQueries);

// CRUD
router.post('/',
  rbac(['tpa_intake']),
  (req, res, next) => { req.uploadType = 'claim-documents'; next(); },
  upload.array('documents', 20),
  claimCtrl.createClaim
);
router.get('/', rbac(['tpa_manager']), claimCtrl.getAllClaims);
router.get('/:id', rbac(['tpa_intake', 'tpa_processor', 'tpa_manager', 'insurer_admin']), claimCtrl.getClaimById);

// Decision & workflow
router.put('/:id/decision', rbac(['tpa_processor', 'tpa_manager']), claimCtrl.makeDecision);
router.post('/:id/query', rbac(['tpa_processor', 'tpa_manager']), claimCtrl.raiseQuery);
router.post(
  '/:id/query/:queryId/respond',
  rbac(['tpa_intake']),
  (req, res, next) => { req.uploadType = 'claim-documents'; next(); },
  upload.array('attachments', 5),
  claimCtrl.respondToQuery
);
router.post('/:id/escalate', rbac(['tpa_processor']), claimCtrl.escalateClaim);

// Assignment
router.put('/:id/assign', rbac(['tpa_manager']), claimCtrl.assignClaim);
router.put('/:id/reassign', rbac(['tpa_manager']), claimCtrl.reassignClaim);

// Documents
router.post(
  '/:id/documents',
  rbac(['tpa_intake', 'tpa_processor']),
  (req, res, next) => { req.uploadType = 'claim-documents'; next(); },
  upload.array('documents', 10),
  claimCtrl.uploadDocuments
);

// Override
router.put('/:id/override', rbac(['tpa_manager']), claimCtrl.overrideDecision);

// Convert pre-auth to final
router.post('/:id/convert-to-final', rbac(['tpa_intake']), claimCtrl.convertToFinal);

// Activities timeline
router.get('/:id/activities', rbac(['tpa_intake', 'tpa_processor', 'tpa_manager']), claimCtrl.getActivities);

module.exports = router;
