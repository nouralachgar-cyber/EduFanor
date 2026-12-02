import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import EduFanorWordmark from '../components/EduFanorWordmark';
import { API_BASE } from '../lib/api';
import styles from './ForgotPassword.module.css';

export default function ForgotPassword() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError(t('auth.emailRequired'));
      return;
    }
    setLoading(true);
    setError('');
    setSuccess(false);
    try {
      const result = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: String(email).trim().toLowerCase() }),
        credentials: 'include',
      });
      const data = await result.json();
      setLoading(false);
      if (result.ok) {
        setSuccess(true);
        setTimeout(() => {
          setEmail('');
          setSuccess(false);
        }, 5000);
      } else {
        setError(data.message || t('auth.resetRequestFailed'));
      }
    } catch (err) {
      setLoading(false);
      setError(t('auth.networkError'));
    }
  };

  return (
    <AuthLayout>
      <div className={styles['edufanar-forgot-wrapper']}>
        {/* Left Visual Section - Desktop only */}
        <div className={isAr ? 'hidden' : 'edufanar-forgot-left'}>
          <div className="shape-1" />
          <div className="shape-2" />
          <div className="shape-3" />
          <h1 className={styles['edufanar-forgot-heading']}>
            {isAr ? 'كلمة المرور نسيتها' : 'Forgot Your Password?'}
          </h1>
          <p className={styles['edufanar-forgot-subheading']}>
            {isAr ? 'أدخل البريد الإلكتروني المسجل لاستلام رابط إعادة تعيين' : 'Enter your registered email address to receive a password reset link.'}
          </p>
        </div>

        {/* Right Form Section - Desktop & Mobile */}
        <div className={isAr ? 'edufanar-forgot-left' : 'edufanar-forgot-right'}>
          <div className={styles['edufanar-forgot-card']}>
            <h2 className={styles['edufanar-forgot-title']}>
              {isAr ? 'كلمة المرور نسيتها' : 'Forgot Your Password?'}
            </h2>
            <p className={styles['edufanar-forgot-subtitle']}>
              {isAr ? 'أدخل البريد الإلكتروني المسجل لاستلام رابط إعادة تعيين' : 'Enter your registered email address to receive a password reset link.'}
            </p>

            {error && (
              <div role="alert" className="edufanar-forgot-message edufanar-forgot-message-error">
                {error}
              </div>
            )}

            {success && (
              <div role="alert" className="edufanar-forgot-message edufanar-forgot-message-success">
                {isAr ? 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني' : 'Password reset link sent to your email address'}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className={styles['edufanar-forgot-label']}>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  placeholder={isAr ? 'example@edufanor.com' : 'example@edufanor.com'}
                  dir="ltr"
                />
              </label>

              <button type="submit" disabled={loading} className={styles['edufanar-forgot-btn']}>
                {loading ? t('auth.sending') : t('auth.sendResetLink')}
              </button>

              <Link to="/login" className="edufanar-forgot-link">
                {isAr ? 'عودة إلى登录' : 'Back to Login'}
                <span className={styles['edufanar-forgot-arrow']} />
              </Link>
            </form>
          </div>

          {/* Small EduFanor logo at bottom of form section */}
          <div className="mt-6 text-center">
            <EduFanorWordmark className="h-8 w-auto text-ink-soft" />
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}