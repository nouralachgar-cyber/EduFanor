import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from '../components/icons';
import AuthLayout from '../components/AuthLayout';
import { API_BASE } from '../lib/api';
import styles from './ResetPassword.module.css';

export default function ResetPassword() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [verified, setVerified] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError(t('auth.passwordsDoNotMatch'));
      return;
    }
    if (password.length < 8) {
      setError(t('auth.passwordTooShort'));
      return;
    }
    setLoading(true);
    setError('');
    setSuccess(false);
    try {
      const result = await fetch(`${API_BASE}/auth/reset-password/${token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password, confirmPassword }),
      });
      const data = await result.json();
      setLoading(false);
      if (result.ok) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 3000);
      } else {
        setError(data.message || t('auth.resetFailed'));
      }
    } catch (err) {
      setLoading(false);
      setError(t('auth.networkError'));
    }
  };

  return (
    <AuthLayout>
      <div className="min-h-screen bg-canvas text-ink p-4 sm:p-6">
        <div className={styles['edufanor-auth-form']}>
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
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-center text-2xl font-bold">{isAr ? 'إعادة تعيين كلمة المرور' : 'Reset Password'}</h2>
              <p className="text-center text-base text-ink-soft">{isAr ? 'أدخل كلمة المرور الجديدة مرتين' : 'Enter your new password twice'}</p>

              {error && (
                <div role="alert" className="mb-4 p-3 rounded-lg bg-negative-soft text-negative-ink text-sm">
                  {error}
                </div>
              )}

              {success && (
                <div role="alert" className="mb-4 p-3 rounded-lg bg-positive-soft text-positive-ink text-sm">
                  {isAr ? 'تم إعادة تعيين كلمة المرور بنجاح' : 'Password reset successful'}
                </div>
              )}

              <label>
                <input
                  type="password"
                  name="password"
                  id="reset-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  placeholder={isAr ? 'كلمة المرور الجديدة' : 'New password'}
                  dir="ltr"
                />
                <span className={styles['edufanor-auth-span']}>{t('auth.newPassword')}</span>
              </label>

              <label>
                <input
                  type="password"
                  name="confirmPassword"
                  id="reset-confirm-password"
                  autoComplete="confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={loading}
                  placeholder={isAr ? 'تأكيد كلمة المرور' : 'Confirm password'}
                  dir="ltr"
                />
                <span className={styles['edufanor-auth-span']}>{t('auth.confirmPassword')}</span>
              </label>

              <button type="submit" disabled={loading} className={styles['edufanor-auth-submit']}>
                {loading ? t('auth.resetting') : t('auth.resetPassword')}
              </button>

              {token && (
                <p className="text-center text-sm text-ink-soft">
                  {isAr ? 'رقم الرمز:' : 'Reset token:'} {token}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}