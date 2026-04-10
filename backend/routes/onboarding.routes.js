const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const upload = require('../middleware/upload');
const onboardingCtrl = require('../controllers/onboarding.controller');

// All routes require authentication
router.use(auth);

// Only managers and insurer admins can onboard
const onboardRoles = ['tpa_manager', 'insurer_admin'];

// List sessions
router.get('/', rbac(onboardRoles), onboardingCtrl.listSessions);

// Start new session
router.post('/', rbac(onboardRoles), onboardingCtrl.startSession);
router.post('/start', rbac(onboardRoles), onboardingCtrl.startSession);

// Chat
router.post('/:sessionId/chat', rbac(onboardRoles), onboardingCtrl.chat);

// Get session
router.get('/:sessionId', rbac(onboardRoles), onboardingCtrl.getSession);

// Upload policy PDF
router.post(
  '/:sessionId/upload-policy',
  rbac(onboardRoles),
  (req, res, next) => { req.uploadType = 'policy-pdfs'; next(); },
  upload.single('policyPdf'),
  onboardingCtrl.uploadPolicy
);

// Upload members CSV
router.post(
  '/:sessionId/upload-members',
  rbac(onboardRoles),
  (req, res, next) => { req.uploadType = 'member-data'; next(); },
  upload.single('membersCsv'),
  onboardingCtrl.uploadMembers
);

// Confirm onboarding
router.post('/:sessionId/confirm', rbac(onboardRoles), onboardingCtrl.confirm);

module.exports = router;
