import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import { API_BASE } from '../lib/api';
import styles from './ResetOtpPassword.module.css';

export default function ResetOtpPassword() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = useParams(); // OTP token from URL if coming from request-otp with token
  const email = String(location.state?.email || '').trim().toLowerCase();

  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpParts, setOtpParts] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [verified, setVerified] = useState(false);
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

    setError('');
    setLoading(true);
    try {
      const result = await fetch(`${API_BASE}/auth/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ otp: code }),
      });
      const data = await result.json();
      setLoading(false);
      if (result.ok) {
        setVerified(true);
        setTimeout(() => {
          navigate('/new-password', { replace: true });
        }, 2000);
      } else {
        setError(data.message || t('auth.invalidOtp'));
        setVerified(false);
        // Increment attempts
        await fetch(`${API_BASE}/auth/increment-otp-attempts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
      }
    } catch (err) {
      setLoading(false);
      setError(t('auth.networkError'));
    }
  };

  const resendOtp = async () => {
    setResendDisabled(true);
    setResendCooldown(300); // 5 minutes countdown
    // Call the resend endpoint
    try {
      await fetch(`${API_BASE}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } catch (err) {
      // ignore
    }
  };

  return (
    <AuthLayout>
      <div className="min-h-screen bg-canvas text-ink p-4 sm:p-6">
        <div className="max-w-md w-full space-y-8 py-8">
          {verified ? (
            <div>
              <h2 className="text-center text-2xl font-bold">{isAr ? 'كلمة المرور تم إعادة تعيينها' : 'Password Reset Successful'}</h2>
              <p className="text-center text-base text-ink-soft">{isAr ? 'كلمة المرور الجديدة تعمل الآن. قم بتسجيل الدخول.' : 'Your new password is now active. Please log in.'}</p>
              <div className="text-center">
                <button onClick={() => navigate('/login')} className="btn mt-4">
                  {isAr ? 'تسجيل الدخول' : 'Login'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-4">
              <h2 className="text-center text-2xl font-bold">{isAr ? 'التحقق من رمز التحقق' : 'Verify OTP'}</h2>
              <p className="text-center text-base text-ink-soft">{isAr ? 'أدخل الرمز المكون من 6 أرقام الذي تم إرساله إلى بريدك الإلكتروني' : 'Enter the 6-digit OTP sent to your email address'}</p>

              {error && (
                <div role="alert" className="mb-4 p-3 rounded-lg bg-negative-soft text-negative-ink text-sm">
                  {error}
                </div>
              )}

              {success && (
                <div role="alert" className="mb-4 p-3 rounded-lg bg-positive-soft text-positive-ink text-sm">
                  {isAr ? 'تم التحقق successfully' : 'Verification successful'}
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

              <button type="submit" disabled={loading || resendDisabled} className="btn w-full">
                {loading ? t('auth.resending') : resendDisabled ? `جاري العد التنازلي ${resendCooldown} ثانية` : t('auth.verifyOtp')}
              </button>

              {resendDisabled && (
                <p className="text-center text-sm text-ink-soft">
                  {isAr ? 'يمكنك إعادة الطلب بعد {cooldown} ثانية' : `Resend OTP in {cooldown} seconds`}
                </p>
              )}

              {token && (
                <p className="text-center text-sm text-ink-soft">
                  {isAr ? 'رقم الرمز من بريدك الإلكتروني' : 'OTP from your email'}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}