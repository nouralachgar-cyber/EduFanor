const Lesson = require('../models/Lesson');
const Course = require('../models/Course');
const { requireString, optionalString, isValidObjectIdLike } = require('./aiValidation');
const { AiServiceError } = require('./grokService');

function blockContentText(content, language) {
  if (content === null || content === undefined) return '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          return (
            item.text?.[language] ||
            item.text ||
            item.title?.[language] ||
            item.title ||
            item.label?.[language] ||
            item.label ||
            ''
          );
        }
        return '';
      })
      .filter(Boolean)
      .join('\n');
  }
  if (typeof content === 'object') {
    return content[language] || content.en || content.ar || content.text || '';
  }
  return '';
}

// Mixed-typed localized fields (string or { ar, en }) must never leak
// "[object Object]" into AI prompts.
function localizedText(value, language) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    return (
      value[language] ||
      value.en ||
      value.ar ||
      Object.values(value).filter((item) => typeof item === 'string').join(' ')
    );
  }
  return String(value);
}

// Some blocks (lists, steps, callouts) keep their text in `data` rather than
// `content`; without this the AI would receive headings with empty bodies.
function blockDataText(data, language) {
  if (!data) return '';
  if (typeof data === 'string') return data;
  if (Array.isArray(data)) {
    return data
      .map((item) => blockDataText(item, language))
      .filter(Boolean)
      .join('\n');
  }
  if (typeof data === 'object') {
    if (Array.isArray(data.items)) {
      return data.items
        .map((item) => blockDataText(item, language))
        .filter(Boolean)
        .map((item, index) => `${index + 1}. ${item}`)
        .join('\n');
    }
    return (
      localizedText(data.text, language) ||
      localizedText(data.caption, language) ||
      localizedText(data.title, language) ||
      ''
    );
  }
  return '';
}

function extractLessonText(source, language) {
  const parts = [];
  const c = source.content?.[language] || source.content?.en || source.content?.ar;
  if (c) parts.push(c);
  const blocks = source.blocks?.[language] || source.blocks?.en || source.blocks?.ar || [];
  blocks.forEach((block) => {
    const text = [
      blockContentText(block.content, language),
      blockDataText(block.data, language),
    ]
      .filter(Boolean)
      .join('\n');
    if (text) {
      if (['heading', 'subheading'].includes(block.type)) parts.push(`## ${text}`);
      else parts.push(text);
    }
  });
  const objectives = source.objectives?.[language] || source.objectives?.en || [];
  if (Array.isArray(objectives) && objectives.length) {
    parts.push(`\n${language === 'ar' ? 'أهداف الدرس' : 'Lesson objectives'}:\n- ${objectives.join('\n- ')}`);
  }
  const safety = localizedText(source.safetyNotes, language);
  if (safety) parts.push(`${language === 'ar' ? 'ملاحظات السلامة' : 'Safety notes'}: ${safety}`);
  return parts.join('\n\n').slice(0, 6000);
}

async function loadLessonContext({ lessonId, inline, language }) {
  if (lessonId && isValidObjectIdLike(lessonId)) {
    if (!inline || (!inline.title && !inline.content)) {
      const lesson = await Lesson.findById(lessonId).lean();
      if (lesson) {
        const courseId = String(lesson.course || '');
        let course = null;
        if (/^[a-f\d]{24}$/i.test(courseId)) {
          try {
            course = await Course.findById(courseId).lean();
          } catch {
            course = null;
          }
        }
        const text = extractLessonText(lesson, language);
        if (text) {
          return {
            isDatabase: true,
            lessonTitle: lesson.title?.[language] || lesson.title?.en || lesson.title?.ar || '',
            courseTitle:
              course?.title?.[language] || course?.title?.en || course?.title?.ar || '',
            lessonId: String(lesson._id),
            text,
          };
        }
      }
      if (lesson && (!inline || Object.keys(inline).length === 0)) {
        throw new AiServiceError(
          'This lesson has no content to work with yet.',
          'AI_LESSON_EMPTY',
          400
        );
      }
    }
  }

  if (!inline || typeof inline !== 'object') {
    throw new AiServiceError(
      'A lesson reference or lesson content is required.',
      'VALIDATION_ERROR',
      400
    );
  }

  const title = requireString(inline.title || 'Lesson', 'inline.title', { min: 2, max: 200 });
  const content = requireString(inline.content, 'inline.content', { min: 20, max: 6000 });
  const safety = optionalString(inline.safetyNotes, { max: 1500 });

  return {
    isDatabase: false,
    lessonTitle: title,
    courseTitle: optionalString(inline.courseTitle, { max: 200 }) || '',
    lessonId: null,
    text: [content, safety ? `${language === 'ar' ? 'ملاحظات السلامة' : 'Safety notes'}: ${safety}` : '']
      .filter(Boolean)
      .join('\n\n'),
  };
}

// ---------------------------------------------------------------------------
// Relevant-lesson retrieval for the AI assistant.
// Searches every published lesson (both languages), ranks by term overlap with
// the student's question, and returns only the best excerpts within a budget.
// ---------------------------------------------------------------------------

const SEARCH_STOPWORDS = new Set([
  // English
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'is', 'are', 'was', 'were',
  'be', 'been', 'it', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'we', 'they', 'my',
  'your', 'his', 'her', 'our', 'their', 'me', 'us', 'them', 'do', 'does', 'did', 'can', 'could',
  'should', 'would', 'will', 'what', 'how', 'why', 'when', 'where', 'who', 'which', 'from', 'about',
  'as', 'at', 'by', 'not', 'no', 'yes', 'please', 'help', 'tell', 'explain', 'give', 'some', 'any',
  // Arabic / Darija
  'من', 'في', 'على', 'عن', 'الى', 'إلى', 'هو', 'هي', 'هم', 'التي', 'الذي', 'ما', 'ماذا', 'كيف',
  'كيفاش', 'شنو', 'شو', 'واش', 'هل', 'لماذا', 'علاش', 'متى', 'اين', 'أين', 'كان', 'كانت', 'يكون',
  'مع', 'او', 'أو', 'و', 'ثم', 'هذا', 'هذه', 'ذلك', 'تلك', 'انا', 'أنا', 'انت', 'أنت', 'نحن', 'لي',
  'لك', 'له', 'لها', 'بها', 'به', 'يا', 'بعد', 'قبل', 'حتى', 'كل', 'بعض', 'اذا', 'إذا', 'عند',
  'عندي', 'عندك', 'يمكن', 'لازم', 'يجب', 'تم', 'يتم',
  // French
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'au', 'aux', 'et', 'ou', 'comment', 'pourquoi',
  'que', 'qui', 'quoi', 'faire', 'je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles', 'est',
  'sont', 'avec', 'pour', 'dans', 'sur', 'mon', 'ma', 'mes', 'ce', 'cette', 'ces', 'quel', 'quelle',
  'bonjour', 'merci', 'svp', 'stp', 'puis', 'dois', 'doit', 'peut', 'peux',
]);

// French students must get the same lesson context; map common first-aid
// French terms onto the English/Arabic vocabulary used in the lessons.
const SEARCH_SYNONYMS = new Map([
  ['saignement', ['bleeding', 'نزيف']],
  ['sang', ['blood', 'دم']],
  ['arreter', ['stop', 'ايقاف']],
  ['brulure', ['burn', 'حرق']],
  ['etouffement', ['choking', 'اختناق']],
  ['etrangle', ['choking', 'اختناق']],
  ['garrot', ['tourniquet', 'عصبه']],
  ['pansement', ['bandage', 'ضماد']],
  ['compression', ['pressure', 'ضغط']],
  ['victime', ['victim', 'مصاب']],
  ['urgence', ['emergency', 'طوارئ']],
  ['plaie', ['wound', 'جرح']],
  ['coupure', ['cut', 'جرح']],
  ['evanouissement', ['fainting']],
  ['massage', ['cpr']],
  ['cardiaque', ['cardiac']],
  ['fracture', ['fracture', 'كسر']],
  ['inconscient', ['unconscious']],
]);

const normalizeSearchText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const stemToken = (token) => {
  let value = token;
  if (/^[\u0600-\u06FF]/.test(value)) {
    if (value.length > 3 && value.startsWith('ال')) value = value.slice(2);
  } else if (value.length > 4 && value.endsWith('es')) {
    value = value.slice(0, -2);
  } else if (value.length > 3 && value.endsWith('s')) {
    value = value.slice(0, -1);
  }
  return value;
};

const tokenizeForSearch = (value, { expand = false } = {}) => {
  const tokens = normalizeSearchText(value)
    .split(' ')
    .filter((token) => token.length > 1 && !SEARCH_STOPWORDS.has(token))
    .map(stemToken)
    .filter((token) => token.length > 1 && !SEARCH_STOPWORDS.has(token));
  if (!expand) return tokens;
  const expanded = [];
  for (const token of tokens) {
    expanded.push(token);
    const synonyms = SEARCH_SYNONYMS.get(token);
    if (synonyms) expanded.push(...synonyms.map(stemToken));
  }
  return expanded;
};

const lessonIndexText = (lesson, course) =>
  [
    lesson.title?.ar, lesson.title?.en,
    Array.isArray(lesson.objectives?.ar) ? lesson.objectives.ar.join(' ') : '',
    Array.isArray(lesson.objectives?.en) ? lesson.objectives.en.join(' ') : '',
    extractLessonText(lesson, 'ar'),
    extractLessonText(lesson, 'en'),
    course?.title?.ar, course?.title?.en,
    course?.description?.ar, course?.description?.en,
  ]
    .filter(Boolean)
    .join('\n');

const scoreLesson = (queryTokens, docTokens, titleTokens) => {
  const frequency = new Map();
  docTokens.forEach((token) => frequency.set(token, (frequency.get(token) || 0) + 1));
  let score = 0;
  for (const token of new Set(queryTokens)) {
    const count = frequency.get(token) || 0;
    if (count) score += Math.min(count, 4);
    if (titleTokens.has(token)) score += 5;
  }
  return score;
};

async function retrieveLessonContext({
  query = '',
  lessonId = null,
  language = 'en',
  limit = 3,
  maxChars = 5200,
} = {}) {
  const queryTokens = tokenizeForSearch(query, { expand: true });
  const lessons = await Lesson.find({ published: true }).lean();
  if (!lessons.length) return { lessons: [], text: '', hasContent: false };
  const MIN_SCORE = 2;

  const courseIds = [...new Set(lessons.map((lesson) => String(lesson.course)))].filter((id) =>
    /^[a-f\d]{24}$/i.test(id)
  );
  const courses = await Course.find({ _id: { $in: courseIds } }).lean();
  const courseById = new Map(courses.map((course) => [String(course._id), course]));

  const ranked = lessons
    .map((lesson) => {
      const course = courseById.get(String(lesson.course));
      const docTokens = tokenizeForSearch(lessonIndexText(lesson, course));
      const titleTokens = new Set(
        tokenizeForSearch(`${lesson.title?.ar || ''} ${lesson.title?.en || ''}`)
      );
      let score = scoreLesson(queryTokens, docTokens, titleTokens);
      const isCurrent = lessonId && String(lesson._id) === String(lessonId);
      if (isCurrent) score += 100;
      return { lesson, course, score };
    })
    .filter((item) => item.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  const readLanguage = language === 'ar' ? 'ar' : 'en';
  const parts = [];
  const usedLessons = [];
  let used = 0;

  for (const item of ranked) {
    const lessonText =
      extractLessonText(item.lesson, readLanguage) ||
      extractLessonText(item.lesson, readLanguage === 'ar' ? 'en' : 'ar');
    if (!lessonText) continue;

    const title =
      item.lesson.title?.[readLanguage] || item.lesson.title?.en || item.lesson.title?.ar || '';
    const courseTitle =
      item.course?.title?.[readLanguage] || item.course?.title?.en || item.course?.title?.ar || '';
    const header = `--- Lesson ${parts.length + 1}: ${courseTitle ? `${courseTitle} / ` : ''}${title} ---\n`;
    const budget = Math.min(lessonText.length, maxChars - used - header.length);
    if (budget <= 200) break;

    const excerpt = lessonText.slice(0, budget) + (budget < lessonText.length ? '\n…' : '');
    parts.push(header + excerpt);
    used += header.length + excerpt.length;
    usedLessons.push({
      lessonId: String(item.lesson._id),
      title,
      courseTitle,
      score: item.score,
    });
  }

  return {
    lessons: usedLessons,
    text: parts.join('\n\n'),
    hasContent: parts.length > 0,
  };
}

// Compact, grounded view of what actually exists in the published catalog.
// Titles only - never the whole lesson corpus.
async function loadPublishedCatalog({ language = 'en', maxLessons = 40 } = {}) {
  const courses = await Course.find({ published: true }).sort('order').lean();
  if (!courses.length) return { text: '', courseCount: 0, lessonCount: 0 };

  const lessons = await Lesson.find({
    published: true,
    course: { $in: courses.map((course) => course._id) },
  })
    .sort('order')
    .select('title course')
    .lean();

  const lang = language === 'ar' ? 'ar' : 'en';
  const lines = [];
  let listedLessons = 0;
  for (const course of courses) {
    const courseTitle = course.title?.[lang] || course.title?.en || course.title?.ar || '';
    lines.push(`- ${courseTitle}`);
    for (const lesson of lessons.filter((item) => String(item.course) === String(course._id))) {
      if (listedLessons >= maxLessons) {
        lines.push('  - …');
        return { text: lines.join('\n'), courseCount: courses.length, lessonCount: lessons.length };
      }
      const lessonTitle = lesson.title?.[lang] || lesson.title?.en || lesson.title?.ar || '';
      lines.push(`  - ${lessonTitle}`);
      listedLessons += 1;
    }
  }
  return { text: lines.join('\n'), courseCount: courses.length, lessonCount: lessons.length };
}

module.exports = {
  loadLessonContext,
  extractLessonText,
  blockContentText,
  retrieveLessonContext,
  loadPublishedCatalog,
  tokenizeForSearch,
};

