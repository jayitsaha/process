const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const processorCtrl = require('../controllers/processor.controller');

// All routes require authentication
router.use(auth);

// Workload overview (manager only)
router.get('/workload', rbac(['tpa_manager']), processorCtrl.getWorkload);

// Individual processor performance
router.get('/:id/performance', rbac(['tpa_manager', 'tpa_processor']), processorCtrl.getPerformance);

module.exports = router;
