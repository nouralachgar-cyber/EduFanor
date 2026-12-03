import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, PlayCircle, Zap } from '../icons';

function HeroRing({ value = 0, children }) {
  const size = 118;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, value));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          stroke="rgba(242, 228, 243, 0.16)"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          stroke="url(#dash-hero-ring)"
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
        <defs>
          <linearGradient id="dash-hero-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F2E4F3" />
            <stop offset="60%" stopColor="#D2A7C8" />
            <stop offset="100%" stopColor="#A56B9F" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export default function DashboardHero({
  firstName,
  isAr,
  t,
  progressPercent,
  totals,
  courseCount,
  streak,
  nextCourse,
  arrowClass,
  onOpenGuide,
}) {
  return (
    <section className="dash-hero">
      <div className="dash-hero-grid" aria-hidden="true" />

      <div className="relative z-10 grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)] lg:items-center lg:p-10">
        <div className="min-w-0">
          <span className="dash-eyebrow">
            <span className="dash-eyebrow-dot" aria-hidden="true" />
            {isAr ? 'مساحة تعلّمك' : 'Your learning workspace'}
          </span>

          <h1 className="mt-4 font-display text-3xl font-semibold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-5xl">
            {t('dashboard.welcomeBack')} <span className="dash-name">{firstName}</span>
          </h1>

          <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
            {t('dashboard.welcomeSubtitle')}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={nextCourse ? `/lesson?id=${nextCourse.id}` : '/courses'}
              className="dash-cta"
            >
              <PlayCircle className="h-4 w-4" />
              <span>{t('dashboard.continueBtn')}</span>
              {isAr ? (
                <ArrowLeft className={`h-4 w-4 ${arrowClass}`} />
              ) : (
                <ArrowRight className={`h-4 w-4 ${arrowClass}`} />
              )}
            </Link>
            <button type="button" onClick={onOpenGuide} className="dash-cta-ghost">
              <Zap className="h-4 w-4" />
              <span>{t('quickGuide.btnText')}</span>
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-white/55">
            <span>
              {courseCount} {isAr ? 'مساقات' : 'courses'}
            </span>
            <span className="hidden h-3 w-px bg-white/20 sm:block" aria-hidden="true" />
            <span>
              {totals.done} / {totals.lessons} {isAr ? 'درس مكتمل' : 'lessons done'}
            </span>
            <span className="hidden h-3 w-px bg-white/20 sm:block" aria-hidden="true" />
            <span>
              {streak} {isAr ? 'أيام متتالية' : 'day streak'}
            </span>
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">
          <div className="dash-hero-card">
            <div className="flex items-center gap-4">
              <HeroRing value={progressPercent}>
                <span className="font-display text-2xl font-semibold text-white">{progressPercent}%</span>
                <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/60">
                  {isAr ? 'الإنجاز' : 'Overall'}
                </span>
              </HeroRing>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/55">
                  {isAr ? 'التقدّم الكلي' : 'Total progress'}
                </p>
                <p className="mt-1 text-sm font-bold text-white">
                  {totals.done} / {totals.lessons}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-white/55">
                  {isAr ? 'دروس مكتملة' : 'lessons completed'}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-4">
              <div>
                <p className="font-display text-lg font-semibold text-white">{streak}</p>
                <p className="text-[10px] font-semibold text-white/55">{isAr ? 'سلسلة الأيام' : 'Day streak'}</p>
              </div>
              <div>
                <p className="font-display text-lg font-semibold text-white">{courseCount}</p>
                <p className="text-[10px] font-semibold text-white/55">{isAr ? 'المساقات' : 'Courses'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
