const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const searchCtrl = require('../controllers/search.controller');

// All routes require authentication
router.use(auth);

// Natural language search (AI-powered)
router.post('/claims', searchCtrl.nlSearch);

// Simple text search
router.get('/claims/text', searchCtrl.textSearch);

module.exports = router;
