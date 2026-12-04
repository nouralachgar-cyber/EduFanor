import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  CheckCircle2,
  Circle,
  Flame,
  TrendingUp,
  ArrowRight,
  ArrowLeft,
  HelpCircle,
  Sparkles,
  CalendarDays,
} from '../components/icons';
import { useCatalog } from '../context/CatalogContext';
import useCertificates from '../hooks/useCertificates';
import useStudentProgress from '../hooks/useStudentProgress';
import { formatCertificateDate } from '../lib/certificateLayout';

export default function Progress() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';

  const { courses } = useCatalog();
  const { certificates, byCourse: certificatesByCourse } = useCertificates();
  const courseList = useMemo(() => (Array.isArray(courses) ? courses : []), [courses]);
  const {
    courseStats,
    totals,
    progressPercent,
    totalCompleted,
    bestPercent,
    hasQuizAttempt,
    streak,
    weekActivity,
    loading,
  } = useStudentProgress(courseList);

  const completionPercent = courseList.length
    ? Math.round((totalCompleted / courseList.length) * 100)
    : 0;
  const quizValue = hasQuizAttempt ? `${bestPercent}%` : '—';

  const stats = [
    {
      icon: CheckCircle2,
      label: isAr ? 'مساقات مكتملة' : 'Courses completed',
      value: `${totalCompleted} / ${courseList.length}`,
    },
    {
      icon: TrendingUp,
      label: isAr ? 'دروس مكتملة' : 'Lessons completed',
      value: `${totals.done} / ${totals.lessons}`,
    },
    {
      icon: Flame,
      label: isAr ? 'أيام متتالية' : 'Day streak',
      value: `${streak}`,
    },
    {
      icon: Award,
      label: isAr ? 'أفضل اختبار' : 'Best quiz',
      value: quizValue,
    },
  ];

  return (
    <div className="page-container">
      <div className="page-content space-y-8">
        <header className="student-hero p-6 sm:p-8">
          <div className="relative z-10">
            <span className="chip bg-highlight text-ink-soft">
              <Sparkles className="h-3.5 w-3.5" />
              {isAr ? 'سجل التعلّم' : 'Learning record'}
            </span>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {isAr ? 'تقدّمي وإنجازاتي' : 'My progress & achievements'}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
              {isAr
                ? 'تابع المساقات التي أكملتها، وتقدّمك في كل درس، وأفضل نتائجك، وأيام تعلّمك المتتالية.'
                : 'Track the courses you completed, your lesson-level progress, your best results, and your learning streak.'}
            </p>
          </div>
        </header>

        <section className="card overflow-hidden">
          <div className="grid gap-0 md:grid-cols-12">
            <div className="border-b border-line p-6 md:col-span-5 md:border-b-0 md:border-e md:p-8">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">
                {isAr ? 'إكمال المساقات' : 'Course completion'}
              </p>
              <p className="mt-3 font-display text-6xl font-semibold tracking-tight text-ink">
                {completionPercent}
                <span className="text-2xl text-primary">%</span>
              </p>
              <p className="mt-2 text-xs font-bold text-ink-soft">
                {isAr
                  ? `${totalCompleted} من ${courseList.length} مساقات مكتملة`
                  : `${totalCompleted} of ${courseList.length} courses completed`}
              </p>
              <div
                className="student-progress mt-4 h-2.5"
                role="progressbar"
                aria-label={isAr ? 'إكمال المساقات' : 'Course completion'}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={completionPercent}
              >
                <i style={{ width: `${completionPercent}%` }} />
              </div>

              <div className="mt-6 border-t border-line pt-5">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                  <span>{isAr ? 'تقدّم الدروس' : 'Lesson progress'}</span>
                  <span>{progressPercent}%</span>
                </div>
                <div
                  className="student-progress mt-2 h-2"
                  role="progressbar"
                  aria-label={isAr ? 'تقدّم الدروس' : 'Lesson progress'}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progressPercent}
                >
                  <i style={{ width: `${progressPercent}%` }} />
                </div>
                <p className="mt-2 text-[11px] font-semibold text-ink-soft">
                  {isAr
                    ? `${totals.done} من ${totals.lessons} درساً مكتملاً`
                    : `${totals.done} of ${totals.lessons} lessons completed`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-px bg-line md:col-span-7">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="bg-card p-5">
                    <span className="icon-box h-9 w-9 bg-surface-2 text-ink-soft">
                      <Icon className="h-4 w-4" />
                    </span>
                    <p className="mt-3 text-[10px] font-bold text-ink-soft">{stat.label}</p>
                    <p className="mt-0.5 text-lg font-extrabold text-ink">{stat.value}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="card p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="icon-box h-10 w-10 bg-highlight text-ink-soft">
                <Activity className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-ink">
                  {isAr ? 'نشاط آخر 7 أيام' : 'Last 7 days activity'}
                </h2>
                <p className="text-[11px] text-ink-soft">
                  {isAr
                    ? 'يُسجّل عند فتح درس أو إكماله أو خوض اختبار.'
                    : 'Recorded when you open a lesson, complete one, or take a quiz.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="chip bg-positive-soft text-positive-ink">
                <Flame className="h-3 w-3" />
                {streak} {isAr ? 'أيام متتالية' : 'day streak'}
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-2" role="list" aria-label={isAr ? 'نشاط الأسبوع' : 'Weekly activity'}>
            {weekActivity.map((day) => {
              let dayLabel = day.label;
              try {
                dayLabel = new Intl.DateTimeFormat(isAr ? 'ar' : 'en', { weekday: 'narrow' }).format(day.date);
              } catch {
                dayLabel = day.label;
              }
              return (
                <div key={day.key} className="space-y-1.5 text-center" role="listitem">
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.08em] text-ink-soft">
                    {dayLabel}
                  </span>
                  <span
                    className={`flex h-10 items-center justify-center rounded-xl border text-[11px] font-extrabold ${
                      day.active
                        ? 'border-transparent bg-primary text-on-primary shadow-sm'
                        : 'border-line bg-surface-2 text-ink-soft'
                    } ${day.isToday ? 'ring-2 ring-accent ring-offset-2 ring-offset-card' : ''}`}
                    aria-label={`${day.key}${day.active ? (isAr ? ' نشط' : ' active') : isAr ? ' غير نشط' : ' inactive'}`}
                  >
                    {day.active ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-3.5 w-3.5 opacity-50" />}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="section-title">{isAr ? 'المساقات' : 'Courses'}</h2>
              <p className="section-subtitle">
                {isAr ? 'حالة كل مساق وتقدّمك الحقيقي فيه.' : 'The status and real progress of each course.'}
              </p>
            </div>
            <Link to="/courses" className="btn-secondary px-4 text-xs">
              {t('dashboard.exploreSection.viewAll')}
            </Link>
          </div>

          <div className="card divide-y divide-line overflow-hidden">
            {loading && courseStats.length === 0 ? (
              <div className="space-y-3 p-5" aria-busy="true">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="student-skeleton h-16 w-full" />
                ))}
              </div>
            ) : courseStats.length === 0 ? (
              <p className="p-6 text-sm text-ink-soft">
                {isAr ? 'لا توجد مساقات متاحة بعد.' : 'No courses are available yet.'}
              </p>
            ) : (
              courseStats.map((course) => {
                const done = course.completed;
                const certificate = certificatesByCourse[course.id];
                const percent = Math.max(0, Math.min(100, course.percent || 0));
                return (
                  <div key={course.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          done ? 'bg-positive-soft text-positive-ink' : 'bg-surface-2 text-ink-soft'
                        }`}
                      >
                        {done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-ink">{course.title}</p>
                        <p className="mt-1 text-[11px] font-semibold text-ink-soft">
                          {course.duration} · {course.lessons} {t('coursesPage.lessonsCount')} · {course.level}
                        </p>
                        <div className="mt-2 flex items-center gap-3">
                          <div
                            className="student-progress h-1.5 flex-1"
                            role="progressbar"
                            aria-label={course.title}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={percent}
                          >
                            <i style={{ width: `${percent}%` }} />
                          </div>
                          <span className="shrink-0 text-[10px] font-extrabold text-ink-soft">
                            {course.done} / {course.total}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 ps-11 sm:ps-0">
                      <span
                        className={`chip ${
                          done ? 'bg-positive-soft text-positive-ink' : 'bg-surface-2 text-ink-soft'
                        }`}
                      >
                        {done ? t('coursesPage.completed') : isAr ? 'لم يكتمل' : 'Not completed'}
                      </span>
                      {certificate && (
                        <Link
                          to={`/certificate/${certificate.courseKey}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-extrabold text-ink-soft transition-colors hover:bg-highlight hover:text-ink"
                        >
                          <Award className="h-3.5 w-3.5 text-primary" />
                          {t('certificate.view')}
                        </Link>
                      )}
                      <Link
                        to={`/lesson?id=${course.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink-soft transition-colors hover:text-primary"
                      >
                        {done ? t('coursesPage.continueCourse') : t('dashboard.learningPath.start')}
                        {isAr ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-12">
          <div className="card p-6 lg:col-span-7">
            <div className="flex items-center gap-3">
              <span className="icon-box h-10 w-10 bg-highlight text-ink-soft dark:text-lavender">
                <Award className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-ink">
                  {isAr ? 'أوسمة التعلّم' : 'Learning milestones'}
                </h2>
                <p className="text-[11px] text-ink-soft">
                  {isAr ? 'تُفتح تلقائياً عند إكمال المساقات.' : 'Unlocked automatically as you complete courses.'}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {courseStats.map((course) => {
                const done = course.completed;
                const emoji =
                  course.category === 'cpr'
                    ? '🫀'
                    : course.category === 'choking'
                    ? '🫁'
                    : course.category === 'burns'
                    ? '🩹'
                    : course.category === 'bleeding'
                    ? '🩸'
                    : '🏅';
                return (
                  <div
                    key={course.id}
                    className={`rounded-xl border p-4 ${
                      done
                        ? 'border-line bg-surface-2'
                        : 'border-dashed border-line bg-surface opacity-60'
                    }`}
                  >
                    <span className="text-xl" aria-hidden="true">
                      {emoji}
                    </span>
                    <p className="mt-2 text-xs font-extrabold leading-snug text-ink">
                      {isAr ? `أتممت ${course.title}` : `Completed ${course.title}`}
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-ink-soft">
                      {done
                        ? isAr
                          ? 'مفتوح'
                          : 'Unlocked'
                        : isAr
                        ? 'أكمل المساق لفتحه'
                        : 'Complete the course to unlock'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card flex flex-col gap-4 p-6 lg:col-span-5">
            <div className="flex items-center gap-3">
              <span className="icon-box h-10 w-10 bg-highlight text-ink-soft">
                <HelpCircle className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-ink">
                  {isAr ? 'أفضل نتيجة اختبار' : 'Best quiz result'}
                </h2>
                <p className="text-[11px] text-ink-soft">
                  {isAr ? 'من هذا المتصفح وحسابك.' : 'From this browser and your account.'}
                </p>
              </div>
            </div>

            {hasQuizAttempt ? (
              <>
                <p className="font-display text-5xl font-semibold text-ink">
                  {bestPercent}
                  <span className="text-xl text-primary">%</span>
                </p>
                <p className="text-xs text-ink-soft">
                  {isAr
                    ? 'أفضل نتيجة مسجّلة لديك حتى الآن.'
                    : 'Your best recorded result so far.'}
                </p>
                <div
                  className="student-progress"
                  role="progressbar"
                  aria-label={isAr ? 'أفضل نتيجة اختبار' : 'Best quiz result'}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={bestPercent}
                >
                  <i style={{ width: `${bestPercent}%` }} />
                </div>
              </>
            ) : (
              <p className="text-xs leading-relaxed text-ink-soft">
                {isAr
                  ? 'لم تُكمل أي اختبار بعد. ابدأ اختباراً قصيراً لتسجيل أول نتيجة لك.'
                  : 'You have not completed a quiz yet. Take a short quiz to record your first result.'}
              </p>
            )}

            <Link to="/quizzes" className="btn-primary mt-auto px-4 text-xs">
              {hasQuizAttempt ? (isAr ? 'أعد الاختبار' : 'Retake quiz') : t('dashboard.quizSection.startBtn')}
              {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </Link>
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="icon-box h-10 w-10 bg-positive-soft text-positive-ink">
                <Award className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-ink">
                  {isAr ? 'الشهادات' : 'Certificates'}
                </h2>
                <p className="text-[11px] text-ink-soft">
                  {isAr ? 'شهادات صادرة من حسابك.' : 'Certificates issued to your account.'}
                </p>
              </div>
            </div>
            <span className="chip bg-surface-2 text-ink-soft">{certificates.length}</span>
          </div>

          {certificates.length === 0 ? (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-dashed border-line bg-surface-2/40 p-4 text-xs leading-relaxed text-ink-soft">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              {isAr
                ? 'أكمل مساقاً كاملاً لتحصل على شهادتك الأولى.'
                : 'Complete a full course to earn your first certificate.'}
            </p>
          ) : (
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {certificates.map((certificate) => (
                <Link
                  key={certificate.id}
                  to={`/certificate/${certificate.courseKey}`}
                  className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/40 p-3 transition-colors hover:bg-highlight"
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
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-soft rtl:rotate-180" />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
