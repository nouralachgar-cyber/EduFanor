import React, { useContext, useEffect, useMemo, useState } from 'react';
import useCertificates from '../hooks/useCertificates';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { Flame, HeartPulse, Sparkles, Wind, X, Zap } from '../components/icons';
import {
  getActivityDates,
  getLearningStreak,
  getQuizBest,
  getStudentId,
  isCourseCompleted,
} from '../lib/progress';
import { apiRequest, getStoredToken } from '../lib/api';
import AchievementPanel from '../components/achievement/AchievementPanel';
import DashboardHero from '../components/dashboard/DashboardHero';
import SignalsStrip from '../components/dashboard/SignalsStrip';
import {
  CertificatesPanel,
  CourseRail,
  DailyChallenge,
  FeaturedCourse,
  MomentumPanel,
  ProfileCard,
} from '../components/dashboard/DashboardPanels';
import '../styles/dashboard.css';

const dayKey = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}-${`${date.getDate()}`.padStart(2, '0')}`;
};

function streakFromDates(dates) {
  const keys = new Set(dates.filter(Boolean));
  if (keys.size === 0) return 0;
  const cursor = new Date();
  if (!keys.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (keys.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function buildWeekActivity(remote) {
  const activeKeys = new Set(
    [
      ...(remote?.events || []).map((event) => dayKey(event.occurredAt)),
      ...getActivityDates(),
    ].filter(Boolean)
  );
  const today = new Date();
  return Array.from({ length: 7 }).map((_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const key = dayKey(date);
    return { key, date, active: activeKeys.has(key), isToday: index === 6 };
  });
}

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const isAr = i18n.language === 'ar';

  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState(null);
  const [remote, setRemote] = useState(null);
  const [achievementResponse, setAchievementResponse] = useState(null);

  const { courses } = useCatalog();
  const { certificates, byCourse: certificatesByCourse } = useCertificates();
  const courseList = useMemo(() => (Array.isArray(courses) ? courses : []), [courses]);
  const achievementUserId = String(user?._id || user?.id || user?.email || '');
  const currentAchievementResponse =
    achievementResponse?.userId === achievementUserId ? achievementResponse : null;
  const achievementData = currentAchievementResponse?.data || null;
  const achievementLoading = Boolean(achievementUserId && !currentAchievementResponse);
  const achievementError = Boolean(currentAchievementResponse?.error);

  useEffect(() => {
    if (!getStoredToken()) return undefined;
    let cancelled = false;
    apiRequest('/progress/me', { auth: true })
      .then((data) => {
        if (!cancelled) setRemote(data);
      })
      .catch(() => {
        /* Local progress remains available when the server is offline. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const remoteCompletedIds = useMemo(
    () =>
      new Set(
        (remote?.progress?.completedLessons || []).map((lesson) =>
          String(lesson?._id || lesson)
        )
      ),
    [remote]
  );

  const remoteCourseCounts = useMemo(() => {
    const counts = new Map();
    (remote?.progress?.completedLessons || []).forEach((lesson) => {
      const slug = lesson?.course?.slug;
      if (!slug) return;
      counts.set(slug, (counts.get(slug) || 0) + 1);
    });
    return counts;
  }, [remote]);

  const courseStats = useMemo(
    () =>
      courseList.map((course) => {
        const lessonIds = (course.steps || []).map((step) => String(step.id));
        const total = course.lessons || lessonIds.length || 1;
        const completedFromIds = lessonIds.filter((id) => remoteCompletedIds.has(id)).length;
        const completedFromSlug = remoteCourseCounts.get(course.id) || 0;
        const serverDone = Math.max(completedFromIds, completedFromSlug);
        const localDone = isCourseCompleted(course.id);
        const done = localDone ? total : Math.min(total, serverDone);
        const percent = Math.round((done / total) * 100);
        return {
          ...course,
          completed: percent >= 100,
          certificate: certificatesByCourse[course.id] || null,
          done,
          total,
          percent,
        };
      }),
    [courseList, remoteCompletedIds, remoteCourseCounts, certificatesByCourse]
  );

  const totals = useMemo(
    () =>
      courseStats.reduce(
        (accumulator, course) => ({
          lessons: accumulator.lessons + course.total,
          done: accumulator.done + course.done,
        }),
        { lessons: 0, done: 0 }
      ),
    [courseStats]
  );

  const totalCompleted = courseStats.filter((course) => course.completed).length;
  const progressPercent = totals.lessons
    ? Math.round((totals.done / totals.lessons) * 100)
    : 0;

  const serverQuizBest = Math.max(
    0,
    ...(remote?.progress?.quizAttempts || []).map((attempt) => Number(attempt.score) || 0)
  );
  const localQuizBest = getQuizBest();
  const bestPercent = Math.max(localQuizBest?.percent || 0, serverQuizBest);
  const hasQuizAttempt =
    Boolean(localQuizBest) || (remote?.progress?.quizAttempts || []).length > 0;

  const remoteStreak = streakFromDates([
    ...(remote?.events || []).map((event) => dayKey(event.occurredAt)),
    ...getActivityDates(),
  ]);
  const streak = Math.max(getLearningStreak(), remoteStreak);

  const weekActivity = useMemo(() => buildWeekActivity(remote), [remote]);

  const studentId = getStudentId(user?.email);
  const firstName = user?.name ? user.name.split(' ')[0] : t('dashboard.studentName');

  const nextCourse =
    courseStats.find((course) => !course.completed) || courseStats[0];

  const arrowClass = isAr
    ? 'transition-transform duration-200 group-hover:-translate-x-1'
    : 'transition-transform duration-200 group-hover:translate-x-1';

  return (
    <div className="page-container min-h-full antialiased">
      <div className="page-content space-y-5 sm:space-y-6">
        <DashboardHero
          firstName={firstName}
          isAr={isAr}
          t={t}
          progressPercent={progressPercent}
          totals={totals}
          courseCount={courseStats.length}
          streak={streak}
          nextCourse={nextCourse}
          arrowClass={arrowClass}
          onOpenGuide={() => setGuideModalOpen(true)}
        />

        <SignalsStrip
          isAr={isAr}
          progressPercent={progressPercent}
          totals={totals}
          courseStats={courseStats}
          totalCompleted={totalCompleted}
          bestPercent={bestPercent}
          hasQuiz={hasQuizAttempt}
          streak={streak}
          weekActivity={weekActivity}
        />

        <div className="grid gap-5 lg:grid-cols-12">
          <FeaturedCourse course={nextCourse} isAr={isAr} t={t} arrowClass={arrowClass} />
          <MomentumPanel
            isAr={isAr}
            t={t}
            streak={streak}
            weekActivity={weekActivity}
            bestPercent={bestPercent}
            hasQuiz={hasQuizAttempt}
            arrowClass={arrowClass}
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          <CourseRail
            courseStats={courseStats}
            certificatesByCourse={certificatesByCourse}
            isAr={isAr}
            t={t}
          />
          <ProfileCard
            user={user}
            isAr={isAr}
            t={t}
            studentId={studentId}
            certificatesCount={certificates.length}
            arrowClass={arrowClass}
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          <DailyChallenge
            t={t}
            selectedOption={selectedOption}
            setSelectedOption={setSelectedOption}
          />
          <CertificatesPanel
            certificates={certificates}
            isAr={isAr}
            t={t}
            arrowClass={arrowClass}
          />
        </div>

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

        <p className="flex items-start gap-2 rounded-2xl border border-line bg-surface-2/70 px-4 py-3 text-[11px] leading-relaxed text-ink-soft">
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
                className="rounded-lg bg-surface-2 p-2 text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink active:scale-95"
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
