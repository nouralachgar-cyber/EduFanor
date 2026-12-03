import React from 'react';
import { Award, BookCheck, Flame, TrendingUp } from '../icons';

function weekLabel(date, isAr) {
  try {
    return new Intl.DateTimeFormat(isAr ? 'ar' : 'en', { weekday: 'narrow' }).format(date);
  } catch {
    return '';
  }
}

export default function SignalsStrip({
  isAr,
  progressPercent,
  totals,
  courseStats,
  totalCompleted,
  bestPercent,
  hasQuiz,
  streak,
  weekActivity,
}) {
  const courseSegments = courseStats.slice(0, 12);

  return (
    <section className="dash-panel overflow-hidden">
      <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:rtl:divide-x-reverse">
        {/* Completion */}
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-ink-soft">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span className="text-[10px] font-extrabold uppercase tracking-[0.16em]">
              {isAr ? 'التقدّم' : 'Completion'}
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
            {progressPercent}
            <span className="text-lg text-primary">%</span>
          </p>
          <p className="mt-1 text-[11px] font-semibold text-ink-soft">
            {totals.done} / {totals.lessons} {isAr ? 'درس مكتمل' : 'lessons done'}
          </p>
          <div className="student-progress mt-3 h-1.5">
            <i style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        {/* Courses segmented */}
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-ink-soft">
            <BookCheck className="h-4 w-4 text-primary" />
            <span className="text-[10px] font-extrabold uppercase tracking-[0.16em]">
              {isAr ? 'المساقات' : 'Courses'}
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
            {totalCompleted}
            <span className="text-lg text-ink-soft"> / {courseStats.length}</span>
          </p>
          <p className="mt-1 text-[11px] font-semibold text-ink-soft">
            {isAr ? 'مساقات مكتملة' : 'courses completed'}
          </p>
          <div className="dash-segments mt-3">
            {courseSegments.length ? (
              courseSegments.map((course) => (
                <span
                  key={course.id}
                  className="dash-segment"
                  data-done={course.completed ? 'true' : 'false'}
                  title={course.title}
                />
              ))
            ) : (
              <span className="dash-segment" />
            )}
          </div>
        </div>

        {/* Best quiz */}
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-ink-soft">
            <Award className="h-4 w-4 text-primary" />
            <span className="text-[10px] font-extrabold uppercase tracking-[0.16em]">
              {isAr ? 'أفضل نتيجة' : 'Best score'}
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
            {hasQuiz ? bestPercent : '—'}
            {hasQuiz && <span className="text-lg text-primary">%</span>}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-ink-soft">
            {hasQuiz
              ? isAr
                ? 'أفضل اختبار لك'
                : 'your best quiz'
              : isAr
              ? 'ابدأ اختباراً لتسجيل نتيجة'
              : 'take a quiz to record a score'}
          </p>
          <div className="mt-3 flex gap-1">
            {Array.from({ length: 10 }).map((_, index) => (
              <span
                key={index}
                className={`h-1.5 flex-1 rounded-full ${
                  hasQuiz && index < Math.round(bestPercent / 10)
                    ? 'bg-primary'
                    : 'bg-surface-2'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Streak week */}
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-ink-soft">
            <Flame className="h-4 w-4 text-primary" />
            <span className="text-[10px] font-extrabold uppercase tracking-[0.16em]">
              {isAr ? 'الانتظام' : 'Streak'}
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">
            {streak}
            <span className="ms-1 text-lg text-ink-soft">{isAr ? 'يوم' : 'days'}</span>
          </p>
          <div className="dash-week mt-3">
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
        </div>
      </div>
    </section>
  );
}
