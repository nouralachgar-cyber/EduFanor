const mongoose = require('mongoose');

const activityEventSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['course_start', 'course_complete', 'quiz_attempt', 'lesson_complete', 'daily_login'],
    required: true,
    index: true
  },
  courseKey: { type: String, trim: true, index: true },
  lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson' },
  score: { type: Number },
  total: { type: Number },
  percent: { type: Number },
  // Africa/Casablanca calendar day (YYYY-MM-DD) for daily_login records.
  // Date-only, so login days never shift across timezone conversions.
  dayKey: { type: String, trim: true },
  occurredAt: { type: Date, default: Date.now, index: true }
}, { timestamps: true });

activityEventSchema.index({ user: 1, occurredAt: -1 });
activityEventSchema.index({ type: 1, occurredAt: -1 });
// Database-level guarantee: at most one daily_login per student per day.
// Partial, so other activity types (which have no dayKey) are unaffected.
// Requires scripts/backfillDailyLoginDayKey.js to have assigned dayKey to
// legacy rows and removed any pre-existing duplicates.
activityEventSchema.index(
  { user: 1, dayKey: 1 },
  {
    unique: true,
    name: 'daily_login_user_dayKey_unique',
    partialFilterExpression: { type: 'daily_login', dayKey: { $exists: true, $type: 'string' } }
  }
);

module.exports = mongoose.model('ActivityEvent', activityEventSchema);
