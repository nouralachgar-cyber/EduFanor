import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, PlayCircle, Zap, Flame, BookOpen, Sparkle, Zap as ZapIcon } from '../icons';

function HeroRing({ value = 0, children }) {
  const size = 140;
  const stroke = 10;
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
          stroke="var(--palette-line)"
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
          stroke="var(--palette-primary)"
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
        <defs>
          <linearGradient id="dash-hero-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--palette-highlight)" />
            <stop offset="50%" stopColor="var(--palette-lilac)" />
            <stop offset="100%" stopColor="var(--palette-lavender)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

function StreakTracker({ streak, isAr }) {
  const [activeDay, setActiveDay] = useState(-1);
  const [hovered, setHovered] = useState(false);
  const [currentDate, setCurrentDate] = useState('');

  useEffect(() => {
    const options = {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    };
    const now = new Date();
    setCurrentDate(now.toLocaleDateString(isAr ? 'ar-SA' : 'en-US', options));
  }, [isAr]);

  const GOAL_DAYS = 30;
  const progress = Math.min((streak / GOAL_DAYS) * 100, 100);

  const isStrong = streak >= 21;
  const isMedium = streak >= 7 && streak < 21;
  const isStarting = streak > 0 && streak < 7;
  const isEmpty = streak === 0;

  const stateConfig = isStrong
    ? {
        label: isAr ? 'رائع! سلسلة قوية جداً' : 'Amazing! Strong streak',
        sub: isAr ? 'سلسلة شهرية أسطورية!' : 'Legendary monthly streak!',
        color: 'text-positive-ink',
        badge: '👑',
      }
    : isMedium
    ? {
        label: isAr ? 'جيد! استمر في التعلم' : 'Good! Keep it up',
        sub: isAr ? 'أنت في المسار الصحيح' : 'You are on the right track',
        color: 'text-caution-ink',
        badge: '⭐',
      }
    : isStarting
    ? {
        label: isAr ? 'بداية جيدة' : 'Good start',
        sub: isAr ? 'ابدأ التعلم اليوم' : 'Start learning today',
        color: 'text-ink-soft',
        badge: '✨',
      }
    : {
        label: isAr ? 'ابدأ سلسلة أيامك' : 'Start your streak',
        sub: isAr ? 'خذ أول اختبار اليوم' : 'Take your first quiz today',
        color: 'text-ink-soft',
        badge: '🌱',
      };

  const dayLabelsAr = ['أ', 'ث', 'ج', 'ح', 'ط', 'ج', 'س'];
  const dayLabelsEn = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const labels = isAr ? dayLabelsAr : dayLabelsEn;

  return (
    <div className="streak-section">
      <div className="streak-inner">
        {/* Current Date */}
        <div className="streak-date">
          <p className="streak-date-label">{isAr ? 'اليوم' : 'Today'}</p>
          <p className="streak-date-text">{currentDate}</p>
        </div>

        <div className="streak-header">
          {/* Large Face SVG on Left */}
          <div className="streak-left">
            <div className="streak-face">
              {/* Sad face - empty streak */}
              {isEmpty && (
                <svg className="streak-face-icon text-ink-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9 9h.01M15 9h.01M8 13c1.5 0 3-.5 3-1.5s-1.5-1.5-3-1.5s-3 .5-3 1.5" />
                </svg>
              )}
              {/* Neutral face - starting streak */}
              {isStarting && (
                <svg className="streak-face-icon text-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9 9h.01M15 9h.01M8 13s2 1 4 1 4-1 4-1" />
                </svg>
              )}
              {/* Happy face - medium streak */}
              {isMedium && (
                <svg className="streak-face-icon text-caution" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9 9h.01M15 9h.01M8 12c1.5 1.5 4 1.5 6 0" />
                </svg>
              )}
              {/* Fire face - strong streak */}
              {isStrong && (
                <svg className="streak-face-icon text-positive animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6m0 0l-3-3m3 3l3-3" />
                  <path d="M12 18c2.5 0 4.5-2 4.5-4.5S14.5 9 12 9s-4.5 2-4.5 4.5S11.5 18 12 18z" />
                </svg>
              )}
            </div>
            <div className="streak-counter">
              <p className="streak-label">{isAr ? 'سلسلة الأيام' : 'Day Streak'}</p>
              <p className={`streak-number ${stateConfig.color}`}>{streak}</p>
              <p className="streak-unit">{streak === 1 ? (isAr ? 'يوم' : 'day') : isAr ? 'أيام' : 'days'}</p>
            </div>
          </div>
          <div className={`streak-badge ${isStrong ? 'badge-positive' : isMedium ? 'badge-caution' : 'badge-neutral'}`}>
            {stateConfig.badge}
          </div>
        </div>

        {/* Progress header */}
        <div className="streak-progress-header">
          <span className={stateConfig.color}>{stateConfig.label}</span>
          <span className="streak-progress-pct">{progress.toFixed(0)}% {isAr ? 'من الهدف الشهري' : 'of monthly goal'}</span>
        </div>

        {/* 30 Day squares in grid */}
        <div className="streak-days">
          {[...Array(GOAL_DAYS)].map((_, dayIndex) => {
            const isFilled = dayIndex < streak;
            const isHovered = activeDay === dayIndex;
            const dayLabel = labels[dayIndex % 7];
            return (
              <button
                key={dayIndex}
                type="button"
                onMouseEnter={() => setActiveDay(dayIndex)}
                onMouseLeave={() => setActiveDay(-1)}
                className={`streak-day ${isFilled ? (isStrong ? 'filled strong' : isMedium ? 'filled medium' : 'filled light') : 'empty'} ${isHovered ? 'hovered' : ''} ${isFilled && isStrong ? 'fire' : ''}`}
              >
                {isFilled && isStrong && <span className="streak-fire">🔥</span>}
                <span className="streak-day-label">{dayLabel}</span>
                <span className={`streak-day-tooltip ${isHovered ? 'show' : ''}`}>{dayLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Motivational footer */}
        <div className="streak-footer">
          <span className={`streak-footer-emoji ${isStrong ? 'text-positive-ink' : isMedium ? 'text-caution-ink' : 'text-ink-soft'}`}>
            {isStrong ? '🎯' : isMedium ? '⚡' : '🌱'}
          </span>
          <span className={`streak-footer-text ${isStrong ? 'text-positive-ink' : isMedium ? 'text-caution-ink' : 'text-ink-soft'}`}>
            {stateConfig.sub}
          </span>
        </div>
      </div>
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
  const statItems = [
    {
      label: isAr ? 'إكمال الدروس' : 'Lesson Completion',
      value: `${progressPercent}%`,
      sub: `${totals.done} / ${totals.lessons} ${isAr ? 'درس' : 'lessons'}`,
      icon: BookOpen,
      color: '#F2E4F3',
    },
    {
      label: isAr ? 'المساقات المكتملة' : 'Courses Completed',
      value: courseCount,
      sub: isAr ? 'من مساقاتك' : 'of your courses',
      icon: ZapIcon,
      color: '#D2A7C8',
    },
    {
      label: isAr ? 'أفضل نتيجة' : 'Best Score',
      value: totals.best ?? '—',
      sub: isAr ? 'حاول أخذ اختبار' : 'Take a quiz to record',
      icon: Sparkle,
      color: '#A56B9F',
    },
  ];

  return (
    <section className="dash-hero">
      <div className="dash-hero-grid" aria-hidden="true" />

      <div className="relative z-10 grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_420px] lg:items-start lg:p-10">
        <div className="min-w-0 space-y-6">
          <div className="flex items-center gap-2">
            <span className="dash-eyebrow">
              <span className="dash-eyebrow-dot" aria-hidden="true" />
              {isAr ? 'مرحباً بعودتك' : 'Welcome back'}
            </span>
          </div>

          <h1 className="mt-2 font-display text-3xl font-bold leading-[1.05] tracking-tight text-ink sm:text-4xl lg:text-5xl">
            {t('dashboard.welcomeBack')} <span className="dash-name">{firstName}</span>
          </h1>

          <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-soft sm:text-base">
            {t('dashboard.welcomeSubtitle')}
          </p>

          {/* Interactive stat row */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {statItems.map((stat, i) => (
              <div
                key={stat.label}
                className={`dash-stat-card group relative rounded-2xl border p-4 transition-all duration-300 ${
                  i === 0 ? 'border-primary/30 bg-primary/5' : 'border-line bg-surface-2'
                }`}
                onMouseEnter={(e) => {
                  e.currentTarget.classList.add('scale-105', 'shadow-xl');
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.classList.remove('scale-105', 'shadow-xl');
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2 rounded-xl ${i === 0 ? 'bg-primary/10 text-primary' : 'bg-surface-2 text-ink-soft'}`}>
                    <stat.icon className="h-4 w-4" />
                  </div>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 bg-gradient-to-br from-${i === 0 ? 'primary' : 'surface-2'} to-${i === 0 ? 'primary' : 'surface-2'} animate-pulse`} />
                </div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft mb-1">
                  {stat.label}
                </p>
                <p className={`font-display text-xl font-bold ${i === 0 ? 'text-primary' : 'text-ink'}`}>
                  {stat.value}
                </p>
                <p className="text-[9px] text-ink-soft">{stat.sub}</p>
              </div>
            ))}
          </div>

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
        </div>

        <div className="flex justify-center lg:justify-end">
          <div className="dash-hero-card max-w-md">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">
                    {isAr ? 'التقدم الإجمالي' : 'Overall Progress'}
                  </p>
                  <p className="mt-0.5 font-display text-3xl font-bold text-ink">{progressPercent}%</p>
                </div>
                <HeroRing value={progressPercent}>
                  <span className={`font-display text-lg font-bold ${progressPercent >= 100 ? 'text-positive-ink' : 'text-ink'}`}>
                    {progressPercent}%
                  </span>
                </HeroRing>
              </div>

              <div className="mt-2 h-3 w-full rounded-full bg-surface-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-positive-soft transition-all duration-1000 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-line pt-4">
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                    {isAr ? 'دروس مكتملة' : 'Lessons Done'}
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-ink">{totals.done}</p>
                </div>
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                    {isAr ? 'إجمالي الدروس' : 'Total Lessons'}
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-ink">{totals.lessons}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width Day Streak section at bottom */}
      <div className="relative z-10 mt-8 p-6 sm:p-8">
        <StreakTracker streak={streak} isAr={isAr} />
      </div>
    </section>
  );
}
