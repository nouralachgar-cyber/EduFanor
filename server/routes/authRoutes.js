const express = require('express');
const router = express.Router();
const { registerUser, loginUser, adminLogin, getMe, forgotPassword, resetPassword, requestOtp, verifyOtp, resendOtp, incrementOtpAttempts, newPassword, verifyOtpAndCreateAccount, getPendingRegistration } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/admin-login', adminLogin);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);
router.post('/request-otp', requestOtp);
router.post('/verify-otp', verifyOtp);
router.post('/resend-otp', resendOtp);
router.post('/increment-otp-attempts', incrementOtpAttempts);
router.post('/new-password', newPassword);
router.post('/verify-otp-and-create', verifyOtpAndCreateAccount);
router.get('/pending-registration/:email', getPendingRegistration);
router.get('/me', protect, getMe);

module.exports = router;
