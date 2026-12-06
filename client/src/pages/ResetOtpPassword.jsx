import React, { useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import { API_BASE } from '../lib/api';
import styles from './ResetOtpPassword.module.css';

export default function ResetOtpPassword() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const location = useLocation();
  const email = String(location.state?.email || '').trim().toLowerCase();

  const [loading, setLoading] = useState(false);
  const [otpParts, setOtpParts] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);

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
    if (!email) {
      setError(t('auth.emailRequired'));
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
        body: JSON.stringify({ otp: code, email }),
      });
      const data = await result.json();
      setLoading(false);
      if (result.ok) {
        if (!data.resetToken) {
          setError(t('auth.resetFailed'));
          return;
        }
        setVerified(true);
        setTimeout(() => {
          navigate('/new-password', {
            replace: true,
            state: { resetToken: data.resetToken },
          });
        }, 2000);
      } else {
        setError(data.message || t('auth.invalidOtp'));
        setVerified(false);
      }
    } catch {
      setLoading(false);
      setError(t('auth.networkError'));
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
                      handleInputChange(i);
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

              <button type="submit" disabled={loading} className="btn w-full">
                {loading ? t('auth.verifying') : t('auth.verifyOtp')}
              </button>
            </form>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}