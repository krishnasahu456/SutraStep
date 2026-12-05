import { Code2, FlaskConical, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  runBoundedLogicLab,
  type LeftUpdateOption,
  type LogicLabCaseResult,
  type LogicLabConfig,
  type LoopConditionOption,
  type RightUpdateOption,
} from '../logic/sectionFLab';
import type { Language } from '../types/tutor';

export type SimStepAction = 'computing_mid' | 'found' | 'go_right' | 'go_left' | 'not_found';

interface CodeLogicLabProps {
  language: Language;
  activeStepAction: SimStepAction;
  activeStepFormula: string;
}

const JS_LINES = [
  'function binarySearch(arr, target) {',
  '  let low = 0, high = arr.length - 1;',
  '  while (low <= high) {',
  '    const mid = Math.floor((low + high) / 2);',
  '    if (arr[mid] === target) return mid;',
  '    else if (arr[mid] < target) low = mid + 1;',
  '    else high = mid - 1;',
  '  }',
  '  return -1;',
  '}',
] as const;

const PYTHON_LINES = [
  'def binary_search(arr, target):',
  '    low, high = 0, len(arr) - 1',
  '    while low <= high:',
  '        mid = (low + high) // 2',
  '        if arr[mid] == target: return mid',
  '        elif arr[mid] < target: low = mid + 1',
  '        else: high = mid - 1',
  '    return -1',
] as const;

export function CodeLogicLab({
  language,
  activeStepAction,
  activeStepFormula,
}: CodeLogicLabProps) {
  const isHi = language === 'hi';
  const [codeLang, setCodeLang] = useState<'js' | 'python'>('js');
  const [config, setConfig] = useState<LogicLabConfig>({
    loopCondition: 'low <= high',
    leftUpdate: 'low = mid + 1',
    rightUpdate: 'high = mid - 1',
  });
  const [results, setResults] = useState<LogicLabCaseResult[] | null>(null);

  const lines = codeLang === 'js' ? JS_LINES : PYTHON_LINES;

  const activeLineIndex = useMemo(() => {
    switch (activeStepAction) {
      case 'computing_mid':
        return 3;
      case 'found':
        return 4;
      case 'go_right':
        return 5;
      case 'go_left':
        return 6;
      case 'not_found':
        return codeLang === 'js' ? 8 : 7;
    }
  }, [activeStepAction, codeLang]);

  const passCount = results ? results.filter((r) => r.status === 'PASS').length : 0;

  return (
    <div className="grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-4 lg:grid-cols-12">
      {/* 1. Synchronized Line-by-Line Code Viewer (JS | Python) */}
      <div className="flex flex-col gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4 lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-editorial flex items-center gap-1.5 text-base font-bold text-[var(--text-primary)]">
            <Code2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>
              {isHi
                ? 'लाइव कोड व्यूअर (Synchronized Code View)'
                : 'Synchronized Code View'}
            </span>
          </h3>
          <div
            role="group"
            aria-label="Code language toggle"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={codeLang === 'js'}
              onClick={() => setCodeLang('js')}
              className={`min-h-[30px] rounded-md px-2.5 text-xs font-semibold transition-colors ${
                codeLang === 'js'
                  ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              JS
            </button>
            <button
              type="button"
              aria-pressed={codeLang === 'python'}
              onClick={() => setCodeLang('python')}
              className={`min-h-[30px] rounded-md px-2.5 text-xs font-semibold transition-colors ${
                codeLang === 'python'
                  ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Python
            </button>
          </div>
        </div>

        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
          {activeStepFormula}
        </div>

        <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 font-mono text-xs leading-relaxed">
          <code>
            {lines.map((line, idx) => {
              const isActive = idx === activeLineIndex;
              return (
                <div
                  key={`${codeLang}-${idx}`}
                  aria-current={isActive ? 'step' : undefined}
                  className={`flex items-center gap-2 rounded px-2 py-0.5 transition-colors ${
                    isActive
                      ? 'border-l-4 border-l-[var(--accent)] bg-[var(--tutor-surface)] font-semibold text-[var(--accent)]'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  <span className="w-4 shrink-0 select-none text-right text-[10px] tabular-nums text-[var(--text-secondary)]">
                    {idx + 1}
                  </span>
                  <span className="whitespace-pre">{line}</span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>

      {/* 2. Safe Bounded 6-Test-Case Logic Lab (ZERO eval) */}
      <div className="flex flex-col gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4 lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-editorial flex items-center gap-1.5 text-base font-bold text-[var(--text-primary)]">
              <FlaskConical className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>
                {isHi
                  ? '6-Test-Case लॉजिक लैब (Zero-Eval Bounded Lab)'
                  : '6-Test-Case Logic Lab (Bounded & Safe)'}
              </span>
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {isHi
                ? 'Loop condition और boundary updates बदलकर देखें कि कौन-सा bug infinite loop या off-by-one fail करता है।'
                : 'Swap loop condition or boundary updates to see which classic student bugs fail [8] or trigger a bounded infinite loop.'}
            </p>
          </div>
          {results && (
            <span
              className={`rounded-md border px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
                passCount === 6
                  ? 'border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct)]'
                  : 'border-[var(--status-hint)] bg-[var(--status-hint-bg)] text-[var(--status-hint)]'
              }`}
            >
              {passCount}/6 PASS
            </span>
          )}
        </div>

        {/* 3 Configurable Critical Lines */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="space-y-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {isHi ? '1. लूप शर्त (1. Loop Condition)' : '1. Loop Condition'}
            </div>
            <div className="flex flex-col gap-1">
              {(['low <= high', 'low < high'] as LoopConditionOption[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={config.loopCondition === opt}
                  onClick={() => setConfig((c) => ({ ...c, loopCondition: opt }))}
                  className={`min-h-[34px] rounded-md px-2 py-1 text-left font-mono text-xs font-semibold transition-colors ${
                    config.loopCondition === opt
                      ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                  }`}
                >
                  while ({opt})
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {isHi ? '2. यदि arr[mid] < target' : '2. If arr[mid] < target'}
            </div>
            <div className="flex flex-col gap-1">
              {(['low = mid + 1', 'low = mid'] as LeftUpdateOption[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={config.leftUpdate === opt}
                  onClick={() => setConfig((c) => ({ ...c, leftUpdate: opt }))}
                  className={`min-h-[34px] rounded-md px-2 py-1 text-left font-mono text-xs font-semibold transition-colors ${
                    config.leftUpdate === opt
                      ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {isHi ? '3. यदि arr[mid] > target' : '3. If arr[mid] > target'}
            </div>
            <div className="flex flex-col gap-1">
              {(['high = mid - 1', 'high = mid'] as RightUpdateOption[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={config.rightUpdate === opt}
                  onClick={() => setConfig((c) => ({ ...c, rightUpdate: opt }))}
                  className={`min-h-[34px] rounded-md px-2 py-1 text-left font-mono text-xs font-semibold transition-colors ${
                    config.rightUpdate === opt
                      ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setResults(runBoundedLogicLab(config))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[var(--accent-btn)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isHi
                ? '6 Section F Test Cases चलाएँ (Run 6 Section F Test Cases)'
                : 'Run 6 Section F Test Cases'}
            </span>
          </button>
        </div>

        {results && (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-live="polite">
            {results.map((res) => (
              <li
                key={res.id}
                className="flex flex-col justify-between gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">{res.label}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      res.status === 'PASS'
                        ? 'bg-[var(--status-correct-bg)] text-[var(--status-correct)]'
                        : 'bg-[var(--status-hint-bg)] text-[var(--status-hint)]'
                    }`}
                  >
                    {res.status === 'INFINITE_LOOP' ? 'INFINITE LOOP' : res.status}
                  </span>
                </div>
                <div className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                  {res.arrayText} · target {res.target} · exp {res.expected} / got{' '}
                  {res.actual === null ? '∞' : res.actual}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {isHi ? res.reasonHi : res.reasonEn}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
