const express = require('express');
const router = express.Router();
const { protect, studentOnly } = require('../middleware/authMiddleware');
const { getMyProgress, recordDailyLogin, startLesson, completeLesson, completeLessonStep, recordEvent } = require('../controllers/progressController');

router.get('/me', protect, getMyProgress);
router.post('/daily-login', protect, recordDailyLogin);
router.post('/event', protect, recordEvent);
router.post('/lessons/:lessonId/start', protect, studentOnly, startLesson);
router.post('/lessons/:lessonId/complete', protect, studentOnly, completeLesson);
router.post('/lessons/:lessonId/step-complete', protect, studentOnly, completeLessonStep);

module.exports = router;
