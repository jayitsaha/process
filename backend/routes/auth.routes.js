const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', auth, authController.getMe);
router.put('/profile', auth, authController.updateProfile);
router.get('/users', auth, rbac(['tpa_manager']), authController.getUsers);
router.put('/users/:id/status', auth, rbac(['tpa_manager']), authController.updateUserStatus);

module.exports = router;
