import React, { useContext, useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import { AuthContext } from '../context/AuthContext';
import { API_BASE } from '../lib/api';
import styles from './EmailVerification.module.css';

export default function EmailVerification() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const location = useLocation();
  const { completeSession } = useContext(AuthContext);
  const { email, emailDelivered } = location.state || {};
  const verificationEmail = String(email || '').trim().toLowerCase();

  const [loading, setLoading] = useState(false);
  const [otpParts, setOtpParts] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [resendDisabled, setResendDisabled] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Countdown for resend
  useEffect(() => {
    if (resendCooldown > 0) {
      const interval = setInterval(() => {
        setResendCooldown(prev => prev - 1);
        if (prev <= 1) {
          clearInterval(interval);
          setResendCooldown(0);
          setResendDisabled(false);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [resendCooldown]);

  // Auto-focus next input on input change
  const inputs = useRef(null);

  const handleInputChange = (index) => {
    const nextIndex = index + 1;
    if (nextIndex < 6) {
      setOtpParts(prev => {
        const parts = [...prev];
        parts[nextIndex] = '';
        return parts;
      });
      if (inputs.current && inputs.current[nextIndex]) {
        inputs.current[nextIndex].focus();
      }
    }
  };

  const handleKeyDown = (event, index) => {
    if (event.key === 'Backspace' && !event.target.value && index > 0) {
      setOtpParts(prev => {
        const parts = [...prev];
        parts[index - 1] = '';
        return parts;
      });
      if (inputs.current && inputs.current[index - 1]) {
        inputs.current[index - 1].focus();
      }
    }
    if (event.key === 'ArrowRight' && index < 5) {
      if (inputs.current && inputs.current[index + 1]) {
        inputs.current[index + 1].focus();
      }
    }
  };

  const verifyOtp = async () => {
    const code = otpParts.join('');
    if (code.length !== 6) {
      setError(t('auth.invalidOtp'));
      return;
    }
    if (!verificationEmail) {
      setError(t('auth.emailRequired'));
      return;
    }

    setError('');
    setLoading(true);
    try {
      const result = await fetch(`${API_BASE}/auth/verify-otp-and-create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ otp: code, email: verificationEmail }),
      });
      const data = await result.json();
      setLoading(false);
      if (result.ok) {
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
        setSuccess(true);
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      } else {
        setError(data.message || t('auth.invalidOtp'));
      }
    } catch {
      setLoading(false);
      setError(t('auth.networkError'));
    }
  };

  const resendOtp = async () => {
    if (!verificationEmail) {
      setError(t('auth.emailRequired'));
      return;
    }

    setError('');
    try {
      const result = await fetch(`${API_BASE}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verificationEmail }),
      });
      const data = await result.json();
      if (!result.ok) {
        setError(data.message || t('auth.serviceUnavailable'));
        return;
      }
      setResendDisabled(true);
      setResendCooldown(300); // 5 minutes countdown in seconds
    } catch {
      setError(t('auth.networkError'));
    }
  };

  return (
    <AuthLayout>
      <div className="min-h-screen bg-canvas text-ink p-4 sm:p-6">
        <div className="max-w-md w-full space-y-8 py-8">
          {success ? (
            <div>
              <h2 className="text-center text-2xl font-bold">{isAr ? 'تم إنشاء الحساب بنجاح' : 'Account Created Successfully'}</h2>
              <p className="text-center text-base text-ink-soft">{isAr ? 'تم التحقق من البريد الإلكتروني وإنشاء الحساب. تسجيل الدخول الآن.' : 'Email verified and account created. Login now.'}</p>
              <div className="text-center">
                <button onClick={() => navigate('/login')} className="btn mt-4">
                  {isAr ? 'تسجيل الدخول' : 'Login'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(event) => { event.preventDefault(); verifyOtp(); }}>
              <h2 className="text-center text-2xl font-bold">{isAr ? 'التحقق من البريد الإلكتروني' : 'Verify Email Address'}</h2>
              <p className="text-center text-base text-ink-soft">
                {isAr ? 'تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني' : 'A 6-digit verification code has been sent to your email address'}
              </p>
              {emailDelivered === false && (
                <p
                  role="status"
                  className="mt-3 rounded-lg border border-line bg-canvas p-3 text-center text-sm text-ink-soft"
                >
                  {t('auth.emailDeliveryUnavailable')}
                </p>
              )}
              <p className="text-center text-sm text-ink-soft mt-2">
                {isAr ? 'البريد الإلكتروني' : 'Email'}:
                <span className="font-medium break-all" dir="ltr">
                  {verificationEmail || '—'}
                </span>
              </p>

              {error && (
                <div role="alert" className="mb-4 p-3 rounded-lg bg-negative-soft text-negative-ink text-sm">
                  {error}
                </div>
              )}

              {success && (
                <div role="alert" className="mb-4 p-3 rounded-lg bg-positive-soft text-positive-ink text-sm">
                  {isAr ? 'رمز التحقق已被验证' : 'OTP verified successfully'}
                </div>
              )}

              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: 6 }, (_, i) => (
                  <input
                    key={i}
                    ref={(element) => {
                      if (!inputs.current) inputs.current = [];
                      inputs.current[i] = element;
                    }}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    maxLength={1}
                    value={otpParts[i]}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^0-9]/g, '').slice(0, 1);
                      setOtpParts(prev => {
                        const parts = [...prev];
                        parts[i] = value;
                        return parts;
                      });
                      handleInputChange(i);
                      if (value.length === 1 && i < 5) {
                        handleKeyDown({ key: 'ArrowRight', target: { value } }, i);
                      }
                    }}
                    onKeyDown={(e) => handleKeyDown(e, i)}
                    className={styles['otp-input']}
                    autoCapitalize="off"
                  />
                ))}
              </div>

              <button type="submit" disabled={loading} className="btn w-full mt-4">
                {loading ? t('auth.verifying') : t('auth.verifyOtp')}
              </button>

              <button
                type="button"
                onClick={resendOtp}
                disabled={resendDisabled}
                className="mt-3 w-full rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {resendDisabled
                  ? `${isAr ? 'إعادة الإرسال بعد' : 'Resend in'} ${resendCooldown}s`
                  : t('auth.resendCode')}
              </button>

              <p className="text-center text-sm text-ink-soft mt-4">
                {isAr ? 'هل لديك حساب؟ تسجيل الدخول' : 'Already have an account? Login'}
                <Link to="/login" className="font-medium text-ink-soft hover:text-primary">
                  {isAr ? 'تسجيل الدخول' : 'Login'}
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}