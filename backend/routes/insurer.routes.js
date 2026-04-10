const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const { list, getById, update, getStats } = require('../controllers/insurer.controller');

// All routes require authentication
router.use(auth);

// GET /api/insurers — List insurers
router.get('/', list);

// GET /api/insurers/:id — Get insurer details
router.get('/:id', getById);

// PUT /api/insurers/:id — Update insurer (manager only)
router.put('/:id', rbac(['tpa_manager']), update);

// GET /api/insurers/:id/stats — Get claim stats for insurer
router.get('/:id/stats', getStats);

module.exports = router;
