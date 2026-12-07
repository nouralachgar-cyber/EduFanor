import React, { useContext, useEffect, useMemo, useState } from 'react';
import useCertificates from '../hooks/useCertificates';
import useStudentProgress from '../hooks/useStudentProgress';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { Flame, HeartPulse, Sparkles, Wind, X, Zap } from '../components/icons';
import { apiRequest, getStoredToken } from '../lib/api';
import AchievementPanel from '../components/achievement/AchievementPanel';
import DashboardHero from '../components/dashboard/DashboardHero';
import {
  CertificatesPanel,
  CourseGrid,
  DailyChallenge,
  FeaturedCourse,
  LearningToolsPanel,
  RecentActivity,
} from '../components/dashboard/DashboardPanels';
import DailyActivityCalendar from '../components/dashboard/DailyActivityCalendar';
import { recordDailyLogin } from '../lib/dailyLogin';
import { emitTifaEvent, TIFA_EVENTS } from '../lib/tifaState';
import '../styles/dashboard.css';

/**
 * Student dashboard home.
 *
 * Information hierarchy (each fact appears exactly once):
 *   1. Hero — greeting, next action, overall progress ring.
 *   2. Featured course + learning tools (AI Tutor, Emergency Guide, quiz).
 *   3. Daily Activity — TIFA companion + the real login calendar/streak.
 *   4. Course grid — every course with its own progress.
 *   5. Daily challenge + recent real activity + certificates.
 *   6. Achievement panel (only real, earned achievements).
 */
export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const isAr = i18n.language === 'ar';

  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [achievementResponse, setAchievementResponse] = useState(null);

  const { courses } = useCatalog();
  const { certificates, byCourse: certificatesByCourse } = useCertificates();
  const courseList = useMemo(() => (Array.isArray(courses) ? courses : []), [courses]);
  const {
    courseStats,
    totals,
    totalCompleted,
    progressPercent,
    currentCourseKey,
    bestPercent,
    hasQuizAttempt,
    loginDates,
    events,
    refresh: refreshProgress,
    loading: progressLoading,
  } = useStudentProgress(courseList);
  const achievementUserId = String(user?._id || user?.id || user?.email || '');
  const currentAchievementResponse =
    achievementResponse?.userId === achievementUserId ? achievementResponse : null;
  const achievementData = currentAchievementResponse?.data || null;
  const achievementLoading = Boolean(achievementUserId && !currentAchievementResponse);
  const achievementError = Boolean(currentAchievementResponse?.error);

  useEffect(() => {
    if (user?.role !== 'student' || !getStoredToken()) return undefined;
    let cancelled = false;
    apiRequest('/achievements/me', { auth: true })
      .then((data) => {
        if (!cancelled) {
          setAchievementResponse({ userId: achievementUserId, data, error: false });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAchievementResponse({ userId: achievementUserId, data: null, error: true });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [achievementUserId, user?.role]);

  useEffect(() => {
    if (location.state?.celebrateAchievement) {
      // Let TIFA (inside Daily Activity) celebrate the milestone with the student.
      emitTifaEvent(TIFA_EVENTS.ACHIEVEMENT_EARNED);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  // Record today's visit once (the server dedupes per Africa/Casablanca
  // day at the database level), then reload progress so the calendar
  // includes today. Refreshing never duplicates.
  useEffect(() => {
    if (user?.role !== 'student' || !getStoredToken()) return undefined;
    let cancelled = false;
    recordDailyLogin(user?._id || user?.id || '').then((result) => {
      if (!cancelled && result) refreshProgress();
    });
    return () => {
      cancelled = true;
    };
  }, [refreshProgress, user?._id, user?.id, user?.role]);

  useEffect(() => {
    if (!guideModalOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setGuideModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [guideModalOpen]);

  const firstName = user?.name ? user.name.split(' ')[0] : t('dashboard.studentName');

  // Continue where the student actually left off, falling back to the first
  // unfinished course.
  const nextCourse =
    courseStats.find((course) => course.id === currentCourseKey && !course.completed) ||
    courseStats.find((course) => !course.completed) ||
    courseStats[0];

  const arrowClass = isAr
    ? 'transition-transform duration-200 group-hover:-translate-x-1'
    : 'transition-transform duration-200 group-hover:translate-x-1';

  const openGuide = () => setGuideModalOpen(true);

  return (
    <div className="page-container min-h-full antialiased">
      <div className="page-content dash-home" style={{ position: 'relative' }}>
        <DashboardHero
          firstName={firstName}
          isAr={isAr}
          t={t}
          progressPercent={progressPercent}
          totals={totals}
          completedCourses={totalCompleted}
          totalCourses={courseStats.length}
          bestPercent={bestPercent}
          hasQuizAttempt={hasQuizAttempt}
          nextCourse={nextCourse}
          arrowClass={arrowClass}
        />

        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-6 lg:grid-cols-12">
          <FeaturedCourse course={nextCourse} isAr={isAr} t={t} arrowClass={arrowClass} />
          <LearningToolsPanel
            isAr={isAr}
            t={t}
            bestPercent={bestPercent}
            hasQuizAttempt={hasQuizAttempt}
            onOpenGuide={openGuide}
          />
        </div>

        <DailyActivityCalendar isAr={isAr} t={t} loginDates={loginDates} events={events} loading={progressLoading} />

        <CourseGrid
          courseStats={courseStats}
          certificatesByCourse={certificatesByCourse}
          isAr={isAr}
          t={t}
          loading={progressLoading}
        />

        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-6 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            <DailyChallenge isAr={isAr} t={t} courses={courseList} />
            {user?.role === 'student' && getStoredToken() && (
              <AchievementPanel
                achievement={achievementData?.achievement}
                progress={achievementData?.progress}
                studentName={achievementData?.studentName || user?.name || ''}
                newlyCreated={achievementData?.newlyCreated}
                celebrateOnLoad={Boolean(location.state?.celebrateAchievement)}
                loading={achievementLoading}
                error={achievementError}
              />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
            <RecentActivity events={events} courses={courseList} isAr={isAr} t={t} />
            <CertificatesPanel
              certificates={certificates}
              isAr={isAr}
              t={t}
              arrowClass={arrowClass}
            />
          </div>
        </div>

        <p className="dash-disclaimer">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          {t('footer.disclaimer')}
        </p>
      </div>

      {guideModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/50 p-4 backdrop-blur-sm"
          onClick={() => setGuideModalOpen(false)}
          role="presentation"
        >
          <div
            className="animate-fade-up w-full max-w-lg space-y-5 rounded-2xl border border-line bg-surface p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-guide-title"
          >
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                <h3 id="quick-guide-title" className="text-lg font-bold text-ink">
                  {t('quickGuide.title')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGuideModalOpen(false)}
                className="rounded-lg bg-surface-2 p-2 text-ink-soft transition-colors hover:bg-highlight hover:text-ink active:scale-95"
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {[
                { icon: Wind, title: t('quickGuide.chokingTitle'), desc: t('quickGuide.chokingDesc') },
                { icon: HeartPulse, title: t('quickGuide.cprTitle'), desc: t('quickGuide.cprDesc') },
                { icon: Flame, title: t('quickGuide.burnsTitle'), desc: t('quickGuide.burnsDesc') },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="space-y-1.5 rounded-xl border border-line bg-surface-2 p-4">
                    <h4 className="flex items-center gap-2 text-xs font-bold text-ink">
                      <Icon className="h-4 w-4 text-primary" />
                      <span>{item.title}</span>
                    </h4>
                    <p className="text-xs leading-relaxed text-ink-soft">{item.desc}</p>
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] leading-relaxed text-ink-soft">
              {t('footer.disclaimer')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
