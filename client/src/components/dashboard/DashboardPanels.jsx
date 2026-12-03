import React from 'react';
import { Link } from 'react-router-dom';
import ProgressRing from '../ProgressRing';
import { formatCertificateDate } from '../../lib/certificateLayout';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  Droplets,
  Flame,
  HeartPulse,
  Target,
  Wind,
  XCircle,
} from '../icons';

function categoryMeta(category, isAr) {
  switch (category) {
    case 'choking':
      return { Icon: Wind, label: isAr ? 'الاختناق' : 'Choking' };
    case 'burns':
      return { Icon: Droplets, label: isAr ? 'الحروق' : 'Burns' };
    default:
      return { Icon: HeartPulse, label: isAr ? 'الإنعاش القلبي' : 'CPR' };
  }
}

function DirectionalArrow({ isAr, className = 'h-4 w-4' }) {
  return isAr ? <ArrowLeft className={className} /> : <ArrowRight className={className} />;
}

function weekLabel(date, isAr) {
  try {
    return new Intl.DateTimeFormat(isAr ? 'ar' : 'en', { weekday: 'narrow' }).format(date);
  } catch {
    return '';
  }
}

export function FeaturedCourse({ course, isAr, t, arrowClass }) {
  if (!course) {
    return (
      <section className="dash-panel flex flex-col items-center justify-center gap-4 p-10 text-center lg:col-span-8">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-highlight text-primary">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h2 className="font-display text-xl font-semibold text-ink">
          {isAr ? 'كل شيء جاهز للبدء' : 'Everything is ready to start'}
        </h2>
        <p className="max-w-sm text-sm text-ink-soft">
          {isAr
            ? 'استعرض المساقات وابدأ رحلتك التعليمية الأولى.'
            : 'Browse the courses and begin your first learning path.'}
        </p>
        <Link to="/courses" className="dash-cta">
          {t('coursesPage.startCourse')}
          <DirectionalArrow isAr={isAr} />
        </Link>
      </section>
    );
  }

  const { Icon, label } = categoryMeta(course.category, isAr);
  const percent = Math.max(0, Math.min(100, course.percent || 0));
  const nextLesson = Math.min((course.done || 0) + 1, course.total || 1);
  const meta = `${course.duration} · ${course.lessons} ${t('coursesPage.lessonsCount')} · ${course.level}`;

  return (
    <section className="dash-panel relative overflow-hidden p-6 sm:p-8 lg:col-span-8">
      <div
        className="pointer-events-none absolute -end-20 -top-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative z-10 grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-highlight px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
              <Icon className="h-3.5 w-3.5 text-primary" />
              {label}
            </span>
            {course.completed ? (
              <span className="chip bg-positive-soft text-positive-ink">
                <CheckCircle2 className="h-3 w-3" />
                {t('coursesPage.completed')}
              </span>
            ) : (
              <span className="chip bg-surface-2 text-ink-soft">{percent}%</span>
            )}
          </div>

          <p className="mt-4 text-[10px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">
            {isAr ? 'تابع من حيث توقفت' : 'Continue where you left off'}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl">
            {course.title}
          </h2>
          <p className="mt-2 line-clamp-2 max-w-lg text-sm leading-relaxed text-ink-soft">
            {course.description}
          </p>

          <div className="mt-5 max-w-md">
            <div className="flex items-center justify-between text-[11px] font-bold text-ink-soft">
              <span>
                {isAr ? `الدرس ${nextLesson} من ${course.total}` : `Lesson ${nextLesson} of ${course.total}`}
              </span>
              <span>
                {course.done} / {course.total}
              </span>
            </div>
            <div className="student-progress mt-2">
              <i style={{ width: `${percent}%` }} />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link to={`/lesson?id=${course.id}`} className="dash-cta !text-[13px]">
              <span>
                {course.completed ? t('coursesPage.continueCourse') : t('coursesPage.startCourse')}
              </span>
              <DirectionalArrow isAr={isAr} className={`h-4 w-4 ${arrowClass}`} />
            </Link>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-soft">
              <Clock className="h-3.5 w-3.5" />
              {meta}
            </span>
          </div>
        </div>

        <div className="relative mx-auto flex h-44 w-44 shrink-0 items-center justify-center">
          <div
            className="absolute inset-0 rounded-[2rem] border border-line bg-gradient-to-br from-highlight via-surface to-surface-2 shadow-inner"
            aria-hidden="true"
          />
          <ProgressRing value={percent} size={176} stroke={11}>
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-lg">
              <Icon className="h-8 w-8" />
            </span>
            <span className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
              {percent}%
            </span>
          </ProgressRing>
        </div>
      </div>
    </section>
  );
}

export function MomentumPanel({ isAr, t, streak, weekActivity, bestPercent, hasQuiz, arrowClass }) {
  return (
    <section className="dash-panel flex flex-col p-6 lg:col-span-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-extrabold text-ink">
            {isAr ? 'زخم التعلّم' : 'Learning momentum'}
          </h2>
        </div>
        <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
          {isAr ? 'آخر ٧ أيام' : 'Last 7 days'}
        </span>
      </div>

      <div className="mt-4 flex items-end gap-2">
        <span className="font-display text-4xl font-semibold leading-none text-ink">{streak}</span>
        <span className="pb-1 text-xs font-bold text-ink-soft">
          {isAr ? 'يوم متتالٍ' : 'day streak'}
        </span>
      </div>

      <div className="dash-week mt-4">
        {weekActivity.map((day) => (
          <div key={day.key} className="dash-week-day">
            <span className="dash-week-label">{weekLabel(day.date, isAr)}</span>
            <span
              className="dash-week-dot"
              data-active={day.active ? 'true' : 'false'}
              data-today={day.isToday ? 'true' : 'false'}
              aria-label={`${day.key}${day.active ? ' active' : ''}`}
            >
              {day.active ? '•' : ''}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-2">
        <Link
          to="/quizzes"
          className="dash-lift group flex items-center justify-between rounded-xl border border-line bg-surface-2 px-3.5 py-3"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-caution-soft text-caution-ink">
              <Target className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-extrabold text-ink">
                {isAr ? 'اختبر نفسك' : 'Practice quiz'}
              </span>
              <span className="block text-[10px] font-semibold text-ink-soft">
                {hasQuiz ? `${isAr ? 'أفضل نتيجة' : 'Best'} ${bestPercent}%` : isAr ? 'ابدأ الآن' : 'Start now'}
              </span>
            </span>
          </span>
          <ChevronRight className={`h-4 w-4 shrink-0 text-ink-soft ${arrowClass}`} />
        </Link>

        <Link
          to="/ai-tutor"
          className="dash-lift group flex items-center justify-between rounded-xl border border-line bg-surface-2 px-3.5 py-3"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-highlight text-primary">
              <Bot className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-extrabold text-ink">
                {t('dashboard.aiSection.title')}
              </span>
              <span className="block text-[10px] font-semibold text-ink-soft">
                {t('dashboard.aiSection.startBtn')}
              </span>
            </span>
          </span>
          <ChevronRight className={`h-4 w-4 shrink-0 text-ink-soft ${arrowClass}`} />
        </Link>
      </div>
    </section>
  );
}

export function CourseRail({ courseStats, certificatesByCourse, isAr, t }) {
  return (
    <section className="dash-panel p-6 lg:col-span-8">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="section-title">{isAr ? 'مسارك التعليمي' : 'Your learning path'}</h2>
          <p className="section-subtitle">
            {isAr ? 'حالة كل مساق وتقدّمك فيه.' : 'The status and progress of each course.'}
          </p>
        </div>
        <Link
          to="/courses"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-[11px] font-extrabold text-ink-soft transition-colors hover:bg-highlight hover:text-ink"
        >
          {t('dashboard.exploreSection.viewAll')}
          <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </Link>
      </div>

      <div className="mt-5 space-y-2.5">
        {courseStats.length === 0 && (
          <p className="rounded-xl border border-dashed border-line bg-surface-2/40 p-6 text-center text-sm text-ink-soft">
            {isAr ? 'لا توجد مساقات بعد.' : 'No courses yet.'}
          </p>
        )}
        {courseStats.map((course) => {
          const { Icon, label } = categoryMeta(course.category, isAr);
          const certificate = certificatesByCourse[course.id];
          const percent = Math.max(0, Math.min(100, course.percent || 0));
          return (
            <div
              key={course.id}
              className="dash-lift flex items-center gap-3 rounded-2xl border border-line bg-surface-2/40 p-3"
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  course.completed ? 'bg-positive-soft text-positive-ink' : 'bg-highlight text-primary'
                }`}
                title={label}
              >
                <Icon className="h-5 w-5" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/lesson?id=${course.id}`}
                    className="truncate text-sm font-extrabold text-ink transition-colors hover:text-primary"
                  >
                    {course.title}
                  </Link>
                  <span className="hidden shrink-0 text-[10px] font-extrabold text-ink-soft sm:inline">
                    {percent}%
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-ink-soft">
                  <span>{course.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {course.lessons} {t('coursesPage.lessonsCount')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{course.duration}</span>
                  {course.completed && <CheckCircle2 className="h-3 w-3 text-positive-ink" />}
                </div>
                <div className="student-progress mt-2 h-1.5">
                  <i style={{ width: `${percent}%` }} />
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {certificate && (
                  <Link
                    to={`/certificate/${certificate.courseKey}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-primary transition-colors hover:bg-highlight"
                    aria-label={t('certificate.view')}
                    title={t('certificate.view')}
                  >
                    <Award className="h-3.5 w-3.5" />
                  </Link>
                )}
                <Link
                  to={`/lesson?id=${course.id}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:bg-highlight hover:text-ink"
                  aria-label={course.completed ? t('coursesPage.continueCourse') : t('coursesPage.startCourse')}
                >
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function ProfileCard({ user, isAr, t, studentId, certificatesCount, arrowClass }) {
  const initial = user?.name ? user.name.charAt(0).toUpperCase() : 'E';
  const name = user?.name || t('dashboard.studentName');
  return (
    <section className="dash-panel flex flex-col p-6 lg:col-span-4">
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-xl font-extrabold text-on-primary shadow-md">
          {initial}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-base font-extrabold text-ink">{name}</h2>
          <p className="truncate text-[11px] text-ink-soft" dir="ltr">
            {user?.email}
          </p>
        </div>
      </div>

      <span className="chip mt-4 w-fit bg-positive-soft text-positive-ink">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        {t('studentCard.active')}
      </span>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="dash-soft p-3">
          <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
            {t('studentCard.idLabel')}
          </p>
          <p className="mt-1 truncate font-mono text-[11px] font-bold text-ink">{studentId}</p>
        </div>
        <div className="dash-soft p-3">
          <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
            {isAr ? 'الشهادات' : 'Certificates'}
          </p>
          <p className="mt-1 font-display text-lg font-semibold leading-none text-ink">{certificatesCount}</p>
        </div>
      </div>

      <Link
        to="/profile"
        className="mt-4 inline-flex items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-xs font-extrabold text-ink transition-colors hover:bg-highlight"
      >
        {t('nav.profile')}
        <DirectionalArrow isAr={isAr} className={`h-3.5 w-3.5 ${arrowClass}`} />
      </Link>
    </section>
  );
}

export function DailyChallenge({ t, selectedOption, setSelectedOption }) {
  return (
    <section className="dash-panel p-6 lg:col-span-7">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-caution-soft text-caution-ink">
          <Target className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <span className="inline-flex items-center rounded-full bg-caution-soft px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-caution-ink">
            {t('challenge.title')}
          </span>
          <h2 className="mt-2 text-sm font-extrabold leading-snug text-ink">{t('challenge.question')}</h2>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {[1, 2, 3].map((num) => {
          const isSelected = selectedOption === num;
          const isCorrect = num === 1;
          return (
            <button
              key={num}
              type="button"
              onClick={() => setSelectedOption(num)}
              className={`w-full rounded-xl border px-4 py-3 text-start text-xs font-bold transition-all duration-200 active:scale-[0.99] ${
                isSelected && isCorrect
                  ? 'border-primary bg-positive-soft text-positive-ink'
                  : isSelected
                  ? 'border-line-strong bg-negative-soft text-negative-ink'
                  : 'border-line bg-surface-2 text-ink-soft hover:border-primary hover:bg-highlight'
              }`}
            >
              {num}. {t(`challenge.opt${num}`)}
            </button>
          );
        })}
      </div>

      {selectedOption === 1 && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-positive-soft p-4 text-xs font-bold text-positive-ink">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{t('challenge.correctMsg')}</span>
        </div>
      )}
      {(selectedOption === 2 || selectedOption === 3) && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-negative-soft p-4 text-xs font-bold text-negative-ink">
          <XCircle className="h-5 w-5 shrink-0" />
          <span>{t('challenge.wrongMsg')}</span>
        </div>
      )}
    </section>
  );
}

export function CertificatesPanel({ certificates, isAr, t, arrowClass }) {
  return (
    <section className="dash-panel flex flex-col p-6 lg:col-span-5">
      <div className="flex items-center gap-2">
        <Award className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-extrabold text-ink">
          {isAr ? 'شهاداتك' : 'Your certificates'}
        </h2>
      </div>

      {certificates.length > 0 ? (
        <div className="mt-4 space-y-2">
          {certificates.slice(0, 3).map((certificate) => (
            <Link
              key={certificate.id}
              to={`/certificate/${certificate.courseKey}`}
              className="dash-lift group flex items-center gap-3 rounded-xl border border-line bg-surface-2/40 p-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-positive-soft text-positive-ink">
                <Award className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-extrabold text-ink">
                  {certificate.courseTitle}
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold text-ink-soft">
                  {formatCertificateDate(certificate.completedAt)} · {certificate.certificateId}
                </span>
              </span>
              <ArrowUpRight className={`h-4 w-4 shrink-0 text-ink-soft ${arrowClass}`} />
            </Link>
          ))}
          {certificates.length > 3 && (
            <p className="text-center text-[10px] font-bold text-ink-soft">
              {isAr ? `+${certificates.length - 3} شهادات أخرى` : `+${certificates.length - 3} more`}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-surface-2/40 p-6 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-highlight text-primary">
            <Award className="h-5 w-5" />
          </span>
          <p className="text-xs leading-relaxed text-ink-soft">
            {isAr
              ? 'أكمل مساقاً لتحصل على شهادتك الأولى.'
              : 'Complete a course to earn your first certificate.'}
          </p>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-[11px] font-extrabold text-ink transition-colors hover:bg-highlight"
          >
            {t('dashboard.exploreSection.viewAll')}
            <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </Link>
        </div>
      )}
    </section>
  );
}
