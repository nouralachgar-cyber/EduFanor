import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ArrowLeft, ArrowRight } from './icons';
import {
  landingDashboardLabel,
  landingDashboardPath,
  landingProfileLabel,
} from '../lib/authNavigation';

export default function LandingAuthActions({
  isAr,
  loginTone,
  ctaTone,
  variant = 'desktop',
  onNavigate,
}) {
  const { user } = useContext(AuthContext);
  const dashboardPath = landingDashboardPath(user?.role);
  const dashboardLabel = landingDashboardLabel(user?.role, isAr);
  const profileLabel = landingProfileLabel(isAr);
  const closeMenu = () => onNavigate?.();
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const arrowMotion = isAr ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1';

  if (variant === 'mobile') {
    return user ? (
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          to={dashboardPath}
          onClick={closeMenu}
          className="min-h-11 rounded-full border border-line py-3 text-center text-sm font-semibold text-ink transition-colors hover:bg-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender/60 dark:border-[#7D4A78] dark:text-[#F2E4F3] dark:hover:bg-[#7D4A78]/30"
        >
          {dashboardLabel}
        </Link>
        <Link
          to="/profile"
          onClick={closeMenu}
          className="light-plum-cta min-h-11 rounded-full bg-primary py-3 text-center text-sm font-extrabold text-on-primary shadow-[0_10px_30px_-14px_rgba(86,48,84,0.55)] transition-all hover:bg-primary-hover dark:bg-[#A56B9F] dark:text-[#2E1A2E] dark:hover:bg-[#D2A7C8] dark:shadow-[0_10px_30px_-14px_rgba(46,26,46,0.65)]"
        >
          {profileLabel}
        </Link>
      </div>
    ) : (
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          to="/login"
          onClick={closeMenu}
          className="min-h-11 rounded-full border border-line py-3 text-center text-sm font-semibold text-ink transition-colors hover:bg-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender/60 dark:border-[#7D4A78] dark:text-[#F2E4F3] dark:hover:bg-[#7D4A78]/30"
        >
          {isAr ? 'تسجيل الدخول' : 'Log in'}
        </Link>
        <Link
          to="/register"
          onClick={closeMenu}
          className="light-plum-cta min-h-11 rounded-full bg-primary py-3 text-center text-sm font-extrabold text-on-primary shadow-[0_10px_30px_-14px_rgba(86,48,84,0.55)] transition-all hover:bg-primary-hover dark:bg-[#A56B9F] dark:text-[#2E1A2E] dark:hover:bg-[#D2A7C8] dark:shadow-[0_10px_30px_-14px_rgba(46,26,46,0.65)]"
        >
          {isAr ? 'إنشاء حساب' : 'Sign up'}
        </Link>
      </div>
    );
  }

  return user ? (
    <>
      <Link
        to={dashboardPath}
        className={`hidden min-h-11 items-center rounded-full px-4 py-2.5 text-[15px] font-medium text-ink transition-colors hover:bg-highlight/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender/60 dark:text-[#F2E4F3] dark:hover:bg-[#F2E4F3]/10 xl:inline-flex ${loginTone}`}
      >
        {dashboardLabel}
      </Link>
      <Link
        to="/profile"
        className={`light-plum-cta group hidden min-h-11 items-center gap-2.5 rounded-full px-5.5 py-3 text-[15px] font-extrabold text-on-primary shadow-[0_18px_45px_-20px_rgba(86,48,84,0.62)] transition-all duration-200 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-strong/70 dark:text-[#2E1A2E] dark:shadow-[0_18px_45px_-20px_rgba(46,26,46,0.8)] xl:inline-flex ${ctaTone}`}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2E1A2E] text-[11px] font-bold text-white dark:bg-[#2E1A2E] dark:text-[#F2E4F3]">
          {String(user?.name || 'U').charAt(0).toUpperCase()}
        </span>
        <span>{profileLabel}</span>
        <Arrow className={`h-4 w-4 transition-transform duration-300 ${arrowMotion}`} />
      </Link>
    </>
  ) : (
    <>
      <Link
        to="/login"
        className={`hidden min-h-11 items-center rounded-full px-4 py-2.5 text-[15px] font-medium text-ink transition-colors hover:bg-highlight/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender/60 dark:text-[#F2E4F3] dark:hover:bg-[#F2E4F3]/10 xl:inline-flex ${loginTone}`}
      >
        {isAr ? 'تسجيل الدخول' : 'Log in'}
      </Link>
      <Link
        to="/register"
        className={`light-plum-cta group hidden min-h-11 items-center gap-2.5 rounded-full px-5.5 py-3 text-[15px] font-extrabold text-on-primary shadow-[0_18px_45px_-20px_rgba(86,48,84,0.62)] transition-all duration-200 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-strong/70 dark:text-[#2E1A2E] dark:shadow-[0_18px_45px_-20px_rgba(46,26,46,0.8)] xl:inline-flex ${ctaTone}`}
      >
        {isAr ? 'إنشاء حساب' : 'Sign up'}
        <Arrow className={`h-4 w-4 transition-transform duration-300 group-hover:translate-x-1`} />
      </Link>
    </>
  );
}
