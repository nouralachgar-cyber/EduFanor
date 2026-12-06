import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import { API_BASE } from '../lib/api';

export default function NewPassword() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const location = useLocation();
  const resetToken = location.state?.resetToken || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!resetToken) {
      setError(t('auth.resetFailed'));
      return;
    }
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
      const result = await fetch(`${API_BASE}/auth/new-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password, confirmPassword, resetToken }),
      });
      const data = await result.json();
      setLoading(false);
      if (result.ok) {
        setSuccess(true);
        setTimeout(() => {
          // Navigate to login after successful password reset
          window.location.href = '/login';
        }, 2000);
      } else {
        setError(data.message || t('auth.setPasswordFailed'));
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
          {success ? (
            <div>
              <h2 className="text-center text-2xl font-bold">{isAr ? 'كلمة المرور تم تغييرها' : 'Password Changed Successfully'}</h2>
              <p className="text-center text-base text-ink-soft">{isAr ? 'كلمة المرور الجديدة تعمل الآن. قم بتسجيل الدخول.' : 'Your new password is now active. Please log in.'}</p>
              <div className="text-center">
                <button onClick={() => window.location.href = '/login'} className="btn mt-4">
                  {isAr ? 'تسجيل الدخول' : 'Login'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-center text-2xl font-bold">{isAr ? 'تعيين كلمة مرور جديدة' : 'Set New Password'}</h2>
              <p className="text-center text-base text-ink-soft">{isAr ? 'أدخل كلمة المرور الجديدة مرتين' : 'Enter your new password twice'}</p>

              {error && (
                <div role="alert" className="mb-4 p-3 rounded-lg bg-negative-soft text-negative-ink text-sm">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                <input
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder={isAr ? 'كلمة المرور الجديدة' : 'New password'}
                  dir="ltr"
                />
                <label>{t('auth.newPassword')}</label>

                <input
                  type="password"
                  name="confirmPassword"
                  autoComplete="confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder={isAr ? 'تأكيد كلمة المرور' : 'Confirm password'}
                  dir="ltr"
                />
                <label>{t('auth.confirmPassword')}</label>
              </div>

              <button type="submit" disabled={loading} className="btn w-full">
                {loading ? t('auth.changing') : t('auth.setNewPassword')}
              </button>
            </form>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}