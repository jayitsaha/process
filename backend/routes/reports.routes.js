const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const reportsCtrl = require('../controllers/reports.controller');

// All routes require authentication
router.use(auth);

// Overview — managers only
router.get('/overview', rbac(['tpa_manager']), reportsCtrl.getOverview);

// Pipeline funnel data
router.get('/pipeline', rbac(['tpa_manager']), reportsCtrl.getPipelineData);

// Insurer-specific report — managers and that insurer's admin
router.get('/insurer/:insurerId', rbac(['tpa_manager', 'insurer_admin']), reportsCtrl.getInsurerReport);

// AI narrative generation
router.post('/generate-narrative', rbac(['tpa_manager']), reportsCtrl.generateNarrative);

module.exports = router;
