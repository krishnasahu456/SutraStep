import { AnimatePresence, domAnimation, LazyMotion, m, MotionConfig } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AppSidebar } from './components/AppSidebar';
import { ArrayTraceBoard } from './components/ArrayTraceBoard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProblemBanner, type WorkspaceTab } from './components/ProblemBanner';
import { TutorDialogue } from './components/TutorDialogue';

const ExtensionSimulator = lazy(() =>
  import('./components/ExtensionSimulator').then((mod) => ({ default: mod.ExtensionSimulator })),
);
const ArchitectureView = lazy(() =>
  import('./components/ArchitectureView').then((mod) => ({ default: mod.ArchitectureView })),
);
import { MAX_TURNS, UI_COPY } from './data/conceptCard';
import { buildStudySummaryText } from './logic/exportSummary';
import { analyzeLearnerInput } from './logic/inputGuard';
import {
  applyTutorResponseToRunState,
  buildOfflineFallbackResponse,
  createInitialRunState,
  getAllowedActionsForTurn,
} from './logic/tutorStateMachine';
import type {
  CompletedRunRecord,
  Language,
  RunState,
  ThemeMode,
  TutorApiRequest,
  TutorApiResponse,
} from './types/tutor';

const STATE_STORAGE_KEY = 'sutrastep_state_v1';
const HISTORY_STORAGE_KEY = 'sutrastep_history_v1';
const PREFS_STORAGE_KEY = 'sutrastep_prefs_v1';
const API_TIMEOUT_MS = 24000;

interface StoredPrefs {
  language: Language;
  theme: ThemeMode;
}

function loadPrefs(): StoredPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { language: 'en', theme: 'light' };
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    return {
      language: parsed.language === 'hi' ? 'hi' : 'en',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { language: 'en', theme: 'light' };
  }
}

function loadSavedRunState(): RunState {
  try {
    const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return createInitialRunState();
    const parsed = JSON.parse(raw) as RunState;
    if (
      parsed &&
      typeof parsed.runId === 'string' &&
      typeof parsed.turns === 'number' &&
      Array.isArray(parsed.messages)
    ) {
      return parsed;
    }
    return createInitialRunState();
  } catch {
    return createInitialRunState();
  }
}

function loadHistory(): CompletedRunRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CompletedRunRecord[];
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function getInitialTabFromUrl(): WorkspaceTab {
  try {
    if (typeof window === 'undefined' || !window.location?.search) return 'tutor';
    const param = new URLSearchParams(window.location.search).get('tab');
    if (param === 'simulator' || param === 'architecture' || param === 'tutor') {
      return param;
    }
    return 'tutor';
  } catch {
    return 'tutor';
  }
}

export default function App() {
  const [prefs, setPrefs] = useState<StoredPrefs>(loadPrefs);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(getInitialTabFromUrl);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [runState, setRunState] = useState<RunState>(loadSavedRunState);
  const [history, setHistory] = useState<CompletedRunRecord[]>(loadHistory);
  const [draft, setDraft] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [optimisticMessage, setOptimisticMessage] = useState<string | null>(null);
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);

  const seqRef = useRef<number>(0);
  const abortRef = useRef<AbortController | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  // Silent non-blocking serverless cold-start pre-warmer on mount
  useEffect(() => {
    if (import.meta.env.MODE === 'test') return;
    fetch('/api/health').catch(() => {});
  }, []);

  // Sync activeTab cleanly with ?tab= URL parameter
  useEffect(() => {
    try {
      if (typeof window === 'undefined' || !window.history?.replaceState || !window.location) {
        return;
      }
      const url = new URL(window.location.href);
      url.searchParams.set('tab', activeTab);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore URL/history errors in restricted or mocked environments
    }
  }, [activeTab]);

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [prefs]);

  // Persist active run state
  useEffect(() => {
    try {
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(runState));
    } catch {
      // Ignore storage errors
    }
  }, [runState]);

  // Persist recent run summaries
  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 5)));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  // Web Speech voices subscription and cleanup
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const refreshVoices = () => {
      voicesRef.current = synth.getVoices();
    };
    refreshVoices();
    synth.addEventListener('voiceschanged', refreshVoices);
    return () => {
      synth.removeEventListener('voiceschanged', refreshVoices);
      synth.cancel();
      utteranceRef.current = null;
    };
  }, []);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setSpeakingTurnId(null);
  }, []);

  const handleSpeakText = useCallback(
    (turnId: string, text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const synth = window.speechSynthesis;

      if (speakingTurnId === turnId) {
        stopSpeech();
        return;
      }

      const startSpeaking = () => {
        const voices = voicesRef.current.length > 0 ? voicesRef.current : synth.getVoices();
        const hindiVoice = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
        const englishVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en'));

        const targetLang = prefs.language === 'hi' ? 'hi-IN' : 'en-IN';
        const chosenVoice: SpeechSynthesisVoice | undefined =
          prefs.language === 'hi' ? hindiVoice : englishVoice;

        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = targetLang;
        if (chosenVoice) {
          utter.voice = chosenVoice;
        }
        utter.onend = () => {
          setSpeakingTurnId(null);
          utteranceRef.current = null;
        };
        utter.onerror = () => {
          setSpeakingTurnId(null);
          utteranceRef.current = null;
        };

        utteranceRef.current = utter;
        setSpeakingTurnId(turnId);
        synth.speak(utter);
      };

      if (synth.speaking || synth.pending) {
        synth.cancel();
        window.setTimeout(startSpeaking, 80);
      } else {
        startSpeaking();
      }
    },
    [prefs.language, speakingTurnId, stopSpeech],
  );

  const commitTurnState = useCallback((nextState: RunState) => {
    setRunState(nextState);
    if (nextState.summary && nextState.status !== 'active') {
      const record: CompletedRunRecord = {
        runId: nextState.runId,
        label: nextState.summary.label,
        turnsUsed: nextState.summary.turnsUsed,
        hintsUsed: nextState.summary.hintsUsed,
        completedAtIst: nextState.summary.completedAtIst,
      };
      setHistory((prev) => {
        if (prev.some((r) => r.runId === record.runId)) return prev;
        return [record, ...prev].slice(0, 5);
      });
    }
  }, []);

  const executeSubmission = useCallback(
    async (rawText: string) => {
      if (runState.status !== 'active' || runState.turns >= MAX_TURNS || isSubmitting) {
        return;
      }

      const currentSeq = seqRef.current + 1;
      seqRef.current = currentSeq;

      const guard = analyzeLearnerInput(rawText, runState.verifiedSteps);
      const nextTurnNumber = runState.turns + 1;
      const allowedActions = getAllowedActionsForTurn({
        nextTurnNumber,
        hintsUsed: runState.hintsUsed,
        clarificationUsed: runState.clarificationUsed,
        guard,
      });

      if (
        guard.classification === 'EMPTY' ||
        guard.classification === 'PLAIN_SHOW_SOLUTION'
      ) {
        const localResp = buildOfflineFallbackResponse({
          nextTurnNumber,
          hintsUsed: runState.hintsUsed,
          clarificationUsed: runState.clarificationUsed,
          guard,
          language: prefs.language,
        });
        const nextState = applyTutorResponseToRunState({
          prev: runState,
          guard,
          rawResponse: localResp,
          source: 'deterministic_local',
          language: prefs.language,
        });
        commitTurnState(nextState);
        setDraft('');
        return;
      }

      // Render optimistic learner turn bubble + calm Concept Card evaluation skeleton at 0ms
      setOptimisticMessage(guard.sanitizedText);
      setIsSubmitting(true);
      setDraft('');

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;
      const timer = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);

      const messageForApi =
        guard.classification === 'PARTIAL_OR_INCORRECT' && guard.cleanedReasoningText
          ? guard.cleanedReasoningText
          : guard.sanitizedText;

      const requestBody: TutorApiRequest = {
        learnerMessage: messageForApi,
        turnNumber: nextTurnNumber,
        hintsUsed: runState.hintsUsed,
        clarificationUsed: runState.clarificationUsed,
        allowedActions,
        language: prefs.language,
        priorTurns: runState.messages.map((m) => ({
          turnNumber: m.turnNumber,
          learnerSummary: m.learnerText.slice(0, 220),
          actionTaken: m.actionTaken,
          verdict: m.verdict,
        })),
        localVerifiedSteps: guard.verifiedSteps,
        localMisconception: guard.detectedMisconception,
      };

      try {
        const res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        window.clearTimeout(timer);
        if (seqRef.current !== currentSeq) return;

        if (!res.ok) {
          let errText = `HTTP ${res.status}`;
          try {
            const errJson = (await res.json()) as { error?: string; details?: string };
            errText = errJson.details || errJson.error || errText;
          } catch {
            // Keep status text
          }
          throw new Error(errText);
        }

        const apiJson = (await res.json()) as TutorApiResponse;
        const nextState = applyTutorResponseToRunState({
          prev: runState,
          guard,
          rawResponse: apiJson,
          source: 'live_gemini',
          language: prefs.language,
        });
        commitTurnState(nextState);
      } catch (err) {
        window.clearTimeout(timer);
        if (seqRef.current !== currentSeq) return;
        const msg = err instanceof Error ? err.message : 'Network error';
        const fallbackResp = buildOfflineFallbackResponse({
          nextTurnNumber,
          hintsUsed: runState.hintsUsed,
          clarificationUsed: runState.clarificationUsed,
          guard,
          language: prefs.language,
        });
        const nextState = applyTutorResponseToRunState({
          prev: runState,
          guard,
          rawResponse: fallbackResp,
          source: 'offline_fallback',
          language: prefs.language,
          errorDetails: msg,
        });
        commitTurnState(nextState);
      } finally {
        if (seqRef.current === currentSeq) {
          setIsSubmitting(false);
          setOptimisticMessage(null);
        }
      }
    },
    [commitTurnState, isSubmitting, prefs.language, runState],
  );

  const handleSubmitAttempt = (overrideText?: string) => {
    const text = overrideText !== undefined ? overrideText : draft;
    void executeSubmission(text);
  };

  const handleShowSolution = () => {
    void executeSubmission('Show me the answer');
  };

  const handleStartNewRun = () => {
    seqRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    stopSpeech();
    setIsSubmitting(false);
    setOptimisticMessage(null);
    setDraft('');
    const fresh = createInitialRunState();
    setRunState(fresh);
    try {
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage errors
    }
  };

  const handleCopySummary = async (): Promise<boolean> => {
    const text = buildStudySummaryText(runState, prefs.language);
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  const handleDownloadSummary = () => {
    const text = buildStudySummaryText(runState, prefs.language);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sutrastep-summary-${runState.runId}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleInsertPins = useCallback((text: string) => {
    setDraft((prev) => (prev ? `${prev} ${text}` : text));
  }, []);

  const copy = UI_COPY[prefs.language];

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        <div className="flex min-h-screen text-[var(--text-primary)]">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[var(--accent-btn)] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
          >
            Skip to main content
          </a>
          <AppSidebar
            language={prefs.language}
            activeTab={activeTab}
            runState={runState}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            onTabChange={setActiveTab}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <ProblemBanner
              language={prefs.language}
              theme={prefs.theme}
              turns={isSubmitting ? Math.min(MAX_TURNS, runState.turns + 1) : runState.turns}
              hintsUsed={runState.hintsUsed}
              clarificationUsed={runState.clarificationUsed}
              onToggleLanguage={(lang) => setPrefs((p) => ({ ...p, language: lang }))}
              onToggleTheme={() =>
                setPrefs((p) => ({ ...p, theme: p.theme === 'light' ? 'dark' : 'light' }))
              }
              onStartNewRun={handleStartNewRun}
              onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
            />

            <main id="main-content" className="mx-auto w-full max-w-[1320px] flex-1 px-3 py-4 sm:px-6 sm:py-6">
              <AnimatePresence mode="wait">
                {activeTab === 'simulator' ? (
                  <m.div
                    key="simulator"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                  >
                    <ErrorBoundary language={prefs.language}>
                      <Suspense
                        fallback={
                          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
                            Loading Trace Simulator…
                          </div>
                        }
                      >
                        <ExtensionSimulator language={prefs.language} />
                      </Suspense>
                    </ErrorBoundary>
                  </m.div>
                ) : activeTab === 'architecture' ? (
                  <m.div
                    key="architecture"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                  >
                    <ErrorBoundary language={prefs.language}>
                      <Suspense
                        fallback={
                          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
                            Loading Architecture &amp; Card…
                          </div>
                        }
                      >
                        <ArchitectureView language={prefs.language} runState={runState} />
                      </Suspense>
                    </ErrorBoundary>
                  </m.div>
                ) : (
                  <m.div
                    key="tutor"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
                  >
                    <div className="lg:col-span-6">
                      <ErrorBoundary language={prefs.language}>
                        <ArrayTraceBoard
                          key={runState.runId}
                          language={prefs.language}
                          status={runState.status}
                          verifiedSteps={runState.verifiedSteps}
                          turns={runState.turns}
                          onInsertPins={handleInsertPins}
                        />
                      </ErrorBoundary>
                    </div>

                    <div className="lg:col-span-6">
                      <ErrorBoundary language={prefs.language}>
                        <TutorDialogue
                          language={prefs.language}
                          state={runState}
                          history={history}
                          draft={draft}
                          isSubmitting={isSubmitting}
                          optimisticMessage={optimisticMessage}
                          speakingTurnId={speakingTurnId}
                          onDraftChange={setDraft}
                          onSubmitAttempt={handleSubmitAttempt}
                          onShowSolution={handleShowSolution}
                          onStartNewRun={handleStartNewRun}
                          onCopySummary={handleCopySummary}
                          onDownloadSummary={handleDownloadSummary}
                          onSpeakText={handleSpeakText}
                        />
                      </ErrorBoundary>
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </main>

            <footer className="mx-auto w-full max-w-[1320px] px-3 pb-6 pt-1 text-center text-xs text-[var(--text-secondary)] sm:px-6">
              {copy.brandTitle} · {copy.problemLabel}: [3, 8, 12, 17, 23, 31, 38, 42, 56] ·{' '}
              {copy.targetLabel} 31
            </footer>
          </div>
        </div>
      </LazyMotion>
    </MotionConfig>
  );
}
