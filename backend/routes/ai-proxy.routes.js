const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const aiProxyCtrl = require('../controllers/ai-proxy.controller');

// All routes require authentication
router.use(auth);

// AI Assistant chat
router.post('/assistant/chat', aiProxyCtrl.assistantChat);

// Document suggestions
router.post('/documents/suggest', rbac(['tpa_intake', 'tpa_processor']), aiProxyCtrl.suggestDocuments);

// Analytics trends
router.get('/analytics/trends', rbac(['tpa_manager', 'insurer_admin']), aiProxyCtrl.getTrends);

// Fraud patterns
router.get('/analytics/fraud-patterns', rbac(['tpa_manager']), aiProxyCtrl.getFraudPatterns);

module.exports = router;
