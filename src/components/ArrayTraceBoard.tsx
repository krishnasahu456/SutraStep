import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import {
  PRACTICE_ARRAY,
  PRACTICE_TARGET,
  REFERENCE_ITERATIONS,
  UI_COPY,
} from '../data/conceptCard';
import type { Language, RunStatus, VerifiedSteps } from '../types/tutor';

interface ArrayTraceBoardProps {
  language: Language;
  status: RunStatus;
  verifiedSteps: VerifiedSteps;
}

export function ArrayTraceBoard({
  language,
  status,
  verifiedSteps,
}: ArrayTraceBoardProps) {
  const copy = UI_COPY[language];
  const [conceptOpen, setConceptOpen] = useState(false);
  // 0 means show all 3 revealed iterations; 1, 2, 3 focus a single iteration
  const [replayStep, setReplayStep] = useState<number>(3);

  const isRevealed = status === 'completed_revealed';
  const isCompletedCorrect = status === 'completed_correct';
  const showFullBoard = isRevealed || isCompletedCorrect;

  // Determine which iteration midpoints are allowed to show without leaking spoilers
  const showIter1 = showFullBoard ? replayStep >= 1 : verifiedSteps.hasIter1Mid4;
  const showIter2 = showFullBoard ? replayStep >= 2 : verifiedSteps.hasIter2Mid6;
  const showIter3 = showFullBoard ? replayStep >= 3 : verifiedSteps.hasIter3Mid5;

  const leftDiscarded = showFullBoard ? replayStep >= 1 : verifiedSteps.hasLowUpdate5;
  const rightDiscarded = showFullBoard ? replayStep >= 2 : verifiedSteps.hasHighUpdate5;

  const discoveryCheckpoints = [
    {
      id: 'bounds',
      label: copy.checkpointBoundsLabel,
      done: verifiedSteps.hasInitBounds,
    },
    {
      id: 'iter1',
      label: copy.checkpointIter1Label,
      done: verifiedSteps.hasIter1Mid4 && verifiedSteps.hasLowUpdate5,
    },
    {
      id: 'iter2',
      label: copy.checkpointIter2Label,
      done: verifiedSteps.hasIter2Mid6 && verifiedSteps.hasHighUpdate5,
    },
    {
      id: 'iter3',
      label: copy.checkpointIter3Label,
      done: verifiedSteps.hasIter3Mid5,
    },
    {
      id: 'count',
      label: copy.checkpointCountLabel,
      done: verifiedSteps.hasInspectedCount3,
    },
  ];

  // SVG coordinate helper: compact 380px width for crisp mobile readability, padLeft = 50 for axis labels
  const svgWidth = 380;
  const padLeft = 50;
  const padRight = 14;
  const usableWidth = svgWidth - padLeft - padRight;
  const colWidth = usableWidth / PRACTICE_ARRAY.length;
  const xCenter = (index: number) => padLeft + colWidth * index + colWidth / 2;

  return (
    <section
      aria-labelledby="array-board-heading"
      className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2
            id="array-board-heading"
            className="font-display text-base font-bold text-[var(--text-primary)] sm:text-lg"
          >
            {copy.arrayBoardTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {copy.arrayBoardSubtitle}
          </p>
        </div>
        <div className="font-mono text-xs font-semibold tabular-nums text-[var(--accent)]">
          {copy.targetLabel} = {PRACTICE_TARGET}
        </div>
      </div>

      {/* Mobile Problem Array Recap (hidden on md+ since desktop header shows it) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[var(--border-subtle)] py-2 text-xs md:hidden">
        <span className="font-mono tabular-nums text-[var(--text-primary)]">
          [{PRACTICE_ARRAY.join(', ')}]
        </span>
        <span className="font-mono text-[var(--text-secondary)]">{copy.indicesRangeLabel}</span>
      </div>

      {/* SVG Pointer Track */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2">
        <svg
          viewBox={`0 0 ${svgWidth} 144`}
          className="h-auto w-full"
          role="img"
          aria-labelledby="trace-svg-title trace-svg-desc"
        >
          <title id="trace-svg-title">Binary Search Midpoint and Range Trace</title>
          <desc id="trace-svg-desc">
            Visual track displaying verified middle indices and narrowed search bounds for array 3 through 56 targeting 31.
          </desc>

          {/* Column guides */}
          {PRACTICE_ARRAY.map((_, idx) => (
            <line
              key={`guide-${idx}`}
              x1={xCenter(idx)}
              y1={12}
              x2={xCenter(idx)}
              y2={122}
              stroke="var(--border-subtle)"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          ))}

          {/* Index axis at bottom */}
          {PRACTICE_ARRAY.map((_, idx) => (
            <text
              key={`idx-${idx}`}
              x={xCenter(idx)}
              y={136}
              textAnchor="middle"
              fill="var(--text-secondary)"
              fontSize="12"
              fontFamily="JetBrains Mono, monospace"
            >
              [{idx}]
            </text>
          ))}

          {/* Row 1: Iter 1 (low=0, high=8, mid=4) */}
          <text
            x={6}
            y={30}
            fill="var(--text-primary)"
            fontSize="12"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            Iter 1
          </text>
          {showIter1 ? (
            <g>
              <line
                x1={xCenter(0)}
                y1={26}
                x2={xCenter(8)}
                y2={26}
                stroke="var(--accent)"
                strokeWidth={2}
                opacity={0.5}
              />
              <circle cx={xCenter(4)} cy={26} r={10} fill="var(--accent)" />
              <text
                x={xCenter(4)}
                y={30}
                textAnchor="middle"
                fill="var(--accent-fg)"
                fontSize="11"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                23
              </text>
            </g>
          ) : (
            <text
              x={xCenter(4)}
              y={30}
              textAnchor="middle"
              fill="var(--text-secondary)"
              fontSize="12"
              fontFamily="DM Sans, sans-serif"
            >
              {copy.pendingTag}
            </text>
          )}

          {/* Row 2: Iter 2 (low=5, high=8, mid=6) */}
          <text
            x={6}
            y={66}
            fill="var(--text-primary)"
            fontSize="12"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            Iter 2
          </text>
          {showIter2 ? (
            <g>
              <line
                x1={xCenter(5)}
                y1={62}
                x2={xCenter(8)}
                y2={62}
                stroke="var(--status-hint)"
                strokeWidth={2}
                opacity={0.7}
              />
              <circle cx={xCenter(6)} cy={62} r={10} fill="var(--status-hint)" />
              <text
                x={xCenter(6)}
                y={66}
                textAnchor="middle"
                fill="var(--status-hint-fg)"
                fontSize="11"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                38
              </text>
            </g>
          ) : (
            <text
              x={xCenter(4)}
              y={66}
              textAnchor="middle"
              fill="var(--text-secondary)"
              fontSize="12"
              fontFamily="DM Sans, sans-serif"
            >
              —
            </text>
          )}

          {/* Row 3: Iter 3 (low=5, high=5, mid=5) */}
          <text
            x={6}
            y={102}
            fill="var(--text-primary)"
            fontSize="12"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            Iter 3
          </text>
          {showIter3 ? (
            <g>
              <circle cx={xCenter(5)} cy={98} r={10.5} fill="var(--status-correct)" />
              <text
                x={xCenter(5)}
                y={102}
                textAnchor="middle"
                fill="var(--status-correct-fg)"
                fontSize="11"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                31
              </text>
            </g>
          ) : (
            <text
              x={xCenter(4)}
              y={102}
              textAnchor="middle"
              fill="var(--text-secondary)"
              fontSize="12"
              fontFamily="DM Sans, sans-serif"
            >
              —
            </text>
          )}
        </svg>
      </div>

      {/* 9-Cell Interactive Array Grid */}
      <div className="grid grid-cols-9 gap-0.5 sm:gap-1.5" role="list" aria-label="Binary Search Array">
        {PRACTICE_ARRAY.map((val, idx) => {
          const isMid1 = showIter1 && idx === 4;
          const isMid2 = showIter2 && idx === 6;
          const isMid3 = showIter3 && idx === 5;
          const isDiscarded =
            (leftDiscarded && idx <= 4) || (rightDiscarded && idx >= 6);

          let cellClass =
            'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]';
          let roleNote = '';

          if (isMid3) {
            cellClass =
              'border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct)] font-bold';
            roleNote = 'm3';
          } else if (isMid2) {
            cellClass =
              'border-[var(--status-hint)] bg-[var(--status-hint-bg)] text-[var(--status-hint)] font-bold';
            roleNote = 'm2';
          } else if (isMid1) {
            cellClass =
              'border-[var(--accent)] bg-[var(--bg-muted)] text-[var(--accent)] font-bold';
            roleNote = 'm1';
          } else if (isDiscarded) {
            cellClass =
              'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)] line-through';
          }

          return (
            <div
              key={val}
              role="listitem"
              aria-label={`Index ${idx}, value ${val}${roleNote ? `, verified ${roleNote}` : ''}`}
              className={`flex flex-col items-center justify-between rounded-lg border px-0.5 py-2 text-center transition-colors sm:px-1 ${cellClass}`}
            >
              <span className="font-mono text-[10px] tabular-nums text-[var(--text-secondary)]">
                {idx}
              </span>
              <span className="my-0.5 font-mono text-xs font-semibold tabular-nums sm:text-sm">
                {val}
              </span>
              <span className="h-3.5 font-mono text-[9px] uppercase tracking-tight">
                {roleNote || (isDiscarded ? '×' : '')}
              </span>
            </div>
          );
        })}
      </div>

      {/* Verification Legend (unboxed text with · separators, zero spoilers for unverified steps) */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
        <span>
          <strong className="font-mono text-[var(--accent)]">m1</strong> ={' '}
          {showIter1 ? 'mid 4 (23)' : copy.iter1MidLabel}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-mono text-[var(--status-hint)]">m2</strong> ={' '}
          {showIter2 ? 'mid 6 (38)' : copy.iter2MidLabel}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-mono text-[var(--status-correct)]">m3</strong> ={' '}
          {showIter3 ? 'mid 5 (31)' : copy.iter3MidLabel}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-mono">×</strong> = {copy.discardedTag}
        </span>
      </div>

      {/* Spoiler-Free 5-Checkpoint Discovery Strip */}
      <div
        role="list"
        aria-label={copy.checkpointsAriaLabel}
        className="flex flex-wrap items-center gap-1.5"
      >
        {discoveryCheckpoints.map((cp) => (
          <div
            key={cp.id}
            role="listitem"
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
              cp.done
                ? 'border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]'
            }`}
          >
            {cp.done && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
            <span>{cp.label}</span>
          </div>
        ))}
      </div>

      {status === 'active' && (
        <p className="text-xs text-[var(--text-secondary)]">{copy.spoilerNote}</p>
      )}

      {/* Completed-Run Interactive Stepper, Reference Table & Efficiency Comparison */}
      {showFullBoard && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {copy.referenceTableTitle}
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setReplayStep((s) => Math.max(1, s - 1))}
                disabled={replayStep <= 1}
                aria-label={copy.stepPrev}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="px-2 font-mono text-xs tabular-nums text-[var(--text-primary)]">
                {copy.stepperLabel}: {replayStep}/3
              </span>
              <button
                type="button"
                onClick={() => setReplayStep((s) => Math.min(3, s + 1))}
                disabled={replayStep >= 3}
                aria-label={copy.stepNext}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <th className="py-1.5 pr-2 font-semibold">{copy.tableHeaderIter}</th>
                  <th className="py-1.5 pr-2 font-mono font-semibold">{copy.tableHeaderRange}</th>
                  <th className="py-1.5 pr-2 font-mono font-semibold">{copy.tableHeaderMid}</th>
                  <th className="py-1.5 font-semibold">{copy.tableHeaderUpdate}</th>
                </tr>
              </thead>
              <tbody>
                {REFERENCE_ITERATIONS.map((row) => {
                  const activeRow = row.iteration <= replayStep;
                  return (
                    <tr
                      key={row.iteration}
                      className={`border-b border-[var(--border-subtle)] last:border-none ${
                        activeRow ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] opacity-45'
                      }`}
                    >
                      <td className="py-2 pr-2 font-mono tabular-nums">{row.iteration}</td>
                      <td className="py-2 pr-2 font-mono tabular-nums">
                        {row.low}..{row.high}
                      </td>
                      <td className="py-2 pr-2 font-mono tabular-nums">
                        {row.mid} ({row.midValue})
                      </td>
                      <td className="py-2">
                        <div>{language === 'hi' ? row.comparisonHi : row.comparisonEn}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {language === 'hi' ? row.updateHi : row.updateEn}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 text-xs">
            <div className="font-semibold text-[var(--text-primary)]">
              {copy.comparisonTitle}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums">
              <span className="font-semibold text-[var(--status-correct)]">
                {copy.comparisonBinaryLabel}
              </span>
              <span aria-hidden="true" className="text-[var(--text-secondary)]">
                ·
              </span>
              <span className="text-[var(--text-secondary)]">
                {copy.comparisonLinearLabel}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Concept Card Reference Notes */}
      <div className="border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          aria-expanded={conceptOpen}
          onClick={() => setConceptOpen((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between text-left text-sm font-semibold text-[var(--text-primary)]"
        >
          <span>{copy.conceptCardToggle}</span>
          {conceptOpen ? (
            <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
          )}
        </button>
        {conceptOpen && (
          <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-secondary)]">
            <li>1. {copy.conceptCardRule1}</li>
            <li>2. {copy.conceptCardRule2}</li>
            <li>3. {copy.conceptCardRule3}</li>
            <li>4. {copy.conceptCardRule4}</li>
          </ul>
        )}
      </div>
    </section>
  );
}
