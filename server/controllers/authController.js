const User = require('../models/User');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

// Nodemailer setup for sending emails
const nodemailer = require('nodemailer');

const createTransporter = () => {
  const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.EMAIL_PORT) || 587;
  const user = process.env.EMAIL_USER || '';
  const pass = process.env.EMAIL_PASS || '';

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for 465, false for other ports
    auth: {
      user,
      pass,
    },
  });
};

const transporter = createTransporter();

const LEGACY_ADMIN_EMAIL = 'noura@edufanor.com';
const adminAttempts = new Map();

// Increase rate limit for admin login to prevent lockout
const MAX_ADMIN_ATTEMPTS = 15;
const ADMIN_RESET_TIMEOUT = 30 * 60 * 1000; // 30 minutes

const getAdminEmail = () => (process.env.ADMIN_EMAIL || LEGACY_ADMIN_EMAIL).trim().toLowerCase();

// توليد JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  createdAt: user.createdAt,
  lastLoginAt: user.lastLoginAt,
});

const isRateLimited = (key) => {
  const now = Date.now();
  const record = adminAttempts.get(key);
  if (!record) return false;
  if (now - record.startedAt > ADMIN_RESET_TIMEOUT) {
    adminAttempts.delete(key);
    return false;
  }
  return record.count >= MAX_ADMIN_ATTEMPTS;
};

const recordFailedAttempt = (key) => {
  const now = Date.now();
  const record = adminAttempts.get(key);
  if (!record || now - record.startedAt > ADMIN_RESET_TIMEOUT) {
    adminAttempts.set(key, { count: 1, startedAt: now });
    return;
  }
  record.count += 1;
};

// @desc    Register new user (creates pending registration with OTP)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'المرجو إدخال جميع المعلومات المطلوبة' });
    }

    if (String(password).length < 8) {
      return res.status(400).json({ message: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (cleanEmail === getAdminEmail()) {
      return res.status(403).json({
        message: 'This email address is reserved for the platform administrator.',
        code: 'RESERVED_EMAIL',
      });
    }

    const userExists = await User.findOne({ email: cleanEmail });
    if (userExists) {
      return res.status(400).json({ message: 'هذا البريد الإلكتروني مستخدم بالفعل' });
    }

    // Generate a cryptographically secure 6-digit OTP
    const otp = String(crypto.randomInt(100000, 999999 + 1));

    // Hash the OTP and set expiration (10 minutes)
    const otpHash = await crypto.createHash('sha256').update(otp).digest('hex');

    // Hash the password securely using bcrypt
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create pending registration - status is 'active' but account is locked until OTP verification
    // isEmailVerified is explicitly set to false; new users must complete OTP verification
    const user = await User.create({
      name: String(name).trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: 'student',
      status: 'active', // active but verificationCode blocks login until OTP verified
      isEmailVerified: false, // explicitly unverified until OTP verification
      verificationCode: otpHash,
      verificationCodeExpires: Date.now() + 10 * 60 * 1000, // 10 minutes
      verificationAttempts: 0,
    });

    // Send OTP email
    try {
      await sendEmailVerificationEmail(user.email, otp);
    } catch (emailError) {
      // Even if email fails, still return success to avoid revealing email existence
      // But we should still clean up the pending registration
      await User.deleteOne({ email: cleanEmail });
      return res.status(200).json({ message: 'Service temporarily unavailable. Please try again later.', code: 'SERVICE_UNAVAILABLE' });
    }

    // Return pending registration response - do NOT create active account yet
    res.status(200).json({
      message: 'A verification code has been sent to your email address. Please check your inbox and enter the 6-digit code to complete your registration.',
      code: 'PENDING_REGISTRATION',
      pendingUserId: user._id,
      email: cleanEmail,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// @desc    Send email verification email
// @access  Private
const sendEmailVerificationEmail = async (email, otp) => {
  await transporter.sendMail({
    from: `"EduFanor" <${process.env.EMAIL_FROM || 'noreply@edufanor.com'}>`,
    to: email,
    subject: 'EduFanor - Email Verification',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Email Verification</h2>
        <p style="color: #666;">Thank you for registering with EduFanor! To complete your account setup, please verify your email address.</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 24px; font-weight: bold; color: #BFA2DB; letter-spacing: 8px;">${otp}</span>
        </div>
        <p style="color: #666;">This code will expire in 10 minutes.</p>
        <p style="color: #666;">If you did not register with EduFanor, please ignore this email.</p>
        <hr style="border: 1px solid #eee; margin: 20px 0;">
        <p style="font-size: 0.8em; color: #999;">EduFanor - Learn with clarity and confidence.</p>
      </div>
    `,
  });
};

// @desc    تسجيل الدخول
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'المرجو إدخال البريد الإلكتروني وكلمة المرور' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
      return res.status(401).json({ message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', code: 'INVALID_CREDENTIALS' });
    }

    // Block unverified users from logging in
    // Email verification is independent of OTP existence or expiration.
    // Every unverified account must complete OTP verification before login,
    // except existing accounts that were verified through the old flow.
    // Evidence of prior verification: status is 'active' and no verification code.
    // These accounts should be treated as verified and granted login access.
    if (!user.isEmailVerified) {
      // Check if this is an existing account that was verified through the old flow
      // (status is active and no verification code remains)
      const wasOldFlowVerified = user.status === 'active' && user.verificationCode === undefined;
      if (wasOldFlowVerified) {
        // Mark as verified for this and future logins
        user.isEmailVerified = true;
        await user.save();
      } else {
        return res.status(403).json({ message: 'الحساب غير مفعل. يرجى التحقق من البريد الإلكتروني أولاً.', code: 'ACCOUNT_NOT_VERIFIED' });
      }
    }

    if (user.status !== 'active') {
      return res.status(403).json({ message: 'الحساب غير مفعل. يرجى التحقق من البريد الإلكتروني أولاً.', code: 'ACCOUNT_NOT_VERIFIED' });
    }

    if (user && (await bcrypt.compare(password, user.password))) {
      if (user.status === 'suspended') {
        return res.status(403).json({ message: 'هذا الحساب موقوف. تواصل مع إدارة المنصة.', code: 'ACCOUNT_SUSPENDED' });
      }

      user.lastLoginAt = new Date();
      await user.save();

      res.json({
        ...publicUser(user),
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', code: 'INVALID_CREDENTIALS' });
    }
  } catch (error) {
    res.status(500).json({ message: 'خطأ في الخادم: ' + error.message });
  }
};

// @desc    Admin login for an existing administrator account
// @route   POST /api/auth/admin-login
// @access  Public (email restricted, role enforced server-side)
const adminLogin = async (req, res) => {
  const key = `${req.ip || 'unknown'}:${String(req.body?.email || '').trim().toLowerCase()}`;

  try {
    if (isRateLimited(key)) {
      return res.status(429).json({ message: 'Too many attempts. Try again in 15 minutes.', code: 'RATE_LIMITED' });
    }

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required', code: 'MISSING_FIELDS' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });

    if (!user || user.role !== 'admin') {
      recordFailedAttempt(key);
      return res.status(403).json({
        message: 'This account is not an administrator',
        code: 'NOT_ADMIN',
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        message: 'This administrator account is suspended',
        code: 'ACCOUNT_SUSPENDED',
      });
    }

    if (!(await bcrypt.compare(password, user.password))) {
      recordFailedAttempt(key);
      return res.status(401).json({
        message: 'Incorrect administrator credentials',
        code: 'INVALID_CREDENTIALS',
      });
    }

    user.lastLoginAt = new Date();
    await user.save();
    adminAttempts.delete(key);

    return res.json({
      ...publicUser(user),
      token: generateToken(user._id),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error: ' + error.message });
  }
};

const getMe = async (req, res) => {
  return res.json({ user: publicUser(req.user) });
};

// @desc    Send password reset email
// @access  Private (called by forgotPassword)
const sendPasswordResetEmail = async (email, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

  await transporter.sendMail({
    from: `"EduFanor" <${process.env.EMAIL_FROM || 'noreply@edufanor.com'}>`,
    to: email,
    subject: 'EduFanor - Password Reset Request',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Password Reset Request</h2>
        <p style="color: #666;">You are receiving this email because you requested a password reset.</p>
        <p style="color: #666;">
          <a href="${resetUrl}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p style="color: #666;">This link will expire in 1 hour.</p>
        <p style="color: #666;">If you did not request this, please ignore this email and your password will remain unchanged.</p>
        <hr style="border: 1px solid #eee; margin: 20px 0;">
        <p style="font-size: 0.8em; color: #999;">EduFanor - Learn with clarity and confidence.</p>
      </div>
    `,
  });
};

// @desc    Request a password reset link
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required', code: 'MISSING_EMAIL' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });

    // Always return the same response so the endpoint does not reveal
    // whether an account exists for the supplied address.
    const genericResponse = {
      message: 'If an account with this email exists, a password reset link has been sent.',
      code: 'RESET_EMAIL_SENT',
    };

    if (!user) {
      return res.status(200).json(genericResponse);
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 60 * 60 * 1000; // 1 hour
    await user.save({ validateBeforeSave: false });

    try {
      await sendPasswordResetEmail(user.email, resetToken);
    } catch (emailError) {
      // Still return the generic response; the error is visible in server logs.
      console.error('Password reset email failed:', emailError.message);
    }

    return res.status(200).json(genericResponse);
  } catch (error) {
    return res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// @desc    Reset password using a valid reset token
// @route   POST /api/auth/reset-password/:token
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!token) {
      return res.status(400).json({ message: 'Reset token is required', code: 'MISSING_TOKEN' });
    }

    if (!password || !confirmPassword) {
      return res.status(400).json({ message: 'Password and confirmation are required', code: 'MISSING_FIELDS' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match', code: 'PASSWORDS_DO_NOT_MATCH' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters', code: 'PASSWORD_TOO_SHORT' });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token', code: 'INVALID_OR_EXPIRED_TOKEN' });
    }

    const salt = await bcrypt.genSalt(12);
    user.password = await bcrypt.hash(password, salt);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    return res.status(200).json({
      ...publicUser(user),
      message: 'Password reset successfully',
      code: 'RESET_PASSWORD_SUCCESS',
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// @desc    Verify OTP for password recovery
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
  try {
    const { otp } = req.body;

    if (!otp) {
      return res.status(400).json({ message: 'OTP is required', code: 'MISSING_OTP' });
    }

    if (otp.length !== 6) {
      return res.status(400).json({ message: 'Invalid OTP format', code: 'INVALID_OTP_FORMAT' });
    }

    // Find user with valid, not-expired OTP
    const user = await User.findOne({
      verificationCode: crypto.createHash('sha256').update(otp).digest('hex'),
      verificationCodeExpires: { $gt: Date.now() },
      verificationAttempts: { $lt: 3 } // Allow up to 3 attempts
    });

    if (!user) {
      // Increment failed attempts
      const key = `${req.body.email || 'unknown'}:otp`;
      try {
        await fetch('/api/auth/increment-otp-attempts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: req.body.email }),
        });
      } catch (e) {
        // Ignore fetch errors for attempt tracking
      }
      return res.status(400).json({ message: 'Invalid or expired OTP', code: 'INVALID_OR_EXPIRED_OTP' });
    }

    // Check if OTP already used (verificationCode cleared after first use)
    if (user.verificationCode === undefined) {
      return res.status(400).json({ message: 'OTP already used', code: 'OTP_ALREADY_USED' });
    }

    // OTP verified - clear verification code
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    user.verificationAttempts = 3; // Mark as completed
    await user.save();

    res.status(200).json({ message: 'OTP verified successfully', code: 'OTP_VERIFIED' });
  } catch (error) {
    res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// @desc    Resend OTP
// @route   POST /api/auth/resend-otp
// @access  Public
const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required', code: 'MISSING_EMAIL' });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Check rate limit
    const otpKey = `${cleanEmail}:otp`;
    if (isRateLimitedOtp(otpKey)) {
      return res.status(429).json({ message: 'Too many OTP requests. Try again in 20 minutes.', code: 'RATE_LIMITED' });
    }

    // Find user
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      // Always return generic success
      return res.status(200).json({ message: 'If an account with this email exists, an OTP has been sent.', code: 'OTP_SENT' });
    }

    // Generate a cryptographically secure 6-digit OTP
    const otp = String(crypto.randomInt(100000, 999999 + 1));

    // Hash the OTP and set expiration (10 minutes)
    const otpHash = await crypto.createHash('sha256').update(otp).digest('hex');
    user.verificationCode = otpHash;
    user.verificationCodeExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    user.verificationAttempts = 0;
    await user.save({ validateBeforeSave: false });

    // Send OTP email
    try {
      await sendOtpEmail(user.email, otp);
    } catch (emailError) {
      // Even if email fails, still return success
      return res.status(200).json({ message: 'If an account with this email exists, an OTP has been sent.', code: 'OTP_SENT' });
    }

    res.status(200).json({ message: 'If an account with this email exists, an OTP has been sent.', code: 'OTP_SENT' });
  } catch (error) {
    res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// @desc    Increment OTP attempts
// @route   POST /api/auth/increment-otp-attempts
// @access  Public
const incrementOtpAttempts = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required', code: 'MISSING_EMAIL' });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Find user and increment attempts
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(200).json({ message: 'OK' }); // Don't reveal if email exists
    }

    user.verificationAttempts += 1;
    await user.save();

    // Lock out after 3 failed attempts (temporarily)
    if (user.verificationAttempts >= 3) {
      // Set a temporary lock - clear verification code to prevent further use
      user.verificationCode = undefined;
      user.verificationCodeExpires = Date.now() - 1; // Already expired
      await user.save();
    }

    res.status(200).json({ message: 'Attempt recorded', code: 'OTP_ATTEMPT_RECORDED', attempts: user.verificationAttempts });
  } catch (error) {
    res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// @desc    Set new password after OTP verification
// @route   POST /api/auth/new-password
// @access  Public (after OTP verification)
const newPassword = async (req, res) => {
  try {
    const { password, confirmPassword } = req.body;

    if (!password || !confirmPassword) {
      return res.status(400).json({ message: 'Password and confirmation are required', code: 'MISSING_FIELDS' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match', code: 'PASSWORDS_DO_NOT_MATCH' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters', code: 'PASSWORD_TOO_SHORT' });
    }

    // Find user with valid verification state
    const user = await User.findOne({
      verificationCodeExpires: { $gt: Date.now() },
      verificationAttempts: { $lt: 3 }
    });

    if (!user) {
      return res.status(400).json({ message: 'Please verify OTP first', code: 'PLEASE_VERIFY_OTP_FIRST' });
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Update password and clear verification state
    user.password = hashedPassword;
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    user.verificationAttempts = 3;
    await user.save();

    // Generate new auth token
    const newToken = user.generateAuthToken();

    res.status(200).json({
      ...publicUser(user),
      token: newToken,
      message: 'Password has been set successfully',
      code: 'NEW_PASSWORD_SUCCESS'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// Rate limiting for OTP requests
const MAX_OTP_REQUESTS = 5;
const OTP_RESET_TIMEOUT = 20 * 60 * 1000; // 20 minutes

const isRateLimitedOtp = (key) => {
  const now = Date.now();
  const record = adminAttempts.get(key);
  if (!record) return false;
  if (now - record.startedAt > OTP_RESET_TIMEOUT) {
    adminAttempts.delete(key);
    return false;
  }
  return record.count >= MAX_OTP_REQUESTS;
};

const recordOtpAttempt = (key) => {
  const now = Date.now();
  const record = adminAttempts.get(key);
  if (!record || now - record.startedAt > OTP_RESET_TIMEOUT) {
    adminAttempts.set(key, { count: 1, startedAt: now });
    return;
  }
  record.count += 1;
};

// @desc    Request OTP for password recovery
// @route   POST /api/auth/request-otp
// @access  Public
const requestOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required', code: 'MISSING_EMAIL' });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Check if user exists (don't reveal if email doesn't exist)
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      // Always return generic success to avoid revealing if email exists
      return res.status(200).json({ message: 'If an account with this email exists, an OTP has been sent.', code: 'OTP_SENT' });
    }

    // Check rate limit
    const otpKey = `${cleanEmail}:otp`;
    if (isRateLimitedOtp(otpKey)) {
      return res.status(429).json({ message: 'Too many OTP requests. Try again in 20 minutes.', code: 'RATE_LIMITED' });
    }

    // Generate a cryptographically secure 6-digit OTP
    const otp = String(crypto.randomInt(100000, 999999 + 1));

    // Hash the OTP and set expiration (10 minutes)
    const otpHash = await crypto.createHash('sha256').update(otp).digest('hex');
    user.verificationCode = otpHash;
    user.verificationCodeExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    user.verificationAttempts = 0;
    await user.save({ validateBeforeSave: false });

    // Send OTP email
    try {
      await sendOtpEmail(user.email, otp);
    } catch (emailError) {
      // Even if email fails, still return success to avoid revealing email existence
      return res.status(200).json({ message: 'If an account with this email exists, an OTP has been sent.', code: 'OTP_SENT' });
    }

    res.status(200).json({ message: 'If an account with this email exists, an OTP has been sent.', code: 'OTP_SENT' });
  } catch (error) {
    res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// @desc    Send OTP email
// @access  Private
const sendOtpEmail = async (email, otp) => {
  await transporter.sendMail({
    from: `"EduFanor" <${process.env.EMAIL_FROM || 'noreply@edufanor.com'}>`,
    to: email,
    subject: 'EduFanor - Password Recovery OTP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Password Recovery OTP</h2>
        <p style="color: #666;">Your One-Time Password (OTP) for EduFanor is:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 24px; font-weight: bold; color: #BFA2DB; letter-spacing: 8px;">${otp}</span>
        </div>
        <p style="color: #666;">This OTP will expire in 10 minutes.</p>
        <p style="color: #666;">If you did not request this, please ignore this email and your password will remain unchanged.</p>
        <hr style="border: 1px solid #eee; margin: 20px 0;">
        <p style="font-size: 0.8em; color: #999;">EduFanor - Learn with clarity and confidence.</p>
      </div>
    `,
  });
};

// @desc    Set new password after OTP verification
// @route   POST /api/auth/new-password
// @access  Public (after OTP verification)
// @desc    Verify OTP and create account
// @route   POST /api/auth/verify-otp-and-create
// @access  Public
const verifyOtpAndCreateAccount = async (req, res) => {
  try {
    const { otp, email } = req.body;

    if (!otp) {
      return res.status(400).json({ message: 'OTP is required', code: 'MISSING_OTP' });
    }

    if (otp.length !== 6) {
      return res.status(400).json({ message: 'Invalid OTP format', code: 'INVALID_OTP_FORMAT' });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Find verified user with valid OTP
    // Password is already hashed during registration; OTP verification finalizes the account
    const user = await User.findOne({
      email: cleanEmail,
      status: 'active',
      verificationCode: crypto.createHash('sha256').update(otp).digest('hex'),
      verificationCodeExpires: { $gt: Date.now() }
    });

    if (!user) {
      // Increment failed attempts
      try {
        await fetch('/api/auth/increment-otp-attempts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
      } catch (e) {
        // Ignore fetch errors for attempt tracking
      }
      return res.status(400).json({ message: 'Invalid or expired OTP', code: 'INVALID_OR_EXPIRED_OTP' });
    }

    // Check if OTP already used
    if (user.verificationCode === undefined) {
      return res.status(400).json({ message: 'OTP already used', code: 'OTP_ALREADY_USED' });
    }

    // Mark email as verified and clear verification state
    user.isEmailVerified = true;
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    user.verificationAttempts = 3; // Mark as completed
    await user.save();

    // Generate auth token
    const newToken = user.generateAuthToken();

    res.status(201).json({
      ...publicUser(user),
      token: newToken,
      message: 'Account created and verified successfully',
      code: 'ACCOUNT_CREATED_AND_VERIFIED'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// @desc    Get pending registration status
// @route   GET /api/auth/pending-registration/:email
// @access  Public
const getPendingRegistration = async (req, res) => {
  try {
    const { email } = req.params;
    const cleanEmail = String(email).trim().toLowerCase();

    const user = await User.findOne({ email: cleanEmail, isEmailVerified: false });

    if (!user) {
      return res.status(404).json({ message: 'No pending registration found', code: 'PENDING_REGISTRATION_NOT_FOUND' });
    }

    // Check if OTP expired
    if (user.verificationCodeExpires < Date.now()) {
      return res.status(400).json({ message: 'OTP has expired', code: 'OTP_EXPIRED' });
    }

    // Check attempt limit
    if (user.verificationAttempts >= 3) {
      return res.status(400).json({ message: 'Maximum verification attempts exceeded', code: 'MAX_ATTEMPTS_EXCEEDED' });
    }

    res.status(200).json({
      message: 'Pending registration found',
      code: 'PENDING_REGISTRATION_FOUND',
      pendingUserId: user._id,
      email: user.email,
      expiresAt: user.verificationCodeExpires,
      attempts: user.verificationAttempts
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  adminLogin,
  getMe,
  forgotPassword,
  resetPassword,
  requestOtp,
  verifyOtp,
  resendOtp,
  incrementOtpAttempts,
  newPassword,
  verifyOtpAndCreateAccount,
  getPendingRegistration
};
