const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const upload = require('../middleware/upload');
const memberCtrl = require('../controllers/member.controller');

// All routes require authentication
router.use(auth);

// List & get
router.get('/', rbac(['tpa_manager', 'tpa_processor', 'tpa_intake', 'insurer_admin']), memberCtrl.list);
router.get('/:id', rbac(['tpa_manager', 'tpa_processor', 'tpa_intake', 'insurer_admin']), memberCtrl.getById);

// Bulk upload
router.post(
  '/bulk-upload',
  rbac(['tpa_manager', 'insurer_admin']),
  (req, res, next) => { req.uploadType = 'member-data'; next(); },
  upload.single('membersCsv'),
  memberCtrl.bulkUpload
);

module.exports = router;
