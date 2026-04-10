const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const upload = require('../middleware/upload');
const policyCtrl = require('../controllers/policy.controller');

// All routes require authentication
router.use(auth);

// List & get
router.get('/', rbac(['tpa_manager', 'tpa_processor', 'insurer_admin']), policyCtrl.list);
router.get('/:id', rbac(['tpa_manager', 'tpa_processor', 'insurer_admin']), policyCtrl.getById);

// Create & update
router.post('/', rbac(['tpa_manager', 'insurer_admin']), policyCtrl.create);
router.put('/:id/config', rbac(['tpa_manager', 'insurer_admin']), policyCtrl.updateConfig);

// PDF upload & amendment
router.post(
  '/:id/upload-pdf',
  rbac(['tpa_manager', 'insurer_admin']),
  (req, res, next) => { req.uploadType = 'policy-pdfs'; next(); },
  upload.single('policyPdf'),
  policyCtrl.uploadPdf
);

router.post(
  '/:id/amendment',
  rbac(['tpa_manager', 'insurer_admin']),
  (req, res, next) => { req.uploadType = 'policy-pdfs'; next(); },
  upload.single('amendmentPdf'),
  policyCtrl.uploadAmendment
);

module.exports = router;
