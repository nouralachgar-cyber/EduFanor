import React, { useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import useStudentProgress from '../hooks/useStudentProgress';
import { getStudentId } from '../lib/progress';
import {
  User,
  UserRound,
  Mail,
  FileText,
  CheckCircle2,
  ShieldCheck,
  BookOpen,
  Flame,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Save,
  Lock,
  CalendarDays,
  GraduationCap,
  AlertCircle,
} from '../components/icons';

// Initials from the student's real name: first + last word (or the first two
// letters of a single word). Arabic letters are returned unchanged.
const getInitials = (value) => {
  const words = String(value || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return '';
  if (words.length === 1) return Array.from(words[0]).slice(0, 2).join('');
  const first = Array.from(words[0])[0] || '';
  const last = Array.from(words[words.length - 1])[0] || '';
  return `${first}${last}`.toUpperCase();
};

function StatCard({ icon: Icon, value, label, hint, percent }) {
  return (
    <div className="card flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-highlight text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-3xl font-black tabular-nums leading-none tracking-tight text-ink">
          {value}
        </span>
      </div>
      <div className="mt-4">
        <p className="text-xs font-extrabold text-ink">{label}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">{hint}</p>
      </div>
      {typeof percent === 'number' && (
        <div className="mt-auto pt-5">
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-canvas"
            role="progressbar"
            aria-valuenow={Math.max(0, Math.min(100, Math.round(percent)))}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={label}
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
              style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function Profile() {
  const { t, i18n } = useTranslation();
  const { user, updateUser } = useContext(AuthContext);
  const isAr = i18n.language === 'ar';

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(() => localStorage.getItem('user_bio') || '');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');

  const email = user?.email || '';
  const studentId = getStudentId(email);
  const initials = getInitials(name.trim() || user?.name || '');
  const isActive = user?.status !== 'suspended';

  const { courses } = useCatalog();
  const courseList = useMemo(() => (Array.isArray(courses) ? courses : []), [courses]);
  const { totals, progressPercent, totalCompleted, streak } = useStudentProgress(courseList);

  const memberSince = (() => {
    if (!user?.createdAt) return '';
    const date = new Date(user.createdAt);
    if (Number.isNaN(date.getTime())) return '';
    try {
      return new Intl.DateTimeFormat(isAr ? 'ar-MA' : 'en-GB', {
        month: 'short',
        year: 'numeric',
      }).format(date);
    } catch {
      return '';
    }
  })();

  const completedPercent = totals.lessons
    ? Math.round((totals.done / totals.lessons) * 100)
    : 0;

  const handleSave = (event) => {
    event.preventDefault();
    setSaveError('');
    const cleanName = name.trim();
    if (!cleanName) {
      setSaveError(isAr ? 'المرجو إدخال اسمك الكامل.' : 'Please enter your full name.');
      return;
    }
    try {
      localStorage.setItem('user_bio', bio);
      if (typeof updateUser === 'function') updateUser({ name: cleanName });
      setSavedSuccess(true);
      window.setTimeout(() => setSavedSuccess(false), 3200);
    } catch {
      setSaveError(
        isAr
          ? 'تعذر حفظ التغييرات في هذا المتصفح. حاول مرة أخرى.'
          : 'Your changes could not be saved in this browser. Please try again.'
      );
    }
  };

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="mx-auto w-full max-w-6xl space-y-6 sm:space-y-8">
          {/* ---------- Identity header ---------- */}
          <section className="card relative overflow-hidden rounded-3xl p-6 sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-28 end-[-3rem] h-64 w-64 rounded-full bg-highlight blur-3xl"
            />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-start">
                <div
                  aria-hidden="true"
                  className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary text-2xl font-black uppercase tracking-wide text-on-primary ring-4 ring-highlight sm:h-24 sm:w-24 sm:text-3xl"
                >
                  {initials || <User className="h-9 w-9" />}
                </div>

                <div className="min-w-0">
                  <p className="flex items-center justify-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.22em] text-ink-soft sm:justify-start">
                    <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('profilePage.title')}
                  </p>
                  <h1 className="mt-1.5 truncate font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    {user?.name || t('profilePage.studentFallback')}
                  </h1>
                  <p
                    className="mt-1.5 flex items-center justify-center gap-1.5 text-sm text-ink-soft sm:justify-start"
                    dir="ltr"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{email || '—'}</span>
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <span
                      className={`chip ${
                        isActive
                          ? 'bg-positive-soft text-positive-ink'
                          : 'bg-negative-soft text-negative-ink'
                      }`}
                    >
                      {isActive ? (
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isActive
                        ? t('studentCard.active')
                        : isAr
                          ? 'موقوف'
                          : 'Suspended'}
                    </span>

                    <span className="chip border border-line bg-canvas text-ink-soft">
                      <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('studentCard.idLabel')}</span>
                      <span dir="ltr" className="font-mono text-[11px] font-bold text-ink">
                        {studentId}
                      </span>
                    </span>

                    {memberSince && (
                      <span className="chip border border-line bg-canvas text-ink-soft">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isAr ? 'عضو منذ' : 'Member since'}</span>
                        <span className="font-bold text-ink">{memberSince}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <Link
                to="/progress"
                className="inline-flex shrink-0 items-center justify-center gap-2 self-center rounded-full border border-line bg-canvas px-4 py-2.5 text-xs font-extrabold text-ink transition-colors hover:border-line-strong hover:bg-highlight lg:self-auto"
              >
                {isAr
                  ? `عرض ${totalCompleted} مساقاً مكتملاً`
                  : `View ${totalCompleted} completed courses`}
                {isAr ? (
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </Link>
            </div>

            {bio.trim() && (
              <p className="relative mt-6 max-w-3xl border-t border-line pt-5 text-sm leading-relaxed text-ink-soft">
                {bio.trim()}
              </p>
            )}
          </section>

          {/* ---------- Learning statistics ---------- */}
          <section aria-label={isAr ? 'إحصائيات التعلّم' : 'Learning statistics'} className="grid gap-4 sm:grid-cols-3">
            <StatCard
              icon={BookOpen}
              value={`${totals.done}/${totals.lessons}`}
              label={t('dashboard.stats.completedLessons')}
              hint={isAr ? 'من مجموع دروس المساقات' : 'Out of all course lessons'}
            />
            <StatCard
              icon={Sparkles}
              value={`${progressPercent}%`}
              label={isAr ? 'نسبة التقدّم' : 'Learning progress'}
              hint={isAr ? 'التقدّم الإجمالي في المساقات' : 'Overall progress across courses'}
              percent={completedPercent}
            />
            <StatCard
              icon={Flame}
              value={streak}
              label={isAr ? 'أيام التعلّم المتتالية' : 'Learning streak'}
              hint={isAr ? 'واصل التعلّم يومياً للحفاظ على السلسلة' : 'Keep learning daily to grow your streak'}
            />
          </section>

          {/* ---------- Personal information ---------- */}
          <section className="card p-6 sm:p-8">
            <div className="flex items-start gap-3 border-b border-line pb-5">
              <span className="icon-box h-10 w-10 bg-highlight text-primary">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-ink">
                  {isAr ? 'المعلومات الشخصية' : 'Personal information'}
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                  {isAr
                    ? 'حدّث اسمك ووصفك الشخصي كما يظهران في حسابك.'
                    : 'Update the name and description shown on your account.'}
                </p>
              </div>
            </div>

            {savedSuccess && (
              <div
                role="status"
                className="mt-5 flex animate-fade-in items-center gap-2 rounded-xl bg-positive-soft p-3.5 text-xs font-bold text-positive-ink"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t('profilePage.successMsg')}</span>
              </div>
            )}

            {saveError && (
              <div
                role="alert"
                className="mt-5 flex items-center gap-2 rounded-xl bg-negative-soft p-3.5 text-xs font-bold text-negative-ink"
              >
                <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{saveError}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="mt-6 grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="profile-name"
                  className="flex items-center gap-1.5 text-xs font-bold text-ink"
                >
                  <User className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true" />
                  {t('profilePage.fullName')}
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="input"
                  autoComplete="name"
                  required
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="profile-email"
                  className="flex items-center gap-1.5 text-xs font-bold text-ink"
                >
                  <Mail className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true" />
                  {t('profilePage.email')}
                </label>
                <div className="relative">
                  <input
                    id="profile-email"
                    type="email"
                    value={email}
                    disabled
                    className="input cursor-not-allowed pe-10 opacity-60"
                    dir="ltr"
                  />
                  <Lock
                    className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-[11px] leading-relaxed text-ink-soft">
                  {isAr
                    ? 'البريد الإلكتروني مرتبط بحسابك ولا يمكن تعديله من هنا.'
                    : 'Your email is linked to your account and cannot be edited here.'}
                </p>
              </div>

              <div className="space-y-2 md:col-span-2">
                <label
                  htmlFor="profile-bio"
                  className="flex items-center gap-1.5 text-xs font-bold text-ink"
                >
                  <FileText className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true" />
                  {t('profilePage.bio')}
                </label>
                <textarea
                  id="profile-bio"
                  rows="5"
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                  placeholder={t('profilePage.bioPlaceholder')}
                  className="input min-h-32 resize-y py-3"
                />
              </div>

              <div className="flex flex-col-reverse items-stretch gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between md:col-span-2">
                <p className="text-[11px] leading-relaxed text-ink-soft">
                  {isAr
                    ? 'تُحفظ تفضيلات الملف الشخصي محلياً في هذا المتصفح.'
                    : 'Profile preferences are stored locally in this browser.'}
                </p>
                <button type="submit" className="btn-primary shrink-0 px-6">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {t('profilePage.saveBtn')}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
