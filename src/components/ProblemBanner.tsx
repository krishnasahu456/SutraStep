import { Moon, Sun } from 'lucide-react';
import { m } from 'motion/react';
import {
  MAX_TURNS,
  PRACTICE_ARRAY,
  PRACTICE_TARGET,
  UI_COPY,
} from '../data/conceptCard';
import { getEffectiveMaxHints } from '../logic/tutorStateMachine';
import type { Language, ThemeMode } from '../types/tutor';

export type WorkspaceTab = 'tutor' | 'simulator' | 'architecture';

interface ProblemBannerProps {
  language: Language;
  theme: ThemeMode;
  turns: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onToggleLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
}

export function ProblemBanner({
  language,
  theme,
  turns,
  hintsUsed,
  clarificationUsed,
  activeTab,
  onTabChange,
  onToggleLanguage,
  onToggleTheme,
}: ProblemBannerProps) {
  const copy = UI_COPY[language];
  const maxHints = getEffectiveMaxHints(clarificationUsed);

  const tabs: Array<{ id: WorkspaceTab; label: string }> = [
    { id: 'tutor', label: copy.tabTutor },
    { id: 'simulator', label: copy.tabSimulator },
    { id: 'architecture', label: copy.tabArchitecture },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto max-w-[1360px] px-3 py-2 sm:px-6 sm:py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          {/* Brand Title + Custom 24x24 Binary Search Split-Box SVG Emblem */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-btn)] text-[var(--accent-fg)] shadow-xs"
              aria-hidden="true"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect
                  x="2"
                  y="6"
                  width="5"
                  height="12"
                  rx="1.5"
                  fill="currentColor"
                  fillOpacity="0.4"
                />
                <rect x="9.5" y="4" width="5" height="16" rx="1.5" fill="currentColor" />
                <rect
                  x="17"
                  y="6"
                  width="5"
                  height="12"
                  rx="1.5"
                  fill="currentColor"
                  fillOpacity="0.4"
                />
              </svg>
            </div>
            <div className="flex items-baseline gap-2 min-w-0">
              <h1 className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl">
                {copy.brandTitle}
              </h1>
              <span className="hidden text-xs text-[var(--text-secondary)] lg:inline">
                {copy.brandSubtitle}
              </span>
            </div>
          </div>

          {/* Live Run Metrics (320px Unboxed Telemetry Strip) + Language & Theme Controls */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div
              className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] sm:text-xs tabular-nums text-[var(--text-secondary)]"
              aria-live="polite"
              aria-label="Session progress counters"
            >
              <span title={`Turns used: ${turns} of ${MAX_TURNS}`}>
                {copy.turnLabel} {turns}/{MAX_TURNS}{' '}
                <span className="hidden min-[360px]:inline">
                  {turns === 0 ? '○○○' : turns === 1 ? '●○○' : turns === 2 ? '●●○' : '●●●'}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span title={`Hints used: ${hintsUsed} of ${maxHints}`}>
                {copy.hintsLabel} {hintsUsed}/{maxHints}{' '}
                <span className="hidden min-[360px]:inline">
                  {hintsUsed === 0 ? '○○' : hintsUsed === 1 ? '●○' : '●●'}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span title={`Clarification used: ${clarificationUsed ? 1 : 0} of 1`}>
                {copy.clarifyLabel} {clarificationUsed ? 1 : 0}/1{' '}
                <span className="hidden min-[360px]:inline">
                  {clarificationUsed ? '●' : '○'}
                </span>
              </span>
            </div>

            <div
              role="group"
              aria-label="Language toggle"
              className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-0.5"
            >
              <button
                type="button"
                aria-pressed={language === 'en'}
                onClick={() => onToggleLanguage('en')}
                className={`relative min-h-[36px] min-w-[44px] rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  language === 'en'
                    ? 'text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {language === 'en' && (
                  <m.span
                    layoutId="active-lang-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    className="absolute inset-0 rounded-md bg-[var(--accent-btn)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">English</span>
              </button>
              <button
                type="button"
                aria-pressed={language === 'hi'}
                onClick={() => onToggleLanguage('hi')}
                className={`relative min-h-[36px] min-w-[44px] rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  language === 'hi'
                    ? 'text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {language === 'hi' && (
                  <m.span
                    layoutId="active-lang-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    className="absolute inset-0 rounded-md bg-[var(--accent-btn)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">हिंदी</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'light'
                  ? `Switch to ${copy.darkLabel} theme`
                  : `Switch to ${copy.lightLabel} theme`
              }
              aria-pressed={theme === 'dark'}
              className="inline-flex min-h-[40px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{copy.darkLabel}</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{copy.lightLabel}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Navigation Switcher + Pinned Problem Bar */}
        <div className="mt-2 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-2 md:flex-row md:items-center md:justify-between">
          {/* 3-Tab View Switcher with Shared layoutId Pill */}
          <nav
            role="tablist"
            aria-label="Workspace views"
            className="flex flex-wrap w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-0.5 md:inline-flex md:w-auto"
          >
            {tabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onTabChange(tab.id)}
                  className={`relative flex-1 min-h-[36px] rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap sm:px-2.5 sm:text-xs md:flex-initial ${
                    isSelected
                      ? 'text-[var(--accent-fg)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isSelected && (
                    <m.span
                      layoutId="active-nav-tab"
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                      className="absolute inset-0 rounded-md bg-[var(--accent-btn)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Pinned Concept Card Array & Target Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs md:justify-end">
            <div className="flex items-center gap-1.5 font-mono tabular-nums text-[var(--text-secondary)]">
              <span className="hidden font-sans font-medium text-[var(--text-primary)] sm:inline">
                {copy.problemLabel}:
              </span>
              <span className="text-[11px] sm:text-xs text-[var(--text-primary)]">
                [{PRACTICE_ARRAY.join(', ')}]
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono tabular-nums">
              <span className="font-sans text-[11px] sm:text-xs text-[var(--text-secondary)]">
                {copy.targetLabel}:
              </span>
              <span className="inline-flex items-center rounded-md border border-[var(--accent)]/30 bg-[var(--tutor-surface)] px-2 py-0.5 font-semibold text-[var(--accent)]">
                {PRACTICE_TARGET}
              </span>
              <span aria-hidden="true" className="hidden text-[var(--text-secondary)] sm:inline">
                ·
              </span>
              <span className="hidden text-[var(--text-secondary)] sm:inline">
                {copy.indicesRangeLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
