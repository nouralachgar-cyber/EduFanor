import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest, getStoredToken } from '../lib/api';
import {
  getActivityDates,
  getLearningStreak,
  getQuizBest,
  isCourseCompleted,
} from '../lib/progress';

export const dayKey = (value) => {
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

export function buildWeekActivity(remote, isAr = false) {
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
    let label = '';
    try {
      label = new Intl.DateTimeFormat(isAr ? 'ar' : 'en', { weekday: 'narrow' }).format(date);
    } catch {
      label = '';
    }
    return { key, date, label, active: activeKeys.has(key), isToday: index === 6 };
  });
}

export default function useStudentProgress(courses) {
  const [remote, setRemote] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const refresh = useCallback(() => {
    if (!getStoredToken()) {
      setRemote(null);
      setLoading(false);
      return Promise.resolve(null);
    }
    setLoading(true);
    return apiRequest('/progress/me', { auth: true })
      .then((data) => {
        setRemote(data);
        return data;
      })
      .catch(() => {
        // Keep the last known progress on a failed refresh instead of
        // dropping the student's state to zero.
        return null;
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const data = useMemo(() => {
    const courseList = Array.isArray(courses) ? courses : [];
    const remoteProgress = remote?.progress || null;
    const completedLessons = remoteProgress?.completedLessons || [];
    const completedStepIds = new Set();

    completedLessons.forEach((lesson) => {
      if (!lesson) return;
      const id = String(lesson._id || lesson);
      if (id) completedStepIds.add(id);
    });
    (remoteProgress?.verifiedCompletedLessons || []).forEach((lesson) => {
      if (!lesson) return;
      const id = String(lesson._id || lesson);
      if (id) completedStepIds.add(id);
    });

    const remoteCourseCounts = new Map();
    completedLessons.forEach((lesson) => {
      const slug = lesson?.course?.slug;
      if (!slug) return;
      remoteCourseCounts.set(slug, (remoteCourseCounts.get(slug) || 0) + 1);
    });

    const courseStats = courseList.map((course) => {
      const stepIds = (course.steps || []).map((step) => String(step.id || step._id));
      const total = course.lessons || stepIds.length || 0;
      const remoteDone = stepIds.filter((id) => completedStepIds.has(id)).length;
      const remoteBySlug = remoteCourseCounts.get(course.id) || 0;
      const serverDone = Math.max(remoteDone, remoteBySlug);
      // Once the server has progress for this student it is authoritative;
      // the browser-local flag is only a fallback (offline / signed out) so
      // one student's completion never leaks into another's dashboard.
      const localCompleted = isCourseCompleted(course.id) && !remoteProgress;
      const done = localCompleted ? total : Math.min(total, serverDone);
      const percent = total ? Math.round((done / total) * 100) : localCompleted ? 100 : 0;
      return {
        ...course,
        done,
        total,
        percent,
        completed: localCompleted || (total > 0 && done >= total),
      };
    });

    const totals = courseStats.reduce(
      (accumulator, course) => ({
        lessons: accumulator.lessons + course.total,
        done: accumulator.done + course.done,
      }),
      { lessons: 0, done: 0 }
    );

    const totalCompleted = courseStats.filter((course) => course.completed).length;
    const progressPercent = totals.lessons
      ? Math.round((totals.done / totals.lessons) * 100)
      : 0;

    const serverQuizBest = Math.max(
      0,
      ...(remoteProgress?.quizAttempts || []).map((attempt) => Number(attempt.score) || 0)
    );
    const localQuizBest = getQuizBest();
    const bestPercent = Math.max(localQuizBest?.percent || 0, serverQuizBest);
    const hasQuizAttempt =
      Boolean(localQuizBest) || (remoteProgress?.quizAttempts || []).length > 0;

    const streak = Math.max(
      getLearningStreak(),
      streakFromDates([
        ...(remote?.events || []).map((event) => dayKey(event.occurredAt)),
        ...getActivityDates(),
      ])
    );

    const currentLesson = remoteProgress?.currentLesson || null;

    return {
      remote,
      loginDates: Array.isArray(remote?.loginDates) ? remote.loginDates : [],
      events: Array.isArray(remote?.events) ? remote.events : [],
      courseStats,
      completedStepIds,
      currentLessonId: currentLesson ? String(currentLesson._id || currentLesson) : '',
      currentCourseKey: remoteProgress?.currentCourseKey || '',
      totals,
      totalCompleted,
      progressPercent,
      bestPercent,
      hasQuizAttempt,
      streak,
    };
  }, [courses, remote]);

  const weekActivity = useMemo(() => buildWeekActivity(remote), [remote]);

  return { ...data, weekActivity, loading, refresh };
}
