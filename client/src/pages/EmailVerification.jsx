import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import { AuthContext } from '../context/AuthContext';
import { API_BASE } from '../lib/api';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from '../components/icons';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 300;
const PENDING_EMAIL_KEY = 'edu_pending_email';
const DEMO_OTP_KEY = 'edu_demo_otp';
const OTP_REQUEST_TIMEOUT_MS = 30000;

const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const EXTENDED_ARABIC_INDIC_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

// Keep only Western digits. Arabic-Indic digits are normalized to 0-9 so the
// code always matches the six ASCII digits stored by the server.
const digitsOnly = (value) =>
  String(value || '')
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_INDIC_DIGITS.indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String(EXTENDED_ARABIC_INDIC_DIGITS.indexOf(digit)))
    .replace(/[^0-9]/g, '');

const maskEmail = (value) => {
  const text = String(value || '');
  const at = text.indexOf('@');
  if (at <= 0) return text;
  const local = text.slice(0, at);
  const domain = text.slice(at);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'•'.repeat(Math.max(2, local.length - visible.length))}${domain}`;
};

const readPendingEmail = () => {
  try {
    return sessionStorage.getItem(PENDING_EMAIL_KEY) || '';
  } catch {
    return '';
  }
};

const readDemoOtp = (email) => {
  try {
    const stored = JSON.parse(sessionStorage.getItem(DEMO_OTP_KEY) || 'null');
    if (stored && stored.email === email && /^[0-9]{6}$/.test(stored.otp)) return stored.otp;
    return '';
  } catch {
    return '';
  }
};

const saveDemoOtp = (email, otp) => {
  try {
    sessionStorage.setItem(DEMO_OTP_KEY, JSON.stringify({ email, otp }));
  } catch {
    /* Storage can be unavailable. */
  }
};

const clearDemoOtp = () => {
  try {
    sessionStorage.removeItem(DEMO_OTP_KEY);
  } catch {
    /* Storage can be unavailable. */
  }
};

const formatCountdown = (totalSeconds) => {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
};

export default function EmailVerification() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const location = useLocation();
  const { completeSession } = useContext(AuthContext);

  // Keep the pending address across refreshes: location.state is lost on F5.
  const [verificationEmail] = useState(() => {
    const fromState = String(location.state?.email || '').trim().toLowerCase();
    if (fromState) {
      try {
        sessionStorage.setItem(PENDING_EMAIL_KEY, fromState);
      } catch {
        /* Storage can be unavailable. */
      }
      return fromState;
    }
    return readPendingEmail().trim().toLowerCase();
  });

  const [demoOtp, setDemoOtp] = useState(() => {
    const fromState = digitsOnly(location.state?.demoOtp).slice(0, OTP_LENGTH);
    if (location.state?.demoMode && verificationEmail && fromState.length === OTP_LENGTH) {
      saveDemoOtp(verificationEmail, fromState);
      return fromState;
    }
    return verificationEmail ? readDemoOtp(verificationEmail) : '';
  });
  const [otpParts, setOtpParts] = useState(Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [success, setSuccess] = useState(false);
  const [deliveryWarning, setDeliveryWarning] = useState(
    () =>
      verificationEmail !== '' &&
      location.state?.emailDelivered === false &&
      !location.state?.demoMode
  );

  const inputs = useRef([]);
  const verifyLock = useRef(false);
  const resendLock = useRef(false);
  const redirectTimer = useRef(null);

  const otpCode = otpParts.join('');
  const otpComplete = otpCode.length === OTP_LENGTH;
  const maskedEmail = maskEmail(verificationEmail);
  const cooldownLabel = formatCountdown(resendCooldown);
  const resendDisabled = resending || resendCooldown > 0;

  const deliveryErrorMessage = isAr
    ? 'تعذر إرسال البريد الإلكتروني، لذلك لم يتم إرسال رمز جديد. حاول مرة أخرى لاحقاً أو تواصل مع الدعم.'
    : 'The verification email could not be sent, so no new code was delivered. Try again later or contact support.';

  // Single timeout chain: one timer at a time, cleaned up on unmount.
  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setResendCooldown((previous) => Math.max(0, previous - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(
    () => () => {
      if (redirectTimer.current) window.clearTimeout(redirectTimer.current);
    },
    []
  );

  useEffect(() => {
    if (verificationEmail && !success) {
      inputs.current[0]?.focus({ preventScroll: true });
    }
  }, [verificationEmail, success]);

  const messageFor = (data, fallback) => {
    switch (data?.code) {
      case 'RATE_LIMITED':
        return isAr
          ? 'تم طلب الرمز مرات كثيرة. حاول مرة أخرى بعد بضع دقائق.'
          : 'Too many code requests. Please try again in a few minutes.';
      case 'INVALID_OR_EXPIRED_OTP':
      case 'INVALID_OTP_FORMAT':
        return isAr
          ? 'الرمز غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً.'
          : 'The code is invalid or has expired. Request a new code.';
      case 'MISSING_EMAIL':
      case 'MISSING_FIELDS':
        return isAr ? 'البريد الإلكتروني مطلوب.' : 'Email is required.';
      case 'EMAIL_SEND_FAILED':
      case 'EMAIL_NOT_CONFIGURED':
        return deliveryErrorMessage;
      default:
        return data?.message || fallback;
    }
  };

  const focusInput = (index) => {
    if (index >= 0 && index < OTP_LENGTH) inputs.current[index]?.focus();
  };

  // Fill boxes from `index` with one or more digits (typing, paste, autofill).
  const fillOtp = (index, rawValue) => {
    const digits = digitsOnly(rawValue);
    if (!digits) return;

    const toFill = digits.slice(0, OTP_LENGTH - index);
    setOtpParts((previous) => {
      const parts = [...previous];
      for (let offset = 0; offset < toFill.length; offset += 1) {
        parts[index + offset] = toFill[offset];
      }
      return parts;
    });

    const nextIndex = index + toFill.length;
    focusInput(nextIndex < OTP_LENGTH ? nextIndex : OTP_LENGTH - 1);
  };

  const handleOtpChange = (index, value) => {
    if (error) setError('');
    if (value === '') {
      setOtpParts((previous) => {
        const parts = [...previous];
        parts[index] = '';
        return parts;
      });
      return;
    }
    fillOtp(index, value);
  };

  const handleOtpPaste = (event, index) => {
    event.preventDefault();
    fillOtp(index, event.clipboardData?.getData('text') || '');
  };

  const handleKeyDown = (event, index) => {
    const forwardKey = isAr ? 'ArrowLeft' : 'ArrowRight';
    const backwardKey = isAr ? 'ArrowRight' : 'ArrowLeft';

    if (event.key === forwardKey) {
      event.preventDefault();
      focusInput(index + 1);
      return;
    }
    if (event.key === backwardKey) {
      event.preventDefault();
      focusInput(index - 1);
      return;
    }
    if (event.key === 'Backspace' && !event.currentTarget.value && index > 0) {
      setOtpParts((previous) => {
        const parts = [...previous];
        parts[index - 1] = '';
        return parts;
      });
      focusInput(index - 1);
    }
  };

  const verifyOtp = async () => {
    if (verifyLock.current || loading || success) return;
    if (!otpComplete) {
      setError(isAr ? 'أدخل الأرقام الستة كاملة أولاً.' : 'Enter all six digits first.');
      return;
    }
    if (!verificationEmail) {
      setError(t('auth.emailRequired'));
      return;
    }

    verifyLock.current = true;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const result = await fetch(`${API_BASE}/auth/verify-otp-and-create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: otpCode, email: verificationEmail }),
        signal: AbortSignal.timeout(OTP_REQUEST_TIMEOUT_MS),
      });
      const data = await result.json().catch(() => ({}));

      if (!result.ok) {
        setError(messageFor(data, t('auth.loginFailed')));
        return;
      }
      if (!data.token) {
        setError(data.message || t('auth.loginFailed'));
        return;
      }

      const userData = { ...data };
      delete userData.token;
      delete userData.message;
      delete userData.code;

      // Update the auth context immediately. Writing storage alone is not
      // enough: the provider would still consider the user signed out and
      // ProtectedRoute would redirect away from the dashboard.
      completeSession(userData, data.token, true);
      try {
        sessionStorage.removeItem(PENDING_EMAIL_KEY);
      } catch {
        /* Storage can be unavailable. */
      }
      clearDemoOtp();
      setSuccess(true);
      redirectTimer.current = window.setTimeout(() => navigate('/dashboard'), 2200);
    } catch {
      setError(t('auth.networkError'));
    } finally {
      verifyLock.current = false;
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    if (resendLock.current || resending || resendCooldown > 0) return;
    if (!verificationEmail) {
      setError(t('auth.emailRequired'));
      return;
    }

    resendLock.current = true;
    setError('');
    setNotice('');
    setResending(true);
    try {
      const result = await fetch(`${API_BASE}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verificationEmail }),
        signal: AbortSignal.timeout(OTP_REQUEST_TIMEOUT_MS),
      });
      const data = await result.json().catch(() => ({}));

      if (!result.ok) {
        setError(messageFor(data, t('auth.serviceUnavailable')));
        return;
      }

      // Demo mode: the server generated a real OTP (hashed, stored, expiring)
      // and returned it instead of emailing it. Show it and start the cooldown.
      const demoOtpFromServer =
        data.demoMode === true ? digitsOnly(data.demoOtp).slice(0, OTP_LENGTH) : '';
      if (demoOtpFromServer.length === OTP_LENGTH) {
        setDeliveryWarning(false);
        setDemoOtp(demoOtpFromServer);
        saveDemoOtp(verificationEmail, demoOtpFromServer);
        setOtpParts(Array(OTP_LENGTH).fill(''));
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
        setNotice(
          isAr
            ? 'وضع العرض: تم إنشاء رمز جديد ومعروض أعلاه.'
            : 'Demo mode: a new code was generated and is shown above.'
        );
        window.requestAnimationFrame(() => inputs.current[0]?.focus());
        return;
      }

      // Any accepted non-demo resend replaces the stored code, so a previously
      // displayed demo code is no longer valid.
      setDemoOtp('');
      clearDemoOtp();

      // A 200 response can still mean the mail server rejected the message.
      // Only start the cooldown when delivery was actually accepted.
      if (data.emailDelivered === false) {
        setDeliveryWarning(true);
        setError(deliveryErrorMessage);
        return;
      }
      // The server hides whether the address exists, so a response without
      // the delivery flag does not prove that an email was sent.
      if (data.emailDelivered !== true) {
        setNotice(
          isAr
            ? 'إذا كان هناك حساب بهذا العنوان، فقد تم إرسال رمز إليه.'
            : 'If an account exists for this address, a code has been sent to it.'
        );
        return;
      }

      setDeliveryWarning(false);
      setOtpParts(Array(OTP_LENGTH).fill(''));
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setNotice(
        isAr
          ? 'تم إرسال رمز تحقق جديد إلى بريدك الإلكتروني.'
          : 'A new verification code has been sent to your email.'
      );
      window.requestAnimationFrame(() => inputs.current[0]?.focus());
    } catch {
      setError(t('auth.networkError'));
    } finally {
      resendLock.current = false;
      setResending(false);
    }
  };

  const otpInputClass = (index) =>
    [
      'h-12 w-full min-w-0 rounded-xl border-2 text-center text-xl font-extrabold caret-primary outline-none transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 sm:h-14 sm:text-2xl',
      otpParts[index]
        ? 'border-primary bg-highlight text-ink'
        : 'border-line bg-canvas text-ink hover:border-line-strong',
      'focus:border-primary focus:bg-surface focus:shadow-[0_0_0_4px_rgba(191,162,219,0.28)]',
    ].join(' ');

  const alertClass =
    'flex items-start gap-2 rounded-xl border border-line px-3.5 py-3 text-xs font-medium leading-relaxed';

  return (
    <AuthLayout>
      <div className="w-full animate-fade-up">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-highlight blur-3xl"
          />

          <div className="relative">
            {success ? (
              <div className="py-4 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-positive-soft text-positive ring-8 ring-positive-soft">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h2 className="mt-5 text-2xl font-extrabold text-ink">
                  {isAr ? 'تم التحقق من بريدك' : 'Email verified'}
                </h2>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-ink-soft">
                  {isAr
                    ? 'تم إنشاء حسابك بنجاح. سننقلك إلى لوحة التحكم خلال لحظات.'
                    : 'Your account is ready. Taking you to your dashboard in a moment.'}
                </p>
                <div className="mt-5 flex items-center justify-center gap-2 text-xs font-semibold text-ink-soft">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  {isAr ? 'جارٍ التحويل…' : 'Redirecting…'}
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary transition hover:bg-primary-hover"
                >
                  {isAr ? 'الانتقال الآن' : 'Go now'}
                  {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  verifyOtp();
                }}
                noValidate
                className="space-y-5"
              >
                <header className="text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F0D9FF] to-[#BFA2DB] text-[#393053] shadow-[0_12px_30px_-14px_rgba(99,89,133,0.65)] ring-1 ring-white/40">
                    <Mail className="h-7 w-7" />
                  </div>
                  <h1 className="mt-4 text-[1.65rem] font-extrabold leading-tight tracking-tight text-ink">
                    {isAr ? 'تحقق من بريدك الإلكتروني' : 'Verify your email'}
                  </h1>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-ink-soft">
                    {isAr
                      ? 'أدخل الرمز المكوّن من 6 أرقام الذي أرسلناه إليك لإكمال إنشاء حسابك.'
                      : 'Enter the 6-digit code we sent you to finish creating your account.'}
                  </p>
                </header>

                {verificationEmail && (
                  <div className="rounded-2xl border border-line bg-canvas px-3.5 py-3 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-soft">
                      {isAr ? 'أُرسل إلى' : 'Sent to'}
                    </p>
                    <p
                      dir="ltr"
                      className="mt-1 flex items-center justify-center gap-2 text-sm font-bold text-ink"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-primary" />
                      <span className="min-w-0 break-all">{maskedEmail}</span>
                    </p>
                  </div>
                )}

                {demoOtp && (
                  <div className="rounded-2xl border border-dashed border-line-strong bg-highlight px-4 py-3.5 text-center">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink">
                      DEMO MODE — Email delivery simulated
                    </p>
                    <p
                      dir="ltr"
                      className="mt-1.5 font-english text-2xl font-black tracking-[0.4em] text-primary"
                    >
                      {demoOtp}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
                      {isAr
                        ? 'استخدم هذا الرمز لإكمال التحقق. لا يتم إرسال أي بريد في وضع العرض.'
                        : 'Use this code to complete verification. No email is sent in demo mode.'}
                    </p>
                  </div>
                )}

                {deliveryWarning && !error && (
                  <div role="status" className={`${alertClass} bg-caution-soft text-caution-ink`}>
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{deliveryErrorMessage}</span>
                  </div>
                )}

                {error && (
                  <div role="alert" className={`${alertClass} bg-negative-soft text-negative-ink`}>
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="min-w-0 break-words">{error}</span>
                  </div>
                )}

                {notice && !error && (
                  <div role="status" className={`${alertClass} bg-positive-soft text-positive-ink`}>
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{notice}</span>
                  </div>
                )}

                {!verificationEmail ? (
                  <div className="rounded-2xl border border-line bg-canvas p-5 text-center">
                    <Mail className="mx-auto h-8 w-8 text-primary" />
                    <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                      {isAr
                        ? 'لا يوجد بريد إلكتروني قيد التحقق. ابدأ بالتسجيل أولاً.'
                        : 'There is no email pending verification. Start by creating an account.'}
                    </p>
                    <Link
                      to="/register"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:text-primary-hover hover:underline"
                    >
                      {isAr ? 'العودة إلى التسجيل' : 'Back to registration'}
                    </Link>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-ink">
                          {isAr ? 'رمز التحقق' : 'Verification code'}
                        </span>
                        <span
                          dir="ltr"
                          className="text-[10px] font-semibold tabular-nums text-ink-soft"
                        >
                          {otpParts.filter(Boolean).length}/{OTP_LENGTH}
                        </span>
                      </div>
                      <div
                        dir={isAr ? 'rtl' : 'ltr'}
                        role="group"
                        aria-label={isAr ? 'أرقام رمز التحقق' : 'Verification code digits'}
                        className="grid grid-cols-6 gap-1.5 sm:gap-2.5"
                      >
                        {Array.from({ length: OTP_LENGTH }, (_, index) => (
                          <input
                            key={index}
                            ref={(element) => {
                              inputs.current[index] = element;
                            }}
                            type="text"
                            dir="ltr"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete={index === 0 ? 'one-time-code' : 'off'}
                            maxLength={1}
                            value={otpParts[index]}
                            onChange={(event) => handleOtpChange(index, event.target.value)}
                            onPaste={(event) => handleOtpPaste(event, index)}
                            onKeyDown={(event) => handleKeyDown(event, index)}
                            onFocus={(event) => event.target.select()}
                            disabled={loading}
                            aria-label={`${isAr ? 'رقم الرمز' : 'Code digit'} ${index + 1}`}
                            className={otpInputClass(index)}
                            autoCapitalize="off"
                            autoCorrect="off"
                            spellCheck={false}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !otpComplete}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-on-primary shadow-[0_14px_30px_-16px_rgba(99,89,133,0.8)] transition hover:bg-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-4 w-4" />
                      )}
                      {loading ? t('auth.verifying') : t('auth.verifyOtp')}
                    </button>

                    <div className="rounded-2xl border border-dashed border-line bg-canvas px-3.5 py-3">
                      <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-between sm:text-start">
                        <span className="text-xs text-ink-soft">
                          {isAr ? 'لم يصلك الرمز؟' : "Didn't get the code?"}
                        </span>
                        <button
                          type="button"
                          onClick={resendOtp}
                          disabled={resendDisabled}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold text-primary transition hover:bg-highlight disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {resendCooldown > 0 ? (
                            <>
                              <Clock className="h-3.5 w-3.5" />
                              <span>
                                {isAr ? 'إعادة الإرسال بعد' : 'Resend in'}{' '}
                                <span dir="ltr" className="tabular-nums">
                                  {cooldownLabel}
                                </span>
                              </span>
                            </>
                          ) : resending ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              {isAr ? 'جارٍ الإرسال…' : 'Sending…'}
                            </>
                          ) : (
                            <>
                              <RefreshCw className="h-3.5 w-3.5" />
                              {t('auth.resendCode')}
                            </>
                          )}
                        </button>
                      </div>
                      {resendCooldown > 0 && (
                        <div
                          dir={isAr ? 'rtl' : 'ltr'}
                          className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-line"
                        >
                          <div
                            className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-linear"
                            style={{
                              width: `${(resendCooldown / RESEND_COOLDOWN_SECONDS) * 100}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}

                <p className="border-t border-line pt-4 text-center text-sm text-ink-soft">
                  {t('auth.hasAccount')}{' '}
                  <Link
                    to="/login"
                    className="font-bold text-primary underline-offset-4 hover:text-primary-hover hover:underline"
                  >
                    {t('auth.signIn')}
                  </Link>
                </p>
              </form>
            )}
          </div>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] font-medium text-ink-soft">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
          {isAr
            ? 'محمي بواسطة EduFanor — لا تشارك رمزك مع أحد.'
            : 'Protected by EduFanor — never share your code with anyone.'}
        </p>
      </div>
    </AuthLayout>
  );
}
