// Shared helpers for turning a quiz attempt into per-question feedback.
// The server returns the authoritative review after submission; the local
// question data is only used as a fallback (practice quizzes / older API).

const toOptionIndex = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const index = Number(value);
  return Number.isInteger(index) && index >= 0 ? index : null;
};

export function localizeQuizText(value, isAr) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[isAr ? 'ar' : 'en'] || value.en || value.ar || '';
}

export function buildQuizReview(questions = [], answers = [], serverReview = null) {
  const byIndex = new Map();
  (Array.isArray(serverReview) ? serverReview : []).forEach((item) => {
    const index = toOptionIndex(item?.index);
    if (index !== null) byIndex.set(index, item);
  });

  return (Array.isArray(questions) ? questions : []).map((question, index) => {
    const serverItem = byIndex.get(index);
    const fallbackCorrect = toOptionIndex(question?.correct ?? question?.correctAnswer);
    const correctAnswer =
      toOptionIndex(serverItem?.correctAnswer) ?? fallbackCorrect;
    const selectedAnswer =
      toOptionIndex(serverItem?.selectedAnswer) ?? toOptionIndex(answers?.[index]);
    const isCorrect =
      typeof serverItem?.isCorrect === 'boolean'
        ? serverItem.isCorrect
        : correctAnswer !== null && selectedAnswer !== null
          ? selectedAnswer === correctAnswer
          : null;

    return {
      index,
      selectedAnswer,
      correctAnswer,
      isCorrect,
      explanation: serverItem?.explanation || question?.explanation || null,
    };
  });
}

export function summarizeQuizReview(review = [], total = review.length, passingScore = 70) {
  const correct = review.filter((item) => item.isCorrect === true).length;
  const percent = total ? Math.round((correct / total) * 100) : 0;
  return {
    correct,
    total,
    percent,
    passingScore,
    passed: percent >= passingScore,
  };
}
