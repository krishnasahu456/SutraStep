import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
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
  const showIter1 = showFullBoard ? (isRevealed ? replayStep >= 1 : true) : verifiedSteps.hasIter1Mid4;
  const showIter2 = showFullBoard ? (isRevealed ? replayStep >= 2 : true) : verifiedSteps.hasIter2Mid6;
  const showIter3 = showFullBoard ? (isRevealed ? replayStep >= 3 : true) : verifiedSteps.hasIter3Mid5;

  const leftDiscarded = showFullBoard
    ? isRevealed
      ? replayStep >= 1
      : true
    : verifiedSteps.hasLowUpdate5;
  const rightDiscarded = showFullBoard
    ? isRevealed
      ? replayStep >= 2
      : true
    : verifiedSteps.hasHighUpdate5;

  // SVG coordinate helper: padLeft = 64 for left axis labels ("Iter 1", "Iter 2", "Iter 3")
  const svgWidth = 560;
  const padLeft = 64;
  const padRight = 20;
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
        <span className="font-mono text-[var(--text-secondary)]">0..8</span>
      </div>

      {/* SVG Pointer Track */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2">
        <svg
          viewBox={`0 0 ${svgWidth} 138`}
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
              y2={126}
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
              y={134}
              textAnchor="middle"
              fill="var(--text-secondary)"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              [{idx}]
            </text>
          ))}

          {/* Row 1: Iter 1 (low=0, high=8, mid=4) */}
          <text
            x={8}
            y={30}
            fill="var(--text-primary)"
            fontSize="11"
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
              <circle cx={xCenter(4)} cy={26} r={9} fill="var(--accent)" />
              <text
                x={xCenter(4)}
                y={30}
                textAnchor="middle"
                fill="var(--accent-fg)"
                fontSize="10"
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
              fontSize="11"
              fontFamily="DM Sans, sans-serif"
            >
              {copy.pendingTag}
            </text>
          )}

          {/* Row 2: Iter 2 (low=5, high=8, mid=6) */}
          <text
            x={8}
            y={66}
            fill="var(--text-primary)"
            fontSize="11"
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
              <circle cx={xCenter(6)} cy={62} r={9} fill="var(--status-hint)" />
              <text
                x={xCenter(6)}
                y={66}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="10"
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
              fontSize="11"
              fontFamily="DM Sans, sans-serif"
            >
              —
            </text>
          )}

          {/* Row 3: Iter 3 (low=5, high=5, mid=5) */}
          <text
            x={8}
            y={102}
            fill="var(--text-primary)"
            fontSize="11"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            Iter 3
          </text>
          {showIter3 ? (
            <g>
              <circle cx={xCenter(5)} cy={98} r={10} fill="var(--status-correct)" />
              <text
                x={xCenter(5)}
                y={102}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="10"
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
              fontSize="11"
              fontFamily="DM Sans, sans-serif"
            >
              —
            </text>
          )}
        </svg>
      </div>

      {/* 9-Cell Interactive Array Grid */}
      <div className="grid grid-cols-9 gap-1 sm:gap-1.5" role="list" aria-label="Binary Search Array">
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
              'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)] opacity-55';
          }

          return (
            <div
              key={val}
              role="listitem"
              aria-label={`Index ${idx}, value ${val}${roleNote ? `, verified ${roleNote}` : ''}`}
              className={`flex flex-col items-center justify-between rounded-lg border px-1 py-2 text-center transition-colors ${cellClass}`}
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
          {showIter1 ? 'mid 4 (23)' : 'Iter 1 mid'}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-mono text-[var(--status-hint)]">m2</strong> ={' '}
          {showIter2 ? 'mid 6 (38)' : 'Iter 2 mid'}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-mono text-[var(--status-correct)]">m3</strong> ={' '}
          {showIter3 ? 'mid 5 (31)' : 'Iter 3 mid'}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-mono">×</strong> = {copy.discardedTag}
        </span>
      </div>

      {status === 'active' && (
        <p className="text-xs text-[var(--text-secondary)]">{copy.spoilerNote}</p>
      )}

      {/* Post-Reveal Interactive Stepper & Reference Table */}
      {isRevealed && (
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
                  <th className="py-1.5 pr-2 font-semibold">Iter</th>
                  <th className="py-1.5 pr-2 font-mono font-semibold">low..high</th>
                  <th className="py-1.5 pr-2 font-mono font-semibold">mid</th>
                  <th className="py-1.5 font-semibold">Update</th>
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
