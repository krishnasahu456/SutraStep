import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { m } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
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
  formula: string;
  comparisonEn: string;
  comparisonHi: string;
  done: boolean;
  foundIndex: number; // -1 if absent
  isTerminatedEmpty: boolean;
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
    const formula = `mid = floor((${low} + ${high}) / 2) = ${mid}`;

    if (midValue === target) {
      steps.push({
        stepIndex,
        low,
        high,
        mid,
        midValue,
        formula,
        comparisonEn: `array[${mid}] = ${midValue} == target ${target} -> Found at index ${mid}`,
        comparisonHi: `array[${mid}] = ${midValue} == target ${target} -> Index ${mid} par mil gaya!`,
        done: true,
        foundIndex: mid,
        isTerminatedEmpty: false,
      });
      break;
    } else if (midValue < target) {
      steps.push({
        stepIndex,
        low,
        high,
        mid,
        midValue,
        formula,
        comparisonEn: `array[${mid}] = ${midValue} < ${target} -> Target is larger, update low = mid + 1 = ${mid + 1}`,
        comparisonHi: `array[${mid}] = ${midValue} < ${target} -> Target bada hai, low = mid + 1 = ${mid + 1}`,
        done: false,
        foundIndex: -1,
        isTerminatedEmpty: false,
      });
      low = mid + 1;
    } else {
      steps.push({
        stepIndex,
        low,
        high,
        mid,
        midValue,
        formula,
        comparisonEn: `array[${mid}] = ${midValue} > ${target} -> Target is smaller, update high = mid - 1 = ${mid - 1}`,
        comparisonHi: `array[${mid}] = ${midValue} > ${target} -> Target chhota hai, high = mid - 1 = ${mid - 1}`,
        done: false,
        foundIndex: -1,
        isTerminatedEmpty: false,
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
      formula: `Loop terminates: low (${low}) > high (${high})`,
      comparisonEn: `low (${low}) > high (${high}): Search range is empty -> Return -1`,
      comparisonHi: `low (${low}) > high (${high}): Search range khatam -> -1 return karo`,
      done: true,
      foundIndex: -1,
      isTerminatedEmpty: true,
    });
  }

  return steps;
}

export function ExtensionSimulator({ language }: ExtensionSimulatorProps) {
  const copy = UI_COPY[language];
  const [selectedProbId, setSelectedProbId] = useState<string>(EXTENSION_PROBLEMS[0].id);
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const currentProb =
    EXTENSION_PROBLEMS.find((p) => p.id === selectedProbId) ?? EXTENSION_PROBLEMS[0];
  const steps = useMemo(() => simulateBinarySearch(currentProb), [currentProb]);
  const activeStep = steps[Math.min(currentStepIdx, steps.length - 1)];

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setIsPlaying(false);
      setCurrentStepIdx(steps.length - 1);
      return;
    }

    timerRef.current = setInterval(() => {
      setCurrentStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 900);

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

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (currentStepIdx >= steps.length - 1) {
      setCurrentStepIdx(0);
    }
    setIsPlaying(true);
  };

  const linearScanIndex = currentProb.array.findIndex((v) => v === currentProb.target);
  const linearCount = linearScanIndex === -1 ? currentProb.array.length : linearScanIndex + 1;
  const binaryInspections = steps.filter((s) => !s.isTerminatedEmpty).length;

  return (
    <section
      aria-labelledby="extension-sim-heading"
      className="flex flex-col gap-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-6"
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

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Section F extension cases">
          {EXTENSION_PROBLEMS.map((prob) => (
            <button
              key={prob.id}
              type="button"
              aria-pressed={selectedProbId === prob.id}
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
          <div className="font-mono font-semibold tabular-nums text-[var(--accent)]">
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
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--text-secondary)]">
          <span>
            Step {currentStepIdx + 1} / {steps.length}
          </span>
          <span className="font-mono tabular-nums text-[var(--text-primary)]">
            low = {activeStep.low}, high = {activeStep.high}
            {activeStep.mid >= 0 ? `, mid = ${activeStep.mid}` : ' (low > high)'}
          </span>
        </div>

        <div
          className="grid gap-1.5"
          style={{
            gridTemplateColumns: `repeat(${currentProb.array.length}, minmax(0, 1fr))`,
          }}
          role="list"
          aria-label="Extension Problem Array"
        >
          {currentProb.array.map((val, idx) => {
            const isMid = idx === activeStep.mid;
            const isOutOfBounds = idx < activeStep.low || idx > activeStep.high;

            let cellClass =
              'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]';
            if (isMid) {
              cellClass =
                activeStep.done && activeStep.foundIndex === idx
                  ? 'border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct)] font-bold'
                  : 'border-[var(--accent)] bg-[var(--tutor-surface)] text-[var(--accent)] font-bold';
            } else if (isOutOfBounds) {
              cellClass =
                'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)] opacity-45 line-through';
            }

            return (
              <m.div
                key={idx}
                layout
                role="listitem"
                className={`flex flex-col items-center justify-between rounded-lg border px-1 py-3 text-center transition-colors ${cellClass}`}
              >
                <span className="font-mono text-[10px] tabular-nums text-[var(--text-secondary)]">
                  [{idx}]
                </span>
                <span className="my-1 font-mono text-sm font-bold tabular-nums">{val}</span>
                <span className="h-4 font-mono text-[10px] uppercase">
                  {isMid ? 'mid' : isOutOfBounds ? '×' : ''}
                </span>
              </m.div>
            );
          })}
        </div>

        {/* Formula & Comparison Readout */}
        <div
          className={`space-y-1 rounded-lg border p-3 font-mono text-xs ${
            activeStep.isTerminatedEmpty
              ? 'border-[var(--status-hint)] bg-[var(--status-hint-bg)] text-[var(--status-hint)]'
              : activeStep.done && activeStep.foundIndex !== -1
                ? 'border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
          }`}
        >
          <div className="font-semibold">{activeStep.formula}</div>
          <div>{language === 'hi' ? activeStep.comparisonHi : activeStep.comparisonEn}</div>
        </div>
      </div>

      {/* Controls & Binary Search vs Linear Scan Comparison */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent-btn)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isPlaying ? copy.pauseReplay : copy.playReplay}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setCurrentStepIdx((s) => Math.max(0, s - 1));
            }}
            disabled={currentStepIdx === 0}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 text-[var(--text-primary)] disabled:opacity-40"
            aria-label={copy.stepPrev}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
            {currentStepIdx + 1}/{steps.length}
          </span>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setCurrentStepIdx((s) => Math.min(steps.length - 1, s + 1));
            }}
            disabled={currentStepIdx >= steps.length - 1}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 text-[var(--text-primary)] disabled:opacity-40"
            aria-label={copy.stepNext}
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

        <div className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
          <span>
            Binary Search: <strong className="text-[var(--status-correct)]">{binaryInspections} steps</strong>
          </span>
          <span className="mx-2">·</span>
          <span>
            Linear Scan: <strong>{linearCount} steps</strong>
          </span>
        </div>
      </div>
    </section>
  );
}
