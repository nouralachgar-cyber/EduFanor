import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import EduFanorWordmark from '../components/EduFanorWordmark';
import {
  Settings as SettingsIcon,
  Languages,
  Sun,
  Moon,
  ShieldCheck,
  Check,
  CheckCircle2,
  LogOut,
  UserRound,
  Mail,
  ChevronRight,
  GraduationCap,
  AlertCircle,
  BookOpen,
  Globe,
  Zap,
  Eye,
  Keyboard,
  Accessibility,
  TrendingUp,
  HelpCircle,
  Bot,
  Lock,
  CalendarDays,
  ArrowUpRight,
  Info,
  Sparkles,
} from '../components/icons';

function formatMemberSince(value, isAr) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(isAr ? 'ar-MA' : 'en-GB', {
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return '';
  }
}

function Section({ id, icon: Icon, title, description, children }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="card scroll-mt-24 overflow-hidden p-0"
    >
      <div className="flex items-start gap-3 border-b border-line px-5 py-4 sm:px-6">
        <span className="icon-box mt-0.5 h-10 w-10 shrink-0 bg-highlight text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2
            id={`${id}-title`}
            className="text-sm font-extrabold tracking-tight text-ink sm:text-[15px]"
          >
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft sm:text-xs">
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}

function SettingRow({ icon: Icon, title, description, children }) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 transition-colors duration-200 hover:bg-surface-2/30 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
      <div className="flex min-w-0 items-start gap-3">
        <span className="icon-box mt-0.5 h-9 w-9 shrink-0 border border-line bg-canvas text-ink-soft">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-ink sm:text-[13px]">{title}</p>
          {description && (
            <p className="mt-0.5 max-w-prose text-[11px] leading-relaxed text-ink-soft">
              {description}
            </p>
          )}
        </div>
      </div>
      {children && <div className="shrink-0 ps-12 sm:ms-4 sm:ps-0">{children}</div>}
    </div>
  );
}

function Segmented({ label, options, value, onChange }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex w-full items-center rounded-xl border border-line bg-canvas p-1 sm:w-auto"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            lang={option.lang}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-[11px] font-extrabold transition-all duration-200 sm:flex-none ${
              active
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-ink-soft hover:bg-highlight hover:text-ink'
            }`}
          >
            {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function ThemeChoices({ label, value, onChange, options }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2">
      {options.map((option) => {
        const Icon = option.icon;
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-extrabold transition-all duration-200 ${
              active
                ? 'border-primary bg-primary text-on-primary shadow-sm'
                : 'border-line bg-canvas text-ink-soft hover:border-line-strong hover:bg-highlight hover:text-ink'
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function StatusChip({ tone = 'neutral', icon: Icon, children }) {
  const toneClass =
    tone === 'positive'
      ? 'bg-positive-soft text-positive-ink'
      : tone === 'negative'
        ? 'bg-negative-soft text-negative-ink'
        : 'bg-surface-2 text-ink-soft';
  return (
    <span className={`chip ${toneClass}`}>
      {Icon && <Icon className="h-3 w-3" aria-hidden="true" />}
      {children}
    </span>
  );
}

export default function Settings() {
  const { t, i18n } = useTranslation();
  const { theme, isDark, setTheme } = useTheme();
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const isAr = i18n.language === 'ar';

  // The interface follows the OS reduced-motion preference. Show its live
  // state instead of pretending there is an app-level switch.
  const [systemReduceMotion, setSystemReduceMotion] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystemReduceMotion(query.matches);
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', update);
      return () => query.removeEventListener('change', update);
    }
    query.addListener?.(update);
    return () => query.removeListener?.(update);
  }, []);

  const email = user?.email || '';
  const isActive = user?.status !== 'suspended';
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || '';
  const memberSince = formatMemberSince(user?.createdAt, isAr);
  const currentLanguage = isAr
    ? t('settingsPage.general.arabic')
    : t('settingsPage.general.english');

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  const sectionLinks = [
    { id: 'general', icon: SettingsIcon, label: t('settingsPage.sections.general') },
    { id: 'learning', icon: BookOpen, label: t('settingsPage.sections.learning') },
    { id: 'accessibility', icon: Accessibility, label: t('settingsPage.sections.accessibility') },
    { id: 'account', icon: UserRound, label: t('settingsPage.sections.account') },
    { id: 'about', icon: Info, label: t('settingsPage.sections.about') },
  ];

  const learningLinks = [
    {
      to: '/courses',
      icon: BookOpen,
      label: t('settingsPage.learning.courses'),
      description: t('settingsPage.learning.coursesDesc'),
    },
    {
      to: '/progress',
      icon: TrendingUp,
      label: t('settingsPage.learning.progress'),
      description: t('settingsPage.learning.progressDesc'),
    },
    {
      to: '/quizzes',
      icon: HelpCircle,
      label: t('settingsPage.learning.quizzes'),
      description: t('settingsPage.learning.quizzesDesc'),
    },
    {
      to: '/ai-tutor',
      icon: Bot,
      label: t('settingsPage.learning.aiTutor'),
      description: t('settingsPage.learning.aiTutorDesc'),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="mx-auto w-full max-w-4xl space-y-5 sm:space-y-6">
          {/* ---------- Page header ---------- */}
          <header className="card relative overflow-hidden rounded-3xl p-5 sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-28 end-[-3rem] h-60 w-60 rounded-full bg-highlight blur-3xl"
            />
            <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="flex min-w-0 items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-primary">
                  <SettingsIcon className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">
                    <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {t('settingsPage.eyebrow')}
                  </p>
                  <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    {t('settingsPage.title')}
                  </h1>
                  <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-soft">
                    {t('settingsPage.subtitle')}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:justify-end">
                <span className="chip border border-line bg-canvas text-ink-soft">
                  <Languages className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {currentLanguage}
                </span>
                <span className="chip border border-line bg-canvas text-ink-soft">
                  {isDark ? (
                    <Moon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ) : (
                    <Sun className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  )}
                  {isDark
                    ? t('settingsPage.general.dark')
                    : t('settingsPage.general.light')}
                </span>
              </div>
            </div>
          </header>

          {/* ---------- Section index ---------- */}
          <nav
            aria-label={t('settingsPage.sectionsLabel')}
            className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 shadow-sm sm:justify-center"
          >
            {sectionLinks.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-extrabold text-ink-soft transition-colors duration-200 hover:bg-highlight hover:text-ink"
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* ---------- General preferences ---------- */}
          <Section
            id="general"
            icon={SettingsIcon}
            title={t('settingsPage.general.title')}
            description={t('settingsPage.general.desc')}
          >
            <SettingRow
              icon={Languages}
              title={t('settingsPage.general.languageTitle')}
              description={t('settingsPage.general.languageDesc')}
            >
              <Segmented
                label={t('settingsPage.general.languageTitle')}
                value={isAr ? 'ar' : 'en'}
                onChange={(next) => i18n.changeLanguage(next)}
                options={[
                  {
                    value: 'ar',
                    label: t('settingsPage.general.arabic'),
                    lang: 'ar',
                  },
                  {
                    value: 'en',
                    label: t('settingsPage.general.english'),
                    lang: 'en',
                  },
                ]}
              />
            </SettingRow>

            <SettingRow
              icon={isDark ? Moon : Sun}
              title={t('settingsPage.general.appearanceTitle')}
              description={t('settingsPage.general.appearanceDesc')}
            >
              <ThemeChoices
                label={t('settingsPage.general.appearanceTitle')}
                value={theme === 'dark' ? 'dark' : 'light'}
                onChange={(next) => setTheme(next)}
                options={[
                  {
                    value: 'light',
                    label: t('settingsPage.general.light'),
                    icon: Sun,
                  },
                  {
                    value: 'dark',
                    label: t('settingsPage.general.dark'),
                    icon: Moon,
                  },
                ]}
              />
            </SettingRow>
          </Section>

          {/* ---------- Learning ---------- */}
          <Section
            id="learning"
            icon={BookOpen}
            title={t('settingsPage.learning.title')}
            description={t('settingsPage.learning.desc')}
          >
            <SettingRow
              icon={Languages}
              title={t('settingsPage.learning.contentLanguageTitle')}
              description={t('settingsPage.learning.contentLanguageDesc')}
            >
              <span className="chip bg-highlight text-ink-soft">
                <Globe className="h-3 w-3" aria-hidden="true" />
                {currentLanguage}
              </span>
            </SettingRow>

            <div className="px-5 py-4 sm:px-6 sm:py-5">
              <p className="mb-2.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">
                {t('settingsPage.learning.linksTitle')}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {learningLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="group flex items-start gap-3 rounded-xl border border-line bg-canvas/60 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:bg-highlight hover:shadow-sm"
                    >
                      <span className="icon-box h-9 w-9 bg-surface text-primary shadow-sm">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2 text-xs font-extrabold text-ink">
                          {link.label}
                          <ChevronRight
                            className="h-3.5 w-3.5 shrink-0 text-ink-soft transition-transform duration-200 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-soft">
                          {link.description}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </Section>

          {/* ---------- Accessibility ---------- */}
          <Section
            id="accessibility"
            icon={Accessibility}
            title={t('settingsPage.accessibility.title')}
            description={t('settingsPage.accessibility.desc')}
          >
            <SettingRow
              icon={Zap}
              title={t('settingsPage.accessibility.reduceMotionTitle')}
              description={t('settingsPage.accessibility.reduceMotionDesc')}
            >
              <StatusChip
                tone={systemReduceMotion ? 'positive' : 'neutral'}
                icon={systemReduceMotion ? CheckCircle2 : undefined}
              >
                {systemReduceMotion
                  ? t('settingsPage.accessibility.reducedBySystem')
                  : t('settingsPage.accessibility.fullMotion')}
              </StatusChip>
            </SettingRow>

            <SettingRow
              icon={Keyboard}
              title={t('settingsPage.accessibility.keyboardTitle')}
              description={t('settingsPage.accessibility.keyboardDesc')}
            >
              <StatusChip tone="positive" icon={Check}>
                {t('settingsPage.accessibility.supported')}
              </StatusChip>
            </SettingRow>

            <SettingRow
              icon={Eye}
              title={t('settingsPage.accessibility.focusTitle')}
              description={t('settingsPage.accessibility.focusDesc')}
            >
              <StatusChip tone="positive" icon={Check}>
                {t('settingsPage.accessibility.enabled')}
              </StatusChip>
            </SettingRow>

            <SettingRow
              icon={Globe}
              title={t('settingsPage.accessibility.directionTitle')}
              description={t('settingsPage.accessibility.directionDesc')}
            >
              <StatusChip>
                {isAr
                  ? t('settingsPage.accessibility.rtl')
                  : t('settingsPage.accessibility.ltr')}
              </StatusChip>
            </SettingRow>
          </Section>

          {/* ---------- Account ---------- */}
          <Section
            id="account"
            icon={UserRound}
            title={t('settingsPage.account.title')}
            description={t('settingsPage.account.desc')}
          >
            <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-base font-black uppercase text-on-primary ring-4 ring-highlight"
                >
                  {initial || <UserRound className="h-5 w-5" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-ink">
                    {user?.name || t('profilePage.studentFallback')}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-ink-soft">
                    <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span dir="ltr" className="truncate">
                      {email || '—'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold">
                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      {t('settingsPage.account.locked')}
                    </span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <StatusChip
                      tone={isActive ? 'positive' : 'negative'}
                      icon={isActive ? ShieldCheck : AlertCircle}
                    >
                      {isActive
                        ? t('settingsPage.account.active')
                        : t('settingsPage.account.suspended')}
                    </StatusChip>
                    {memberSince && (
                      <span className="chip border border-line bg-canvas text-ink-soft">
                        <CalendarDays className="h-3 w-3" aria-hidden="true" />
                        {t('settingsPage.account.memberSince')}
                        <span className="font-bold text-ink">{memberSince}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <Link
                to="/profile"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-line bg-canvas px-4 py-2 text-[11px] font-extrabold text-ink transition-colors hover:border-line-strong hover:bg-highlight"
              >
                {t('settingsPage.account.openProfile')}
                <ChevronRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            </div>

            <SettingRow
              icon={LogOut}
              title={t('settingsPage.account.signOutTitle')}
              description={t('settingsPage.account.signOutDesc')}
            >
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-4 py-2 text-[11px] font-extrabold text-ink transition-colors hover:border-negative hover:bg-negative-soft hover:text-negative-ink"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                {t('settingsPage.account.signOut')}
              </button>
            </SettingRow>

            <p className="flex items-start gap-2 px-5 py-3.5 text-[11px] leading-relaxed text-ink-soft sm:px-6">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              {t('settingsPage.account.privacyNote')}
            </p>
          </Section>

          {/* ---------- About ---------- */}
          <section
            id="about"
            aria-labelledby="about-title"
            className="card relative scroll-mt-24 overflow-hidden p-5 sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 end-[-2rem] h-56 w-56 rounded-full bg-highlight blur-3xl"
            />
            <div className="relative">
              <h2 id="about-title" className="sr-only">
                {t('settingsPage.about.title')}
              </h2>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <EduFanorWordmark className="w-36 text-ink sm:w-40" />
                <span className="chip border border-line bg-canvas text-ink-soft">
                  <Info className="h-3 w-3 text-primary" aria-hidden="true" />
                  {t('settingsPage.about.version')}
                </span>
              </div>
              <p className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-ink-soft">
                {t('settingsPage.about.eyebrow')}
              </p>

              <p className="mt-3 max-w-2xl text-xs leading-relaxed text-ink-soft sm:text-[13px]">
                {t('settingsPage.about.desc')}
              </p>

              <dl className="mt-4 grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-canvas p-3.5">
                  <dt className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
                    <GraduationCap className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {t('settingsPage.about.purposeLabel')}
                  </dt>
                  <dd className="mt-1 text-xs font-semibold leading-relaxed text-ink">
                    {t('settingsPage.about.purposeValue')}
                  </dd>
                </div>
                <div className="rounded-xl border border-line bg-canvas p-3.5">
                  <dt className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
                    <Languages className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {t('settingsPage.about.languagesLabel')}
                  </dt>
                  <dd className="mt-1 text-xs font-semibold leading-relaxed text-ink">
                    {t('settingsPage.about.languagesValue')}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-soft">
                  <ShieldCheck
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-positive"
                    aria-hidden="true"
                  />
                  {t('settingsPage.about.disclaimer')}
                </p>
                <Link
                  to="/about"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-line bg-canvas px-4 py-2 text-[11px] font-extrabold text-ink transition-colors hover:border-line-strong hover:bg-highlight"
                >
                  {t('settingsPage.about.learnMore')}
                  <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
