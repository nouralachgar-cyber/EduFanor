import React, { useContext } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from './icons';
import { AuthContext } from '../context/AuthContext';
import {
  LayoutDashboard,
  BookOpen,
  Award,
  HelpCircle,
  Bot,
  User,
  Settings,
} from './icons';

/**
 * Desktop student sidebar — grouped navigation only.
 *
 * Progress/streak summaries intentionally do NOT live here: the
 * dashboard hero owns overall progress and Daily Activity owns the
 * calendar streak, so nothing is repeated in three places. Removing
 * the old progress card also removes a duplicate /progress/me fetch.
 */
export default function Sidebar() {
  const { t, i18n } = useTranslation();
  const { user } = useContext(AuthContext);
  const isAr = i18n.language === 'ar';

  const groups = [
    {
      label: isAr ? 'التعلّم' : 'Learn',
      links: [
        { name: t('nav.dashboard'), path: '/dashboard', icon: LayoutDashboard },
        { name: t('nav.myCourses'), path: '/courses', icon: BookOpen },
        { name: t('nav.progress', 'Progress'), path: '/progress', icon: Award },
        { name: t('nav.quizzes', 'Quizzes'), path: '/quizzes', icon: HelpCircle },
      ],
    },
    {
      label: isAr ? 'المساعدة الذكية' : 'Smart help',
      links: [{ name: t('nav.aiTutor'), path: '/ai-tutor', icon: Bot }],
    },
    {
      label: isAr ? 'الحساب' : 'Account',
      links: [
        { name: t('nav.profile'), path: '/profile', icon: User },
        { name: t('nav.settings'), path: '/settings', icon: Settings },
      ],
    },
  ];

  const linkClass = ({ isActive }) =>
    `group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-bold transition-all duration-200 active:scale-[0.99] ${
      isActive
        ? 'bg-primary text-on-primary shadow-sm before:absolute before:inset-y-2 before:start-0 before:w-1 before:rounded-full before:bg-on-primary/70'
        : 'text-ink-soft hover:bg-highlight hover:text-ink dark:text-ink-soft dark:hover:bg-highlight dark:hover:text-ink'
    }`;

  return (
    <aside className="student-sidebar mx-2 hidden w-64 shrink-0 flex-col pt-4 text-ink md:flex">
      <div className="student-sidebar-panel flex flex-col gap-5 p-3.5">
        <div className="space-y-5">
          {groups.map((group) => (
            <nav key={group.label} aria-label={group.label} className="space-y-1">
              <p className="px-3.5 pb-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">
                {group.label}
              </p>
              {group.links.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink key={link.path} to={link.path} className={linkClass}>
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-on-primary' : 'text-ink-soft group-hover:text-primary'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{link.name}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          ))}
        </div>

        {user?.role === 'admin' && (
          <div className="mt-auto">
            <Link
              to="/admin"
              className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-[13px] font-bold text-ink transition-all duration-200 hover:border-line-strong hover:bg-highlight active:scale-[0.99]"
            >
              <ShieldCheck className="h-4 w-4 text-ink-soft" aria-hidden="true" />
              <span>{isAr ? 'لوحة الإدارة' : 'Admin panel'}</span>
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
