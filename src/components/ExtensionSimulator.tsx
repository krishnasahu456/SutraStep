import { Play, Pause, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { EXTENSION_PROBLEMS, UI_COPY, type ExtensionProblem } from '../data/conceptCard';
import type { Language } from '../types/tutor';

interface ExtensionSimulatorProps {
  language: Language;
}

interface SimStep {
  stepIndex: number;
  low: number;
  high: number;
  mid: number;
  midValue: number;
  comparison: string;
  discardedSide: 'left' | 'right' | 'none';
  done: boolean;
  foundIndex: number; // -1 if absent
}

function simulateBinarySearch(prob: ExtensionProblem): SimStep[] {
  const steps: SimStep[] = [];
  const arr = prob.array;
  const target = prob.target;
  let low = 0;
  let high = arr.length - 1;
  let stepIndex = 0;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midValue = arr[mid];
    let discardedSide: 'left' | 'right' | 'none' = 'none';
    let done = false;
    let foundIndex = -1;

    if (midValue === target) {
      done = true;
      foundIndex = mid;
      steps.push({
        stepIndex,
        low,
        high,
        mid,
        midValue,
        comparison: `arr[${mid}] = ${midValue} == target ${target} (Found at index ${mid})`,
        discardedSide: 'none',
        done,
        foundIndex,
      });
      break;
    } else if (midValue < target) {
      discardedSide = 'left';
      steps.push({
        stepIndex,
        low,
        high,
        mid,
        midValue,
        comparison: `arr[${mid}] = ${midValue} < target ${target} (target is larger, low = mid + 1)`,
        discardedSide,
        done: false,
        foundIndex: -1,
      });
      low = mid + 1;
    } else {
      discardedSide = 'right';
      steps.push({
        stepIndex,
        low,
        high,
        mid,
        midValue,
        comparison: `arr[${mid}] = ${midValue} > target ${target} (target is smaller, high = mid - 1)`,
        discardedSide,
        done: false,
        foundIndex: -1,
      });
      high = mid - 1;
    }
    stepIndex += 1;
  }

  if (steps.length === 0 || !steps[steps.length - 1].done) {
    steps.push({
      stepIndex,
      low,
      high,
      mid: -1,
      midValue: -1,
      comparison: `low (${low}) > high (${high}): Target absent, returns -1`,
      discardedSide: 'none',
      done: true,
      foundIndex: -1,
    });
  }

  return steps;
}

export function ExtensionSimulator({ language }: ExtensionSimulatorProps) {
  const copy = UI_COPY[language];
  const [selectedProbId, setSelectedProbId] = useState<string>(EXTENSION_PROBLEMS[0].id);
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const currentProb = EXTENSION_PROBLEMS.find((p) => p.id === selectedProbId) ?? EXTENSION_PROBLEMS[0];
  const steps = simulateBinarySearch(currentProb);
  const activeStep = steps[Math.min(currentStepIdx, steps.length - 1)];

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const intervalMs = prefersReduced ? 1500 : 900;

    timerRef.current = setInterval(() => {
      setCurrentStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, steps.length]);

  const handleProblemChange = (id: string) => {
    setIsPlaying(false);
    setSelectedProbId(id);
    setCurrentStepIdx(0);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIdx(0);
  };

  // Linear scan steps count for comparison
  const linearScanSteps = currentProb.array.findIndex((v) => v === currentProb.target);
  const linearCount = linearScanSteps === -1 ? currentProb.array.length : linearScanSteps + 1;

  return (
    <section
      aria-labelledby="extension-sim-heading"
      className="flex flex-col gap-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="extension-sim-heading"
            className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl"
          >
            {copy.extensionSimulatorTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {copy.extensionSimulatorSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {EXTENSION_PROBLEMS.map((prob) => (
            <button
              key={prob.id}
              type="button"
              onClick={() => handleProblemChange(prob.id)}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedProbId === prob.id
                  ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {language === 'hi' ? prob.titleHi : prob.titleEn}
            </button>
          ))}
        </div>
      </div>

      {/* Problem Details Card */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-mono tabular-nums text-[var(--text-primary)]">
            <strong>Array:</strong> [{currentProb.array.join(', ')}]
          </div>
          <div className="font-mono tabular-nums text-[var(--accent)] font-semibold">
            {copy.targetLabel}: {currentProb.target}
          </div>
          <div className="font-mono tabular-nums text-[var(--text-secondary)]">
            {copy.expectedResultLabel}: {currentProb.expectedResult}
          </div>
        </div>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          {language === 'hi' ? currentProb.descriptionHi : currentProb.descriptionEn}
        </p>
      </div>

      {/* Interactive Array Visualizer */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
          <span>Iteration {currentStepIdx + 1} of {steps.length}</span>
          <span className="font-mono">low: {activeStep.low}, high: {activeStep.high}, mid: {activeStep.mid}</span>
        </div>

        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-7" role="list" aria-label="Extension Problem Array">
          {currentProb.array.map((val, idx) => {
            const isMid = idx === activeStep.mid;
            const isOutOfBounds = idx < activeStep.low || idx > activeStep.high;

            let cellClass = 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]';
            if (isMid) {
              cellClass = activeStep.done && activeStep.foundIndex === idx
                ? 'border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct)] font-bold'
                : 'border-[var(--accent)] bg-[var(--tutor-surface)] text-[var(--accent)] font-bold';
            } else if (isOutOfBounds) {
              cellClass = 'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)] opacity-40 line-through';
            }

            return (
              <div
                key={idx}
                role="listitem"
                className={`flex flex-col items-center justify-between rounded-lg border px-1 py-3 text-center transition-colors ${cellClass}`}
              >
                <span className="font-mono text-[10px] tabular-nums text-[var(--text-secondary)]">
                  [{idx}]
                </span>
                <span className="my-1 font-mono text-sm font-bold tabular-nums">
                  {val}
                </span>
                <span className="h-4 font-mono text-[10px] uppercase">
                  {isMid ? 'mid' : isOutOfBounds ? '×' : ''}
                </span>
              </div>
            );
          })}
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]">
          {activeStep.comparison}
        </div>
      </div>

      {/* Controls & O(log n) vs O(n) Comparison */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent-btn)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            {isPlaying ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
            <span>{isPlaying ? copy.pauseReplay : copy.playReplay}</span>
          </button>
          <button
            type="button"
            onClick={() => setCurrentStepIdx((s) => Math.max(0, s - 1))}
            disabled={currentStepIdx === 0}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 text-[var(--text-primary)] disabled:opacity-40"
            aria-label="Previous step"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
            {currentStepIdx + 1}/{steps.length}
          </span>
          <button
            type="button"
            onClick={() => setCurrentStepIdx((s) => Math.min(steps.length - 1, s + 1))}
            disabled={currentStepIdx >= steps.length - 1}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 text-[var(--text-primary)] disabled:opacity-40"
            aria-label="Next step"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div className="font-mono text-xs text-[var(--text-secondary)]">
          <span>Binary Search steps: <strong>{steps.length}</strong></span>
          <span className="mx-2">·</span>
          <span>Linear Scan: <strong>{linearCount} steps</strong></span>
        </div>
      </div>
    </section>
  );
}
