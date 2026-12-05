import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Flame,
  Lock,
  Pause,
  Pin,
  Play,
  RotateCcw,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { m } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  MAX_TURNS,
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
  const isHi = language === 'hi';
  const [conceptOpen, setConceptOpen] = useState(turns === 0);
  const [scratchpadOpen, setScratchpadOpen] = useState(true);
  const [replayStep, setReplayStep] = useState<number>(3);
  const [isPlayingReplay, setIsPlayingReplay] = useState<boolean>(false);

  // Pin scratchpad & Interactive Boundary Arena state (when status === 'active')
  const [pinMode, setPinMode] = useState<'smart' | 'low' | 'high'>('smart');
  const [activePinTool, setActivePinTool] = useState<'low' | 'high' | 'mid' | null>('low');
  const [pinnedIndices, setPinnedIndices] = useState<{
    low: number | null;
    high: number | null;
    mid: number | null;
  }>({ low: null, high: null, mid: null });

  const [arenaLow, setArenaLow] = useState<number>(0);
  const [arenaHigh, setArenaHigh] = useState<number>(8);
  const [arenaActive, setArenaActive] = useState<boolean>(false);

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
        ? isHi
          ? 'चरण 1 (mid सही — low अद्यतन करें)'
          : 'Iter 1 (mid ok — update low)'
        : copy.checkpointIter1Label,
      done: verifiedSteps.hasIter1Mid4 && verifiedSteps.hasLowUpdate5,
      partial: isIter1Partial,
    },
    {
      id: 'iter2',
      label: isIter2Partial
        ? isHi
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

  const deducedCount = discoveryCheckpoints.filter((cp) => cp.done).length;
  const xpEarned = isCompletedCorrect ? 100 : deducedCount * 20;
  const streakCount = Math.min(
    3,
    [
      verifiedSteps.hasIter1Mid4,
      verifiedSteps.hasIter2Mid6,
      verifiedSteps.hasIter3Mid5,
    ].filter(Boolean).length,
  );
  const rankBadge = getGamificationBadge(deducedCount, language);

  // Effective pointers for multi-colored arena cells
  const activeLowPtr =
    status === 'active'
      ? pinnedIndices.low ?? (arenaActive ? arenaLow : null)
      : showFullBoard
        ? REFERENCE_ITERATIONS[replayStep - 1].low
        : verifiedSteps.hasLowUpdate5
          ? 5
          : verifiedSteps.hasInitBounds
            ? 0
            : null;
  const activeHighPtr =
    status === 'active'
      ? pinnedIndices.high ?? (arenaActive ? arenaHigh : null)
      : showFullBoard
        ? REFERENCE_ITERATIONS[replayStep - 1].high
        : verifiedSteps.hasHighUpdate5
          ? 5
          : verifiedSteps.hasInitBounds
            ? 8
            : null;
  const activeMidPtr =
    status === 'active'
      ? pinnedIndices.mid ??
        (arenaActive && arenaLow <= arenaHigh
          ? Math.floor((arenaLow + arenaHigh) / 2)
          : pinnedIndices.low !== null &&
              pinnedIndices.high !== null &&
              pinnedIndices.low <= pinnedIndices.high
            ? Math.floor((pinnedIndices.low + pinnedIndices.high) / 2)
            : null)
      : showFullBoard
        ? REFERENCE_ITERATIONS[replayStep - 1].mid
        : showIter3
          ? 5
          : showIter2
            ? 6
            : showIter1
              ? 4
              : null;

  const arenaWindowLow = arenaActive ? arenaLow : pinnedIndices.low ?? 0;
  const arenaWindowHigh = arenaActive ? arenaHigh : pinnedIndices.high ?? 8;
  const hasInteractiveWindow =
    status === 'active' &&
    (arenaActive ||
      (pinnedIndices.low !== null &&
        pinnedIndices.high !== null &&
        pinnedIndices.low <= pinnedIndices.high));

  const verifiedCutCount =
    showIter3 || (leftDiscarded && rightDiscarded) ? 8 : leftDiscarded ? 5 : 0;
  const interactiveCutCount = hasInteractiveWindow
    ? Math.max(0, 9 - (arenaWindowHigh - arenaWindowLow + 1))
    : 0;
  const cutCount = Math.max(verifiedCutCount, interactiveCutCount);
  const cutPct = Math.floor((cutCount / 9) * 100);

  const svgWidth = 380;
  const padLeft = 50;
  const padRight = 14;
  const usableWidth = svgWidth - padLeft - padRight;
  const colWidth = usableWidth / PRACTICE_ARRAY.length;
  const xCenter = (index: number) => padLeft + colWidth * index + colWidth / 2;

  const handleModeSwitch = (mode: 'smart' | 'low' | 'high') => {
    setPinMode(mode);
    if (mode === 'low') setActivePinTool('low');
    else if (mode === 'high') setActivePinTool('high');
    else setActivePinTool('low');
  };

  const handleCellClick = (idx: number) => {
    if (status !== 'active' || !activePinTool) return;
    const isUnpinning = pinnedIndices[activePinTool] === idx;
    const nextPins = {
      ...pinnedIndices,
      [activePinTool]: isUnpinning ? null : idx,
    };
    setPinnedIndices(nextPins);

    if (!isUnpinning) {
      if (activePinTool === 'low') {
        setArenaLow(Math.min(idx, arenaHigh));
        if (pinMode === 'smart') setActivePinTool('high');
      } else if (activePinTool === 'high') {
        setArenaHigh(Math.max(idx, arenaLow));
        if (pinMode === 'smart') setActivePinTool('mid');
      }
    }
  };

  const handleSliderLowChange = (val: number) => {
    const clamped = Math.min(val, arenaHigh);
    setArenaLow(clamped);
    setArenaActive(true);
    setPinnedIndices((prev) => ({ ...prev, low: clamped }));
  };

  const handleSliderHighChange = (val: number) => {
    const clamped = Math.max(val, arenaLow);
    setArenaHigh(clamped);
    setArenaActive(true);
    setPinnedIndices((prev) => ({ ...prev, high: clamped }));
  };

  const handleHalfCutLeft = () => {
    const curMid = Math.floor((arenaLow + arenaHigh) / 2);
    const nextHigh = Math.max(arenaLow, curMid - 1);
    const nextMid = Math.floor((arenaLow + nextHigh) / 2);
    setArenaHigh(nextHigh);
    setArenaActive(true);
    setPinnedIndices({ low: arenaLow, high: nextHigh, mid: nextMid });
  };

  const handleHalfCutRight = () => {
    const curMid = Math.floor((arenaLow + arenaHigh) / 2);
    const nextLow = Math.min(arenaHigh, curMid + 1);
    const nextMid = Math.floor((nextLow + arenaHigh) / 2);
    setArenaLow(nextLow);
    setArenaActive(true);
    setPinnedIndices({ low: nextLow, high: arenaHigh, mid: nextMid });
  };

  const handleResetBounds = () => {
    setArenaLow(0);
    setArenaHigh(8);
    setArenaActive(false);
    setPinnedIndices({ low: null, high: null, mid: null });
    setActivePinTool('low');
    setPinMode('smart');
  };

  const handleInsertPins = () => {
    if (!onInsertPins) return;
    const effLow = pinnedIndices.low ?? (arenaActive ? arenaLow : null);
    const effHigh = pinnedIndices.high ?? (arenaActive ? arenaHigh : null);
    const effMid =
      pinnedIndices.mid ??
      (effLow !== null && effHigh !== null && effLow <= effHigh
        ? Math.floor((effLow + effHigh) / 2)
        : null);

    const parts: string[] = [];
    if (effLow !== null) parts.push(`low=${effLow}`);
    if (effHigh !== null) parts.push(`high=${effHigh}`);
    if (effMid !== null) {
      parts.push(`mid=${effMid} (array[${effMid}]=${PRACTICE_ARRAY[effMid]})`);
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
    pinnedIndices.low !== null ||
    pinnedIndices.high !== null ||
    pinnedIndices.mid !== null ||
    arenaActive;

  return (
    <section
      aria-labelledby="array-board-heading"
      className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs sm:p-5"
    >
      {/* Header + Foldable Scratchpad Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2
            id="array-board-heading"
            className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl"
          >
            {copy.arrayBoardTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {copy.arrayBoardSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {status === 'active' && (
            <button
              type="button"
              aria-expanded={scratchpadOpen}
              onClick={() => setScratchpadOpen((v) => !v)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] whitespace-nowrap"
            >
              {scratchpadOpen ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  <span>{isHi ? 'स्क्रैचपैड छिपाएँ' : 'Hide Scratchpad'}</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  <span>{isHi ? 'स्क्रैचपैड दिखाएँ' : 'Show Scratchpad'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Gamified Mission HUD Strip */}
      <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2">
            <Flame className="h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                XP
              </div>
              <div className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                {xpEarned} XP
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2">
            <Zap className="h-4 w-4 shrink-0 text-[#D946EF]" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {isHi ? 'निरंतरता' : 'Streak'}
              </div>
              <div className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                {streakCount}x {isHi ? 'क्रम' : 'Streak'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2">
            <Target className="h-4 w-4 shrink-0 text-[#06B6D4]" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {isHi ? 'कदम' : 'Moves'}
              </div>
              <div className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                {turns}/{MAX_TURNS}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2">
            <Trophy className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {isHi ? 'उपाधि' : 'Rank'}
              </div>
              <div className="truncate text-[11px] font-bold text-[var(--text-primary)]">
                {rankBadge.level === 3
                  ? isHi
                    ? 'लॉगरिदमिक विजेता'
                    : 'Logarithmic Master'
                  : rankBadge.level === 2
                    ? isHi
                      ? 'मध्य विभाजक'
                      : 'Half-Range Slicer'
                    : isHi
                      ? 'अन्वेषक'
                      : 'Explorer'}
              </div>
            </div>
          </div>
        </div>

        {/* Cut Elimination Progress Bar */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--text-primary)]">
              {isHi ? 'खोज क्षेत्र कटौती (Range Eliminated)' : 'Search Range Eliminated'}
            </span>
            <span className="font-mono font-bold tabular-nums text-[var(--accent)]">
              {cutCount} {isHi ? 'हटाए गए' : 'cut'} ({cutPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
            <m.div
              initial={false}
              animate={{ width: `${cutPct}%` }}
              transition={{ duration: 0.25 }}
              className={`h-full rounded-full ${
                cutCount >= 8 ? 'bg-[#10B981]' : 'bg-gradient-to-r from-[#6366F1] to-[#D946EF]'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Multi-Colored Interactive Array Cells */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-[var(--ptr-low-text)]">
              <span className="h-2 w-2 rounded-xs bg-[var(--ptr-low)]" aria-hidden="true" />
              low
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[var(--ptr-mid-text)]">
              <span className="h-2 w-2 rounded-xs bg-[var(--ptr-mid)]" aria-hidden="true" />
              mid
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[var(--ptr-high-text)]">
              <span className="h-2 w-2 rounded-xs bg-[var(--ptr-high)]" aria-hidden="true" />
              high
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[var(--status-correct-text)]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              31
            </span>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
            {copy.targetLabel} = {PRACTICE_TARGET}
          </span>
        </div>

        <div
          className="grid grid-cols-9 gap-1 sm:gap-1.5"
          role="list"
          aria-label="Binary Search Array"
        >
          {PRACTICE_ARRAY.map((val, idx) => {
            const isMid1 = showIter1 && idx === 4;
            const isMid2 = showIter2 && idx === 6;
            const isMid3 = showIter3 && idx === 5;
            const isTargetCell = val === PRACTICE_TARGET;

            const isVerifiedDiscarded =
              (leftDiscarded && idx <= 4) || (rightDiscarded && idx >= 6);
            const isArenaDiscarded =
              hasInteractiveWindow && (idx < arenaWindowLow || idx > arenaWindowHigh);
            const isDiscarded = isVerifiedDiscarded || isArenaDiscarded;

            const isLow = activeLowPtr === idx;
            const isHigh = activeHighPtr === idx;
            const isMid = activeMidPtr === idx;

            const ptrTags: string[] = [];
            const compactPtrTags: string[] = [];
            if (isLow) {
              ptrTags.push('low');
              compactPtrTags.push('L');
            }
            if (isMid) {
              ptrTags.push('mid ↓');
              compactPtrTags.push('M↓');
            }
            if (isHigh) {
              ptrTags.push('high');
              compactPtrTags.push('H');
            }

            let cellClass =
              'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]';
            let badgeClass = 'text-[var(--text-secondary)]';
            let roleNote = '';
            let compactRoleNote = '';

            if (isMid3) {
              cellClass =
                'border-2 border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)] font-bold';
              badgeClass = 'bg-[var(--status-correct)] text-[var(--status-correct-fg)]';
              roleNote = ptrTags.length > 0 ? ptrTags.join('/') : 'mid ↓';
              compactRoleNote = compactPtrTags.length > 0 ? compactPtrTags.join('/') : 'M↓';
            } else if (isMid) {
              cellClass =
                'border-2 border-[var(--ptr-mid)] bg-[var(--ptr-mid-bg)] text-[var(--ptr-mid-text)] font-bold';
              badgeClass = 'bg-[var(--ptr-mid)] text-white';
              roleNote = ptrTags.join('/');
              compactRoleNote = compactPtrTags.join('/');
            } else if (isLow) {
              cellClass =
                'border-2 border-[var(--ptr-low)] bg-[var(--ptr-low-bg)] text-[var(--ptr-low-text)] font-bold';
              badgeClass = 'bg-[var(--ptr-low)] text-slate-950';
              roleNote = ptrTags.join('/');
              compactRoleNote = compactPtrTags.join('/');
            } else if (isHigh) {
              cellClass =
                'border-2 border-[var(--ptr-high)] bg-[var(--ptr-high-bg)] text-[var(--ptr-high-text)] font-bold';
              badgeClass = 'bg-[var(--ptr-high)] text-slate-950';
              roleNote = ptrTags.join('/');
              compactRoleNote = compactPtrTags.join('/');
            } else if (isMid2) {
              cellClass =
                'border-2 border-[var(--status-hint)] bg-[var(--status-hint-bg)] text-[var(--status-hint)] font-bold';
              roleNote = 'm2';
              compactRoleNote = 'm2';
            } else if (isMid1) {
              cellClass =
                'border-2 border-[var(--accent)] bg-[var(--tutor-surface)] text-[var(--accent)] font-bold';
              roleNote = 'm1';
              compactRoleNote = 'm1';
            } else if (isDiscarded) {
              cellClass =
                'border border-dashed border-[var(--cut-border)] bg-[var(--cut-bg)] text-[var(--cut-text)] line-through opacity-75';
            }

            const targetGlow = isTargetCell
              ? 'ring-2 ring-[var(--status-correct)] ring-offset-1 ring-offset-[var(--bg-surface)]'
              : '';

            const inner = (
              <>
                <span className="font-mono text-[10px] tabular-nums text-[var(--text-secondary)]">
                  [{idx}]
                </span>
                <span className="my-0.5 font-mono text-xs font-bold tabular-nums sm:text-sm">
                  {val}
                </span>
                <span
                  className={`inline-flex min-h-[16px] items-center justify-center rounded px-0.5 sm:px-1 font-mono text-[9px] font-bold tracking-tight ${
                    roleNote ? badgeClass : 'text-[var(--cut-color)]'
                  }`}
                >
                  {roleNote ? (
                    <>
                      <span className="sm:hidden">{compactRoleNote}</span>
                      <span className="hidden sm:inline">{roleNote}</span>
                    </>
                  ) : isDiscarded ? (
                    '×'
                  ) : isTargetCell ? (
                    '★'
                  ) : (
                    ''
                  )}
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
                    className={`flex w-full min-h-[66px] flex-col items-center justify-between rounded-lg border px-0.5 py-1.5 text-center transition-all hover:border-[var(--accent)] sm:px-1 ${cellClass} ${targetGlow}`}
                  >
                    {inner}
                  </button>
                ) : (
                  <div
                    aria-label={`Index ${idx}, value ${val}${roleNote ? `, marker ${roleNote}` : ''}`}
                    className={`flex w-full min-h-[66px] flex-col items-center justify-between rounded-lg border px-0.5 py-1.5 text-center transition-all sm:px-1 ${cellClass} ${targetGlow}`}
                  >
                    {inner}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Boundary Arena Controls (Foldable Scratchpad) */}
      {status === 'active' && scratchpadOpen && (
        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3">
          {/* Mode & Pin Tools Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                <Pin className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span>{isHi ? 'सीमा कार्यक्षेत्र (Boundary Arena)' : 'Boundary Arena'}</span>
              </span>
              <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                {copy.scratchpadHelper}
              </p>
            </div>

            {/* Smart | LOW | HIGH Mode Selector */}
            <div
              className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
              role="group"
              aria-label="Boundary click mode"
            >
              {(['smart', 'low', 'high'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={pinMode === mode}
                  onClick={() => handleModeSwitch(mode)}
                  className={`min-h-[30px] rounded-md px-2.5 text-[11px] font-bold uppercase transition-colors ${
                    pinMode === mode
                      ? 'bg-[var(--accent-btn)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {mode === 'smart' ? 'Smart' : mode.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Pin Tools (preserves Pin low / Pin high / Pin mid selectors) */}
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
                  className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-btn)] text-white hover:bg-[var(--accent-hover)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                  }`}
                >
                  {label}
                  {val !== null ? ` [${val}]` : ''}
                </button>
              );
            })}
          </div>

          {/* Quick Half-Cut Action Buttons */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleHalfCutLeft}
              disabled={arenaLow >= arenaHigh}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--ptr-high)]/50 bg-[var(--ptr-high-bg)] px-3 py-1.5 font-mono text-[11px] font-bold text-[var(--ptr-high-text)] hover:border-[var(--ptr-high)] disabled:opacity-45"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {isHi ? 'बायाँ भाग (high = mid - 1)' : 'Search Left Half (high = mid - 1)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleHalfCutRight}
              disabled={arenaLow >= arenaHigh}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--ptr-low)]/50 bg-[var(--ptr-low-bg)] px-3 py-1.5 font-mono text-[11px] font-bold text-[var(--ptr-low-text)] hover:border-[var(--ptr-low)] disabled:opacity-45"
            >
              <span className="truncate">
                {isHi ? 'दायाँ भाग (low = mid + 1)' : 'Search Right Half (low = mid + 1)'}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {/* Dual Interactive Range Sliders */}
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 sm:grid-cols-2">
            <label className="block space-y-1 text-xs">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="font-semibold text-[var(--ptr-low-text)]">
                  {isHi ? 'न्यूनतम सीमा (low)' : 'low boundary index'}
                </span>
                <span className="font-bold tabular-nums text-[var(--text-primary)]">
                  low = {arenaLow}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                value={arenaLow}
                aria-label="low boundary index"
                onChange={(e) => handleSliderLowChange(Number(e.target.value))}
                className="w-full accent-[#F59E0B]"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="font-semibold text-[var(--ptr-high-text)]">
                  {isHi ? 'उच्चतम सीमा (high)' : 'high boundary index'}
                </span>
                <span className="font-bold tabular-nums text-[var(--text-primary)]">
                  high = {arenaHigh}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                value={arenaHigh}
                aria-label="high boundary index"
                onChange={(e) => handleSliderHighChange(Number(e.target.value))}
                className="w-full accent-[#06B6D4]"
              />
            </label>
          </div>

          {/* Arena Footer: Reset Bounds + Conditional Insert Pins / Clear Pins */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
            <button
              type="button"
              onClick={handleResetBounds}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isHi ? 'सीमा रीसेट करें' : 'Reset Bounds'}</span>
            </button>

            {hasAnyPin && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleInsertPins}
                  className="min-h-[34px] rounded-lg bg-[var(--accent-btn)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  {copy.insertPinsBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPinnedIndices({ low: null, high: null, mid: null });
                    setArenaActive(false);
                    setActivePinTool('low');
                  }}
                  className="min-h-[34px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {copy.clearPinsBtn}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SVG Pointer Track with Range Caliper Brackets */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2">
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
              fontFamily="Plus Jakarta Sans, sans-serif"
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
              <line
                x1={xCenter(5) - colWidth * 0.34}
                y1={62}
                x2={xCenter(8) + colWidth * 0.34}
                y2={62}
                stroke="var(--ptr-low)"
                strokeWidth={1.75}
                opacity={0.7}
              />
              <path
                d={`M ${xCenter(5) - colWidth * 0.22} 56 H ${xCenter(5) - colWidth * 0.34} V 68 H ${xCenter(5) - colWidth * 0.22}`}
                fill="none"
                stroke="var(--ptr-low)"
                strokeWidth={1.75}
              />
              <path
                d={`M ${xCenter(8) + colWidth * 0.22} 56 H ${xCenter(8) + colWidth * 0.34} V 68 H ${xCenter(8) + colWidth * 0.22}`}
                fill="none"
                stroke="var(--ptr-low)"
                strokeWidth={1.75}
              />
              <m.circle
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                cx={xCenter(6)}
                cy={62}
                r={10}
                fill="var(--ptr-low)"
              />
              <text
                x={xCenter(6)}
                y={66}
                textAnchor="middle"
                fill="#0F172A"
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
              fontFamily="Plus Jakarta Sans, sans-serif"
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
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              —
            </text>
          )}
        </svg>
      </div>

      {/* Spoiler-Free 5-Checkpoint Discovery Strip */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
          {copy.deducedCheckpointsTitle} ({deducedCount}/5)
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
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                cp.done
                  ? 'border-[var(--status-correct)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]'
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
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              {copy.referenceTableTitle}
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlayingReplay ? copy.pauseReplay : copy.playReplay}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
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
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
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
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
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
                        <div>{isHi ? row.comparisonHi : row.comparisonEn}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {isHi ? row.updateHi : row.updateEn}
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
              <span className="font-semibold text-[var(--status-correct-text)]">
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
