const User = require('../models/User');
const ActivityEvent = require('../models/ActivityEvent');
const { recordDailyLogin } = require('../services/dailyLoginService');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

// Nodemailer setup for sending emails
const nodemailer = require('nodemailer');

// SMTP_* is the canonical configuration; the legacy EMAIL_* names are still
// accepted so existing deployments keep working.
const getSmtpConfig = () => {
  const host = (process.env.SMTP_HOST || process.env.EMAIL_HOST || '').trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || process.env.EMAIL_PORT) || 587;
  const user = (process.env.SMTP_USER || process.env.EMAIL_USER || '').trim();
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS || '';
  return { host, port, user, pass, secure: port === 465 };
};

const isEmailConfigured = () => {
  const { user, pass } = getSmtpConfig();
  return Boolean(user && pass);
};

const createTransporter = () => {
  const { host, port, user, pass, secure } = getSmtpConfig();
  return nodemailer.createTransport({
    host,
    port,
    secure, // true for 465, false for other ports
    auth: user ? { user, pass } : undefined,
    // Fail fast instead of leaving registration hanging on a dead SMTP host.
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
};

let transporter = null;
const getTransporter = () => {
  if (!transporter) transporter = createTransporter();
  return transporter;
};

// Single entry point so every email path reports "not configured" clearly
// instead of waiting for a connection to a nonexistent SMTP server.
const sendMail = async (mailOptions) => {
  if (!isEmailConfigured()) {
    const error = new Error(
      'SMTP is not configured. Set SMTP_USER/SMTP_PASS (or EMAIL_USER/EMAIL_PASS) in server/.env.'
    );
    error.code = 'EMAIL_NOT_CONFIGURED';
    throw error;
  }
  return getTransporter().sendMail(mailOptions);
};

const getFromAddress = () => {
  const sender =
    process.env.SMTP_FROM?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    getSmtpConfig().user ||
    'noreply@edufanor.com';
  return `"EduFanor" <${sender}>`;
};

// Local-development escape hatch. When SMTP credentials are not valid yet, the
// OTP is written to the server console instead of permanently blocking signup.
// This is opt-in and explicitly disabled in production.
const canLogDevOtp = () =>
  process.env.NODE_ENV !== 'production' && process.env.DEV_OTP_LOG === 'true';

const logDevOtp = (email, otp) => {
  if (!canLogDevOtp()) return;
  console.warn(`[dev] Email delivery unavailable. Verification OTP for ${email}: ${otp}`);
};

// In development a missing SMTP setup must never block signup, so the OTP is
// printed to the console automatically. When SMTP *is* configured, the console
// fallback stays opt-in via DEV_OTP_LOG so real delivery problems remain visible.
const canFallBackToDevOtp = () =>
  process.env.NODE_ENV !== 'production' &&
  (!isEmailConfigured() || process.env.DEV_OTP_LOG === 'true');

// Presentation-only demo mode. It is opt-in via DEMO_MODE=true and is
// hard-disabled in production. It never bypasses verification: the OTP is
// still generated, hashed, stored with an expiry, rate-limited, checked
// server-side and consumed after a successful verification. The only
// difference is that the code is returned to the client instead of being
// emailed, so a live demo does not depend on SMTP/Gmail delivery.
const isDemoMode = () => {
  if (process.env.NODE_ENV === 'production') return false;
  return String(process.env.DEMO_MODE || '').trim().toLowerCase() === 'true';
};

const recordFailedOtpAttempt = async (email) => {
  if (!email) return;

  const cleanEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: cleanEmail });
  if (!user) return;

  user.verificationAttempts = (user.verificationAttempts || 0) + 1;
  if (user.verificationAttempts >= 3) {
    user.verificationCode = undefined;
    user.verificationCodeExpires = new Date(Date.now() - 1000);
  }
  await user.save({ validateBeforeSave: false });
};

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

// Records today's Africa/Casablanca login day for a student whose
// authenticated session was just established (fresh login, OTP-verified
// signup, password-reset auto-login, or a restored Remember-Me session
// via GET /auth/me). Idempotent per day at the database level and never
// allowed to fail the authentication response. Only called after
// credentials/session are verified, so failed attempts are not recorded.
const recordLoginDayQuietly = async (user) => {
  if (!user || user.role !== 'student') return;
  try {
    await recordDailyLogin(ActivityEvent, user._id);
  } catch (loginActivityError) {
    console.error('Unable to record daily login:', loginActivityError.message);
  }
};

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

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser && (existingUser.isEmailVerified || existingUser.role !== 'student')) {
      return res.status(400).json({
        message: 'هذا البريد الإلكتروني مستخدم بالفعل',
        code: 'EMAIL_IN_USE',
      });
    }

    // Generate a cryptographically secure 6-digit OTP
    const otp = String(crypto.randomInt(100000, 999999 + 1));

    // Hash the OTP and set expiration (10 minutes)
    const otpHash = await crypto.createHash('sha256').update(otp).digest('hex');

    // Hash the password securely using bcrypt
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create pending registration - status is 'active' but account is locked until OTP verification
    // isEmailVerified is explicitly set to false; new users must complete OTP verification.
    // A previous signup with the same address that never finished verification is
    // refreshed (credentials + new code) instead of being rejected as "already used".
    let user;
    let createdUser = false;
    if (existingUser) {
      existingUser.name = String(name).trim();
      existingUser.password = hashedPassword;
      existingUser.status = 'active';
      existingUser.isEmailVerified = false;
      existingUser.verificationCode = otpHash;
      existingUser.verificationCodeExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
      existingUser.verificationAttempts = 0;
      user = await existingUser.save();
    } else {
      user = await User.create({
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
      createdUser = true;
    }

    // Send OTP email. In local development an invalid SMTP configuration must
    // not make signup impossible; the code is printed to the server console
    // instead when DEV_OTP_LOG=true.
    const demo = isDemoMode();
    let emailDelivered = true;
    if (demo) {
      // Demo mode: skip SMTP entirely and hand the code back to the page.
      // The code is never logged, and verification still uses the stored hash.
      emailDelivered = false;
      console.log(
        `[demo] Email delivery simulated for ${cleanEmail}. The OTP is shown on the verification page only.`
      );
    } else {
      try {
        await sendEmailVerificationEmail(user.email, otp);
      } catch (emailError) {
        console.error(
          `Registration email failed (${emailError.code || 'EMAIL_ERROR'}): ${emailError.message}`
        );
        if (!canFallBackToDevOtp()) {
          console.error(
            'Check SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS (or EMAIL_HOST/EMAIL_PORT/EMAIL_USER/EMAIL_PASS) and EMAIL_FROM in server/.env.'
          );
          // Only roll back an account created by this request; never delete an
          // existing (unverified) account the student is retrying.
          if (createdUser) await User.deleteOne({ _id: user._id });
          return res.status(503).json({
            message:
              'We could not send the verification email. Please try again later or contact support.',
            code: 'EMAIL_SEND_FAILED',
          });
        }
        emailDelivered = false;
        // logDevOtp only prints when DEV_OTP_LOG=true; the automatic fallback for
        // an unconfigured SMTP setup must print the code regardless.
        console.warn(`[dev] Email delivery unavailable. Verification OTP for ${cleanEmail}: ${otp}`);
      }
    }

    // Return pending registration response - do NOT create active account yet
    res.status(200).json({
      message: demo
        ? 'Demo mode: email delivery is simulated. Use the code shown on the verification page.'
        : emailDelivered
          ? 'A verification code has been sent to your email address. Please check your inbox and enter the 6-digit code to complete your registration.'
          : 'Email delivery is unavailable. Check the server console for the verification code.',
      code: 'PENDING_REGISTRATION',
      pendingUserId: user._id,
      email: cleanEmail,
      emailDelivered,
      ...(demo ? { demoMode: true, demoOtp: otp } : {}),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// @desc    Send email verification email
// @access  Private
const sendEmailVerificationEmail = async (email, otp) => {
  await sendMail({
    from: getFromAddress(),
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
      // Check if this is an existing account that was verified through the old
      // flow. Locked-out accounts also have no code, but they retain an
      // expiration timestamp and failed attempts, so they must not pass here.
      const wasOldFlowVerified =
        user.status === 'active' &&
        user.verificationCode === undefined &&
        user.verificationCodeExpires === undefined &&
        (user.verificationAttempts || 0) === 0;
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

      // Record today's student visit for the activity calendar.
      await recordLoginDayQuietly(user);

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
  // A valid JWT presented here means an authenticated session was
  // established/restored (e.g. Remember-Me on a new visit, on any page —
  // not only the dashboard). Record today's login day for students;
  // idempotent per day, so app-load /auth/me calls never duplicate it.
  await recordLoginDayQuietly(req.user);
  return res.json({ user: publicUser(req.user) });
};

// @desc    Send password reset email
// @access  Private (called by forgotPassword)
const sendPasswordResetEmail = async (email, resetToken) => {
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const resetUrl = `${frontendUrl}/reset-password/${resetToken}`;

  await sendMail({
    from: getFromAddress(),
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
    const { otp, email } = req.body;

    if (!otp || !email) {
      return res.status(400).json({ message: 'Email and OTP are required', code: 'MISSING_FIELDS' });
    }

    if (String(otp).length !== 6) {
      return res.status(400).json({ message: 'Invalid OTP format', code: 'INVALID_OTP_FORMAT' });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Bind the OTP to the email address so a code cannot be used for another account.
    const user = await User.findOne({
      email: cleanEmail,
      verificationCode: crypto.createHash('sha256').update(String(otp)).digest('hex'),
      verificationCodeExpires: { $gt: Date.now() },
      verificationAttempts: { $lt: 3 }, // Allow up to 3 attempts
    });

    if (!user) {
      await recordFailedOtpAttempt(cleanEmail);
      return res.status(400).json({ message: 'Invalid or expired OTP', code: 'INVALID_OR_EXPIRED_OTP' });
    }

    // OTP verified - clear verification code and issue a short-lived reset token.
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    user.verificationAttempts = 3; // Mark as completed
    await user.save();

    const resetToken = jwt.sign(
      { id: user._id.toString(), purpose: 'password-reset' },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    res.status(200).json({
      message: 'OTP verified successfully',
      code: 'OTP_VERIFIED',
      resetToken,
    });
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
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    user.verificationCode = otpHash;
    user.verificationCodeExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    user.verificationAttempts = 0;
    await user.save({ validateBeforeSave: false });
    recordOtpAttempt(otpKey);

    // Send OTP email. Unverified accounts get the verification template;
    // verified accounts get the password-recovery one.
    // Demo mode only applies to the email-verification flow.
    const demo = isDemoMode() && !user.isEmailVerified;
    let emailDelivered = true;
    if (demo) {
      emailDelivered = false;
      console.log(
        `[demo] Email delivery simulated for ${user.email}. The OTP is shown on the verification page only.`
      );
    } else {
      try {
        if (user.isEmailVerified) {
          await sendOtpEmail(user.email, otp);
        } else {
          await sendEmailVerificationEmail(user.email, otp);
        }
      } catch (emailError) {
        console.error(
          `OTP email failed (${emailError.code || 'EMAIL_ERROR'}): ${emailError.message}`
        );
        // Never claim a resend succeeded when nothing was sent.
        if (!canFallBackToDevOtp()) {
          return res.status(503).json({
            message: 'We could not send the verification email. Please try again later or contact support.',
            code: 'EMAIL_SEND_FAILED',
          });
        }
        emailDelivered = false;
        console.warn(`[dev] Email delivery unavailable. Verification OTP for ${user.email}: ${otp}`);
      }
    }

    res.status(200).json({
      message: 'If an account with this email exists, an OTP has been sent.',
      code: 'OTP_SENT',
      emailDelivered,
      ...(demo ? { demoMode: true, demoOtp: otp } : {}),
    });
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
    const { password, confirmPassword, resetToken } = req.body;

    if (!password || !confirmPassword) {
      return res.status(400).json({ message: 'Password and confirmation are required', code: 'MISSING_FIELDS' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match', code: 'PASSWORDS_DO_NOT_MATCH' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters', code: 'PASSWORD_TOO_SHORT' });
    }

    if (!resetToken) {
      return res.status(400).json({ message: 'Please verify OTP first', code: 'MISSING_RESET_TOKEN' });
    }

    let payload;
    try {
      payload = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({
        message: 'The password reset session has expired. Please request a new OTP.',
        code: 'INVALID_OR_EXPIRED_RESET_TOKEN',
      });
    }

    if (payload?.purpose !== 'password-reset' || !payload?.id) {
      return res.status(400).json({ message: 'Invalid password reset token', code: 'INVALID_RESET_TOKEN' });
    }

    const user = await User.findById(payload.id);
    if (!user) {
      return res.status(400).json({ message: 'Account not found', code: 'ACCOUNT_NOT_FOUND' });
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Update password and clear verification state
    user.password = hashedPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    user.verificationAttempts = 3;
    await user.save();

    // A session is established for the student below: record today's visit.
    await recordLoginDayQuietly(user);

    const newToken = generateToken(user._id);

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
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    user.verificationCode = otpHash;
    user.verificationCodeExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    user.verificationAttempts = 0;
    await user.save({ validateBeforeSave: false });
    recordOtpAttempt(otpKey);

    // Send OTP email
    try {
      await sendOtpEmail(user.email, otp);
    } catch (emailError) {
      // Keep the response generic, but make the failure visible to operators.
      console.error('OTP email failed:', emailError.message);
      logDevOtp(user.email, otp);
    }

    res.status(200).json({ message: 'If an account with this email exists, an OTP has been sent.', code: 'OTP_SENT' });
  } catch (error) {
    res.status(500).json({ message: 'Server error: ' + error.message, code: 'SERVER_ERROR' });
  }
};

// @desc    Send OTP email
// @access  Private
const sendOtpEmail = async (email, otp) => {
  await sendMail({
    from: getFromAddress(),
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

    if (!otp || !email) {
      return res.status(400).json({ message: 'Email and OTP are required', code: 'MISSING_FIELDS' });
    }

    if (String(otp).length !== 6) {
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
      await recordFailedOtpAttempt(cleanEmail);
      return res.status(400).json({ message: 'Invalid or expired OTP', code: 'INVALID_OR_EXPIRED_OTP' });
    }

    // Mark email as verified and clear verification state
    user.isEmailVerified = true;
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    user.verificationAttempts = 3; // Mark as completed
    await user.save();

    // A session is established for the new student below: record today's visit.
    await recordLoginDayQuietly(user);

    // Generate auth token
    const newToken = generateToken(user._id);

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
