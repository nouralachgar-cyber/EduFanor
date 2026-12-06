import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  ShieldAlert,
  CheckCircle2,
  Circle,
  BookOpen,
  Clock,
  Layers,
  Sparkles,
  Lock
} from '../components/icons';
import Toast from '../components/Toast';
import LessonBlocks from '../components/LessonBlocks';
import AiLessonTools, { stepContentText } from '../components/ai/AiLessonTools';
import { useCatalog } from '../context/CatalogContext';
import useStudentProgress from '../hooks/useStudentProgress';
import { getStoredToken } from '../lib/api';
import { completeVerifiedLesson, isCourseCompleted, markCourseCompleted, recordActivity, recordCourseStart, startVerifiedLesson } from '../lib/progress';
import { apiRequest } from '../lib/api';
import { emitTifaEvent, TIFA_EVENTS } from '../lib/tifaState';

export default function Lesson() {
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const courseId = searchParams.get('id') || 'cpr';
  const [currentStep, setCurrentStep] = useState(0);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(0); // نظام قفل الدروس (Progress Lock)
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');
  const [completionPending, setCompletionPending] = useState(false);
  const [assessmentRequired, setAssessmentRequired] = useState('');
  const [completed, setCompleted] = useState(() => isCourseCompleted(courseId));
  const [showQuiz, setShowQuiz] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [quizLoadError, setQuizLoadError] = useState('');
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [nextLessonId, setNextLessonId] = useState('');
  const [showCourseCompletion, setShowCourseCompletion] = useState(false);
  const [showNextLesson, setShowNextLesson] = useState(false);

  const isAr = i18n.language === 'ar';

  const { courses } = useCatalog();
  const courseList = Array.isArray(courses) ? courses : [];
  const course = courseList.find((item) => item.id === courseId) || courseList[0];
  const { completedStepIds, loading: progressLoading, refresh: refreshProgress } = useStudentProgress(courseList);
  const resumedCourseRef = useRef('');

  const steps = useMemo(() => course?.steps || [], [course]);
  const activeStep = steps[currentStep] || steps[0];
  const isStepDone = (step) =>
    Boolean(step) && (completed || completedStepIds.has(String(step.id || step._id)));
  const completedStepsCount = steps.filter(isStepDone).length;
  const progress = steps.length ? Math.round((completedStepsCount / steps.length) * 100) : 0;

  // تحويل رابط يوتيوب العادي إلى رابط Embed مدمج للتفرج وسط الموقع
  const getEmbedYouTubeUrl = (url) => {
    if (!url) return '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
  };

  const blocks = useMemo(() => {
    if (!activeStep) return [];
    
    let result = [];
    
    if (Array.isArray(activeStep.blocks) && activeStep.blocks.length > 0) {
      result = [...activeStep.blocks];
    } else {
      if (activeStep.content) {
        result.push({ type: 'paragraph', content: activeStep.content });
      }
      if (activeStep.warning) {
        result.push({ type: 'warning', content: activeStep.warning });
      }
    }

    // Only add video block from videoUrl if there's no video block already in activeStep.blocks
    const videoBlockExists = Array.isArray(activeStep.blocks) && activeStep.blocks.some(
      block => block.type === 'video' || block.type === 'youtube'
    );
    
    if (activeStep.videoUrl && !videoBlockExists) {
      const embedUrl = getEmbedYouTubeUrl(activeStep.videoUrl);
      if (embedUrl) {
        result.push({ type: 'video', data: { url: embedUrl } });
      }
    }

    return result;
  }, [activeStep]);

  useEffect(() => {
    if (courseId) {
      recordActivity();
      recordCourseStart(courseId);
    }
  }, [courseId]);

  // Ensure a different course always starts from the first step.
  useEffect(() => {
    setCurrentStep(0);
    setMaxUnlockedStep(0);
    setShowQuiz(false);
    setQuizSubmitted(false);
    setQuiz(null);
    setQuizLoadError('');
    setSelectedAnswers({});
    setNextLessonId('');
    setShowCourseCompletion(false);
    setShowNextLesson(false);
    setCompleted(isCourseCompleted(courseId));
  }, [courseId]);

  // Unlock and resume from the first unfinished lesson once real progress loads.
  useEffect(() => {
    if (progressLoading || !steps.length) return;
    const doneCount = completed
      ? steps.length
      : steps.filter((step) => completedStepIds.has(String(step.id || step._id))).length;
    const unlocked = Math.min(doneCount, steps.length - 1);
    setMaxUnlockedStep((previous) => Math.max(previous, unlocked));

    if (resumedCourseRef.current === courseId) return;
    resumedCourseRef.current = courseId;
    const firstIncomplete = steps.findIndex(
      (step) => !completedStepIds.has(String(step.id || step._id))
    );
    if (firstIncomplete > 0 && firstIncomplete < steps.length) {
      setCurrentStep(firstIncomplete);
    }
  }, [completed, completedStepIds, courseId, progressLoading, steps]);

  // إعادة ضبط حالة الاختبار عند الانتقال لخطوة جديدة
  useEffect(() => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setQuiz(null);
    setNextLessonId('');
    setShowCourseCompletion(false);
    setShowNextLesson(false);
  }, [currentStep]);

  useEffect(() => {
    if (!activeStep?.id || !getStoredToken()) return undefined;
    let cancelled = false;
    startVerifiedLesson(activeStep.id).then(() => {
      // The lesson genuinely opened on the server.
      emitTifaEvent(TIFA_EVENTS.LESSON_OPENED);
    }).catch((error) => {
      if (cancelled) return;
      setToastType('error');
      setToastMsg(
        error.code === 'PREVIOUS_LESSONS_REQUIRED'
          ? t('achievement.previousLessonRequired')
          : t('achievement.lessonStartError')
      );
    });
    return () => {
      cancelled = true;
    };
  }, [activeStep?.id, t]);

  // Fetch quiz for the current lesson
  useEffect(() => {
    if (!activeStep?.id) return;
    let cancelled = false;
    apiRequest(`/quizzes?lesson=${encodeURIComponent(activeStep.id)}`)
      .then((data) => {
        if (cancelled) return;
        const quizzes = Array.isArray(data?.quizzes) ? data.quizzes : [];
        const quiz = quizzes.find((item) => item.published) || quizzes[0] || null;
        if (!cancelled) setQuiz(quiz || null);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('Failed to load quiz:', error);
        if (!cancelled) setQuiz(null);
      })
      .finally(() => {
        if (!cancelled) setShowQuiz(prev => prev);
      });
    return () => {
      cancelled = true;
    };
  }, [activeStep?.id, t]);

  const handleQuizAnswer = (questionIdx, optIdx, correctIdx) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionIdx]: optIdx
    }));

    if (Number(optIdx) === Number(correctIdx)) {
      setToastType('success');
      setToastMsg(isAr ? 'ممتاز! أجبت على السؤال الصحيح 🚀' : 'Great! Correct answer 🚀');
    } else {
      setToastType('error');
      setToastMsg(isAr ? 'إجابة خاطئة، الإجابة الصحيحة موضحة.' : 'Incorrect answer. The correct answer is highlighted.');
    }
  };

  // Complete the current lesson (verified lesson flow)
  const completeActiveLesson = async () => {
    if (!activeStep?.id || !getStoredToken()) return { localOnly: true };

    setCompletionPending(true);
    setAssessmentRequired('');
    try {
      await startVerifiedLesson(activeStep.id);
      const result = await completeVerifiedLesson(activeStep.id);
      // Only celebrate after the server confirmed the completion.
      emitTifaEvent(TIFA_EVENTS.LESSON_COMPLETED);
      return result;
    } catch (error) {
      setToastType('error');
      if (error.code === 'ASSESSMENT_REQUIRED') {
        setAssessmentRequired(error.payload?.quizId || '');
        setToastMsg(t('achievement.assessmentRequired'));
      } else if (error.code === 'PREVIOUS_LESSONS_REQUIRED') {
        setToastMsg(t('achievement.previousLessonRequired'));
      } else if (error.code === 'NETWORK_ERROR' || error.code === 'API_NOT_CONFIGURED') {
        setToastMsg(t('achievement.serverConnectionError'));
      } else {
        setToastMsg(t('achievement.lessonCompleteError'));
      }
      return null;
    } finally {
      setCompletionPending(false);
    }
  };

  // Get the lesson order within the course for navigation
  const getLessonOrder = (lessonId) => {
    if (!course || !steps) return null;
    const lessonIndex = steps.findIndex(
      (step) => String(step.id || step._id) === String(lessonId)
    );
    return lessonIndex;
  };

  // Navigate to next lesson
  const navigateToNextLesson = async () => {
    const currentLessonOrder = getLessonOrder(activeStep.id);
    if (currentLessonOrder === null) return;

    const nextLessonOrder = currentLessonOrder + 1;
    const totalLessons = steps.length;

    if (nextLessonOrder >= totalLessons) {
      // Last lesson in course - show course completion
      setShowCourseCompletion(true);
      return;
    }

    const nextLesson = steps[nextLessonOrder];
    if (!nextLesson) return;

    setShowNextLesson(false);
    setCurrentStep(nextLessonOrder);
    setMaxUnlockedStep((previous) => Math.max(previous, nextLessonOrder + 1));
    setQuizSubmitted(false);
    setQuiz(null);
    setSelectedAnswers({});
    setNextLessonId('');
  };

  // Handle quiz submission
  const handleQuizSubmit = async () => {
    // Validate all questions answered
    if (!quiz || !quiz.questions || !quiz.questions.length) {
      setToastType('error');
      setToastMsg(isAr ? 'لا توجد أسئلة في هذا الاختبار.' : 'No questions in this quiz.');
      return;
    }

    const answers = quiz?.questions?.map((_, index) => selectedAnswers[index]);
    const validAnswers =
      Array.isArray(answers) &&
      answers.length === quiz.questions.length &&
      answers.every((answer, index) => {
        const optionCount =
          quiz.questions[index].options?.en?.length ||
          quiz.questions[index].options?.ar?.length ||
          0;
        return Number.isInteger(answer) && answer >= 0 && answer < optionCount;
      });

    if (!validAnswers) {
      setToastType('error');
      setToastMsg(isAr ? 'يجب الإجابة على جميع الأسئلة.' : 'Please answer all questions.');
      return;
    }

    setQuizSubmitted(true);
    if (!getStoredToken()) {
      setQuizSubmitted(false);
      setToastType('error');
      setToastMsg(isAr ? 'يجب تسجيل الدخول أولاً.' : 'Please log in first.');
      return;
    }

    try {
      const result = await apiRequest(`/quizzes/${quiz._id}/attempt`, {
        method: 'POST',
        body: { answers },
        auth: true,
      });

      // Refresh progress
      refreshProgress();

      const percent = Math.round((result.score?.correct / (result.score?.total || quiz.questions.length)) * 100);
      const passingScore = Number.isFinite(quiz.passingScore) ? quiz.passingScore : 70;
      const passed = percent >= passingScore;

      // Quiz result received from the server.
      emitTifaEvent(passed ? TIFA_EVENTS.QUIZ_PASSED : TIFA_EVENTS.QUIZ_SUBMITTED);

      setToastType(passed ? 'success' : 'info');
      setToastMsg(
        passed
          ? isAr ? 'مبروك! نجح في الاختبار 🎉' : 'Congratulations! You passed the quiz 🎉'
          : isAr ? ' Near passing. Keep practicing.' : 'Keep trying!'
      );

      // Navigate to next lesson after a short delay
      setTimeout(() => {
        navigateToNextLesson();
      }, 2000);

    } catch (error) {
      setQuizSubmitted(false);
      setToastType('error');
      setToastMsg(
        isAr ? 'حدث خطأ في إرسال الاختبار.' : 'Error submitting the quiz.'
      );
      console.error('Quiz submission error:', error);
    }
  };

  // Course completion handler
  const handleCourseCompletion = async () => {
    setShowCourseCompletion(false);
    const result = await completeActiveLesson();
    if (!result) return;
    refreshProgress();
    if (result.achievementCreated) {
      emitTifaEvent(TIFA_EVENTS.ACHIEVEMENT_EARNED);
      navigate('/dashboard', { state: { celebrateAchievement: true } });
      return;
    }
    markCourseCompleted(courseId);
    setCompleted(true);
    navigate('/dashboard');
  };

  return (
    <div className="page-container">
      <div className="page-content space-y-6">
        {toastMsg && (
          <Toast
            message={toastMsg}
            type={toastType}
            onClose={() => setToastMsg('')}
          />
        )}

        <div className="flex flex-col justify-between gap-3 border-b border-line pb-4 sm:flex-row sm:items-center">
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 text-sm font-bold text-ink-soft transition-colors hover:text-primary"
          >
            {isAr ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
            <span>{t('lessonPage.backToCourses')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip bg-highlight text-ink-soft">
              <BookOpen className="h-3 w-3" />
              {course.level}
            </span>
            {completed && (
              <span className="chip bg-positive-soft text-positive-ink">
                <CheckCircle2 className="h-3 w-3" />
                {t('coursesPage.completed')}
              </span>
            )}
          </div>
        </div>

        <header className="student-hero p-6 sm:p-8">
          <div className="relative z-10 grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <span className="chip bg-surface-2 text-ink-soft">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                {isAr ? 'درس تفاعلي متقدم' : 'Interactive advanced lesson'}
              </span>
              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
                {course.title}
              </h1>
              <p className="mt-2 max-w-2ul text-sm leading-relaxed text-ink-soft">{course.description}</p>
            </div>
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface/80 px-3.5 py-2 text-[11px] font-bold text-ink-soft backdrop-blur-sm">
                <Clock className="h-3.5 w-3.5 text-primary" />
                {course.duration}
              </span>
              <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface/80 px-3.5 py-2 text-[11px] font-bold text-ink-soft backdrop-blur-sm">
                <Layers className="h-3.5 w-3.5 text-primary" />
                {steps.length} {isAr ? 'خطوات' : 'steps'}
              </span>
            </div>
          </div>
        </header>

        {steps.length > 0 && (
          <div className="card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ink-soft">
                {t('lessonPage.stepTitle')} {currentStep + 1} / {steps.length}
              </span>
              <span className="text-xs font-extrabold text-ink-soft">{progress}%</span>
            </div>
            <div
              className="student-progress h-2.5"
              role="progressbar"
              aria-label={t('lessonPage.progressLabel')}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <i style={{ width: `${progress}%` }} />
            </div>
            <div className="flex gap-1.5 pt-1">
              {steps.map((step, index) => (
                <button
                  key={step.id || step._id || index}
                  type="button"
                  disabled={index > maxUnlockedStep}
                  onClick={() => setCurrentStep(index)}
                  aria-current={index === currentStep ? 'step' : undefined}
                  className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                    index <= currentStep ? 'bg-primary' : index <= maxUnlockedStep ? 'bg-primary/60' : 'bg-line cursor-not-allowed'
                  }`}
                  aria-label={`${t('lessonPage.stepTitle')} ${index + 1}`}
                />
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-12">
          <article className="card p-6 sm:p-8 lg:col-span-8 space-y-6">
            {activeStep && (
              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <div className="icon-box h-12 w-12 shrink-0 bg-primary text-on-primary">
                    <span className="text-lg font-extrabold">{currentStep + 1}</span>
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">
                      {t('lessonPage.stepTitle')} {currentStep + 1}
                    </p>
                    <h2 className="mt-1 text-xl font-extrabold leading-snug text-ink sm:text-2xl">
                      {activeStep.title}
                    </h2>
                  </div>
                </div>

                <div className="space-y-3">
                  <AiLessonTools
                    lessonId={activeStep?.id || null}
                    courseTitle={course?.title || ''}
                    title={activeStep?.title || ''}
                    content={stepContentText(activeStep, isAr)}
                    safetyNotes={activeStep?.warning || ''}
                  />

                  <div className="prose prose-sm max-w-none">
                    <LessonBlocks blocks={blocks} isAr={isAr} />
                  </div>
                </div>

                {!blocks.length && activeStep.content && (
                  <p className="text-sm leading-relaxed text-ink-soft sm:text-base">{activeStep.content}</p>
                )}

                {activeStep.warning && blocks.every((b) => b.type !== 'warning') && (
                  <div className="flex items-start gap-3 rounded-xl border border-line-strong/25 bg-negative-soft p-4">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-negative-ink" />
                    <div className="space-y-1">
                      <h4 className="text-xs font-extrabold text-negative-ink">{t('lessonPage.safetyWarning')}</h4>
                      <p className="text-xs leading-relaxed text-negative-ink/90">{activeStep.warning}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* قسم زر متابعة الاختبار - يظهر في نهاية محتوى الدرس */}
            {(!showQuiz && !quizSubmitted && activeStep) && (
              <div className="mt-6 rounded-2xl border border-line bg-surface-2/60 p-5 text-right space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowQuiz(true);
                    emitTifaEvent(TIFA_EVENTS.QUIZ_STARTED);
                  }}
                  className={`inline-flex items-center justify-center rounded-xl px-5 py-3 text-xs font-bold transition-all ${
                    isAr ? 'text-right' : 'text-left'
                  } bg-primary text-on-primary`}
                >
                  <span>{isAr ? 'متابعة إلى الاختبار' : 'Continue to Quiz'}</span>
                  <Sparkles className="h-3.5 w-3.5 ms-2" />
                </button>
              </div>
            )}

            {/* قسم العرض السريع للخطوة التالية (لو الدرس فيها Quiz مدمج) */}
            {activeStep?.quiz && (
              <div className="mt-6 rounded-2xl border border-line bg-surface-2/60 p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                    {isAr ? 'اختبار استيعاب الخطوة' : 'Step Comprehension Quiz'}
                  </h3>
                </div>
                <p className="text-sm font-bold text-ink">{activeStep.quiz.question}</p>
                <div className="space-y-2">
                  {activeStep.quiz.options.map((opt, optIdx) => (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleQuizAnswer(0, optIdx, activeStep.quiz.correctIndex ?? 0)}
                      disabled={quizSubmitted}
                      aria-pressed={selectedAnswers[0] === optIdx}
                      className={`w-full text-start px-4 py-3 rounded-xl border text-xs font-bold transition-all disabled:cursor-default ${selectedAnswers[0] !== undefined ? optIdx === (activeStep.quiz.correctIndex ?? 0) ? 'bg-positive-soft text-positive-ink border-primary' : 'bg-negative-soft text-negative-ink border-line-strong' : 'bg-card border-line hover:border-primary'}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </article>

          <aside className="card flex flex-col gap-4 p-6 lg:col-span-4">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">
              {isAr ? 'خطوات هذا المساق (مقفل تتابعياً)' : 'Course steps (Sequential Lock)'}
            </p>
            <ol className="space-y-3">
              {steps.map((step, index) => {
                const isLocked = index > maxUnlockedStep;
                const isDone = isStepDone(step);
                const statusLabel = isLocked
                  ? isAr
                    ? 'مقفل'
                    : 'Locked'
                  : isDone
                  ? isAr
                    ? 'مكتمل'
                    : 'Completed'
                  : isAr
                  ? 'متاح'
                  : 'Available';
                return (
                  <li key={step.id || step._id || index}>
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => !isLocked && setCurrentStep(index)}
                      aria-current={index === currentStep ? 'step' : undefined}
                      aria-label={`${step.title} — ${statusLabel}`}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs font-bold transition-colors ${index === currentStep ? 'bg-highlight text-ink-soft' : isLocked ? 'opacity-50 cursor-not-allowed text-ink-soft' : 'text-ink-soft hover:bg-surface-2 hover:text-ink'}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] ${index === currentStep ? 'bg-primary text-on-primary' : isDone ? 'bg-positive-soft text-positive-ink' : 'bg-surface-2'}`}>
                          {index + 1}
                        </span>
                        <span className="truncate max-w-[160px]">{step.title}</span>
                      </div>
                      {isLocked ? (
                        <Lock className="h-3.5 w-3.5 text-ink-soft" />
                      ) : isDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-positive-ink" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-ink-soft" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="mt-auto rounded-xl border border-line bg-surface-2 p-3.5">
              <p className="text-[10px] leading-relaxed text-ink-soft">{t('footer.disclaimer')}</p>
            </div>
          </aside>
        </div>

        {/* قسم quiz العائم - يظهر فوق التذييل */}
        {showQuiz && quiz && !quizSubmitted && (
          <div
            className="fixed bottom-0 left-0 right-0 bg-white dark:bg-surface-900 z-50 max-w-2xl mx-6 md:mx-auto overflow-y-auto shadow-2xl"
            style={{ top: steps.length > 0 ? 'calc(100% - 300px)' : 'calc(100% - 400px)' }}
          >
            <div className="p-6 sm:p-8">
              <header className="mb-6 border-b border-line pb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                    {isAr ? 'اختبار الدرس' : 'Lesson Quiz'}
                  </h2>
                </div>
                <p className="text-sm font-bold text-ink mt-2">
                  {activeStep?.title || ''}
                </p>
              </header>

              {quizLoadError ? (
                <p className="text-sm text-negative-ink mb-4">{quizLoadError}</p>
              ) : !quiz || quiz?.questions?.length === 0 ? (
                <p className="text-sm text-ink-soft mb-4">
                  {isAr ? 'لا توجد أسئلة في هذا الاختبار بعد.' : 'No questions in this quiz yet.'}
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="prose max-w-none">
                    <h3 className="text-lg font-extrabold text-ink mb-4">
                      {isAr ? 'أسئلة الاختبار' : 'Quiz Questions'}
                    </h3>
                    {quiz.questions.map((question, qIdx) => {
                      const isRtl = isAr;
                      const questionText = isAr ? (question.question?.ar || question.question?.en || '') : (question.question?.en || question.question?.ar || '');
                      const options = isAr ? (question.options?.ar || question.options?.en || []) : (question.options?.en || question.options?.ar || []);
                      const correctIdx = question.correctAnswer;

                      const selectedIdx = Object.entries(selectedAnswers).find(
                        ([key]) => Number(key) === qIdx
                      );

                      return (
                        <div
                          key={qIdx}
                          className="space-y-3 rounded-xl border p-4 bg-surface-2 transition-colors"
                        >
                          <p className="font-bold text-[12px] uppercase tracking-[0.1em] text-ink-soft mb-2">
                            {isAr ? 'السؤال' : 'Question'} {qIdx + 1}
                          </p>
                          <h4 className="text-[13px] font-medium leading-relaxed text-ink mb-3">
                            {questionText}
                          </h4>
                          <div className="space-y-2">
                            {options.map((option, optIdx) => {
                              const isCorrect = Number(correctIdx) === optIdx;
                              const [, isSelected] = selectedIdx || [];
                              const isAnswered = selectedIdx !== undefined;

                              let style = 'border-line bg-surface-2 text-ink hover:border-primary/40';
                              if (isAnswered) {
                                if (isSelected !== undefined && Number(isSelected) === optIdx) {
                                  style = isCorrect
                                    ? 'border-positive-ink/40 bg-positive-soft text-positive-ink'
                                    : 'border-negative-soft text-negative-ink border-line-strong';
                                } else if (isSelected !== undefined && Number(isSelected) !== optIdx && isCorrect) {
                                  // showing correct after answering different option
                                  style = 'border-primary/40 bg-highlight text-ink-soft';
                                }
                              }

                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() => handleQuizAnswer(qIdx, optIdx, correctIdx)}
                                  disabled={isAnswered}
                                  aria-pressed={isSelected !== undefined && Number(isSelected) === optIdx}
                                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-start text-xs font-bold transition-all disabled:cursor-default ${style}`}>
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current/30 text-[9px] font-extrabold">
                                  {optIdx + 1}
                                </span>
                                <span className="flex-1 leading-relaxed">{option}</span>
                                {isAnswered && isSelected !== undefined && Number(isSelected) === optIdx && isCorrect && (
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                                )}
                                {isAnswered && isSelected !== undefined && Number(isSelected) !== optIdx && isCorrect && (
                                  <CheckCircle2 className="absolute -top-0.5 left-1/2 -translate-x-1/2 mt-0.5 h-4 w-4 shrink-0 text-positive-ink" />
                                )}
                              </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* عرض النتيجة بعد الإجابة على كل الأسئلة */}
                  {Object.keys(selectedAnswers).length === quiz.questions.length && !quizSubmitted && (
                    <div className="mt-6 p-4 rounded-xl border border-line bg-surface-2/50 text-center">
                      <p className="font-bold text-ink">
                        {isAr ? 'لقد أجبت على جميع الأسئلة' : 'All questions answered'}
                      </p>
                      <button
                        type="button"
                        onClick={handleQuizSubmit}
                        className={`inline-flex items-center justify-center rounded-xl px-5 py-3 text-xs font-bold transition-all ${isAr ? 'text-right' : 'text-left'} bg-primary text-on-primary`}
                      >
                        <span>{isAr ? 'تقديم الاختبار' : 'Submit Quiz'}</span>
                        <Sparkles className="h-3.5 w-3.5 ms-2" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* حالة الإكمال المؤقت (awaiting verification) */}
        {completionPending && (
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold leading-relaxed text-ink">
              {t('achievement.savingProgress')}
            </p>
            <svg
              className="h-4 w-4 animate-spin text-primary"
              viewBox="0 0 24 24"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                strokeWidth="8"
                stroke="currentColor"
                fill="none"
              />
            </svg>
          </div>
        )}

        {/* رسالة لا يُشترط الاختبار */}
        {assessmentRequired && (
          <div className="flex flex-col gap-3 rounded-xl border border-line/30 bg-caution-soft/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold leading-relaxed text-ink">
              {t('achievement.assessmentRequired')}
            </p>
            <Link
              to={`/quizzes?lesson=${encodeURIComponent(activeStep.id)}&quiz=${encodeURIComponent(assessmentRequired)}`}
              className="btn-secondary shrink-0 justify-center px-4 text-xs"
            >
              {t('achievement.goToAssessment')}
            </Link>
          </div>
        )}

        {/*Course completion overlay */}
        {showCourseCompletion && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center">
            <div className="bg-white rounded-3xl p-8 sm:p-12 max-w-sm w-full text-center shadow-2xl">
              <Sparkles className="h-12 w-12 mx-auto mb-6 text-primary" />
              <h2 className="font-display text-2xl font-semibold text-ink mb-4">
                {isAr ? 'كامل الدورة' : 'Course Completed'}
              </h2>
              <p className="text-sm text-ink-soft mb-6">
                {isAr ? 'لقد أنهيت جميع دروس الدورة بنجاح!' : 'You have successfully completed all lessons in this course!'}
              </p>
              <button
                type="button"
                onClick={handleCourseCompletion}
                className={`btn-primary px-6 text-xs`}
              >
                {isAr ? 'بدء دورة جديدة' : 'Start New Course'}
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            disabled={currentStep === 0}
            onClick={() => setCurrentStep((previous) => previous - 1)}
            className="btn-secondary px-5"
          >
            {isAr ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
            <span>{t('lessonPage.prevStep')}</span>
          </button>

          {currentStep < steps.length - 1 ? (
            <button
              type="button"
              disabled={
                quizSubmitted ||
                completionPending ||
                (currentStep >= maxUnlockedStep && activeStep?.quiz && !quizSubmitted)
              }
              onClick={navigateToNextLesson}
              className={`btn-primary px-5 ${quizSubmitted || completionPending ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span>
                {quizSubmitted
                  ? t('achievement.savingProgress')
                  : showNextLesson
                    ? isAr ? 'الدرس التالي' : 'Next Lesson'
                    : t('lessonPage.nextStep')}
              </span>
              {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCourseCompletion}
              disabled={completionPending}
              className={`btn-primary px-5 ${completionPending ? 'cursor-wait opacity-60' : ''}`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {completionPending
                  ? t('achievement.savingProgress')
                  : isAr ? 'إنهاء الدورة' : 'Finish Course'}
              </span>
            </button>
          )}
        </div>

        {assessmentRequired && (
          <div className="text-center text-[10px] leading-relaxed text-ink-soft">
            {t('lessonPage.finishHint')}
          </div>
        )}
      </div>
    </div>
  );
}