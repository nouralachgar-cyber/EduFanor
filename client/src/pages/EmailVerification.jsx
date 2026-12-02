import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import { API_BASE, setStoredToken, setStoredUser } from '../lib/api';
import styles from './EmailVerification.module.css';

export default function EmailVerification() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const location = useLocation();
  const { email } = location.state || {};
  const verificationEmail = String(email || '').trim().toLowerCase();

  const [loading, setLoading] = useState(false);
  const [otpParts, setOtpParts] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [resendDisabled, setResendDisabled] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showResend, setShowResend] = useState(false);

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

  const handleInputChange = (index, value) => {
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
        setSuccess(true);
        const { token, ...userData } = data;
        setStoredUser(userData, true);
        setStoredToken(token, true);
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      } else {
        setError(data.message || t('auth.invalidOtp'));
        // Increment attempts
        try {
          await fetch(`${API_BASE}/auth/increment-otp-attempts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: verificationEmail }),
          });
        } catch (err) {
          // Ignore
        }
      }
    } catch (err) {
      setLoading(false);
      setError(t('auth.networkError'));
    }
  };

  const resendOtp = async () => {
    setResendDisabled(true);
    setResendCooldown(300); // 5 minutes countdown in seconds
    setShowResend(false);
    try {
      await fetch(`${API_BASE}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verificationEmail }),
      });
    } catch (err) {
      // ignore
    }
  };

  // Start cooldown timer when component mounts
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
              <p className="text-center text-sm text-ink-soft mt-2">
                {isAr ? 'البريد الإلكتروني': 'Email'}:
                <span className="font-medium">{isAr ? '*****' : '*****'}@edufanor.com</span>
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
                    ref={inputs && inputs.current ? inputs.current[i] : null}
                    type="number"
                    maxLength="1"
                    value={otpParts[i]}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^0-9]/g, '');
                      setOtpParts(prev => {
                        const parts = [...prev];
                        parts[i] = value;
                        return parts;
                      });
                      handleInputChange(i, value);
                      if (value.length === 1 && i < 5) {
                        handleKeyDown({ key: 'ArrowRight', target: { value } }, i);
                      }
                    }}
                    onKeyDown={(e) => handleKeyDown(e, i)}
                    inputMode="numeric"
                    className={styles['otp-input']}
                    defaultValue=""
                    autoCapitalize="off"
                  />
                ))}
              </div>

              <button type="submit" disabled={loading || resendDisabled} className="btn w-full mt-4">
                {loading ? t('auth.resending') : resendDisabled ? `جاري العد ${resendCooldown} ثانية` : t('auth.verifyOtp')}
              </button>

              {resendDisabled && (
                <p className="text-center text-sm mt-2 text-ink-soft">
                  {isAr ? 'يمكنك إعادة الطلب بعد {cooldown} ثانية' : `Resend in {cooldown} seconds`}
                </p>
              )}

              {showResend && (
                <button onClick={() => setShowResend(false)} className="text-sm text-ink-soft hover:text-primary">
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
              )}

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