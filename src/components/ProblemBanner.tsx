import { Menu, Moon, RotateCcw, Sun } from 'lucide-react';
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
  onToggleLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onStartNewRun: () => void;
  onOpenMobileSidebar: () => void;
}

export function ProblemBanner({
  language,
  theme,
  turns,
  hintsUsed,
  clarificationUsed,
  onToggleLanguage,
  onToggleTheme,
  onStartNewRun,
  onOpenMobileSidebar,
}: ProblemBannerProps) {
  const copy = UI_COPY[language];
  const isHi = language === 'hi';
  const maxHints = getEffectiveMaxHints(clarificationUsed);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
        {/* Left Zone: Mobile Menu + Breadcrumbs + Problem Target */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label={isHi ? 'नेविगेशन खोलें' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)] hover:border-[var(--accent)] lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <span className="truncate">
                {isHi
                  ? 'अभ्यास समस्या · क्रमबद्ध सरणी (9 तत्व) · 0-आधारित सूचकांक'
                  : 'Practice Problem · Sorted Array (9 elements) · 0-based indexing'}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
              <span className="truncate">[{PRACTICE_ARRAY.join(', ')}]</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[var(--status-correct-text)]">
                {copy.targetLabel} = {PRACTICE_TARGET}
              </span>
            </div>
          </div>
        </div>

        {/* Right Zone: Live Session Telemetry + Language Dropdown + Theme + Reset CTA */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="hidden sm:flex items-center gap-2 font-mono text-xs tabular-nums text-[var(--text-secondary)] pr-1"
            aria-live="polite"
            aria-label="Session progress counters"
          >
            <span>
              {copy.turnLabel} {turns}/{MAX_TURNS}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {copy.hintsLabel} {hintsUsed}/{maxHints}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {copy.clarifyLabel} {clarificationUsed ? 1 : 0}/1
            </span>
          </div>

          <label className="sr-only" htmlFor="language-select">
            {isHi ? 'भाषा चुनें' : 'Select language'}
          </label>
          <select
            id="language-select"
            aria-label="Language"
            value={language}
            onChange={(e) => onToggleLanguage(e.target.value as Language)}
            className="min-h-[38px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <option value="en">English</option>
            <option value="hi">हिंदी</option>
          </select>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'light'
                ? `Switch to ${copy.darkLabel} theme`
                : `Switch to ${copy.lightLabel} theme`
            }
            aria-pressed={theme === 'dark'}
            className="inline-flex min-h-[38px] min-w-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] whitespace-nowrap shrink-0"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">{copy.darkLabel}</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">{copy.lightLabel}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStartNewRun}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.startNewRunBtn}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
