import React, { useId } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, PlayCircle, Sparkle, Zap } from '../icons';

/**
 * Dashboard hero — the single progress visualization of the dashboard.
 *
 * Left: greeting, motivational subtitle, the one primary action
 * (continue the next course) and the secondary Emergency Guide action,
 * plus a quiet stat strip (courses completed, best quiz score).
 * Right: the overall-progress ring card. Lesson counts live only
 * beside the ring; the calendar owns the streak — nothing repeats.
 */
function HeroRing({ value = 0, children }) {
  const gradientId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const size = 136;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="dash-hero-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F0D9FF" />
            <stop offset="55%" stopColor="#BFA2DB" />
            <stop offset="100%" stopColor="#8B7BB8" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(240, 217, 255, 0.18)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
      </svg>
      <div className="dash-hero-ring-center">{children}</div>
    </div>
  );
}

export default function DashboardHero({
  firstName,
  isAr,
  t,
  progressPercent,
  totals,
  completedCourses,
  totalCourses,
  bestPercent,
  hasQuizAttempt,
  nextCourse,
  arrowClass,
  onOpenGuide,
}) {
  const primaryHref = nextCourse ? `/lesson?id=${encodeURIComponent(nextCourse.id)}` : '/courses';
  const hasLessons = (totals?.lessons || 0) > 0;

  const stats = [
    {
      label: t('dashboard.heroCoursesDone'),
      value: `${completedCourses} / ${totalCourses}`,
      icon: Zap,
    },
    {
      label: t('dashboard.heroBestScore'),
      value: hasQuizAttempt ? `${bestPercent}%` : '—',
      sub: hasQuizAttempt ? '' : t('dashboard.heroNoQuiz'),
      icon: Sparkle,
    },
  ];

  return (
    <section className="dash-hero">
      <div className="dash-hero-grid" aria-hidden="true" />

      <div className="dash-hero-inner">
        <div className="dash-hero-main">
          <span className="dash-eyebrow">
            <span className="dash-eyebrow-dot" aria-hidden="true" />
            {isAr ? 'مرحباً بعودتك' : 'Welcome back'}
          </span>

          <h1 className="dash-display dash-hero-title">
            {t('dashboard.welcomeBack')} <span className="dash-name">{firstName}</span>
          </h1>

          <p className="dash-subtitle">{t('dashboard.welcomeSubtitle')}</p>

          <div className="dash-hero-actions">
            <Link to={primaryHref} className="dash-cta">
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

          {nextCourse?.title && (
            <p className="dash-hero-next">
              {isAr ? 'تابع الآن: ' : 'Up next: '}
              <span>{nextCourse.title}</span>
            </p>
          )}

          <dl className="dash-hero-stats">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="dash-hero-stat">
                  <dt>
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{stat.label}</span>
                  </dt>
                  <dd className="dash-hero-stat-value">
                    {stat.value}
                    {stat.sub && <span className="dash-hero-stat-sub">{stat.sub}</span>}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>

        <div className="dash-hero-card">
          <p className="dash-hero-card-label">{t('dashboard.heroOverallProgress')}</p>
          <div className="dash-hero-card-main">
            <HeroRing value={progressPercent}>
              <span className="dash-hero-ring-value">{progressPercent}%</span>
            </HeroRing>
            <div className="dash-hero-card-side">
              <p className="dash-hero-card-big">
                {totals?.done || 0}
                <span className="dash-hero-card-of"> / {totals?.lessons || 0}</span>
              </p>
              <p className="dash-hero-card-note">
                {hasLessons ? t('dashboard.heroLessonsDone') : t('dashboard.heroNoLessons')}
              </p>
              <div
                className="dash-hero-bar"
                role="progressbar"
                aria-label={t('dashboard.heroOverallProgress')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
              >
                <i style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
