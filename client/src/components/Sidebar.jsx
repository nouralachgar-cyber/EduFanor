import React, { useContext, useMemo } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Sparkles } from './icons';
import { AuthContext } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import useStudentProgress from '../hooks/useStudentProgress';
import {
  LayoutDashboard,
  BookOpen,
  Award,
  HelpCircle,
  Bot,
  User,
  Settings,
} from './icons';

export default function Sidebar() {
  const { t, i18n } = useTranslation();
  const { user } = useContext(AuthContext);
  const isAr = i18n.language === 'ar';
  const { courses } = useCatalog();
  const courseList = useMemo(() => (Array.isArray(courses) ? courses : []), [courses]);
  const { totals, progressPercent, streak, loading } = useStudentProgress(courseList);

  const navLinks = [
    { name: t('nav.dashboard'), path: '/dashboard', icon: LayoutDashboard },
    { name: t('nav.myCourses'), path: '/courses', icon: BookOpen },
    { name: t('nav.progress', 'Progress'), path: '/progress', icon: Award },
    { name: t('nav.quizzes', 'Quizzes'), path: '/quizzes', icon: HelpCircle },
    { name: t('nav.aiTutor'), path: '/ai-tutor', icon: Bot },
    { name: t('nav.profile'), path: '/profile', icon: User },
    { name: t('nav.settings'), path: '/settings', icon: Settings },
  ];

  return (
    <aside className="student-sidebar mx-2 hidden w-64 shrink-0 flex-col pt-4 text-ink md:flex">
      <div className="student-sidebar-panel flex flex-1 flex-col gap-5 p-3.5">
        <div className="space-y-5">
          <div className="student-sidebar-banner p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-on-primary/90">
              {isAr ? 'مساحة التعلّم' : 'Learning space'}
            </p>
            <p className="mt-1 font-display text-lg font-semibold leading-tight text-on-primary">
              {isAr ? 'رحلتك الإسعافية' : 'Your first-aid path'}
            </p>
            <p className="mt-2 text-[11px] font-semibold leading-relaxed text-on-primary/80">
              {isAr ? 'تعلّم خطوة بخطوة، وتابع تقدّمك.' : 'Learn step by step, track your growth.'}
            </p>
          </div>

          <nav aria-label={t('nav.studentNavigation', 'Student navigation')} className="space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all duration-200 active:scale-[0.99] ${
                      isActive
                        ? 'bg-primary text-on-primary shadow-sm before:absolute before:inset-y-2 before:start-0 before:w-1 before:rounded-full before:bg-on-primary/70 dark:bg-accent dark:text-on-primary dark:before:bg-on-primary/70'
                        : 'text-ink-soft hover:bg-surface-2 hover:text-ink dark:text-lavender dark:hover:bg-highlight dark:hover:text-on-primary'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-4 w-4 ${
                          isActive ? 'text-on-primary' : 'text-ink-soft dark:text-lavender'
                        }`}
                      />
                      <span>{link.name}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto space-y-3">
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-xs font-bold text-ink transition-all duration-200 hover:border-line-strong hover:bg-highlight hover:text-ink active:scale-[0.99] dark:border-line dark:bg-surface-2 dark:text-lavender dark:hover:bg-primary dark:hover:text-on-primary"
            >
              <ShieldCheck className="h-4 w-4 text-ink-soft dark:text-lavender" />
              <span>{isAr ? 'لوحة الإدارة' : 'Admin panel'}</span>
            </Link>
          )}

          <div className="rounded-2xl border border-line bg-surface-2 p-4 shadow-sm dark:border-line dark:bg-surface-2">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-ink-soft dark:text-muted">
              <span>{isAr ? 'الإنجاز الكلي' : 'Overall progress'}</span>
              <Sparkles className="h-3.5 w-3.5 text-lavender" />
            </div>
            <p className="mt-2 font-display text-2xl font-semibold text-ink dark:text-on-dark">
              {loading && !totals.lessons ? '—' : `${progressPercent}%`}
            </p>
            <div
              className="student-progress mt-2"
              role="progressbar"
              aria-label={isAr ? 'الإنجاز الكلي' : 'Overall progress'}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Number.isFinite(progressPercent) ? progressPercent : 0}
            >
              <i style={{ width: `${progressPercent}%` }} />
            </div>
            <p className="mt-2 text-[10px] font-semibold leading-relaxed text-ink-soft dark:text-muted">
              {isAr
                ? `${totals.done} من ${totals.lessons} درساً مكتملاً`
                : `${totals.done} of ${totals.lessons} lessons completed`}
              {streak > 0 && (
                <span className="mt-1 flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-lavender" />
                  {isAr ? `${streak} أيام متتالية` : `${streak}-day streak`}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
