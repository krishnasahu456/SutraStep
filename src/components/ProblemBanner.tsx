import { Moon, Sun } from 'lucide-react';
import {
  MAX_TURNS,
  PRACTICE_ARRAY,
  PRACTICE_TARGET,
  UI_COPY,
} from '../data/conceptCard';
import { getEffectiveMaxHints } from '../logic/tutorStateMachine';
import type { Language, ThemeMode } from '../types/tutor';

interface ProblemBannerProps {
  language: Language;
  theme: ThemeMode;
  turns: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  activeTab: 'tutor' | 'simulator';
  onTabChange: (tab: 'tutor' | 'simulator') => void;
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

  return (
    <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm md:sticky md:top-0 md:z-30">
      <div className="mx-auto max-w-[1360px] px-3 py-2 sm:px-6 sm:py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          {/* Brand Title + Logo Emblem + View Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs font-mono text-xs font-bold"
                aria-hidden="true"
              >
                ⟨/⟩
              </div>
              <div className="flex items-baseline gap-2.5 min-w-0">
                <h1 className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl">
                  {copy.brandTitle}
                </h1>
              </div>
            </div>

            {/* 2-Tab View Switcher */}
            <div
              role="tablist"
              aria-label="View switcher"
              className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'tutor'}
                onClick={() => onTabChange('tutor')}
                className={`min-h-[36px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'tutor'
                    ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {copy.tabTutor}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'simulator'}
                onClick={() => onTabChange('simulator')}
                className={`min-h-[36px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'simulator'
                    ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {copy.tabSimulator}
              </button>
            </div>
          </div>

          {/* Live Run Metrics (320px Unboxed Telemetry Strip) + Controls */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div
              className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[11px] sm:text-xs tabular-nums text-[var(--text-secondary)]"
              aria-live="polite"
              aria-label="Session progress counters"
            >
              <span title={`Turns used: ${turns} of ${MAX_TURNS}`}>
                {copy.turnLabel} {turns}/{MAX_TURNS} {turns === 0 ? '○○○' : turns === 1 ? '●○○' : turns === 2 ? '●●○' : '●●●'}
              </span>
              <span aria-hidden="true">·</span>
              <span title={`Hints used: ${hintsUsed} of ${maxHints}`}>
                {copy.hintsLabel} {hintsUsed}/{maxHints} {hintsUsed === 0 ? '○○' : '●○'}
              </span>
              <span aria-hidden="true">·</span>
              <span title={`Clarification used: ${clarificationUsed ? 1 : 0} of 1`}>
                {copy.clarifyLabel} {clarificationUsed ? 1 : 0}/1 {clarificationUsed ? '●' : '○'}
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
                className={`min-h-[36px] min-w-[44px] rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  language === 'en'
                    ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                aria-pressed={language === 'hi'}
                onClick={() => onToggleLanguage('hi')}
                className={`min-h-[36px] min-w-[44px] rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  language === 'hi'
                    ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                हिंदी
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? `Switch to ${copy.darkLabel} theme` : `Switch to ${copy.lightLabel} theme`}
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

        {/* Desktop Always-Visible Problem Strip (compact single line) */}
        <div className="mt-2 hidden items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-2 text-xs md:flex">
          <div className="flex items-center gap-2 font-mono tabular-nums text-[var(--text-secondary)]">
            <span className="font-sans font-medium text-[var(--text-primary)]">
              {copy.problemLabel}:
            </span>
            <span className="text-[var(--text-primary)]">
              [{PRACTICE_ARRAY.join(', ')}]
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span className="font-sans text-[var(--text-secondary)]">{copy.targetLabel}:</span>
            <span className="inline-flex items-center rounded-md bg-[var(--tutor-surface)] border border-[var(--accent)]/30 px-2 py-0.5 font-semibold text-[var(--accent)]">
              {PRACTICE_TARGET}
            </span>
            <span aria-hidden="true" className="text-[var(--text-secondary)]">·</span>
            <span className="text-[var(--text-secondary)]">{copy.indicesRangeLabel}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
