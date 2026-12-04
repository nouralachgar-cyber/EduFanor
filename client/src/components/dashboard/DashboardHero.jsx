import React, { useState } from 'react';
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
          stroke="rgba(242, 228, 243, 0.10)"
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
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
        <defs>
          <linearGradient id="dash-hero-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F2E4F3" />
            <stop offset="50%" stopColor="#D2A7C8" />
            <stop offset="100%" stopColor="#7F7C82" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

function StreakEmoji({ streak, isAr }) {
  const [hovered, setHovered] = useState(false);

  // Determine emoji based on streak value
  let emoji = '💤';
  let emotionText = isAr ? 'ابدأ سلسلة أيامك' : 'Start your streak';
  let emotionColor = 'text-white/40';
  let glowColor = 'shadow-[0_0_20px_rgba(255,255,255,0.1)]';
  let textColor = 'text-white';

  if (streak >= 7) {
    emoji = '🔥';
    emotionText = isAr ? 'رائع! سلسلة قوية جداً' : 'Amazing! Strong streak';
    emotionColor = 'text-positive-ink';
    glowColor = 'shadow-[0_0_30px_rgba(16,185,129,0.4)]';
    textColor = 'text-positive-ink';
  } else if (streak >= 3) {
    emoji = '😊';
    emotionText = isAr ? 'جيد! استمر في التعلم' : 'Good! Keep it up';
    emotionColor = 'text-caution-ink';
    glowColor = 'shadow-[0_0_30px_rgba(245,158,11,0.4)]';
    textColor = 'text-caution-ink';
  } else if (streak > 0) {
    emoji = '🙂';
    emotionText = isAr ? 'بداية جيدة' : 'Good start';
    emotionColor = 'text-ink-soft';
    glowColor = 'shadow-[0_0_20px_rgba(255,255,255,0.15)]';
    textColor = 'text-white';
  }

  return (
    <div
      className={`relative rounded-3xl border p-8 transition-all duration-300 group bg-white/5 border-white/10`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Ambient glow behind card */}
      <div
        className={`absolute inset-0 rounded-3xl blur-3xl opacity-30 transition-opacity duration-300 ${
          streak >= 7
            ? 'bg-positive-ink/20'
            : streak >= 3
            ? 'bg-caution-ink/20'
            : 'bg-white/10'
        } ${hovered ? 'opacity-60' : 'opacity-20'}`}
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="flex items-center justify-between w-full mb-6 px-2">
          <div className="flex items-center gap-3">
            <div
              className={`w-20 h-20 rounded-2xl flex items-center justify-center text-5xl transition-all duration-500 ease-out ${
                hovered ? 'scale-125 rotate-[-5deg]' : ''
              } ${streak >= 7 ? 'bg-orange-500/20' : streak >= 3 ? 'bg-yellow-500/20' : 'bg-white/10'}`}
            >
              <span className={`text-6xl ${streak >= 7 ? 'text-orange-500' : streak >= 3 ? 'text-yellow-400' : 'text-white/50'}`}>
                {emoji}
              </span>
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] {emotionColor} mb-0.5">
                {isAr ? 'سلسلة الأيام' : 'Day Streak'}
              </p>
              <p className={`font-display text-5xl font-bold ${textColor} transition-colors duration-300`}>
                {streak} {streak === 1 ? (isAr ? 'يوم' : 'day') : isAr ? 'أيام' : 'days'}
              </p>
            </div>
          </div>
          <div
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-500 ${
              hovered ? 'scale-110' : ''
            } ${streak >= 7 ? 'bg-positive-soft text-positive-ink shadow-[0_0_20px_rgba(16,185,129,0.5)]' : streak >= 3 ? 'bg-caution-soft text-caution-ink shadow-[0_0_20px_rgba(245,158,11,0.5)]' : 'bg-white/10 text-white/50'}`}
          >
            {streak >= 7 ? '🏆' : streak >= 3 ? '⭐' : '💫'}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-bold text-white/50 w-full px-4 mb-5">
          <span>{emotionText}</span>
          <span className={`text-[9px] ${streak >= 7 ? 'text-positive-ink' : streak >= 3 ? 'text-caution-ink' : 'text-white/50'}`}>
            {isAr ? 'هدفك: 7 أيام' : 'Goal: 7 days'}
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden mb-6 px-2">
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-out ${
              streak >= 7
                ? 'bg-gradient-to-r from-positive-soft to-positive-ink shadow-[0_0_15px_rgba(16,185,129,0.6)]'
                : streak >= 3
                ? 'bg-gradient-to-r from-caution-soft to-caution-ink shadow-[0_0_15px_rgba(245,158,11,0.6)]'
                : 'bg-gradient-to-r from-white/20 to-white/40'
            }`}
            style={{ width: Math.min((streak / 7) * 100, 100) + '%' }}
          />
        </div>

        <div className="flex items-center gap-2 text-[9px] font-bold">
          <span className={`text-[12px] ${streak >= 7 ? 'text-positive-ink' : streak >= 3 ? 'text-caution-ink' : 'text-white/50'}`}>
            {streak >= 7 ? '🎯' : streak >= 3 ? '⚡' : '🌱'}
          </span>
          <span className={`text-white/60 ${streak >= 7 ? 'text-positive-ink' : streak >= 3 ? 'text-caution-ink' : 'text-white/50'}`}>
            {streak >= 7
              ? isAr ? 'سلسلة أسطورية!' : 'Legendary streak!'
              : streak >= 3
              ? isAr ? 'أنت في المسار الصحيح' : 'You are on the right track'
              : isAr ? 'ابدأ التعلم اليوم' : 'Start learning today'}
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

          <h1 className="mt-2 font-display text-3xl font-bold leading-[1.05] tracking-tight text-white sm:text-4xl lg:text-5xl">
            {t('dashboard.welcomeBack')} <span className="dash-name">{firstName}</span>
          </h1>

          <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
            {t('dashboard.welcomeSubtitle')}
          </p>

          {/* Interactive stat row */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {statItems.map((stat, i) => (
              <div
                key={stat.label}
                className={`dash-stat-card group relative rounded-2xl border p-4 transition-all duration-300 ${
                  i === 0 ? 'border-primary/30 bg-primary/5' : 'border-white/10 bg-white/5'
                }`}
                onMouseEnter={(e) => {
                  e.currentTarget.classList.add('scale-105', 'shadow-xl');
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.classList.remove('scale-105', 'shadow-xl');
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2 rounded-xl ${i === 0 ? 'bg-primary/10 text-primary' : 'bg-white/10 text-white/80'}`}>
                    <stat.icon className="h-4 w-4" />
                  </div>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 bg-gradient-to-br from-${i === 0 ? 'primary' : 'white/20'} to-${i === 0 ? 'primary' : 'white/10'} animate-pulse`} />
                </div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/40 mb-1">
                  {stat.label}
                </p>
                <p className={`font-display text-xl font-bold ${i === 0 ? 'text-primary' : 'text-white'}`}>
                  {stat.value}
                </p>
                <p className="text-[9px] text-white/50">{stat.sub}</p>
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
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/55">
                    {isAr ? 'التقدم الإجمالي' : 'Overall Progress'}
                  </p>
                  <p className="mt-0.5 font-display text-3xl font-bold text-white">{progressPercent}%</p>
                </div>
                <HeroRing value={progressPercent}>
                  <span className={`font-display text-lg font-bold ${progressPercent >= 100 ? 'text-primary' : 'text-white'}`}>
                    {progressPercent}%
                  </span>
                </HeroRing>
              </div>

              <div className="mt-2 h-3 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-positive-soft transition-all duration-1000 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/50">
                    {isAr ? 'دروس مكتملة' : 'Lessons Done'}
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-white">{totals.done}</p>
                </div>
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/50">
                    {isAr ? 'إجمالي الدروس' : 'Total Lessons'}
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-white">{totals.lessons}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width Day Streak section at bottom */}
      <div className="relative z-10 mt-8 p-6 sm:p-8">
        <StreakEmoji streak={streak} isAr={isAr} />
      </div>
    </section>
  );
}
