import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { m } from 'motion/react';
import { useMemo, useState, type DragEvent } from 'react';
import {
  GFG_STEPS,
  MAX_INPUT_CHARS,
  MISCONCEPTION_LABELS,
  QUICK_CHECK_CHIPS,
  SAMPLE_PRESETS,
  STUDENT_PERSONAS,
  UI_COPY,
  UNDERSTANDING_LABEL_DISPLAY,
} from '../data/conceptCard';
import { scrubPII } from '../logic/inputGuard';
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
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [taskReminderOpen, setTaskReminderOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dropWarning, setDropWarning] = useState<string | null>(null);
  const [judgeResults, setJudgeResults] = useState<JudgeScenarioResult[] | null>(null);
  const [activeGfgStep, setActiveGfgStep] = useState<1 | 2 | 3 | 4>(4);

  const isCompleted = state.status !== 'active';
  const piiPreview = useMemo(() => scrubPII(draft), [draft]);

  const fivePointMission = useMemo(
    () => [
      {
        id: 'bounds',
        text:
          language === 'hi'
            ? 'शुरुआती low और high indices बताएँ'
            : 'Initial low and high indices',
        done: state.verifiedSteps.hasInitBounds,
      },
      {
        id: 'mids',
        text:
          language === 'hi'
            ? 'हर iteration का mid index और array[mid] मान लिखें'
            : 'mid index and array[mid] value at each iteration',
        done:
          state.verifiedSteps.hasIter1Mid4 &&
          state.verifiedSteps.hasIter2Mid6 &&
          state.verifiedSteps.hasIter3Mid5,
      },
      {
        id: 'updates',
        text:
          language === 'hi'
            ? 'हर तुलना के बाद low या high कैसे update होता है'
            : 'How low or high updates after each comparison',
        done: state.verifiedSteps.hasLowUpdate5 && state.verifiedSteps.hasHighUpdate5,
      },
      {
        id: 'final',
        text:
          language === 'hi'
            ? 'Target 31 किस final index पर मिलता है'
            : 'Final index where target 31 is found',
        done: state.verifiedSteps.hasIter3Mid5,
      },
      {
        id: 'count',
        text:
          language === 'hi'
            ? 'कुल कितने middle elements जाँचे गए (total inspected)'
            : 'Total number of middle elements inspected',
        done: state.verifiedSteps.hasInspectedCount3,
      },
    ],
    [language, state.verifiedSteps],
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
      ? 'border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct)]'
      : state.summary?.label === 'Developing'
        ? 'border-[var(--status-hint)] bg-[var(--status-hint-bg)] text-[var(--status-hint)]'
        : 'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)]';

  return (
    <section
      aria-labelledby="dialogue-heading"
      className="flex flex-col rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-5"
    >
      {/* Header + Live Source Indicator */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <h2
          id="dialogue-heading"
          className="font-editorial text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl"
        >
          {copy.dialogueTitle}
        </h2>
        <div
          aria-live="polite"
          className={`text-xs font-medium ${
            state.lastSource === 'live_gemini'
              ? 'text-[var(--status-correct)]'
              : state.lastSource === 'offline_fallback'
                ? 'text-[var(--status-hint)]'
                : 'text-[var(--text-secondary)]'
          }`}
        >
          {statusLine}
        </div>
      </div>

      {/* Scrollable Dialogue Stream */}
      <div className="my-4 flex-1 space-y-4 overflow-y-auto pr-0.5">
        {state.messages.length === 0 && !optimisticMessage ? (
          <div className="space-y-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4">
            {/* GeeksforGeeks 4-Step Interactive Visual Guide */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-[var(--accent-btn)] text-[10px] font-bold text-white">
                    GFG
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                    {language === 'hi'
                      ? '4-चरणीय दृश्य संकल्पना गाइड (GFG Visual Guide)'
                      : '4-Step Visual Learning Funnel (GFG Guide)'}
                  </span>
                </div>
                <span className="text-[11px] font-mono font-medium text-[var(--text-secondary)]">
                  Step {activeGfgStep}/4
                </span>
              </div>

              {/* 4-Step Tab Navigation */}
              <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="tablist">
                {GFG_STEPS.map((gfg) => {
                  const isActive = activeGfgStep === gfg.step;
                  return (
                    <button
                      key={gfg.step}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveGfgStep(gfg.step)}
                      className={`flex min-h-[44px] flex-col items-center justify-center rounded-md border px-2 py-1.5 text-center transition-all ${
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--accent)]/10 font-bold text-[var(--accent)] shadow-xs ring-1 ring-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="text-xs font-semibold leading-tight">
                        {language === 'hi' ? gfg.shortLabelHi : gfg.shortLabelEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Step Panel */}
              <div className="mt-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-xs">
                {activeGfgStep === 1 && (
                  <div className="space-y-2">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {language === 'hi' ? GFG_STEPS[0].titleHi : GFG_STEPS[0].titleEn}
                    </div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      {language === 'hi' ? GFG_STEPS[0].descriptionHi : GFG_STEPS[0].descriptionEn}
                    </p>
                    <div className="mt-2 space-y-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 font-mono text-[11px]">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[var(--text-secondary)]">
                        <span>Linear Scan (एक-एक करके):</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">
                          6 checks (3 → 8 → 12 → 17 → 23 → 31)
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[var(--text-secondary)]">
                        <span>Binary Search (द्वि-आधारी):</span>
                        <span className="font-bold text-[var(--status-correct)]">
                          3 checks (mid=4: 23 → mid=6: 38 → mid=5: 31)
                        </span>
                      </div>
                      <div className="pt-1 text-center font-sans font-semibold text-[var(--accent)]">
                        ⚡ {language === 'hi' ? GFG_STEPS[0].keyVisualHi : GFG_STEPS[0].keyVisualEn}
                      </div>
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveGfgStep(2)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded bg-[var(--accent-btn)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                      >
                        <span>{language === 'hi' ? 'अगला: दृष्टिकोण (Step 2)' : 'Next: Intuition (Step 2)'}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {activeGfgStep === 2 && (
                  <div className="space-y-2">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {language === 'hi' ? GFG_STEPS[1].titleHi : GFG_STEPS[1].titleEn}
                    </div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      {language === 'hi' ? GFG_STEPS[1].descriptionHi : GFG_STEPS[1].descriptionEn}
                    </p>
                    <div className="mt-2 space-y-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 font-mono text-[11px]">
                      <div className="text-[var(--text-secondary)]">
                        <strong>Pass 1:</strong> 0..8 (9 items) → inspect mid 4 (23 &lt; 31) →{' '}
                        <span className="font-bold text-red-500">Discard 0..4 (5 items cut!)</span>
                      </div>
                      <div className="text-[var(--text-secondary)]">
                        <strong>Pass 2:</strong> 5..8 (4 items) → inspect mid 6 (38 &gt; 31) →{' '}
                        <span className="font-bold text-red-500">Discard 6..8 (3 items cut!)</span>
                      </div>
                      <div className="text-[var(--text-secondary)]">
                        <strong>Pass 3:</strong> 5..5 (1 item) → inspect mid 5 (31 == 31) →{' '}
                        <span className="font-bold text-[var(--status-correct)]">
                          Target Match at index 5!
                        </span>
                      </div>
                      <div className="pt-1 text-center font-sans font-semibold text-[var(--accent)]">
                        ✂️ {language === 'hi' ? GFG_STEPS[1].keyVisualHi : GFG_STEPS[1].keyVisualEn}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveGfgStep(1)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{language === 'hi' ? 'पिछला (Step 1)' : 'Back (Step 1)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveGfgStep(3)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded bg-[var(--accent-btn)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                      >
                        <span>{language === 'hi' ? 'अगला: कलन विधि (Step 3)' : 'Next: Algorithm (Step 3)'}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {activeGfgStep === 3 && (
                  <div className="space-y-2">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {language === 'hi' ? GFG_STEPS[2].titleHi : GFG_STEPS[2].titleEn}
                    </div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      {language === 'hi' ? GFG_STEPS[2].descriptionHi : GFG_STEPS[2].descriptionEn}
                    </p>
                    <div className="mt-2 space-y-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 font-mono text-[11px]">
                      <div>
                        • <strong>Rule 1 (Mid):</strong>{' '}
                        <code className="text-[var(--text-primary)]">mid = floor((low + high) / 2)</code>
                      </div>
                      <div>
                        • <strong>Rule 2 (Boundary):</strong>{' '}
                        <code className="text-[var(--text-primary)]">
                          array[mid] &lt; target ? low = mid + 1 : high = mid - 1
                        </code>
                      </div>
                      <div>
                        • <strong>Rule 3 (Stop):</strong>{' '}
                        <code className="text-[var(--text-primary)]">
                          array[mid] == target || low &gt; high
                        </code>
                      </div>
                      <div className="pt-1 text-center font-sans font-semibold text-[var(--accent)]">
                        🎯 {language === 'hi' ? GFG_STEPS[2].keyVisualHi : GFG_STEPS[2].keyVisualEn}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveGfgStep(2)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{language === 'hi' ? 'पिछला (Step 2)' : 'Back (Step 2)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveGfgStep(4)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded bg-[var(--accent-btn)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                      >
                        <span>{language === 'hi' ? 'मिशन पर जाएँ (Step 4)' : 'Go to Mission (Step 4)'}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {activeGfgStep === 4 && (
                  <div className="space-y-1">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {language === 'hi' ? GFG_STEPS[3].titleHi : GFG_STEPS[3].titleEn}
                    </div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      {language === 'hi' ? GFG_STEPS[3].descriptionHi : GFG_STEPS[3].descriptionEn}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Crisp 3-Step Visual Strip Problem Card (Zero Answer Spoilers) */}
            <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4 shadow-xs text-xs">
              {/* Step 1: The Question */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold uppercase tracking-wider text-[var(--accent)]">
                    {copy.practiceTaskTitle}
                  </span>
                  <span className="rounded bg-[var(--bg-muted)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                    0-indexed · Length 9
                  </span>
                </div>
                <p className="mt-1 text-[var(--text-secondary)] leading-relaxed">
                  {language === 'hi' ? (
                    <>
                      <strong className="text-[var(--text-primary)]">प्रश्न:</strong> क्रमबद्ध सरणी{' '}
                      <code className="font-mono font-semibold text-[var(--text-primary)]">
                        [3, 8, 12, 17, 23, 31, 38, 42, 56]
                      </code>{' '}
                      में लक्ष्य <code className="font-mono font-bold text-[var(--accent)]">31</code> की खोज चरणबद्ध तरीके से समझाएँ।
                    </>
                  ) : (
                    <>
                      <strong className="text-[var(--text-primary)]">Question:</strong> Explain step-by-step how Binary Search locates target{' '}
                      <code className="font-mono font-bold text-[var(--accent)]">31</code> in sorted array{' '}
                      <code className="font-mono font-semibold text-[var(--text-primary)]">
                        [3, 8, 12, 17, 23, 31, 38, 42, 56]
                      </code>.
                    </>
                  )}
                </p>
              </div>

              {/* Step 2: 3 Visual Rules (GFG-style mini tiles) */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-[11px]">
                {/* Mini Tile 1: Bounds */}
                <div className="flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2.5">
                  <span className="text-[9px] uppercase font-bold text-[var(--text-secondary)]">
                    {language === 'hi' ? '1. प्रारंभिक सीमा' : '1. Initialize'}
                  </span>
                  <span className="font-bold text-[var(--text-primary)] mt-1">
                    [low=0 .. high=n-1]
                  </span>
                </div>

                {/* Mini Tile 2: Mid Calculation */}
                <div className="flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2.5">
                  <span className="text-[9px] uppercase font-bold text-[var(--text-secondary)]">
                    {language === 'hi' ? '2. मध्य गणना' : '2. Compute Mid'}
                  </span>
                  <span className="font-bold text-[var(--text-primary)] mt-1">
                    mid = floor((low+high)/2)
                  </span>
                </div>

                {/* Mini Tile 3: Halving Rule */}
                <div className="flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2.5">
                  <span className="text-[9px] uppercase font-bold text-[var(--text-secondary)]">
                    {language === 'hi' ? '3. विभाजन नियम' : '3. Halving Rule'}
                  </span>
                  <span className="font-semibold text-[var(--text-primary)] mt-1 text-[10px]">
                    [██░░] &lt; Go Right (low=mid+1) | &gt; Go Left (high=mid-1)
                  </span>
                </div>
              </div>

              {/* Step 3: Your 5-Point Checklist as Compact Horizontal Check-Pills */}
              <div className="border-t border-[var(--border-subtle)] pt-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  <span>
                    {language === 'hi'
                      ? 'अभ्यास कार्य — शामिल करने योग्य 5 बिंदु:'
                      : 'Practice Task — 5 Things to Include:'}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                    {completedMissionCount}/5
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {fivePointMission.map((item) => (
                    <span
                      key={item.id}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                        item.done
                          ? 'border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct)] font-bold'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <span className="font-mono">{item.done ? '✓' : '○'}</span>
                      <span>{item.text}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Unified 3-Card Presets Row with Student Persona Tags */}
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.presetsPrompt}
                </span>
                <span className="text-[10px] text-[var(--text-secondary)] font-mono">
                  {language === 'hi' ? '3 एकीकृत प्रारूप' : '3 unified presets'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {/* Preset 1: Linear-Scan Trap (Aarav) */}
                <button
                  key="preset-1-aarav"
                  type="button"
                  onClick={() => {
                    setDropWarning(null);
                    onDraftChange(SAMPLE_PRESETS[0].text);
                  }}
                  className="flex min-h-[52px] flex-col items-start justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-left transition-all hover:border-[var(--accent)] hover:shadow-xs"
                >
                  <div className="flex items-center justify-between w-full gap-1">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      {language === 'hi' ? SAMPLE_PRESETS[0].shortLabelHi : SAMPLE_PRESETS[0].shortLabelEn}
                    </span>
                    <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:text-amber-300">
                      {language === 'hi' ? 'आरव (1st-Yr)' : 'Aarav (1st-Yr)'}
                    </span>
                  </div>
                  <span className="mt-1 text-[11px] text-[var(--text-secondary)] line-clamp-2">
                    {language === 'hi' ? 'रैखिक खोज जाल: 3..31 एक-एक करके' : 'Linear-scan trap checking 3..31 sequentially'}
                  </span>
                </button>

                {/* Preset 2: Partial Trace (Priya) */}
                <button
                  key="preset-2-priya"
                  type="button"
                  onClick={() => {
                    setDropWarning(null);
                    onDraftChange(SAMPLE_PRESETS[1].text);
                  }}
                  className="flex min-h-[52px] flex-col items-start justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-left transition-all hover:border-[var(--accent)] hover:shadow-xs"
                >
                  <div className="flex items-center justify-between w-full gap-1">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      {language === 'hi' ? SAMPLE_PRESETS[1].shortLabelHi : SAMPLE_PRESETS[1].shortLabelEn}
                    </span>
                    <span className="rounded bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-bold text-sky-700 dark:text-sky-300">
                      {language === 'hi' ? 'प्रिया (प्लेसमेंट)' : 'Priya (Prep)'}
                    </span>
                  </div>
                  <span className="mt-1 text-[11px] text-[var(--text-secondary)] line-clamp-2">
                    {language === 'hi' ? 'आंशिक ट्रेस: बिना सीमा अद्यतन के' : 'Partial trace without boundary updates'}
                  </span>
                </button>

                {/* Preset 3: Complete Trace */}
                <button
                  key="preset-3-complete"
                  type="button"
                  onClick={() => {
                    setDropWarning(null);
                    onDraftChange(SAMPLE_PRESETS[2].text);
                  }}
                  className="flex min-h-[52px] flex-col items-start justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-left transition-all hover:border-[var(--accent)] hover:shadow-xs"
                >
                  <div className="flex items-center justify-between w-full gap-1">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      {language === 'hi' ? SAMPLE_PRESETS[2].shortLabelHi : SAMPLE_PRESETS[2].shortLabelEn}
                    </span>
                    <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                      {language === 'hi' ? 'सटीक हल' : 'Verified'}
                    </span>
                  </div>
                  <span className="mt-1 text-[11px] text-[var(--text-secondary)] line-clamp-2">
                    {language === 'hi' ? 'संपूर्ण 3-पुनरावृत्ति ट्रेस' : 'Complete 3-iteration verified trace'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]" aria-live="polite">
            {state.messages.map((turn) => (
              <m.div
                key={turn.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="flex gap-3 py-4 first:pt-0 last:pb-0"
              >
                {/* Annotated Lab Margin Index */}
                <div
                  aria-hidden="true"
                  className="hidden sm:flex sm:w-10 shrink-0 flex-col items-end pr-2 pt-0.5 font-mono text-2xl font-bold leading-none tabular-nums text-[var(--border-subtle)] select-none"
                >
                  {String(turn.turnNumber).padStart(2, '0')}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  {/* Learner Attempt Card */}
                  <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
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

                  {/* Tutor Response Card (Prussian Blue border-l-2 + Newsreader Editorial Serif) */}
                  <div className="rounded-md border border-[var(--border-subtle)] border-l-2 border-l-[var(--accent)] bg-[var(--tutor-surface)] p-3.5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[var(--accent)]">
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
                        className="inline-flex min-h-[36px] min-w-[44px] items-center justify-center gap-1 rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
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
                    <p className="font-editorial mt-2 text-[15px] leading-relaxed text-[var(--text-primary)]">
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

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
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
                    className="rounded-md border border-[var(--border-subtle)] border-l-2 border-l-[var(--accent)] bg-[var(--tutor-surface)] p-3.5 shadow-xs"
                  >
                    <div className="font-editorial text-xs font-semibold text-[var(--accent)]">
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
            transition={{ duration: 0.22 }}
            role="region"
            aria-labelledby="summary-heading"
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id="summary-heading"
                className="font-editorial text-lg font-bold text-[var(--text-primary)]"
              >
                {copy.summaryHeading}
              </h3>
              <span
                className={`inline-flex items-center rounded-sm border px-2.5 py-1 text-xs font-bold ${summaryStyle}`}
              >
                {UNDERSTANDING_LABEL_DISPLAY[state.summary.label][language]}
              </span>
            </div>

            <div className="font-editorial mt-3 space-y-2.5 text-[15px]">
              <div>
                <div className="font-sans text-xs font-semibold text-[var(--text-secondary)]">
                  {copy.evidenceHeading}
                </div>
                <p className="mt-0.5 text-[var(--text-primary)]">{state.summary.evidence}</p>
              </div>
              <div>
                <div className="font-sans text-xs font-semibold text-[var(--text-secondary)]">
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
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-btn)] px-3 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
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
                  className="min-h-[36px] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
                >
                  {language === 'hi' ? preset.shortLabelHi : preset.shortLabelEn}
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
                            ? 'font-medium text-[var(--status-correct)]'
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
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent-btn)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? copy.submittingBtn : copy.submitBtn}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={onShowSolution}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-transparent px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {copy.showSolutionBtn}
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
              <button
                type="button"
                onClick={onStartNewRun}
                className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.startNewRunBtn}</span>
              </button>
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
                    {language === 'hi' ? chip.labelHi : chip.labelEn}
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
                            ? 'text-[var(--status-correct)]'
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
