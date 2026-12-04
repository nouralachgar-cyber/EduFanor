import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Search,
  Clock,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  SearchX,
  CheckCircle2,
  Award,
  Filter,
  RefreshCw,
} from '../components/icons';
import CourseArt from '../components/CourseArt';
import { useCatalog } from '../context/CatalogContext';
import useCertificates from '../hooks/useCertificates';
import useStudentProgress from '../hooks/useStudentProgress';

const LEVEL_ORDER = ['beginner', 'intermediate', 'advanced'];

export default function Courses() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedLevel, setSelectedLevel] = useState('all');
  const [sortBy, setSortBy] = useState('recommended');

  const { courses, loading: catalogLoading, source, refresh } = useCatalog();
  const { byCourse: certificatesByCourse } = useCertificates();
  const courseList = useMemo(() => (Array.isArray(courses) ? courses : []), [courses]);
  const {
    courseStats,
    totals,
    progressPercent,
    loading: progressLoading,
  } = useStudentProgress(courseList);

  const levelOptions = useMemo(() => {
    const seen = new Map();
    courseStats.forEach((course) => {
      const key = course.difficulty || course.level;
      if (!key || seen.has(key)) return;
      seen.set(key, course.level || key);
    });
    return [...seen.entries()].sort(([a], [b]) => {
      const indexA = LEVEL_ORDER.indexOf(a);
      const indexB = LEVEL_ORDER.indexOf(b);
      if (indexA === -1 && indexB === -1) return String(a).localeCompare(String(b));
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    });
  }, [courseStats]);

  const categoryOptions = useMemo(() => {
    const known = ['cpr', 'choking', 'burns', 'bleeding'];
    const seen = new Set();
    courseStats.forEach((course) => {
      if (course.category) seen.add(course.category);
    });
    const ordered = [
      ...known.filter((key) => seen.has(key)),
      ...[...seen].filter((key) => !known.includes(key)).sort(),
    ];
    return ['all', ...ordered];
  }, [courseStats]);

  const filteredCourses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = courseStats.filter((course) => {
      const matchesSearch =
        !query ||
        String(course.title || '').toLowerCase().includes(query) ||
        String(course.description || '').toLowerCase().includes(query);
      const matchesCategory =
        selectedCategory === 'all' || course.category === selectedCategory;
      const levelKey = course.difficulty || course.level;
      const matchesLevel = selectedLevel === 'all' || levelKey === selectedLevel;
      return matchesSearch && matchesCategory && matchesLevel;
    });

    if (sortBy === 'progress') {
      return [...list].sort((a, b) => b.percent - a.percent);
    }
    if (sortBy === 'duration') {
      return [...list].sort((a, b) => (a.minutes || 999) - (b.minutes || 999));
    }
    return list;
  }, [courseStats, searchQuery, selectedCategory, selectedLevel, sortBy]);

  const busy = catalogLoading || (progressLoading && courseStats.length === 0);
  const completedCount = courseStats.filter((course) => course.completed).length;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedLevel('all');
    setSortBy('recommended');
  };

  return (
    <div className="page-container">
      <div className="page-content space-y-8">
        <header className="student-hero p-6 sm:p-8 lg:p-10">
          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="chip bg-highlight text-ink-soft">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t('coursesPage.badge')}
              </span>
              <h1
                className={
                  isAr
                    ? 'font-arabic text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-5xl'
                    : 'font-inter text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl'
                }
              >
                {t('coursesPage.title')}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
                {t('coursesPage.subtitle')}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] font-bold text-ink-soft">
                <span className="chip bg-surface-2">
                  {source === 'database'
                    ? isAr
                      ? 'كتالوج مباشر'
                      : 'Live catalog'
                    : isAr
                    ? 'محتوى مدمج'
                    : 'Built-in catalog'}
                </span>
                <span className="chip bg-surface-2">
                  {isAr
                    ? `${totals.done} من ${totals.lessons} درساً مكتملاً`
                    : `${totals.done} of ${totals.lessons} lessons completed`}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-line bg-surface/80 px-4 py-4 text-center backdrop-blur-sm">
                <p className={isAr ? 'font-arabic text-2xl font-semibold text-ink' : 'font-inter text-2xl font-semibold text-ink'}>
                  {courseStats.length}
                </p>
                <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
                  {t('coursesPage.statsCourses')}
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-surface/80 px-4 py-4 text-center backdrop-blur-sm">
                <p className={isAr ? 'font-arabic text-2xl font-semibold text-positive-ink' : 'font-inter text-2xl font-semibold text-positive-ink'}>
                  {completedCount}
                </p>
                <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
                  {t('coursesPage.completed')}
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-surface/80 px-4 py-4 text-center backdrop-blur-sm">
                <p className={isAr ? 'font-arabic text-2xl font-semibold text-primary' : 'font-inter text-2xl font-semibold text-primary'}>
                  {progressPercent}%
                </p>
                <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
                  {isAr ? 'التقدّم' : 'Progress'}
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="student-filterbar space-y-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-md">
              <Search
                className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft ${
                  isAr ? 'right-4' : 'left-4'
                }`}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={t('coursesPage.searchPlaceholder')}
                aria-label={t('coursesPage.searchPlaceholder')}
                className={`input ${isAr ? 'pr-11' : 'pl-11'}`}
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="course-sort" className="sr-only">
                {isAr ? 'ترتيب المساقات' : 'Sort courses'}
              </label>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-soft">
                <Filter className="h-3.5 w-3.5" />
                {isAr ? 'ترتيب' : 'Sort'}
              </span>
              <select
                id="course-sort"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="input h-10 w-auto py-0 text-xs font-bold"
              >
                <option value="recommended">{isAr ? 'الموصى به' : 'Recommended'}</option>
                <option value="progress">{isAr ? 'الأقرب إكمالاً' : 'Closest to done'}</option>
                <option value="duration">{isAr ? 'الأقصر مدة' : 'Shortest'}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              {categoryOptions.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  aria-pressed={selectedCategory === category}
                  className={`student-segment whitespace-nowrap ${selectedCategory === category ? 'is-active' : ''}`}
                >
                  {t(`filter.${category}`, { defaultValue: category })}
                </button>
              ))}
            </div>

            {levelOptions.length > 0 && (
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
                  {isAr ? 'المستوى' : 'Level'}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedLevel('all')}
                  aria-pressed={selectedLevel === 'all'}
                  className={`student-segment whitespace-nowrap ${selectedLevel === 'all' ? 'is-active' : ''}`}
                >
                  {isAr ? 'الكل' : 'All'}
                </button>
                {levelOptions.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedLevel(key)}
                    aria-pressed={selectedLevel === key}
                    className={`student-segment whitespace-nowrap ${selectedLevel === key ? 'is-active' : ''}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="text-[11px] font-semibold text-ink-soft" aria-live="polite">
            {isAr
              ? `${filteredCourses.length} من ${courseStats.length} مساقاً مطابقاً`
              : `${filteredCourses.length} of ${courseStats.length} courses match`}
          </p>
        </div>

        {busy ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label={isAr ? 'جارٍ تحميل المساقات' : 'Loading courses'}>
            {[0, 1, 2].map((item) => (
              <div key={item} className="student-skeleton-card">
                <div className="student-skeleton h-40 w-full" />
                <div className="space-y-3 p-5">
                  <div className="student-skeleton h-4 w-2/3" />
                  <div className="student-skeleton h-3 w-full" />
                  <div className="student-skeleton h-3 w-4/5" />
                  <div className="student-skeleton h-9 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredCourses.map((course) => {
              const certificate = certificatesByCourse[course.id];
              const percent = Math.max(0, Math.min(100, course.percent || 0));
              const hasProgress = course.done > 0 && !course.completed;
              return (
                <article
                  key={course.id}
                  className="student-lift group flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-sm"
                >
                  <div className="relative">
                    <CourseArt category={course.category} completed={course.completed} />
                    <span className="absolute end-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-[10px] font-extrabold text-ink-soft backdrop-blur-sm">
                      {percent}%
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-4 p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="chip bg-highlight text-ink-soft">{course.level}</span>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink-soft">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>{course.duration}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h2 className="font-inter text-base font-extrabold leading-snug text-ink transition-colors group-hover:text-primary">
                        {course.title}
                      </h2>
                      <p className="line-clamp-2 font-inter text-sm leading-relaxed text-ink-soft">
                        {course.description}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-extrabold text-ink-soft">
                        <span>
                          {course.done} / {course.total} {t('coursesPage.lessonsCount')}
                        </span>
                        <span>{course.completed ? t('coursesPage.completed') : hasProgress ? isAr ? 'قيد التقدّم' : 'In progress' : isAr ? 'لم يبدأ' : 'Not started'}</span>
                      </div>
                      <div
                        className="student-progress"
                        role="progressbar"
                        aria-label={course.title}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percent}
                      >
                        <i style={{ width: `${percent}%` }} />
                      </div>
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink-soft">
                        <BookOpen className="h-4 w-4 text-ink-soft" />
                        <span>
                          {course.lessons} {t('coursesPage.lessonsCount')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {certificate && (
                          <Link
                            to={`/certificate/${certificate.courseKey}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2.5 text-xs font-extrabold text-ink-soft transition-all hover:bg-highlight hover:text-ink"
                          >
                            <Award className="h-3.5 w-3.5 text-primary" />
                            <span>{t('certificate.view')}</span>
                          </Link>
                        )}
                        <Link
                          to={`/lesson?id=${course.id}`}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition-all ${
                            course.completed
                              ? 'bg-positive-soft text-positive-ink hover:opacity-90'
                              : 'bg-primary text-on-primary hover:bg-primary-hover'
                          }`}
                        >
                          {course.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                          <span>
                            {course.completed
                              ? t('coursesPage.continueCourse')
                              : hasProgress
                              ? isAr
                                ? 'واصل'
                                : 'Continue'
                              : t('coursesPage.startCourse')}
                          </span>
                          {isAr ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state card">
            <div className="icon-box h-14 w-14 bg-surface-2 text-ink-soft">
              <SearchX className="h-7 w-7" />
            </div>
            <h2 className="font-inter text-base font-extrabold text-ink">{t('coursesPage.emptyTitle')}</h2>
            <p className="font-inter max-w-sm text-sm leading-relaxed text-ink-soft">{t('coursesPage.emptyDesc')}</p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <button type="button" onClick={resetFilters} className="btn-secondary px-4 font-inter text-sm">
                {t('coursesPage.resetSearch')}
              </button>
              <button type="button" onClick={refresh} className="btn-secondary px-4 font-inter text-sm">
                <RefreshCw className="h-3.5 w-3.5" />
                {isAr ? 'تحديث الكتالوج' : 'Refresh catalog'}
              </button>
            </div>
          </div>
        )}

        <p className="flex items-start gap-2 rounded-2xl border border-line bg-surface-2/70 px-4 py-3 text-[11px] leading-relaxed text-ink-soft">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          {isAr
            ? 'التقدّم المعروض مبني على دروسك المكتملة في هذا المتصفح وحسابك. لا توجد بيانات تجريبية.'
            : 'Progress shown is based on lessons completed in this browser and your account. No sample data is used.'}
        </p>
      </div>
    </div>
  );
}
