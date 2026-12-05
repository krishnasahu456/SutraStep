import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { m } from 'motion/react';
import { useMemo, useState, type DragEvent } from 'react';
import {
  MAX_INPUT_CHARS,
  MAX_TURNS,
  MISCONCEPTION_LABELS,
  QUICK_CHECK_CHIPS,
  SAMPLE_PRESETS,
  UI_COPY,
  UNDERSTANDING_LABEL_DISPLAY,
} from '../data/conceptCard';
import { scrubPII } from '../logic/inputGuard';
import { getEffectiveMaxHints } from '../logic/tutorStateMachine';
import { runSixVerificationChecks } from '../logic/verificationChecks';
import type {
  CompletedRunRecord,
  JudgeScenarioResult,
  Language,
  RunState,
  TutorAction,
} from '../types/tutor';

interface TutorDialogueProps {
  language: Language;
  state: RunState;
  history: CompletedRunRecord[];
  draft: string;
  isSubmitting: boolean;
  optimisticMessage: string | null;
  speakingTurnId: string | null;
  onDraftChange: (value: string) => void;
  onSubmitAttempt: (overrideText?: string) => void;
  onShowSolution: () => void;
  onStartNewRun: () => void;
  onCopySummary: () => Promise<boolean>;
  onDownloadSummary: () => void;
  onSpeakText: (turnId: string, text: string) => void;
}

function getActionBadgeText(action: TutorAction, language: Language): string {
  if (language === 'hi') {
    switch (action) {
      case 'SUMMARY_CORRECT':
        return 'सही निष्कर्ष';
      case 'CLARIFY':
        return 'स्पष्टीकरण प्रश्न';
      case 'HINT_1':
        return 'संकेत 1';
      case 'HINT_2':
        return 'संकेत 2';
      case 'REDIRECT':
        return 'पुनः मार्गदर्शन';
      case 'REVEAL_SOLUTION':
        return 'पूर्ण हल';
    }
  }
  switch (action) {
    case 'SUMMARY_CORRECT':
      return 'Confirmed Trace';
    case 'CLARIFY':
      return 'Clarification';
    case 'HINT_1':
      return 'Hint 1';
    case 'HINT_2':
      return 'Hint 2';
    case 'REDIRECT':
      return 'Guided Redirect';
    case 'REVEAL_SOLUTION':
      return 'Worked Solution';
  }
}

export function TutorDialogue({
  language,
  state,
  history,
  draft,
  isSubmitting,
  optimisticMessage,
  speakingTurnId,
  onDraftChange,
  onSubmitAttempt,
  onShowSolution,
  onStartNewRun,
  onCopySummary,
  onDownloadSummary,
  onSpeakText,
}: TutorDialogueProps) {
  const copy = UI_COPY[language];
  const isHi = language === 'hi';
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(true);
  const [taskReminderOpen, setTaskReminderOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dropWarning, setDropWarning] = useState<string | null>(null);
  const [judgeResults, setJudgeResults] = useState<JudgeScenarioResult[] | null>(null);

  const isCompleted = state.status !== 'active';
  const piiPreview = useMemo(() => scrubPII(draft), [draft]);
  const maxHints = getEffectiveMaxHints(state.clarificationUsed);

  const fivePointMission = useMemo(
    () => [
      {
        id: 'bounds',
        text: isHi
          ? 'प्रारंभिक low और high सूचकांक बताएँ'
          : 'Initial low and high indices',
        done: state.verifiedSteps.hasInitBounds,
      },
      {
        id: 'mids',
        text: isHi
          ? 'प्रत्येक चरण का mid सूचकांक और array[mid] मान लिखें'
          : 'mid index and array[mid] value at each iteration',
        done:
          state.verifiedSteps.hasIter1Mid4 &&
          state.verifiedSteps.hasIter2Mid6 &&
          state.verifiedSteps.hasIter3Mid5,
      },
      {
        id: 'updates',
        text: isHi
          ? 'प्रत्येक तुलना के पश्चात् low या high कैसे अद्यतन होता है'
          : 'How low or high updates after each comparison',
        done: state.verifiedSteps.hasLowUpdate5 && state.verifiedSteps.hasHighUpdate5,
      },
      {
        id: 'final',
        text: isHi
          ? 'लक्ष्य 31 किस अंतिम सूचकांक पर मिलता है'
          : 'Final index where target 31 is found',
        done: state.verifiedSteps.hasIter3Mid5,
      },
      {
        id: 'count',
        text: isHi
          ? 'कुल कितने मध्य तत्वों की जाँच की गई (total inspected)'
          : 'Total number of middle elements inspected',
        done: state.verifiedSteps.hasInspectedCount3,
      },
    ],
    [isHi, state.verifiedSteps],
  );
  const completedMissionCount = fivePointMission.filter((item) => item.done).length;

  const starterTemplates = [
    'low=_, high=_',
    'mid=floor((_+_)/2)',
    'update low/high=_',
  ] as const;

  const blankTraceTable = [
    'Iter 1: low=_, high=_, mid=_, array[mid]=_, update=_',
    'Iter 2: low=_, high=_, mid=_, array[mid]=_, update=_',
    'Iter 3: low=_, high=_, mid=_, array[mid]=_, update=_',
  ].join('\n');

  const appendTemplate = (tpl: string, multiline = false) => {
    setDropWarning(null);
    const separator = draft.length === 0 ? '' : multiline ? '\n' : /\s$/.test(draft) ? '' : ' ';
    onDraftChange(`${draft}${separator}${tpl}`);
  };

  const handleCopyClick = async () => {
    const ok = await onCopySummary();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDrop = (e: DragEvent<HTMLTextAreaElement>) => {
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      e.preventDefault();
      setDropWarning(copy.fileDropError);
    }
  };

  const statusLine =
    state.lastSource === 'live_gemini'
      ? `${copy.liveStatusBadge}${state.lastModelUsed ? ` · ${state.lastModelUsed}` : ''}${
          state.lastLatencyMs !== null ? ` · ${state.lastLatencyMs} ms` : ''
        }`
      : state.lastSource === 'offline_fallback'
        ? `${copy.fallbackStatusBadge}${
            state.lastErrorDetails ? ` (${state.lastErrorDetails.slice(0, 72)})` : ''
          }`
        : copy.idleStatusBadge;

  const summaryStyle =
    state.summary?.label === 'Demonstrated Understanding'
      ? 'border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]'
      : state.summary?.label === 'Developing'
        ? 'border-[var(--status-hint)] bg-[var(--status-hint-bg)] text-[var(--status-hint)]'
        : 'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)]';

  return (
    <section
      aria-labelledby="dialogue-heading"
      className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-5"
    >
      {/* Socratic Tutor Session Header */}
      <div className="flex flex-col gap-1 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="dialogue-heading"
            className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl"
          >
            {isHi ? 'सोक्रेटिक ट्यूटर सत्र' : 'Socratic Tutor Session'}
          </h2>
          <div
            aria-live="polite"
            className={`text-xs font-medium ${
              state.lastSource === 'live_gemini'
                ? 'text-[var(--status-correct-text)]'
                : state.lastSource === 'offline_fallback'
                  ? 'text-[var(--status-hint)]'
                  : 'text-[var(--text-secondary)]'
            }`}
          >
            {statusLine}
          </div>
        </div>
        <div className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
          {isHi
            ? `प्रयास ${state.turns} में से ${MAX_TURNS} · संकेत ${state.hintsUsed} में से ${maxHints} · स्पष्टीकरण ${state.clarificationUsed ? 'प्रयुक्त (1/1)' : 'उपलब्ध (0/1)'}`
            : `Turn ${state.turns} of ${MAX_TURNS} · Hints ${state.hintsUsed} of ${maxHints} · Clarification ${state.clarificationUsed ? 'used (1/1)' : 'available (0/1)'}`}
        </div>
      </div>

      {/* Scrollable Dialogue Stream */}
      <div className="my-4 flex-1 space-y-4 overflow-y-auto pr-0.5">
        {state.messages.length === 0 && !optimisticMessage ? (
          <div className="space-y-4">
            {/* 5-Point Question Box */}
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold uppercase tracking-wider text-[var(--accent)]">
                  {copy.practiceTaskTitle}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                  {isHi ? '0-आधारित · कुल 9 तत्व' : '0-indexed · Length 9'}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                {isHi ? (
                  <>
                    क्रमबद्ध सरणी{' '}
                    <code className="font-mono font-semibold text-[var(--accent)]">
                      [3, 8, 12, 17, 23, 31, 38, 42, 56]
                    </code>{' '}
                    में लक्ष्य{' '}
                    <code className="font-mono font-bold text-[var(--status-correct-text)]">31</code>{' '}
                    की खोज Binary Search चरणबद्ध रूप से कैसे करता है, यह समझाएँ।
                  </>
                ) : (
                  <>
                    Explain step-by-step how Binary Search locates target{' '}
                    <code className="font-mono font-bold text-[var(--status-correct-text)]">31</code>{' '}
                    in sorted array{' '}
                    <code className="font-mono font-semibold text-[var(--accent)]">
                      [3, 8, 12, 17, 23, 31, 38, 42, 56]
                    </code>
                    .
                  </>
                )}
              </p>

              <div className="border-t border-[var(--border-subtle)] pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      {isHi
                        ? 'आपकी व्याख्या में शामिल होने योग्य बिंदु'
                        : 'What your explanation should cover'}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {isHi
                        ? 'अभ्यास कार्य — शामिल करने योग्य 5 बिंदु'
                        : 'Practice Task — 5 Things to Include'}
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-[var(--accent)]">
                    {completedMissionCount}/5
                  </span>
                </div>

                <ol className="space-y-1.5">
                  {fivePointMission.map((item, idx) => (
                    <li
                      key={item.id}
                      className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                        item.done
                          ? 'bg-[var(--status-correct-bg)] font-semibold text-[var(--status-correct-text)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="font-mono font-bold tabular-nums text-[var(--accent)]">
                        {item.done ? '✓' : `${idx + 1}.`}
                      </span>
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Sample Presets Accordion */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <button
                type="button"
                aria-expanded={presetsOpen}
                onClick={() => setPresetsOpen((v) => !v)}
                className="flex min-h-[42px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
              >
                <span>
                  {isHi
                    ? 'परीक्षण हेतु नमूना उत्तर डालें (Insert sample attempt)'
                    : 'Insert sample attempt for testing'}
                </span>
                {presetsOpen ? (
                  <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
                )}
              </button>

              {presetsOpen && (
                <div className="grid grid-cols-1 gap-2 border-t border-[var(--border-subtle)] p-3 sm:grid-cols-3">
                  {SAMPLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setDropWarning(null);
                        onDraftChange(preset.text);
                      }}
                      className="flex min-h-[56px] flex-col items-start justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2.5 text-left transition-all hover:border-[var(--accent)]"
                    >
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {isHi ? preset.shortLabelHi : preset.shortLabelEn}
                      </span>
                      <span className="mt-1 text-[11px] text-[var(--text-secondary)] line-clamp-2">
                        {isHi ? preset.tagHi : preset.tagEn}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]" aria-live="polite">
            {state.messages.map((turn) => (
              <m.div
                key={turn.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className="flex gap-3 py-4 first:pt-0 last:pb-0"
              >
                <div
                  aria-hidden="true"
                  className="hidden sm:flex sm:w-10 shrink-0 flex-col items-end pr-2 pt-0.5 font-mono text-2xl font-bold leading-none tabular-nums text-[var(--border-subtle)] select-none"
                >
                  {String(turn.turnNumber).padStart(2, '0')}
                </div>

                <div className="min-w-0 flex-1 space-y-2.5">
                  {/* Learner Attempt Card */}
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        {copy.turnLabel} {turn.turnNumber}/3
                      </span>
                      <div className="flex items-center gap-2">
                        {turn.redactionsCount > 0 && (
                          <span>
                            {turn.redactionsCount} {copy.piiMaskedBadge}
                          </span>
                        )}
                        <span>{turn.timestampIst}</span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-sm text-[var(--text-primary)] whitespace-pre-wrap">
                      {turn.learnerText}
                    </p>
                  </div>

                  {/* Tutor Response Card (clean all-around border, zero border-l-4 stripe) */}
                  <div className="rounded-lg border border-[var(--accent)]/35 bg-[var(--tutor-surface)] p-3.5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[var(--accent)]">
                          {getActionBadgeText(turn.actionTaken, language)}
                        </span>
                        <span aria-hidden="true" className="text-[var(--text-secondary)]">
                          ·
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {turn.source === 'live_gemini'
                            ? copy.aiEstimateTag
                            : turn.source === 'deterministic_local'
                              ? copy.conceptCardCheckTag
                              : copy.offlineFallbackTag}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSpeakText(turn.id, turn.tutorReply)}
                        aria-label={
                          speakingTurnId === turn.id ? copy.stopAudioBtn : copy.readAloudBtn
                        }
                        className="inline-flex min-h-[36px] min-w-[44px] items-center justify-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                      >
                        {speakingTurnId === turn.id ? (
                          <>
                            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{copy.stopAudioBtn}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{copy.readAloudBtn}</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-primary)]">
                      {turn.tutorReply}
                    </p>
                  </div>
                </div>
              </m.div>
            ))}

            {/* 0ms Optimistic Turn Bubble & Concept Card Evaluation Skeleton */}
            {isSubmitting && optimisticMessage !== null && (
              <m.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="flex gap-3 py-4 first:pt-0 last:pb-0"
              >
                <div
                  aria-hidden="true"
                  className="hidden sm:flex sm:w-10 shrink-0 flex-col items-end pr-2 pt-0.5 font-mono text-2xl font-bold leading-none tabular-nums text-[var(--border-subtle)] select-none"
                >
                  {String(state.turns + 1).padStart(2, '0')}
                </div>

                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        {copy.turnLabel} {state.turns + 1}/3
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[var(--text-primary)] whitespace-pre-wrap">
                      {optimisticMessage}
                    </p>
                  </div>

                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-lg border border-[var(--accent)]/35 bg-[var(--tutor-surface)] p-3.5 shadow-xs"
                  >
                    <div className="text-xs font-semibold text-[var(--accent)]">
                      {copy.evaluatingConceptCard}
                    </div>
                    <div className="mt-2.5 space-y-2">
                      <div className="h-3 w-11/12 animate-pulse rounded-sm bg-[var(--border-subtle)]" />
                      <div className="h-3 w-3/4 animate-pulse rounded-sm bg-[var(--border-subtle)]" />
                    </div>
                  </div>
                </div>
              </m.div>
            )}
          </div>
        )}

        {/* Understanding Summary Card */}
        {state.summary && (
          <m.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            role="region"
            aria-labelledby="summary-heading"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id="summary-heading"
                className="font-display text-lg font-bold text-[var(--text-primary)]"
              >
                {copy.summaryHeading}
              </h3>
              <span
                className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-bold ${summaryStyle}`}
              >
                {UNDERSTANDING_LABEL_DISPLAY[state.summary.label][language]}
              </span>
            </div>

            <div className="mt-3 space-y-2.5 text-[15px]">
              <div>
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.evidenceHeading}
                </div>
                <p className="mt-0.5 text-[var(--text-primary)]">{state.summary.evidence}</p>
              </div>
              <div>
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.nextStepHeading}
                </div>
                <p className="mt-0.5 text-[var(--text-primary)]">{state.summary.nextStep}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={handleCopyClick}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[var(--status-correct)]" aria-hidden="true" />
                    <span>{copy.copiedBtn}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>{copy.copySummaryBtn}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onDownloadSummary}
                aria-label="Download study summary as text file"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>.txt</span>
              </button>

              <button
                type="button"
                onClick={onStartNewRun}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#6366F1] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6D28D9]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{copy.startNewRunBtn}</span>
              </button>
            </div>
          </m.div>
        )}
      </div>

      {/* Non-Overlapping Input Footer (Hidden cleanly on run completion) */}
      {!isCompleted && (
        <div className="shrink-0 space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
          {state.messages.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setDropWarning(null);
                    onDraftChange(preset.text);
                  }}
                  className="min-h-[34px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                >
                  {isHi ? preset.shortLabelHi : preset.shortLabelEn}
                </button>
              ))}
            </div>
          )}

          <div>
            {state.messages.length > 0 && (
              <div className="mb-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-1.5">
                <button
                  type="button"
                  aria-expanded={taskReminderOpen}
                  onClick={() => setTaskReminderOpen((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 text-left text-[11px] font-semibold text-[var(--text-primary)]"
                >
                  <span>
                    {copy.practiceTaskChecklistToggle} ({completedMissionCount}/5)
                  </span>
                  {taskReminderOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                  )}
                </button>
                {taskReminderOpen && (
                  <ul className="mt-1.5 space-y-1 border-t border-[var(--border-subtle)] pt-1.5 text-[11px]">
                    {fivePointMission.map((item, idx) => (
                      <li
                        key={item.id}
                        className={`flex items-center gap-1.5 ${
                          item.done
                            ? 'font-medium text-[var(--status-correct-text)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        <span className="font-mono">{item.done ? '✓' : `${idx + 1}.`}</span>
                        <span>{item.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="learner-reasoning"
                className="text-xs font-semibold text-[var(--text-primary)]"
              >
                {copy.inputLabel}
              </label>
              <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                {draft.length}/{MAX_INPUT_CHARS} {copy.charLimitLabel}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                {copy.starterChipsLabel}
              </span>
              {starterTemplates.map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => appendTemplate(tpl)}
                  className="min-h-[32px] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] disabled:opacity-50"
                >
                  {tpl}
                </button>
              ))}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => appendTemplate(blankTraceTable, true)}
                className="min-h-[32px] rounded-md border border-[var(--accent)]/40 bg-[var(--tutor-surface)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent)] transition-colors hover:border-[var(--accent)] disabled:opacity-50"
              >
                {copy.traceTableChipLabel}
              </button>
            </div>

            <textarea
              id="learner-reasoning"
              rows={4}
              maxLength={MAX_INPUT_CHARS}
              disabled={isSubmitting}
              value={draft}
              onChange={(e) => {
                setDropWarning(null);
                onDraftChange(e.target.value);
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isSubmitting) {
                  e.preventDefault();
                  onSubmitAttempt();
                }
              }}
              onDrop={handleDrop}
              placeholder={copy.inputPlaceholder}
              className="mt-1.5 w-full resize-y rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] disabled:cursor-not-allowed disabled:opacity-60"
            />
            {piiPreview.totalRedactions > 0 && (
              <div
                aria-live="polite"
                className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-[var(--status-hint)]/40 bg-[var(--status-hint-bg)] px-2.5 py-1 text-xs font-medium text-[var(--status-hint)]"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {copy.privacyShieldPrefix} {piiPreview.totalRedactions} {copy.privacyShieldSuffix}
                </span>
              </div>
            )}
            {dropWarning && (
              <p role="alert" className="mt-1 text-xs font-medium text-[var(--status-alert)]">
                {dropWarning}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onSubmitAttempt()}
                aria-label={isSubmitting ? copy.submittingBtn : copy.submitBtn}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#6366F1] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                {isSubmitting
                  ? isHi
                    ? 'मूल्यांकन जारी है…'
                    : 'Submitting…'
                  : isHi
                    ? 'उत्तर जमा करें'
                    : 'Submit Response'}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={onShowSolution}
                aria-label={copy.showSolutionBtn}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-transparent px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                {isHi ? 'हल देखें' : 'Show Solution'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {draft.length > 0 && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => onDraftChange('')}
                  className="min-h-[44px] rounded-lg px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {copy.clearBtn}
                </button>
              )}
              <span className="hidden font-mono text-[11px] text-[var(--text-secondary)] md:inline">
                Ctrl+Enter
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible How the Tutor Evaluated This & Safety Drawer */}
      <div className="mt-4 border-t border-[var(--border-subtle)] pt-3 no-print">
        <button
          type="button"
          aria-expanded={safetyOpen}
          onClick={() => setSafetyOpen((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between text-left text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>{copy.safetyDrawerTitle}</span>
          </span>
          {safetyOpen ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {safetyOpen && (
          <div className="mt-2.5 space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-xs">
            <p className="text-[var(--text-secondary)]">{copy.promptSafetyNote}</p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <span className="font-semibold text-[var(--text-primary)]">
                  {copy.focusPatternLabel}{' '}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {MISCONCEPTION_LABELS[state.lastMisconception][language]}
                </span>
              </div>
              <div className="font-mono tabular-nums">
                <span className="font-sans font-semibold text-[var(--text-primary)]">
                  {copy.piiSummaryLabel}{' '}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {copy.phoneLabel} {state.lastRedactionSummary.phone} · {copy.aadhaarLabel}{' '}
                  {state.lastRedactionSummary.aadhaar} · {copy.emailLabel}{' '}
                  {state.lastRedactionSummary.email}
                </span>
              </div>
            </div>

            {!isCompleted && (
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CHECK_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => onDraftChange(chip.text)}
                    className="min-h-[36px] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    {isHi ? chip.labelHi : chip.labelEn}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-2">
              <button
                type="button"
                onClick={() => setJudgeResults(runSixVerificationChecks())}
                className="inline-flex min-h-[40px] items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                {copy.runJudgeChecksBtn}
              </button>

              {judgeResults && (
                <ul className="space-y-1">
                  {judgeResults.map((res) => (
                    <li
                      key={res.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                    >
                      <span className="font-medium text-[var(--text-primary)]">{res.title}</span>
                      <span
                        className={`font-mono font-bold ${
                          res.passed
                            ? 'text-[var(--status-correct-text)]'
                            : 'text-[var(--status-alert)]'
                        }`}
                      >
                        {res.passed ? 'PASS' : 'FAIL'} · {res.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {history.length > 0 && (
              <div className="border-t border-[var(--border-subtle)] pt-2">
                <div className="font-semibold text-[var(--text-primary)]">
                  {copy.recentRunsTitle}
                </div>
                <ul className="mt-1 space-y-1">
                  {history.map((item) => (
                    <li
                      key={item.runId}
                      className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]"
                    >
                      <span>{UNDERSTANDING_LABEL_DISPLAY[item.label][language]}</span>
                      <span className="font-mono tabular-nums">
                        {item.turnsUsed}/3 {copy.turnsWord} · {item.hintsUsed} {copy.hintsWord} ·{' '}
                        {item.completedAtIst}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
