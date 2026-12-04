/*
 * Shared practice questions.
 *
 * These are the same three questions the quiz page already used as its
 * offline fallback. Keeping them in one module lets the dashboard daily
 * challenge reuse real existing content instead of inventing a new quiz.
 * Explanations are short paraphrases of the matching course lessons.
 */

export function getPracticeQuestions(isAr) {
  return [
    {
      id: 'practice-cpr-rate',
      category: 'cpr',
      courseId: 'cpr',
      question: isAr
        ? 'ما هو المعدل الصحيح للضغطات الصدرية أثناء الإنعاش القلبي الرئوي (CPR)؟'
        : 'What is the correct rate for chest compressions during CPR?',
      options: [
        isAr ? '60 - 80 ضغطة في الدقيقة' : '60 - 80 compressions per minute',
        isAr ? '100 - 120 ضغطة في الدقيقة' : '100 - 120 compressions per minute',
        isAr ? '140 - 160 ضغطة في الدقيقة' : '140 - 160 compressions per minute',
      ],
      correct: 1,
      explanation: isAr
        ? 'درس الإنعاش القلبي يوضح أن الضغطات تكون بعمق 5-6 سم وبمعدل 100-120 ضغطة في الدقيقة مع السماح للصدر بالارتفاع بين الضغطات.'
        : 'The CPR lesson specifies compressions 5-6 cm deep at a rate of 100-120 per minute, allowing the chest to rise between compressions.',
    },
    {
      id: 'practice-choking-adult',
      category: 'choking',
      courseId: 'choking',
      question: isAr
        ? 'ما هو الإجراء الأول الصحيح عند التعامل مع شخص يغص ويتعذر عليه التنفس؟'
        : 'What is the first step when aiding a conscious choking adult?',
      options: [
        isAr ? 'إعطاؤه الماء فوراً' : 'Give them water immediately',
        isAr ? 'تطبيق 5 ضربات على الظهر و5 ضغطات على البطن' : 'Perform 5 back blows and 5 abdominal thrusts',
        isAr ? 'جعله يستلقي على ظهره' : 'Lay them flat on their back',
      ],
      correct: 1,
      explanation: isAr
        ? 'درس الاختناق يعلّم التناوب بين 5 ضربات على الظهر و5 ضغطات بطنية (مناورة هيمليخ) حتى خروج الجسم العالق.'
        : 'The choking lesson teaches alternating 5 back blows with 5 abdominal thrusts (the Heimlich manoeuvre) until the object is cleared.',
    },
    {
      id: 'practice-burn-care',
      category: 'burns',
      courseId: 'burns',
      question: isAr
        ? 'كيف يجب التعامل مع الحروق البسيطة من الدرجة الأولى؟'
        : 'How should you treat a minor first-degree burn?',
      options: [
        isAr ? 'وضع الثلج المباشر على الحرق' : 'Apply ice directly to the burn',
        isAr ? 'تبريد مكان الحرق بالماء الفاتر المنساب لمدة 10-15 دقيقة' : 'Cool under cool running water for 10-15 minutes',
        isAr ? 'دهن مكان الحرق بالمعجون' : 'Apply toothpaste to the burn',
      ],
      correct: 1,
      explanation: isAr
        ? 'درس الحروق ينصح بتبريد المنطقة تحت ماء جاري فاتر لمدة 10-15 دقيقة، وينهى عن استخدام الثلج أو المعجون أو الزيت.'
        : 'The burns lesson recommends cooling the area under cool running water for 10-15 minutes and warns against ice, toothpaste, or oil.',
    },
  ];
}

export function getDailyPracticeQuestion(isAr, date = new Date()) {
  const questions = getPracticeQuestions(isAr);
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - start) / 86400000);
  const index = ((dayOfYear % questions.length) + questions.length) % questions.length;
  return questions[index];
}

export function getPracticeDayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}
