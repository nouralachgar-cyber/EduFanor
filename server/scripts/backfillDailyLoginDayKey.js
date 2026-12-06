/**
 * Backfill `dayKey` on legacy daily_login ActivityEvents and remove any
 * duplicate same-day records created before database-level uniqueness.
 *
 * Must be run once on each deployed database when the partial unique
 * index `daily_login_user_dayKey_unique` is introduced. It is idempotent
 * and safe to re-run. Use --dry-run first to preview counts:
 *
 *   node scripts/backfillDailyLoginDayKey.js --dry-run
 *   node scripts/backfillDailyLoginDayKey.js
 *
 * For every (user, Africa/Casablanca day) group the earliest record is
 * kept and given that dayKey; later duplicates are deleted. No other
 * activity types and no real student record on a distinct day is touched.
 */
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const ActivityEvent = require('../models/ActivityEvent');
const { studentDayKey, isValidDayKey } = require('../services/dailyLoginService');

const INDEX_NAME = 'daily_login_user_dayKey_unique';

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not configured (server/.env).');
  }

  await mongoose.connect(process.env.MONGO_URI);

  const rows = await ActivityEvent.find({ type: 'daily_login' })
    .select('user dayKey occurredAt')
    .sort({ occurredAt: 1, _id: 1 })
    .lean();

  const groups = new Map();
  let missingDayKey = 0;
  rows.forEach((row) => {
    const dayKey = isValidDayKey(row.dayKey) ? row.dayKey : studentDayKey(row.occurredAt);
    if (!dayKey) return;
    if (!isValidDayKey(row.dayKey)) missingDayKey += 1;
    const groupKey = `${row.user}|${dayKey}`;
    if (!groups.has(groupKey)) groups.set(groupKey, { dayKey, rows: [] });
    groups.get(groupKey).rows.push(row);
  });

  const duplicateIds = [];
  const keeperUpdates = [];
  groups.forEach(({ dayKey, rows: groupRows }) => {
    const [keeper, ...duplicates] = groupRows; // rows sorted earliest first
    duplicates.forEach((row) => duplicateIds.push(row._id));
    if (keeper.dayKey !== dayKey) {
      keeperUpdates.push({ _id: keeper._id, dayKey });
    }
  });

  const summary = {
    dryRun,
    totalDailyLoginRecords: rows.length,
    recordsMissingDayKey: missingDayKey,
    distinctStudentDays: groups.size,
    duplicateRecordsToRemove: duplicateIds.length,
    recordsToAssignDayKey: keeperUpdates.length,
  };

  if (!dryRun) {
    // Delete duplicates first so assigning dayKey cannot transiently
    // violate the unique index.
    if (duplicateIds.length) {
      await ActivityEvent.deleteMany({ _id: { $in: duplicateIds } });
    }
    if (keeperUpdates.length) {
      await ActivityEvent.collection.bulkWrite(
        keeperUpdates.map(({ _id, dayKey }) => ({
          updateOne: { filter: { _id }, update: { $set: { dayKey } } },
        })),
        { ordered: false }
      );
    }
    // Ensure the partial unique index exists now that data is clean.
    await ActivityEvent.init();
    const indexes = await ActivityEvent.collection.indexes();
    const index = indexes.find((entry) => entry.name === INDEX_NAME);
    summary.uniqueIndexPresent = Boolean(index);
    summary.uniqueIndexIsUnique = Boolean(index && index.unique);
    if (!summary.uniqueIndexIsUnique) {
      throw new Error(`Expected unique index ${INDEX_NAME} was not created.`);
    }
  }

  console.log(JSON.stringify(summary, null, 2));
  await mongoose.disconnect();
}

main()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error(`Backfill failed: ${error.message}`);
    try { await mongoose.disconnect(); } catch { /* already disconnected */ }
    process.exit(1);
  });
