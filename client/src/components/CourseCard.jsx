import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Clock, BookOpen, CheckCircle2 } from './icons';
import CourseArt from './CourseArt';

export default function CourseCard({ course, completed = false }) {
  const { t } = useTranslation();

  const imageStyle = course.image
    ? { objectFit: 'cover', width: '100%', height: '100%' }
    : {};

  return (
    <article className="card group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div
        className={`h-48 sm:h-56 relative overflow-hidden rounded-t-lg bg-surface-2 ${course.image ? '' : 'border-b-2 border-line'}`}
      >
        {course.image ? (
          <img
            src={course.image}
            alt={t(`admin.courses.${course.category}`)}
            className="h-full w-full object-cover transition-opacity duration-300 ease-out hover:opacity-90"
            loading="lazy"
            onError={e => { e.target.style.display = 'none'; }}
          />
        ) : null}
        <CourseArt category={course.category} completed={completed} />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="chip bg-brand-soft text-brand-ink">{course.level}</span>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-soft">
            <Clock className="h-3.5 w-3.5" />
            {course.duration}
          </span>
        </div>

        <h3 className="text-base font-extrabold leading-snug text-ink transition-colors group-hover:text-brand-ink">
          {course.title}
        </h3>

        <p className="line-clamp-2 text-sm leading-relaxed text-ink-soft">{course.description}</p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-soft">
            <BookOpen className="h-4 w-4 text-brand-ink" />
            {t('dashboard.courseMeta.lessons', { count: course.lessons })}
          </span>

          {completed ? (
            <span className="chip bg-success-soft px-3.5 py-2 text-success-ink">
              <CheckCircle2 className="h-4 w-4" />
              {t('coursesPage.completed')}
            </span>
          ) : (
            <Link
              to={`/lesson?id=${course.id}`}
              className="btn-primary px-4 py-2 text-xs"
            >
              {t('dashboard.exploreSection.viewCourse')}
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
