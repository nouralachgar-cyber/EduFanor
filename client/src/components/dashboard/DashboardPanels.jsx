import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatCertificateDate } from '../../lib/certificateLayout';
import {
  getDailyPracticeQuestion,
  getPracticeDayKey,
} from '../../lib/practiceQuiz';
import { recordActivity } from '../../lib/progress';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookCheck,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  Droplets,
  Flame,
  HeartPulse,
  Lightbulb,
  PlayCircle,
  Sparkles,
  Target,
  Trophy,
  Wind,
  XCircle,
} from '../icons';

function categoryMeta(category, isAr) {
  switch (category) {
    case 'choking':
      return { Icon: Wind, label: isAr ? 'الاختناق' : 'Choking' };
    case 'burns':
      return { Icon: Flame, label: isAr ? 'الحروق' : 'Burns' };
    case 'bleeding':
      return { Icon: Droplets, label: isAr ? 'النزيف' : 'Bleeding' };
    case 'cpr':
      return { Icon: HeartPulse, label: isAr ? 'الإنعاش القلبي' : 'CPR' };
    default:
      return { Icon: HeartPulse, label: isAr ? 'إسعافات أولية' : 'First aid' };
  }
}

function DirectionalArrow({ isAr, className = 'h-4 w-4' }) {
  return isAr ? <ArrowLeft className={className} /> : <ArrowRight className={className} />;
}

/* ------------------------------------------------------------------ */
/* Current learning — the course to continue, horizontal editorial     */
/* ------------------------------------------------------------------ */

export function FeaturedCourse({ course, isAr, t, arrowClass }) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [course?.id]);

  if (!course) {
    return (
      <section className="dash-featured dash-featured--empty lg:col-span-8">
        <span className="dash-featured-empty-icon" aria-hidden="true">
          <CheckCircle2 className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="dash-display text-lg font-semibold text-ink">
            {isAr ? 'كل شيء جاهز للبدء' : 'Everything is ready to start'}
          </h2>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-soft">
            {isAr
              ? 'استعرض المساقات وابدأ رحلتك التعليمية الأولى.'
              : 'Browse the courses and begin your first learning path.'}
          </p>
        </div>
        <Link to="/courses" className="dash-cta dash-cta-on-light">
          <span>{t('coursesPage.startCourse')}</span>
          <DirectionalArrow isAr={isAr} />
        </Link>
      </section>
    );
  }

  const { Icon, label } = categoryMeta(course.category, isAr);
  const percent = Math.max(0, Math.min(100, course.percent || 0));
  const nextLesson = Math.min((course.done || 0) + 1, course.total || 1);

  return (
    <section className="dash-featured lg:col-span-8" aria-label={course.title}>
      <div className="dash-featured-thumb">
        {course.image && !imgFailed ? (
          <img
            src={course.image}
            alt={course.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="dash-featured-thumb-fallback" aria-hidden="true">
            <Icon className="h-10 w-10" />
          </span>
        )}
        {course.completed && (
          <span className="dash-featured-thumb-badge" aria-hidden="true">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        )}
      </div>

      <div className="dash-featured-body">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </span>
          <span aria-hidden="true" className="h-3 w-px bg-line" />
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">
            {isAr ? 'تابع من حيث توقفت' : 'Continue where you left off'}
          </span>
          {course.completed && (
            <span className="chip bg-positive-soft text-positive-ink">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              {t('coursesPage.completed')}
            </span>
          )}
        </div>

        <h2 className="dash-display mt-2.5 text-[1.65rem] font-semibold leading-[1.15] text-ink">
          {course.title}
        </h2>
        <p className="mt-2 line-clamp-2 max-w-xl text-sm leading-relaxed text-ink-soft">
          {course.description}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link to={`/lesson?id=${encodeURIComponent(course.id)}`} className="dash-cta dash-cta-on-light !text-[13px]">
            <span>
              {course.completed ? t('coursesPage.continueCourse') : t('coursesPage.startCourse')}
            </span>
            <DirectionalArrow isAr={isAr} className={`h-4 w-4 ${arrowClass}`} />
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-soft">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {course.duration} · {course.lessons} {t('coursesPage.lessonsCount')} · {course.level}
          </span>
        </div>

        <div className="mt-5 max-w-md">
          <div className="flex items-center justify-between text-[11px] font-bold text-ink-soft">
            <span>
              {course.completed
                ? isAr
                  ? 'أكملت جميع الدروس'
                  : 'All lessons completed'
                : course.total
                ? isAr
                  ? `الدرس ${nextLesson} من ${course.total}`
                  : `Lesson ${nextLesson} of ${course.total}`
                : isAr
                ? 'لا توجد دروس بعد'
                : 'No lessons yet'}
            </span>
            <span>
              {percent}% · {course.done} / {course.total}
            </span>
          </div>
          <div
            className="student-progress mt-2 h-1.5"
            role="progressbar"
            aria-label={course.title}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <i style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Quick actions — AI Tutor, Emergency Guide, practice quiz            */
/* ------------------------------------------------------------------ */

export function LearningToolsPanel({ isAr, t, bestPercent, hasQuizAttempt, onOpenGuide }) {
  return (
    <section className="dash-tools lg:col-span-4" aria-label={t('dashboard.toolsTitle')}>
      <h2 className="dash-section-label">{t('dashboard.toolsTitle')}</h2>

      <div className="dash-tools-list">
        <Link to="/ai-tutor" className="dash-tool-row group">
          <span className="dash-tool-row-icon dash-tool-row-icon--ai" aria-hidden="true">
            <Bot className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold text-ink">{t('dashboard.aiSection.title')}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">
              {t('dashboard.aiSection.desc')}
            </span>
          </span>
          <DirectionalArrow isAr={isAr} className="h-4 w-4 shrink-0 text-ink-soft transition-transform group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5" />
        </Link>

        <button type="button" onClick={onOpenGuide} className="dash-tool-row group w-full text-start">
          <span className="dash-tool-row-icon dash-tool-row-icon--emergency" aria-hidden="true">
            <HeartPulse className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold text-ink">{t('dashboard.emergencyTitle')}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">
              {t('dashboard.emergencyDesc')}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft rtl:-scale-x-100" aria-hidden="true" />
        </button>

        <Link to="/quizzes" className="dash-tool-row group">
          <span className="dash-tool-row-icon dash-tool-row-icon--quiz" aria-hidden="true">
            <Target className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold text-ink">{t('dashboard.practiceQuizTitle')}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">
              {hasQuizAttempt
                ? `${t('dashboard.heroBestScore')} ${bestPercent}%`
                : t('dashboard.practiceQuizStart')}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft rtl:-scale-x-100" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Learning path — editorial course rows                               */
/* ------------------------------------------------------------------ */

function CourseThumb({ course, Icon }) {
  const [imgFailed, setImgFailed] = useState(false);
  if (course.image && !imgFailed) {
    return (
      <div className="dash-course-thumb">
        <img
          src={course.image}
          alt=""
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }
  return (
    <div className="dash-course-thumb">
      <span className="dash-course-thumb-fallback" aria-hidden="true">
        <Icon className="h-5 w-5" />
      </span>
    </div>
  );
}

export function CourseGrid({ courseStats, certificatesByCourse, isAr, t, loading = false }) {
  return (
    <section aria-label={isAr ? 'مسارك التعليمي' : 'Your learning path'}>
      <div className="mb-1 flex items-end justify-between gap-3">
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
          <ChevronRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
        </Link>
      </div>

      {loading && courseStats.length === 0 ? (
        <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-2" aria-busy="true">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="dash-course-row" role="status">
              <div className="student-skeleton h-14 w-14 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <div className="student-skeleton h-4 w-3/4" />
                <div className="student-skeleton mt-2 h-3 w-1/2" />
                <div className="student-skeleton mt-3 h-1.5 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : courseStats.length === 0 ? (
        <p className="border-t border-line py-6 text-sm text-ink-soft">
          {isAr ? 'لا توجد مساقات بعد.' : 'No courses yet.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
          {courseStats.map((course) => {
            const { Icon, label } = categoryMeta(course.category, isAr);
            const certificate = certificatesByCourse[course.id];
            const percent = Math.max(0, Math.min(100, course.percent || 0));
            return (
              <article key={course.id} className="dash-course-row">
                <CourseThumb course={course} Icon={Icon} />

                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                    <span className="inline-flex items-center gap-1 text-primary">
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {course.level} · {course.lessons} {t('coursesPage.lessonsCount')} · {course.duration}
                    </span>
                    {course.completed && (
                      <span className="inline-flex items-center gap-1 text-positive-ink">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        {t('coursesPage.completed')}
                      </span>
                    )}
                  </p>

                  <h3 className="mt-1">
                    <Link
                      to={`/lesson?id=${encodeURIComponent(course.id)}`}
                      className="dash-course-title"
                    >
                      {course.title}
                    </Link>
                  </h3>

                  <div className="mt-2.5 flex items-center gap-3">
                    <div
                      className="student-progress h-1 w-36 shrink-0 sm:w-44"
                      role="progressbar"
                      aria-label={course.title}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={percent}
                    >
                      <i style={{ width: `${percent}%` }} />
                    </div>
                    <span className="text-[11px] font-bold text-ink-soft">
                      {course.done} / {course.total}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="dash-display text-lg font-semibold leading-none text-ink">
                    {percent}%
                  </span>
                  {certificate && (
                    <Link
                      to={`/certificate/${certificate.courseKey}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-primary transition-colors hover:bg-highlight"
                      aria-label={t('certificate.view')}
                      title={t('certificate.view')}
                    >
                      <Award className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Recent learning activity (real server events)                       */
/* ------------------------------------------------------------------ */

const ACTIVITY_META = {
  lesson_complete: { Icon: BookCheck, key: 'dashboard.activityLessonComplete', tone: 'activity' },
  course_start: { Icon: PlayCircle, key: 'dashboard.activityCourseStart', tone: 'activity' },
  course_complete: { Icon: Trophy, key: 'dashboard.activityCourseComplete', tone: 'done' },
  quiz_attempt: { Icon: Target, key: 'dashboard.activityQuizAttempt', tone: 'quiz' },
};

export function RecentActivity({ events = [], courses = [], isAr, t }) {
  const recent = useMemo(() => {
    const list = (Array.isArray(events) ? events : [])
      .filter((event) => event?.type && event.type !== 'daily_login')
      .slice()
      .sort((a, b) => new Date(b.occurredAt || 0) - new Date(a.occurredAt || 0))
      .slice(0, 5);
    return list;
  }, [events]);

  const titleFor = (courseKey) =>
    (Array.isArray(courses) ? courses : []).find((course) => course.id === courseKey)?.title || '';

  const locale = isAr ? 'ar-EG-u-nu-latn' : 'en-US';

  return (
    <section className="dash-lower-card" aria-label={t('dashboard.recentActivityTitle')}>
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
        <h2 className="text-sm font-extrabold text-ink">{t('dashboard.recentActivityTitle')}</h2>
      </div>

      {recent.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line bg-surface-2/40 p-4 text-xs leading-relaxed text-ink-soft">
          {t('dashboard.noRecentActivity')}
        </p>
      ) : (
        <ol className="dash-timeline">
          {recent.map((event, index) => {
            const meta = ACTIVITY_META[event.type] || {
              Icon: Sparkles,
              key: 'dashboard.activityGeneric',
              tone: 'activity',
            };
            const Icon = meta.Icon;
            const courseTitle = titleFor(event.courseKey);
            const when = event.occurredAt
              ? new Intl.DateTimeFormat(locale, {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                }).format(new Date(event.occurredAt))
              : '';
            const score =
              event.type === 'quiz_attempt' && Number.isFinite(event.percent)
                ? `${Math.round(event.percent)}%`
                : '';
            return (
              <li key={`${event.type}-${event.occurredAt || ''}-${index}`} className="dash-timeline-item">
                <span className="dash-timeline-dot" data-tone={meta.tone} aria-hidden="true">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-ink">
                    {t(meta.key)}
                    {score && <span className="text-primary"> · {score}</span>}
                  </p>
                  {courseTitle && <p className="mt-0.5 truncate text-[11px] font-semibold text-ink-soft">{courseTitle}</p>}
                </div>
                {when && <span className="shrink-0 text-[11px] font-semibold text-ink-soft">{when}</span>}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Daily challenge (unchanged behaviour)                               */
/* ------------------------------------------------------------------ */

const DAILY_CHALLENGE_KEY = 'edu_daily_challenge_v1';

function readDailyAnswer(questionId) {
  try {
    const stored = JSON.parse(window.localStorage.getItem(DAILY_CHALLENGE_KEY) || 'null');
    if (
      stored &&
      stored.date === getPracticeDayKey() &&
      stored.questionId === questionId &&
      Number.isInteger(stored.answer)
    ) {
      return stored.answer;
    }
  } catch {
    /* Storage can be unavailable. The challenge stays session-only. */
  }
  return null;
}

export function DailyChallenge({ isAr, t, courses = [] }) {
  const question = useMemo(() => getDailyPracticeQuestion(isAr), [isAr]);
  const [answered, setAnswered] = useState(() => readDailyAnswer(question.id));
  const reviewCourse = useMemo(
    () => (Array.isArray(courses) ? courses.find((course) => course.id === question.courseId) : null),
    [courses, question.courseId]
  );
  const reviewHref = reviewCourse ? `/lesson?id=${encodeURIComponent(reviewCourse.id)}` : '/courses';

  useEffect(() => {
    setAnswered(readDailyAnswer(question.id));
  }, [question.id]);

  const isCorrect = answered === question.correct;

  const choose = (index) => {
    if (answered !== null) return;
    setAnswered(index);
    recordActivity();
    try {
      window.localStorage.setItem(
        DAILY_CHALLENGE_KEY,
        JSON.stringify({
          date: getPracticeDayKey(),
          questionId: question.id,
          answer: index,
        })
      );
    } catch {
      /* Session-only when storage is unavailable. */
    }
  };

  return (
    <section className="dash-lower-card">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-caution-soft text-caution-ink" aria-hidden="true">
          <Target className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <span className="inline-flex items-center rounded-full bg-caution-soft px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-caution-ink">
            {t('challenge.title')}
          </span>
          <h2 className="mt-2 text-sm font-extrabold leading-snug text-ink">{question.question}</h2>
          <p className="mt-1 text-[11px] font-semibold text-ink-soft">
            {isAr
              ? 'سؤال واحد من محتوى المساقات. لا نقاط ولا مكافآت — مجرد تدريب سريع.'
              : 'One question from the course content. No points or rewards — just quick practice.'}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2" role="group" aria-label={t('challenge.title')}>
        {question.options.map((option, index) => {
          const isSelected = answered === index;
          const isRight = index === question.correct;
          const revealed = answered !== null;
          return (
            <button
              key={option}
              type="button"
              onClick={() => choose(index)}
              disabled={revealed}
              aria-pressed={isSelected}
              className={`flex w-full items-center gap-2.5 rounded-xl border px-4 py-3 text-start text-xs font-bold transition-all duration-200 active:scale-[0.99] disabled:cursor-default ${
                revealed && isRight
                  ? 'border-primary bg-positive-soft text-positive-ink'
                  : revealed && isSelected
                  ? 'border-line-strong bg-negative-soft text-negative-ink'
                  : revealed
                  ? 'border-line text-ink-soft opacity-60'
                  : 'border-line bg-surface-2/50 text-ink hover:border-primary/60 hover:bg-highlight'
              }`}
            >
              <span
                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-extrabold ${
                  revealed && isRight
                    ? 'border-transparent bg-primary text-on-primary'
                    : revealed && isSelected
                    ? 'border-line-strong bg-negative-soft text-negative-ink'
                    : 'border-line-strong/60 text-ink-soft'
                }`}
              >
                {index + 1}
              </span>
              <span className="min-w-0 flex-1">{option}</span>
            </button>
          );
        })}
      </div>

      {answered !== null && (
        <div
          className={`mt-4 space-y-3 rounded-xl border p-4 ${
            isCorrect
              ? 'border-primary/40 bg-positive-soft text-positive-ink'
              : 'border-line-strong/30 bg-negative-soft text-negative-ink'
          }`}
          role="status"
          aria-live="polite"
        >
          <p className="flex items-center gap-2 text-xs font-extrabold">
            {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {isCorrect
              ? isAr
                ? 'إجابة صحيحة.'
                : 'Correct answer.'
              : isAr
              ? 'ليست الإجابة الصحيحة.'
              : 'Not quite.'}
          </p>
          {!isCorrect && (
            <p className="text-[11px] font-semibold leading-relaxed">
              {isAr ? 'الإجابة الصحيحة: ' : 'Correct answer: '}
              {question.options[question.correct]}
            </p>
          )}
          <p className="flex items-start gap-2 text-[11px] leading-relaxed">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{question.explanation}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={reviewHref}
              className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[11px] font-extrabold text-ink transition-colors hover:bg-highlight"
            >
              {reviewCourse
                ? isAr
                  ? 'راجع الدرس'
                  : 'Review the lesson'
                : isAr
                ? 'تصفّح المساقات'
                : 'Browse courses'}
              {isAr ? <ArrowLeft className="h-3 w-3" /> : <ArrowRight className="h-3 w-3" />}
            </Link>
            <span className="text-[11px] font-semibold opacity-80">
              {isAr ? 'سؤال جديد غداً.' : 'A new question tomorrow.'}
            </span>
          </div>
        </div>
      )}
      {answered !== null && (
        <p className="sr-only">
          {isAr
            ? 'تم قفل تحدي اليوم بعد الإجابة. لا تُمنح أي مكافآت.'
            : 'Today’s challenge is locked after answering. No rewards are granted.'}
        </p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Certificates                                                        */
/* ------------------------------------------------------------------ */

export function CertificatesPanel({ certificates, isAr, t, arrowClass }) {
  return (
    <section className="dash-lower-card flex flex-col">
      <div className="flex items-center gap-2">
        <Award className="h-4 w-4 text-primary" aria-hidden="true" />
        <h2 className="text-sm font-extrabold text-ink">
          {isAr ? 'شهاداتك' : 'Your certificates'}
        </h2>
      </div>

      {certificates.length > 0 ? (
        <div className="mt-2">
          {certificates.slice(0, 3).map((certificate) => (
            <Link
              key={certificate.id}
              to={`/certificate/${certificate.courseKey}`}
              className="dash-cert-row group"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-positive-soft text-positive-ink" aria-hidden="true">
                <Award className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-extrabold text-ink">
                  {certificate.courseTitle}
                </span>
                <span className="mt-0.5 block text-[11px] font-semibold text-ink-soft">
                  {formatCertificateDate(certificate.completedAt)} · {certificate.certificateId}
                </span>
              </span>
              <ArrowUpRight className={`h-4 w-4 shrink-0 text-ink-soft ${arrowClass}`} aria-hidden="true" />
            </Link>
          ))}
          {certificates.length > 3 && (
            <p className="pt-2 text-center text-[11px] font-bold text-ink-soft">
              {isAr ? `+${certificates.length - 3} شهادات أخرى` : `+${certificates.length - 3} more`}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-3">
          <p className="min-w-0 flex-1 text-xs leading-relaxed text-ink-soft">
            {isAr
              ? 'أكمل مساقاً لتحصل على شهادتك الأولى.'
              : 'Complete a course to earn your first certificate.'}
          </p>
          <Link
            to="/courses"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-[11px] font-extrabold text-ink-soft transition-colors hover:bg-highlight"
          >
            {t('dashboard.exploreSection.viewAll')}
            <ChevronRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}
