import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  Award,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Lightbulb,
} from '../components/icons';
import { getQuizBest, saveQuizResult } from '../lib/progress';
import { emitTifaEvent, TIFA_EVENTS } from '../lib/tifaState';
import { apiRequest } from '../lib/api';
import { getPracticeQuestions } from '../lib/practiceQuiz';
import { buildQuizReview, localizeQuizText, summarizeQuizReview } from '../lib/quizFeedback';
import AchievementCelebration from '../components/achievement/AchievementCelebration';

const QUIZ_REQUEST_TIMEOUT_MS = 30000;

// Titles and questions come back bilingual from the API.
const localize = (value, isAr) => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[isAr ? 'ar' : 'en'] || value.en || value.ar || '';
};

export default function Quizzes() {
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const isAr = i18n.language === 'ar';
  const lessonIdParam = searchParams.get('lesson') || '';
  const quizIdParam = searchParams.get('quiz') || '';

  // Every published quiz (standalone or attached to a lesson) in one list.
  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [catalogReloadKey, setCatalogReloadKey] = useState(0);

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [best, setBest] = useState(() => getQuizBest());
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [assessmentPassed, setAssessmentPassed] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [earnedAchievement, setEarnedAchievement] = useState(null);
  const quizStartedRef = useRef(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    setCatalogError('');
    apiRequest('/quizzes', { timeoutMs: QUIZ_REQUEST_TIMEOUT_MS })
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data?.quizzes) ? data.quizzes : [];
        setCatalog(
          list.map((quiz) => ({
            id: String(quiz._id),
            title: localize(quiz.title, isAr),
            lessonId: quiz.lesson?._id ? String(quiz.lesson._id) : '',
            lessonTitle: localize(quiz.lesson?.title, isAr),
            courseKey: quiz.lesson?.course?.slug || '',
            courseTitle: localize(quiz.lesson?.course?.title, isAr),
            passingScore: Number.isFinite(quiz.passingScore) ? quiz.passingScore : 70,
            questions: (quiz.questions || []).map((question) => ({
              question: localize(question.question, isAr),
              options:
                (isAr ? question.options?.ar : question.options?.en) ||
                question.options?.en ||
                question.options?.ar ||
                [],
              explanation: localize(question.explanation, isAr),
            })),
          }))
        );
      })
      .catch(() => {
        if (cancelled) return;
        setCatalog([]);
        setCatalogError(t('achievement.assessmentLoadError'));
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [catalogReloadKey, isAr, t]);

  const fallbackQuestions = useMemo(
    () =>
      getPracticeQuestions(isAr).map((question) => ({
        question: question.question,
        options: question.options,
        correct: question.correct,
        explanation: question.explanation,
      })),
    [isAr]
  );

  const wantsSpecificQuiz = Boolean(lessonIdParam || quizIdParam);
  const catalogReady = !catalogLoading && !catalogError;
  const selectedQuiz = useMemo(() => {
    if (!catalog.length) return null;
    if (quizIdParam) return catalog.find((item) => item.id === quizIdParam) || null;
    if (lessonIdParam) return catalog.find((item) => item.lessonId === lessonIdParam) || null;
    return null;
  }, [catalog, lessonIdParam, quizIdParam]);

  // With no quizzes in the platform at all, keep the built-in practice quiz.
  const practiceMode = catalogReady && catalog.length === 0 && !wantsSpecificQuiz;
  const selectionMissing = catalogReady && wantsSpecificQuiz && !selectedQuiz;
  const showQuizList = catalogReady && catalog.length > 0 && !selectedQuiz && !selectionMissing;

  const databaseQuiz = selectedQuiz;
  const questions = selectedQuiz?.questions?.length
    ? selectedQuiz.questions
    : practiceMode
      ? fallbackQuestions
      : [];

  // A new quiz (or language) always starts from the first question.
  useEffect(() => {
    setCurrentQuestion(0);
    setSelectedOption(null);
    setAnswers([]);
    setScore(0);
    setShowResult(false);
    setAssessmentPassed(null);
    setSubmissionResult(null);
    setSubmitError('');
    setEarnedAchievement(null);
    quizStartedRef.current = false;
    submittingRef.current = false;
    setSubmitting(false);
  }, [databaseQuiz?.id, isAr, practiceMode]);

  // Keep the index inside the loaded question list even if it shrinks without
  // the quiz identity changing (e.g. the catalog reloads).
  useEffect(() => {
    if (questions.length && currentQuestion > questions.length - 1) {
      setCurrentQuestion(questions.length - 1);
      setSelectedOption(null);
    }
  }, [currentQuestion, questions.length]);

  // The quiz can change before the reset effect runs (switching quizzes,
  // reloading the catalog, language switch), so never assume the stored
  // index still points at a question.
  const active = questions[currentQuestion] ?? questions[0] ?? null;
  const isAnswered = Boolean(active) && selectedOption !== null;
  const totalQuestions = questions.length;
  const progressPercent = totalQuestions
    ? Math.round((Math.min(currentQuestion + 1, totalQuestions) / totalQuestions) * 100)
    : 0;
  const hasAnswerKey = Number.isInteger(active?.correct);
  const answerFeedback = !active
    ? ''
    : hasAnswerKey
      ? selectedOption === active?.correct
        ? isAr ? 'إجابة صحيحة.' : 'Correct answer.'
        : isAr ? 'الإجابة الصحيحة موضّحة بالأعلى.' : 'The correct answer is highlighted above.'
      : t('achievement.answerRecorded');
  const nextButtonLabel =
    currentQuestion < totalQuestions - 1
      ? t('achievement.quizNextQuestion')
      : t('achievement.quizSubmit');

  const handleSelectOption = (index) => {
    if (isAnswered || showResult) return;
    if (!quizStartedRef.current) {
      quizStartedRef.current = true;
      emitTifaEvent(TIFA_EVENTS.QUIZ_STARTED);
    }
    setSelectedOption(index);
    setAnswers((previous) => {
      const next = [...previous];
      next[currentQuestion] = index;
      return next;
    });
  };

  const submitPracticeQuiz = () => {
    const answerPayload = questions.map((_, index) => answers[index]);
    const practiceReview = buildQuizReview(questions, answerPayload);
    const practiceSummary = summarizeQuizReview(practiceReview, questions.length, 70);
    setScore(practiceSummary.correct);
    setSubmissionResult({
      score: {
        correct: practiceSummary.correct,
        total: practiceSummary.total,
        percent: practiceSummary.percent,
        passed: practiceSummary.passed,
        passingScore: practiceSummary.passingScore,
      },
      review: practiceReview,
    });
    saveQuizResult(practiceSummary.correct, questions.length, {});
    setBest(getQuizBest());
    setShowResult(true);
    emitTifaEvent(
      practiceSummary.passed ? TIFA_EVENTS.QUIZ_PASSED : TIFA_EVENTS.QUIZ_SUBMITTED
    );
  };

  const submitDatabaseQuiz = async () => {
    // Every question must have a real answer before the server will grade.
    const answerPayload = questions.map((_, index) => answers[index]);
    if (answerPayload.some((answer) => !Number.isInteger(answer))) {
      setSubmitError(t('achievement.quizAnswerAll'));
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await apiRequest(`/quizzes/${encodeURIComponent(databaseQuiz.id)}/attempt`, {
        method: 'POST',
        body: { answers: answerPayload },
        auth: true,
        timeoutMs: QUIZ_REQUEST_TIMEOUT_MS,
      });
      const serverScore = result?.score;
      if (!serverScore || typeof serverScore.correct !== 'number') {
        throw new Error('Invalid assessment response.');
      }
      setSubmissionResult(result);
      setScore(serverScore.correct);
      setAssessmentPassed(Boolean(serverScore.passed));
      // Verified quiz result received from the server.
      emitTifaEvent(
        serverScore.passed ? TIFA_EVENTS.QUIZ_PASSED : TIFA_EVENTS.QUIZ_SUBMITTED
      );
      saveQuizResult(serverScore.correct, serverScore.total, {
        courseKey: databaseQuiz.courseKey,
        lessonId: databaseQuiz.lessonId,
        serverRecorded: true,
      });
      setBest(getQuizBest());
      setShowResult(true);
      if (result.achievement?.newlyCreated && result.achievement.record) {
        emitTifaEvent(TIFA_EVENTS.ACHIEVEMENT_EARNED);
        setEarnedAchievement({
          record: result.achievement.record,
          studentName: result.achievement.studentName,
        });
      }
    } catch (error) {
      setSubmitError(
        error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT' || error.status === 0
          ? t('achievement.assessmentNetworkError')
          : error.code === 'INVALID_ANSWERS'
            ? t('achievement.quizAnswerAll')
            : error.code === 'QUIZ_NOT_FOUND'
              ? t('achievement.assessmentNotFound')
              : t('achievement.assessmentSubmitError')
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (submittingRef.current || !active) return;
    if (currentQuestion < totalQuestions - 1) {
      setCurrentQuestion((previous) => previous + 1);
      setSelectedOption(null);
      return;
    }
    if (databaseQuiz?.id) {
      await submitDatabaseQuiz();
      return;
    }
    submitPracticeQuiz();
  };

  const resetAttempt = () => {
    setCurrentQuestion(0);
    setSelectedOption(null);
    setAnswers([]);
    setScore(0);
    setShowResult(false);
    setAssessmentPassed(null);
    setSubmissionResult(null);
    setSubmitError('');
    setEarnedAchievement(null);
    quizStartedRef.current = false;
    submittingRef.current = false;
    setSubmitting(false);
  };

  const finalPercent = totalQuestions ? Math.round((score / totalQuestions) * 100) : 0;

  // Per-question feedback for the result screen: the server review is
  // authoritative, with a local fallback for practice questions.
  const submissionReview = useMemo(
    () => (submissionResult ? buildQuizReview(questions, answers, submissionResult.review) : []),
    [answers, questions, submissionResult]
  );
  const submissionSummary = submissionResult
    ? {
        correct: Number.isFinite(submissionResult.score?.correct)
          ? submissionResult.score.correct
          : submissionReview.filter((item) => item.isCorrect === true).length,
        total: Number.isFinite(submissionResult.score?.total)
          ? submissionResult.score.total
          : totalQuestions,
        percent: Number.isFinite(submissionResult.score?.percent)
          ? submissionResult.score.percent
          : finalPercent,
        passed: Boolean(
          typeof submissionResult.score?.passed === 'boolean'
            ? submissionResult.score.passed
            : assessmentPassed
        ),
        passingScore: Number.isFinite(submissionResult.score?.passingScore)
          ? submissionResult.score.passingScore
          : databaseQuiz?.passingScore || 70,
      }
    : null;

  const heroTitle =
    databaseQuiz?.title ||
    (isAr ? 'اختبار الإسعافات الأولية' : 'First Aid Knowledge Quiz');

  const backToAllQuizzes = catalog.length > 1 && (
    <Link
      to="/quizzes"
      className="inline-flex items-center gap-2 text-[11px] font-extrabold text-ink-soft transition-colors hover:text-primary"
    >
      {isAr ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
      {isAr ? 'كل الاختبارات' : 'All quizzes'}
    </Link>
  );

  const quizCard = (
    <section className="card space-y-6 p-6 sm:p-8">
      {backToAllQuizzes && <div>{backToAllQuizzes}</div>}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-extrabold text-ink-soft">
          <span>
            {isAr
              ? `السؤال ${currentQuestion + 1} من ${totalQuestions}`
              : `Question ${currentQuestion + 1} of ${totalQuestions}`}
          </span>
          <span className="text-ink-soft">{progressPercent}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-positive-soft transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <h2 className="text-lg font-extrabold leading-snug text-ink sm:text-xl">{active?.question}</h2>

      <div className="space-y-3">
        {(active?.options || []).map((option, index) => {
          const isCorrect = hasAnswerKey && index === active?.correct;
          const isSelected = index === selectedOption;
          let style = 'border-line bg-surface-2 text-ink hover:border-primary/40';
          if (isAnswered && isCorrect) {
            style = 'border-positive-ink/40 bg-positive-soft text-positive-ink';
          } else if (isAnswered && isSelected && hasAnswerKey) {
            style = 'border-line-strong/40 bg-negative-soft text-negative-ink';
          } else if (isAnswered && isSelected) {
            style = 'border-primary/40 bg-highlight text-ink-soft';
          }

          return (
            <button
              key={index}
              type="button"
              onClick={() => handleSelectOption(index)}
              disabled={isAnswered}
              className={`flex w-full items-start gap-3 rounded-xl border p-4 text-start text-xs font-bold transition-all disabled:cursor-default sm:text-sm ${style}`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current/30 text-[10px] font-extrabold">
                {index + 1}
              </span>
              <span className="flex-1 leading-relaxed">{option}</span>
              {isAnswered && hasAnswerKey && isCorrect && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
              {isAnswered && hasAnswerKey && isSelected && !isCorrect && <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
              {isAnswered && !hasAnswerKey && isSelected && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      {submitError && (
        <p role="alert" className="rounded-xl border border-line-strong/20 bg-negative-soft p-3 text-xs font-semibold text-negative-ink">
          {submitError}
        </p>
      )}

      {isAnswered && (
        <div className="animate-fade-in space-y-4 border-t border-line pt-5">
          {active?.explanation && (
            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-2/70 p-4">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-caution-ink" aria-hidden="true" />
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                  {isAr ? 'الشرح' : 'Explanation'}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">{active?.explanation}</p>
              </div>
            </div>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className={`flex items-center gap-2 text-xs font-bold ${hasAnswerKey && selectedOption === active?.correct ? 'text-positive-ink' : 'text-ink-soft'}`}>
              {answerFeedback}
            </p>
            <button
              type="button"
              onClick={handleNext}
              disabled={submitting}
              className="btn-primary px-6 text-xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              {nextButtonLabel}
              {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}
    </section>
  );

  const resultCard = (
    <section className="card space-y-6 p-8 text-center sm:p-10">
      {backToAllQuizzes && <div className="text-start">{backToAllQuizzes}</div>}
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-highlight text-ink-soft dark:text-lavender">
        <Award className="h-8 w-8" />
      </div>
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
          {submissionSummary?.passed
            ? t('achievement.quizPassedTitle')
            : t('achievement.quizFailedTitle')}
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          {submissionSummary
            ? t('achievement.quizScoreLine', {
                correct: submissionSummary.correct,
                total: submissionSummary.total,
              })
            : isAr
              ? `حصلت على ${score} من أصل ${totalQuestions} إجابات صحيحة.`
              : `You scored ${score} out of ${totalQuestions}.`}
        </p>
        {databaseQuiz && (submissionSummary || assessmentPassed !== null) && (
          <p className={`mt-2 text-sm font-bold ${(submissionSummary ? submissionSummary.passed : assessmentPassed) ? 'text-positive-ink' : 'text-negative-ink'}`}>
            {(submissionSummary ? submissionSummary.passed : assessmentPassed)
              ? t('achievement.assessmentPassed')
              : t('achievement.assessmentPassingScore', {
                  score: submissionSummary?.passingScore ?? databaseQuiz.passingScore,
                })}
          </p>
        )}
      </div>

      <div className="mx-auto flex max-w-sm flex-col gap-3">
        <div className="flex items-center justify-between text-xs font-extrabold text-ink-soft">
          <span>{isAr ? 'نتيجتك' : 'Your result'}</span>
          <span className="text-ink-soft">{submissionSummary?.percent ?? finalPercent}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-caution-soft transition-all duration-700"
            style={{ width: `${submissionSummary?.percent ?? finalPercent}%` }}
          />
        </div>
        <p className="text-[11px] leading-relaxed text-ink-soft">
          {databaseQuiz
            ? isAr
              ? 'تم التحقق من نتيجتك وحفظها في حسابك.'
              : 'Your result was verified and saved to your account.'
            : isAr
              ? 'يُحفظ أفضل نتيجة لك في هذا المتصفح ويمكنك مراجعتها من صفحة التقدّم.'
              : 'Your best score is saved in this browser and can be reviewed on the progress page.'}
        </p>
      </div>

      {submissionReview.length > 0 && (
        <div className="space-y-3 text-start">
          <h3 className="text-sm font-extrabold text-ink">
            {isAr ? 'مراجعة الإجابات' : 'Answer review'}
          </h3>
          {questions.map((question, index) => {
            const item = submissionReview[index];
            if (!item) return null;
            const explanation = localizeQuizText(item.explanation, isAr);
            const hasVerdict = item.isCorrect === true || item.isCorrect === false;
            return (
              <article
                key={index}
                className={`rounded-2xl border p-4 ${
                  item.isCorrect
                    ? 'border-positive-ink/30 bg-positive-soft/30'
                    : hasVerdict
                      ? 'border-negative-ink/30 bg-negative-soft/30'
                      : 'border-line bg-surface-2/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-extrabold leading-relaxed text-ink">
                    {index + 1}. {question.question}
                  </p>
                  {hasVerdict && (
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                        item.isCorrect
                          ? 'bg-positive-ink/10 text-positive-ink'
                          : 'bg-negative-ink/10 text-negative-ink'
                      }`}
                    >
                      {item.isCorrect ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {item.isCorrect
                        ? t('achievement.quizCorrect')
                        : t('achievement.quizIncorrect')}
                    </span>
                  )}
                </div>
                <ul className="mt-3 space-y-2">
                  {question.options.map((option, optionIndex) => {
                    const isCorrectOption = optionIndex === item.correctAnswer;
                    const isSelectedOption = optionIndex === item.selectedAnswer;
                    let style = 'border-line bg-surface-2/60 text-ink-soft';
                    if (isCorrectOption) {
                      style = 'border-positive-ink/40 bg-positive-soft text-positive-ink';
                    } else if (isSelectedOption) {
                      style = 'border-negative-ink/40 bg-negative-soft text-negative-ink';
                    }
                    return (
                      <li
                        key={optionIndex}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs font-bold ${style}`}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current/30 text-[9px] font-extrabold">
                          {optionIndex + 1}
                        </span>
                        <span className="flex-1 leading-relaxed">{option}</span>
                        {isCorrectOption && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                        {!isCorrectOption && isSelectedOption && <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                      </li>
                    );
                  })}
                </ul>
                {explanation && (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-line bg-surface p-3">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-caution-ink" />
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                        {t('achievement.quizExplanation')}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-soft">{explanation}</p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <button type="button" onClick={resetAttempt} className="btn-primary px-6 text-xs">
          <RefreshCw className="h-4 w-4" />
          {t('achievement.quizRetry')}
        </button>
        {databaseQuiz && assessmentPassed && databaseQuiz.courseKey && (
          <Link to={`/lesson?id=${encodeURIComponent(databaseQuiz.courseKey)}`} className="btn-secondary px-6 text-xs">
            {t('achievement.returnToLesson')}
          </Link>
        )}
        <Link to="/progress" className="btn-secondary px-6 text-xs">
          <HelpCircle className="h-4 w-4" />
          {isAr ? 'عرض التقدّم' : 'View progress'}
        </Link>
      </div>
    </section>
  );

  const quizListCard = (
    <section className="card space-y-5 p-6 sm:p-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-ink">
            {isAr ? 'اختبارات متاحة' : 'Available quizzes'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
            {isAr
              ? 'كل اختبار منشور له دروسك، سواء أُنشئ من صفحة الاختبارات أو من محرّر الدرس.'
              : 'Every published quiz from your lessons, whether created from the quizzes page or the lesson editor.'}
          </p>
        </div>
        <span className="chip shrink-0 bg-highlight text-ink-soft">{catalog.length}</span>
      </div>

      <ul className="space-y-3">
        {catalog.map((quiz) => (
          <li key={quiz.id}>
            <Link
              to={`/quizzes?lesson=${encodeURIComponent(quiz.lessonId)}&quiz=${encodeURIComponent(quiz.id)}`}
              className="group flex flex-col gap-3 rounded-2xl border border-line bg-surface-2/50 p-5 transition-colors hover:border-primary/40 hover:bg-surface-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1.5">
                <p className="text-sm font-extrabold leading-snug text-ink">{quiz.title}</p>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold text-ink-soft">
                  {quiz.courseTitle && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1">
                      <Sparkles className="h-3 w-3 text-primary" />
                      {quiz.courseTitle}
                    </span>
                  )}
                  {quiz.lessonTitle && <span>{quiz.lessonTitle}</span>}
                </p>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
                  {quiz.questions.length} {isAr ? 'أسئلة' : 'questions'} · {quiz.passingScore}%
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-on-primary transition-transform group-hover:scale-[1.02]">
                {isAr ? 'ابدأ الاختبار' : 'Start quiz'}
                {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );

  const notFoundCard = (
    <section className="card space-y-4 p-6 text-sm font-semibold text-ink-soft sm:p-8">
      <p className="text-ink">
        {quizIdParam
          ? isAr
            ? 'لم يتم العثور على هذا الاختبار.'
            : 'This quiz could not be found.'
          : t('achievement.assessmentNotFound')}
      </p>
      <Link to="/quizzes" className="btn-secondary w-fit px-5 text-xs">
        {isAr ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
        {isAr ? 'كل الاختبارات' : 'All quizzes'}
      </Link>
    </section>
  );

  const mainContent = catalogLoading ? (
    <section className="card p-6 text-sm font-semibold text-ink-soft" role="status">
      {t('achievement.loadingAssessment')}
    </section>
  ) : catalogError ? (
    <section className="card space-y-4 p-6 text-sm font-semibold text-negative-ink" role="alert">
      <p>{catalogError}</p>
      <button
        type="button"
        onClick={() => setCatalogReloadKey((value) => value + 1)}
        className="btn-secondary w-fit px-5 text-xs"
      >
        <RefreshCw className="h-4 w-4" />
        {isAr ? 'إعادة المحاولة' : 'Retry'}
      </button>
    </section>
  ) : showQuizList ? (
    quizListCard
  ) : selectionMissing ? (
    notFoundCard
  ) : totalQuestions === 0 ? (
    <section className="card p-6 text-sm font-semibold text-ink-soft" role="status">
      {isAr ? 'لا توجد أسئلة في هذا الاختبار بعد.' : 'This quiz has no questions yet.'}
    </section>
  ) : showResult ? (
    resultCard
  ) : (
    quizCard
  );

  return (
    <div className="page-container">
      <div className="page-content space-y-6">
        <header className="student-hero p-6 sm:p-8">
          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="chip bg-highlight text-ink-soft">
                <Sparkles className="h-3.5 w-3.5" />
                {isAr ? 'تدرّب على المعرفة' : 'Practice your knowledge'}
              </span>
              <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {heroTitle}
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
                {isAr
                  ? 'اختبر معلوماتك الأساسية وتأكد من جاهزيتك للتعامل مع الحالات الطارئة.'
                  : 'Test your essential knowledge and evaluate your readiness for emergency situations.'}
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface/80 px-4 py-3 backdrop-blur-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Award className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                  {isAr ? 'أفضل نتيجة' : 'Best score'}
                </p>
                <p className="text-sm font-extrabold text-ink">{best ? `${best.percent}%` : '—'}</p>
              </div>
            </div>
          </div>
        </header>

        {mainContent}

        <p className="text-center text-[10px] leading-relaxed text-ink-soft">
          {isAr
            ? 'هذا الاختبار تعليمي ولا يُغني عن التدريب المعتمد أو خدمات الطوارئ.'
            : 'This quiz is educational and does not replace certified training or emergency services.'}
        </p>
      </div>
      <AchievementCelebration
        open={Boolean(earnedAchievement)}
        onClose={() => setEarnedAchievement(null)}
        achievement={earnedAchievement?.record}
        studentName={earnedAchievement?.studentName}
      />
    </div>
  );
}
