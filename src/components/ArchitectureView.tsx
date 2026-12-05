import { ArrowRight, CheckCircle2, Cpu, Lock, ShieldCheck } from 'lucide-react';
import { m } from 'motion/react';
import { useState } from 'react';
import { UI_COPY } from '../data/conceptCard';
import { getEffectiveMaxHints } from '../logic/tutorStateMachine';
import { runSixVerificationChecks } from '../logic/verificationChecks';
import type { JudgeScenarioResult, Language, RunState } from '../types/tutor';

interface ArchitectureViewProps {
  language: Language;
  runState: RunState;
}

export function ArchitectureView({ language, runState }: ArchitectureViewProps) {
  const copy = UI_COPY[language];
  const [judgeResults, setJudgeResults] = useState<JudgeScenarioResult[] | null>(null);
  const isHi = language === 'hi';

  const maxHints = getEffectiveMaxHints(runState.clarificationUsed);
  const lastAction = runState.messages[runState.messages.length - 1]?.actionTaken ?? null;

  const isTurn1Active = runState.turns === 0 && runState.status === 'active';
  const isClarifyOrHint1 =
    runState.turns === 1 && runState.status === 'active';
  const isTurn2OrHint2 =
    runState.turns === 2 && runState.status === 'active';
  const isCompleted = runState.status !== 'active';

  const nodes = [
    {
      id: 'turn1',
      title: isHi ? 'Turn 1: Entry & Guard' : 'Turn 1: Entry & Guard',
      detail: isHi
        ? 'PII mask + Injection check + Concept checkpoint extract'
        : 'PII mask + Injection strip + Checkpoint extract',
      active: isTurn1Active,
      done: runState.turns >= 1,
    },
    {
      id: 'clarify_hint1',
      title: runState.clarificationUsed
        ? 'Clarify (Max 1 Hint Cap)'
        : 'Clarify / Hint 1',
      detail: isHi
        ? 'Agar Turn 1 pe Clarify hua toh total hints = 1 cap'
        : 'Turn-1 Clarify caps total hints at 1; Hint 1 targets misconception',
      active: isClarifyOrHint1,
      done: runState.turns >= 2 || isCompleted,
    },
    {
      id: 'turn2_hint2',
      title: 'Turn 2 -> Hint 2',
      detail: isHi
        ? 'Partial trace abhi bhi incomplete hai toh Hint 2 (bina spoil kiye)'
        : 'Remaining gaps trigger Hint 2 without spoiling future mids',
      active: isTurn2OrHint2,
      done: runState.turns >= 3 || isCompleted,
    },
    {
      id: 'terminal',
      title:
        runState.status === 'completed_correct'
          ? 'Summary Confirmed'
          : runState.status === 'completed_revealed'
            ? 'Worked Solution Revealed'
            : 'Turn 3 -> Summary / Reveal',
      detail: isHi
        ? '0 hints solve = Demonstrated Understanding · Turn 3 = Worked Solution'
        : '0-hint solve = Demonstrated Understanding · Turn 3 fail = Reveal',
      active: isCompleted,
      done: isCompleted,
    },
  ];

  return (
    <section
      aria-labelledby="architecture-heading"
      className="flex flex-col gap-5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2
            id="architecture-heading"
            className="font-editorial text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl"
          >
            {copy.architectureTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {copy.architectureSubtitle}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-1.5 font-mono text-xs tabular-nums text-[var(--text-primary)]">
          {isHi ? 'स्थिति (Status): ' : 'Status: '}
          {runState.status === 'completed_correct'
            ? isHi ? 'सत्यापित (Confirmed)' : 'Confirmed'
            : runState.status === 'completed_revealed'
              ? isHi ? 'हल दिखाया गया (Worked Solution Shown)' : 'Worked Solution Shown'
              : isHi ? 'प्रगति पर (In Progress)' : 'In Progress'} · {isHi ? 'टर्न' : 'Turn'} {runState.turns}/3 · {isHi ? 'संकेत' : 'Hints'} {runState.hintsUsed}/{maxHints}
          {lastAction ? ` · ${isHi ? 'अंतिम कदम (Last Step)' : 'Last Step'}: ${lastAction === 'SUMMARY_CORRECT' ? (isHi ? 'सत्यापित' : 'Confirmed') : lastAction === 'CLARIFY' ? (isHi ? 'स्पष्टीकरण' : 'Clarification') : lastAction === 'HINT_1' ? (isHi ? 'संकेत 1' : 'Hint 1') : lastAction === 'HINT_2' ? (isHi ? 'संकेत 2' : 'Hint 2') : lastAction === 'REDIRECT' ? (isHi ? 'पुनः मार्गदर्शन' : 'Guided Redirect') : lastAction === 'REVEAL_SOLUTION' ? (isHi ? 'पूर्ण हल' : 'Worked Solution') : lastAction}` : ''}
        </div>
      </div>

      {/* Live 3-Turn Socratic State Machine Diagram */}
      <div className="space-y-2.5">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
          <Cpu className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <span>
            {isHi
              ? 'Live 3-Turn Socratic State Machine'
              : 'Live 3-Turn Socratic State Machine'}
          </span>
        </h3>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
          {nodes.map((node, index) => (
            <div key={node.id} className="flex items-stretch gap-2">
              <m.div
                layout
                className={`flex flex-1 flex-col justify-between rounded-lg border p-3 transition-colors ${
                  node.active
                    ? 'border-[var(--accent)] bg-[var(--tutor-surface)] ring-1 ring-[var(--accent)]'
                    : node.done
                      ? 'border-[var(--status-correct)]/60 bg-[var(--status-correct-bg)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-muted)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-bold ${
                      node.active
                        ? 'text-[var(--accent)]'
                        : node.done
                          ? 'text-[var(--status-correct)]'
                          : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {node.title}
                  </span>
                  {node.active && (
                    <span className="rounded bg-[var(--accent-btn)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-fg)]">
                      LIVE
                    </span>
                  )}
                  {!node.active && node.done && (
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-[var(--status-correct)]"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="mt-1.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                  {node.detail}
                </p>
              </m.div>
              {index < nodes.length - 1 && (
                <div className="hidden items-center justify-center md:flex" aria-hidden="true">
                  <ArrowRight className="h-4 w-4 text-[var(--text-secondary)]" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Binary Search Concept Card & PII Security Pipeline */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Binary Search Concept Card
            </h3>
            <span className="font-mono text-[11px] font-semibold text-[var(--accent)]">
              Time: O(log n) · Space: O(1)
            </span>
          </div>
          <ol className="mt-2.5 space-y-1.5 text-xs text-[var(--text-secondary)]">
            <li>1. {copy.conceptCardRule1}</li>
            <li>2. {copy.conceptCardRule2}</li>
            <li>3. {copy.conceptCardRule3}</li>
            <li>4. {copy.conceptCardRule4}</li>
          </ol>
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
            <Lock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>
              {isHi
                ? 'Privacy & Prompt-Safety Pipeline'
                : 'Privacy & Prompt-Safety Pipeline'}
            </span>
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--text-secondary)]">
            <li>
              <strong>1. Browser PII Mask:</strong>{' '}
              {isHi
                ? 'Indian phone (+91/10-digit) -> 12-digit Aadhaar -> Email locally redact hote hain.'
                : 'Indian phone (+91/10-digit) -> 12-digit Aadhaar -> Email redacted before network calls.'}
            </li>
            <li>
              <strong>2. Untrusted Isolation:</strong>{' '}
              {isHi
                ? 'Override sentences strip hokar learner reasoning <untrusted_input> mein jaati hai.'
                : 'Injection overrides are stripped; study reasoning is wrapped in <untrusted_input>.'}
            </li>
            <li>
              <strong>3. Post-Agent Guard:</strong>{' '}
              {isHi
                ? 'Zod JSON schema + server allowedActions + TypeScript state machine spoiler block karti hai.'
                : 'Zod schema + allowedActions enum + TypeScript post-guard enforce turn/hint caps.'}
            </li>
          </ul>
        </div>
      </div>

      {/* 6 Verification Checks Harness */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>{copy.runJudgeChecksBtn}</span>
          </div>
          <button
            type="button"
            onClick={() => setJudgeResults(runSixVerificationChecks())}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[var(--accent-btn)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            {copy.runJudgeChecksBtn}
          </button>
        </div>

        {judgeResults && (
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {judgeResults.map((res) => (
              <li
                key={res.id}
                className="flex flex-col justify-between gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                <span className="font-semibold text-[var(--text-primary)]">{res.title}</span>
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
    </section>
  );
}
