import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, PlayCircle, Sparkle, Zap } from '../icons';

/**
 * Dashboard hero — editorial welcome block (no card, no gradient panel).
 *
 * One clear hierarchy: eyebrow, personalized greeting, short supporting
 * sentence, a single primary "Continue learning" action, then one
 * aligned stats row (lessons, courses, best quiz score — each fact
 * appears exactly once on the page). Overall progress is a single
 * compact bar at the inline-end; the streak belongs to Daily Activity.
 * The Emergency Guide lives in Quick Actions below, not here.
 */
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
}) {
  const primaryHref = nextCourse ? `/lesson?id=${encodeURIComponent(nextCourse.id)}` : '/courses';
  const clamped = Math.min(100, Math.max(0, Number(progressPercent) || 0));

  const stats = [
    {
      label: t('dashboard.heroLessonsDone'),
      value: `${totals?.done || 0} / ${totals?.lessons || 0}`,
      icon: BookOpen,
    },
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
      {/* Ambient decoration balancing the top inline-end corner above
          the progress widget: soft lavender/plum glows + a faint pulse
          motif. Purely decorative, behind all content. */}
      <span className="dash-hero-glow dash-hero-glow--a" aria-hidden="true" />
      <span className="dash-hero-glow dash-hero-glow--b" aria-hidden="true" />
      <svg className="dash-hero-pulse" viewBox="0 0 168 46" fill="none" aria-hidden="true" focusable="false">
        <polyline
          points="0,23 42,23 50,23 58,9 68,37 76,23 112,23 120,14 128,23 168,23"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="dash-hero-grid">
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
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t('dashboard.continueBtn')}</span>
              {isAr ? (
                <ArrowLeft className={`h-4 w-4 ${arrowClass}`} aria-hidden="true" />
              ) : (
                <ArrowRight className={`h-4 w-4 ${arrowClass}`} aria-hidden="true" />
              )}
            </Link>
            {nextCourse?.title && (
              <span className="dash-hero-next">
                {isAr ? 'تابع الآن: ' : 'Up next: '}
                <span>{nextCourse.title}</span>
              </span>
            )}
          </div>
        </div>

        <div className="dash-hero-progress">
          <p className="dash-hero-progress-label">{t('dashboard.heroOverallProgress')}</p>
          <p className="dash-hero-progress-value">
            {clamped}
            <span>%</span>
          </p>
          <div
            className="dash-hero-bar"
            role="progressbar"
            aria-label={t('dashboard.heroOverallProgress')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clamped}
          >
            <i style={{ width: `${clamped}%` }} />
          </div>
        </div>
      </div>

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
    </section>
  );
}
