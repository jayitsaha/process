const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const { list, search, getById, create, update } = require('../controllers/hospital.controller');

// All routes require authentication
router.use(auth);

// GET /api/hospitals/search?q= — Text search (must be before /:id)
router.get('/search', search);

// GET /api/hospitals — List with pagination & filters
router.get('/', list);

// GET /api/hospitals/:id — Get single hospital
router.get('/:id', getById);

// POST /api/hospitals — Create new hospital (manager only)
router.post('/', rbac(['tpa_manager']), create);

// PUT /api/hospitals/:id — Update hospital (manager only)
router.put('/:id', rbac(['tpa_manager']), update);

module.exports = router;
