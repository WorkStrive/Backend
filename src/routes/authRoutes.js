const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/auth');

router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/logout', authMiddleware, authController.logout);
router.get('/auth/me', authMiddleware, authController.getProfile);
router.patch('/auth/profile', authMiddleware, authController.updateProfile);
router.post('/auth/reset-password', authMiddleware, authController.resetPassword);

module.exports = router;
