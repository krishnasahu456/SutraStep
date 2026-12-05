import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Pin,
  Play,
} from 'lucide-react';
import { m } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  PRACTICE_ARRAY,
  PRACTICE_TARGET,
  REFERENCE_ITERATIONS,
  UI_COPY,
  getGamificationBadge,
} from '../data/conceptCard';
import type { Language, RunStatus, VerifiedSteps } from '../types/tutor';

interface ArrayTraceBoardProps {
  language: Language;
  status: RunStatus;
  verifiedSteps: VerifiedSteps;
  turns?: number;
  onInsertPins?: (text: string) => void;
}

export function ArrayTraceBoard({
  language,
  status,
  verifiedSteps,
  turns = 0,
  onInsertPins,
}: ArrayTraceBoardProps) {
  const copy = UI_COPY[language];
  const [conceptOpen, setConceptOpen] = useState(turns === 0);
  const [replayStep, setReplayStep] = useState<number>(3);
  const [isPlayingReplay, setIsPlayingReplay] = useState<boolean>(false);

  // Pin scratchpad state (when status === 'active')
  const [activePinTool, setActivePinTool] = useState<'low' | 'high' | 'mid' | null>('low');
  const [pinnedIndices, setPinnedIndices] = useState<{
    low: number | null;
    high: number | null;
    mid: number | null;
  }>({ low: null, high: null, mid: null });

  const replayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isRevealed = status === 'completed_revealed';
  const isCompletedCorrect = status === 'completed_correct';
  const showFullBoard = isRevealed || isCompletedCorrect;

  // Auto-advance replay stepper when isPlayingReplay is true (respects prefers-reduced-motion)
  useEffect(() => {
    if (!isPlayingReplay || !showFullBoard) {
      if (replayTimerRef.current) clearInterval(replayTimerRef.current);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setIsPlayingReplay(false);
      setReplayStep(3);
      return;
    }

    replayTimerRef.current = setInterval(() => {
      setReplayStep((prev) => {
        if (prev >= 3) {
          return 3;
        }
        return prev + 1;
      });
    }, 900);

    return () => {
      if (replayTimerRef.current) clearInterval(replayTimerRef.current);
    };
  }, [isPlayingReplay, showFullBoard]);

  useEffect(() => {
    if (replayStep >= 3 && isPlayingReplay) {
      setIsPlayingReplay(false);
    }
  }, [replayStep, isPlayingReplay]);

  const showIter1 = showFullBoard ? replayStep >= 1 : verifiedSteps.hasIter1Mid4;
  const showIter2 = showFullBoard ? replayStep >= 2 : verifiedSteps.hasIter2Mid6;
  const showIter3 = showFullBoard ? replayStep >= 3 : verifiedSteps.hasIter3Mid5;

  const leftDiscarded = showFullBoard ? replayStep >= 1 : verifiedSteps.hasLowUpdate5;
  const rightDiscarded = showFullBoard ? replayStep >= 2 : verifiedSteps.hasHighUpdate5;

  const isIter1Partial = verifiedSteps.hasIter1Mid4 && !verifiedSteps.hasLowUpdate5;
  const isIter2Partial = verifiedSteps.hasIter2Mid6 && !verifiedSteps.hasHighUpdate5;

  const discoveryCheckpoints = [
    {
      id: 'bounds',
      label: copy.checkpointBoundsLabel,
      done: verifiedSteps.hasInitBounds,
      partial: false,
    },
    {
      id: 'iter1',
      label: isIter1Partial
        ? language === 'hi'
          ? 'चरण 1 (mid सही — low अद्यतन करें)'
          : 'Iter 1 (mid ok — update low)'
        : copy.checkpointIter1Label,
      done: verifiedSteps.hasIter1Mid4 && verifiedSteps.hasLowUpdate5,
      partial: isIter1Partial,
    },
    {
      id: 'iter2',
      label: isIter2Partial
        ? language === 'hi'
          ? 'चरण 2 (mid सही — high अद्यतन करें)'
          : 'Iter 2 (mid ok — update high)'
        : copy.checkpointIter2Label,
      done: verifiedSteps.hasIter2Mid6 && verifiedSteps.hasHighUpdate5,
      partial: isIter2Partial,
    },
    {
      id: 'iter3',
      label: copy.checkpointIter3Label,
      done: verifiedSteps.hasIter3Mid5,
      partial: false,
    },
    {
      id: 'count',
      label: copy.checkpointCountLabel,
      done: verifiedSteps.hasInspectedCount3,
      partial: false,
    },
  ];

  const svgWidth = 380;
  const padLeft = 50;
  const padRight = 14;
  const usableWidth = svgWidth - padLeft - padRight;
  const colWidth = usableWidth / PRACTICE_ARRAY.length;
  const xCenter = (index: number) => padLeft + colWidth * index + colWidth / 2;

  const handleCellClick = (idx: number) => {
    if (status !== 'active' || !activePinTool) return;
    const isUnpinning = pinnedIndices[activePinTool] === idx;
    setPinnedIndices((prev) => ({
      ...prev,
      [activePinTool]: prev[activePinTool] === idx ? null : idx,
    }));
    if (!isUnpinning) {
      if (activePinTool === 'low') setActivePinTool('high');
      else if (activePinTool === 'high') setActivePinTool('mid');
    }
  };

  const handleInsertPins = () => {
    if (!onInsertPins) return;
    const parts: string[] = [];
    if (pinnedIndices.low !== null) parts.push(`low=${pinnedIndices.low}`);
    if (pinnedIndices.high !== null) parts.push(`high=${pinnedIndices.high}`);
    if (pinnedIndices.mid !== null) {
      parts.push(`mid=${pinnedIndices.mid} (array[${pinnedIndices.mid}]=${PRACTICE_ARRAY[pinnedIndices.mid]})`);
    }
    if (parts.length === 0) return;
    onInsertPins(parts.join(', '));
  };

  const handleTogglePlay = () => {
    if (isPlayingReplay) {
      setIsPlayingReplay(false);
      return;
    }
    if (replayStep >= 3) {
      setReplayStep(1);
    }
    setIsPlayingReplay(true);
  };

  const hasAnyPin =
    pinnedIndices.low !== null || pinnedIndices.high !== null || pinnedIndices.mid !== null;

  return (
    <section
      aria-labelledby="array-board-heading"
      className="flex flex-col gap-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2
            id="array-board-heading"
            className="font-editorial text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl"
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

      {/* SVG Pointer Track with Range Caliper Brackets */}
      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2">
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

          {/* Row 1: Iter 1 */}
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
              {/* Caliper Range Line + [ and ] Brackets for low=0..high=8 */}
              <line
                x1={xCenter(0) - colWidth * 0.34}
                y1={26}
                x2={xCenter(8) + colWidth * 0.34}
                y2={26}
                stroke="var(--accent)"
                strokeWidth={1.75}
                opacity={0.55}
              />
              <path
                d={`M ${xCenter(0) - colWidth * 0.22} 20 H ${xCenter(0) - colWidth * 0.34} V 32 H ${xCenter(0) - colWidth * 0.22}`}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={1.75}
              />
              <path
                d={`M ${xCenter(8) + colWidth * 0.22} 20 H ${xCenter(8) + colWidth * 0.34} V 32 H ${xCenter(8) + colWidth * 0.22}`}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={1.75}
              />
              <m.circle
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                cx={xCenter(4)}
                cy={26}
                r={10}
                fill="var(--accent-btn)"
              />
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
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {copy.pendingTag}
            </text>
          )}

          {/* Row 2: Iter 2 */}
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
              {/* Caliper Range Line + [ and ] Brackets for low=5..high=8 */}
              <line
                x1={xCenter(5) - colWidth * 0.34}
                y1={62}
                x2={xCenter(8) + colWidth * 0.34}
                y2={62}
                stroke="var(--status-hint)"
                strokeWidth={1.75}
                opacity={0.7}
              />
              <path
                d={`M ${xCenter(5) - colWidth * 0.22} 56 H ${xCenter(5) - colWidth * 0.34} V 68 H ${xCenter(5) - colWidth * 0.22}`}
                fill="none"
                stroke="var(--status-hint)"
                strokeWidth={1.75}
              />
              <path
                d={`M ${xCenter(8) + colWidth * 0.22} 56 H ${xCenter(8) + colWidth * 0.34} V 68 H ${xCenter(8) + colWidth * 0.22}`}
                fill="none"
                stroke="var(--status-hint)"
                strokeWidth={1.75}
              />
              <m.circle
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                cx={xCenter(6)}
                cy={62}
                r={10}
                fill="var(--status-hint)"
              />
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
              fontFamily="IBM Plex Sans, sans-serif"
            >
              —
            </text>
          )}

          {/* Row 3: Iter 3 */}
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
              {/* Caliper [ and ] Brackets for low=5..high=5 */}
              <path
                d={`M ${xCenter(5) - colWidth * 0.22} 92 H ${xCenter(5) - colWidth * 0.36} V 104 H ${xCenter(5) - colWidth * 0.22}`}
                fill="none"
                stroke="var(--status-correct)"
                strokeWidth={1.75}
              />
              <path
                d={`M ${xCenter(5) + colWidth * 0.22} 92 H ${xCenter(5) + colWidth * 0.36} V 104 H ${xCenter(5) + colWidth * 0.22}`}
                fill="none"
                stroke="var(--status-correct)"
                strokeWidth={1.75}
              />
              <m.circle
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                cx={xCenter(5)}
                cy={98}
                r={10.5}
                fill="var(--status-correct)"
              />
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
              fontFamily="IBM Plex Sans, sans-serif"
            >
              —
            </text>
          )}
        </svg>
      </div>

      {/* Active Pin Scratchpad Toolbar */}
      {status === 'active' && (
        <div className="space-y-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <Pin className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span>{language === 'hi' ? 'ड्राफ़्ट स्क्रैचपैड:' : 'Draft Scratchpad:'}</span>
              </span>
              <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                {copy.scratchpadHelper}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Scratchpad pin tools">
              {(['low', 'high', 'mid'] as const).map((tool) => {
                const isSelected = activePinTool === tool;
                const label =
                  tool === 'low' ? copy.pinLow : tool === 'high' ? copy.pinHigh : copy.pinMid;
                const val = pinnedIndices[tool];
                return (
                  <button
                    key={tool}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActivePinTool((t) => (t === tool ? null : tool))}
                    className={`min-h-[36px] rounded-md px-2.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent-btn)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {label}
                    {val !== null ? ` [${val}]` : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {hasAnyPin && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
              <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                {pinnedIndices.low !== null ? `L=${pinnedIndices.low} ` : ''}
                {pinnedIndices.high !== null ? `H=${pinnedIndices.high} ` : ''}
                {pinnedIndices.mid !== null ? `M=${pinnedIndices.mid} ` : ''}
                {pinnedIndices.low !== null &&
                pinnedIndices.high !== null &&
                pinnedIndices.low <= pinnedIndices.high
                  ? `· Window: ${pinnedIndices.low}..${pinnedIndices.high} (${pinnedIndices.high - pinnedIndices.low + 1} items)`
                  : ''}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleInsertPins}
                  className="min-h-[36px] rounded-md bg-[var(--accent-btn)] px-3 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  {copy.insertPinsBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPinnedIndices({ low: null, high: null, mid: null });
                    setActivePinTool('low');
                  }}
                  className="min-h-[36px] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {copy.clearPinsBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Gamified Search Space Remaining Segmented Bar */}
      {(() => {
        const isTargetFound = showIter3 || verifiedSteps.hasIter3Mid5;
        const activeRemainingCount = isTargetFound
          ? 1
          : leftDiscarded && rightDiscarded
            ? 1
            : leftDiscarded
              ? 4
              : 9;

        const searchSpaceLabel = isTargetFound
          ? language === 'hi'
            ? '1/9 लक्ष्य मिला!'
            : '1/9 Target Found!'
          : leftDiscarded && rightDiscarded
            ? language === 'hi'
              ? '1/9 तत्व शेष'
              : '1/9 items remaining'
            : leftDiscarded
              ? language === 'hi'
                ? '4/9 तत्व शेष'
                : '4/9 items remaining'
              : language === 'hi'
                ? '9/9 तत्व (संपूर्ण सरणी)'
                : '9/9 items (full array)';

        return (
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-[var(--text-primary)]">
                {language === 'hi' ? 'खोज क्षेत्र शेष:' : 'Search Space Remaining:'}{' '}
                <span className="font-mono text-[var(--accent)] font-bold">
                  {searchSpaceLabel}
                </span>
              </span>
              <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                {activeRemainingCount}/9
              </span>
            </div>
            <div className="grid grid-cols-9 gap-1 h-2.5 sm:h-3">
              {PRACTICE_ARRAY.map((val, idx) => {
                const isCut =
                  (leftDiscarded && idx <= 4) ||
                  (rightDiscarded && idx >= 6);
                const isTargetMatch = isTargetFound && idx === 5;
                return (
                  <m.div
                    key={`search-space-seg-${idx}`}
                    layout
                    initial={{ opacity: 0.8 }}
                    animate={{
                      opacity: isCut ? 0.25 : 1,
                      scaleY: isTargetMatch ? 1.25 : isCut ? 0.75 : 1,
                    }}
                    transition={{ duration: 0.2 }}
                    className={`h-full rounded-xs transition-colors ${
                      isTargetMatch
                        ? 'bg-[var(--status-correct)] ring-1 ring-[var(--status-correct)]'
                        : isCut
                          ? 'bg-[var(--border-subtle)]'
                          : 'bg-[var(--accent-btn)]'
                    }`}
                    title={`Index ${idx} (${val}): ${isCut ? 'Discarded' : isTargetMatch ? 'Target 31 Found' : 'Active search space'}`}
                  />
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* 9-Cell Interactive Array Grid */}
      <div
        className="grid grid-cols-9 gap-0.5 sm:gap-1.5"
        role="list"
        aria-label="Binary Search Array"
      >
        {PRACTICE_ARRAY.map((val, idx) => {
          const isMid1 = showIter1 && idx === 4;
          const isMid2 = showIter2 && idx === 6;
          const isMid3 = showIter3 && idx === 5;
          const isDiscarded = (leftDiscarded && idx <= 4) || (rightDiscarded && idx >= 6);

          const pinMarks: string[] = [];
          if (status === 'active') {
            if (pinnedIndices.low === idx) pinMarks.push('L');
            if (pinnedIndices.high === idx) pinMarks.push('H');
            if (pinnedIndices.mid === idx) pinMarks.push('M');
          }
          const hasPin = pinMarks.length > 0;

          let cellClass =
            'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]';
          let roleNote = '';

          if (hasPin) {
            cellClass =
              'border-[var(--accent)] bg-[var(--tutor-surface)] text-[var(--accent)] font-bold ring-1 ring-[var(--accent)]';
            roleNote = pinMarks.join('/');
          } else if (isMid3) {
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

          const inner = (
            <>
              <span className="font-mono text-[10px] tabular-nums text-[var(--text-secondary)]">
                {idx}
              </span>
              <span className="my-0.5 font-mono text-xs font-semibold tabular-nums sm:text-sm">
                {val}
              </span>
              <span className="h-3.5 font-mono text-[9px] uppercase tracking-tight">
                {roleNote || (isDiscarded ? '×' : '')}
              </span>
            </>
          );

          return (
            <div key={val} role="listitem" className="min-w-0">
              {status === 'active' && activePinTool ? (
                <button
                  type="button"
                  onClick={() => handleCellClick(idx)}
                  aria-label={`Pin ${activePinTool} at index ${idx}, value ${val}`}
                  className={`flex w-full min-h-[58px] flex-col items-center justify-between rounded-sm border px-0.5 py-2 text-center transition-colors hover:border-[var(--accent)] sm:px-1 ${cellClass}`}
                >
                  {inner}
                </button>
              ) : (
                <div
                  aria-label={`Index ${idx}, value ${val}${roleNote ? `, marker ${roleNote}` : ''}`}
                  className={`flex w-full min-h-[58px] flex-col items-center justify-between rounded-sm border px-0.5 py-2 text-center transition-colors sm:px-1 ${cellClass}`}
                >
                  {inner}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Visual Halving Cut Line (GFG Divide & Conquer) */}
      {(leftDiscarded || rightDiscarded) && (
        <div className="flex flex-wrap items-center justify-center gap-2 rounded border border-dashed border-[var(--accent)]/50 bg-[var(--accent)]/5 py-1.5 px-2.5 text-center font-mono text-[11px] text-[var(--text-secondary)]">
          <span className="font-bold text-[var(--accent)]">
            {language === 'hi' ? '✂️ अर्ध-विभाजन रेखा:' : '✂️ Halving Cut:'}
          </span>
          {leftDiscarded && (
            <span className="font-semibold text-red-500 dark:text-red-400">
              {language === 'hi' ? 'बायाँ भाग [0..4] छोड़ा गया (≤ 23)' : 'Left half [0..4] cut (≤ 23)'}
            </span>
          )}
          {leftDiscarded && rightDiscarded && <span aria-hidden="true">·</span>}
          {rightDiscarded && (
            <span className="font-semibold text-red-500 dark:text-red-400">
              {language === 'hi' ? 'दायाँ भाग [6..8] छोड़ा गया (≥ 38)' : 'Right half [6..8] cut (≥ 38)'}
            </span>
          )}
          {showIter3 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-[var(--status-correct)]">
                {language === 'hi' ? 'लक्ष्य [5..5] पर मिला!' : 'Target isolated at [5..5]!'}
              </span>
            </>
          )}
        </div>
      )}

      {/* Verification Legend */}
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

      {/* Gamified Pedagogy Level Badge */}
      {(() => {
        const completedCount = discoveryCheckpoints.filter((cp) => cp.done).length;
        const badge = getGamificationBadge(completedCount, language);
        return (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center justify-center rounded px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider ${
                  badge.level === 3
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                    : badge.level === 2
                      ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/30'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/30'
                }`}
              >
                Lvl {badge.level}
              </span>
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {badge.label}
                </div>
                <div className="text-[10px] text-[var(--text-secondary)]">
                  {badge.sublabel}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 font-mono text-xs text-[var(--text-secondary)]">
              <span className="font-bold text-[var(--text-primary)]">{completedCount}</span>
              <span>/</span>
              <span>5 pts</span>
            </div>
          </div>
        );
      })()}

      {/* Spoiler-Free 5-Checkpoint Discovery Strip */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
          {copy.deducedCheckpointsTitle} ({discoveryCheckpoints.filter((cp) => cp.done).length}/5)
        </div>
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
                  : cp.partial
                    ? 'border-[var(--status-hint)] bg-[var(--status-hint-bg)] text-[var(--status-hint)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]'
              }`}
            >
              {cp.done && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
              <span>{cp.label}</span>
            </div>
          ))}
        </div>
      </div>

      {status === 'active' && (
        <p className="text-xs text-[var(--text-secondary)]">{copy.spoilerNote}</p>
      )}

      {/* Completed-Run Interactive Stepper, Play/Pause, Reference Table & Efficiency Comparison */}
      {showFullBoard && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-editorial text-base font-bold text-[var(--text-primary)]">
              {copy.referenceTableTitle}
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlayingReplay ? copy.pauseReplay : copy.playReplay}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                {isPlayingReplay ? (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isPlayingReplay ? copy.pauseReplay : copy.playReplay}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlayingReplay(false);
                  setReplayStep((s) => Math.max(1, s - 1));
                }}
                disabled={replayStep <= 1}
                aria-label={copy.stepPrev}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="px-1.5 font-mono text-xs tabular-nums text-[var(--text-primary)]">
                {copy.stepperLabel}: {replayStep}/3
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsPlayingReplay(false);
                  setReplayStep((s) => Math.min(3, s + 1));
                }}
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
                        activeRow
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] opacity-45'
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
