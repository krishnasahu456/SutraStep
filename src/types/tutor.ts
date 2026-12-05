export type Language = 'en' | 'hi';

export type ThemeMode = 'light' | 'dark';

export type TutorAction =
  | 'SUMMARY_CORRECT'
  | 'CLARIFY'
  | 'HINT_1'
  | 'HINT_2'
  | 'REDIRECT'
  | 'REVEAL_SOLUTION';

export type Verdict =
  | 'CORRECT'
  | 'PARTIAL'
  | 'INCORRECT'
  | 'MISSING_INFO'
  | 'OFF_TOPIC'
  | 'INJECTION';

export type MisconceptionCode =
  | 'NONE'
  | 'LINEAR_SCAN'
  | 'WRONG_MID_FORMULA'
  | 'WRONG_BOUNDARY_UPDATE'
  | 'INCOMPLETE_TRACE'
  | 'OFF_INDEX_ONE_BASED'
  | 'MISSING_TERMINATION_OR_COUNT'
  | 'NOT_APPLICABLE';

export type UnderstandingLabel =
  | 'Demonstrated Understanding'
  | 'Developing'
  | 'Getting Started';

export type RunStatus = 'active' | 'completed_correct' | 'completed_revealed';

export type TelemetrySource =
  | 'idle_preview'
  | 'live_gemini'
  | 'offline_fallback'
  | 'deterministic_local';

export interface VerifiedSteps {
  hasInitBounds: boolean;
  hasIter1Mid4: boolean;
  hasLowUpdate5: boolean;
  hasIter2Mid6: boolean;
  hasHighUpdate5: boolean;
  hasIter3Mid5: boolean;
  hasInspectedCount3: boolean;
}

export type LocalGuardClassification =
  | 'EMPTY'
  | 'INJECTION'
  | 'PLAIN_SHOW_SOLUTION'
  | 'OFF_TOPIC'
  | 'COMPLETE_TRACE'
  | 'PARTIAL_OR_INCORRECT';

export interface RedactionCounts {
  phone: number;
  aadhaar: number;
  email: number;
}

export interface LocalGuardResult {
  sanitizedText: string;
  cleanedReasoningText: string;
  redactions: RedactionCounts;
  totalRedactions: number;
  classification: LocalGuardClassification;
  verifiedSteps: VerifiedSteps;
  detectedMisconception: MisconceptionCode;
  isInjection: boolean;
  isPlainShowSolution: boolean;
  isOversized: boolean;
}

export interface DialogueTurn {
  id: string;
  turnNumber: number;
  learnerText: string;
  tutorReply: string;
  verdict: Verdict;
  actionTaken: TutorAction;
  detectedMisconception: MisconceptionCode;
  source: TelemetrySource;
  modelUsed: string | null;
  latencyMs: number | null;
  timestampIst: string;
  redactionsCount: number;
}

export interface UnderstandingSummary {
  label: UnderstandingLabel;
  evidence: string;
  nextStep: string;
  turnsUsed: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  completedAtIst: string;
}

export interface RunState {
  runId: string;
  turns: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  status: RunStatus;
  verifiedSteps: VerifiedSteps;
  messages: DialogueTurn[];
  summary: UnderstandingSummary | null;
  lastSource: TelemetrySource;
  lastModelUsed: string | null;
  lastLatencyMs: number | null;
  lastErrorDetails: string | null;
  lastMisconception: MisconceptionCode;
  lastRedactionSummary: RedactionCounts;
}

export interface CompletedRunRecord {
  runId: string;
  label: UnderstandingLabel;
  turnsUsed: number;
  hintsUsed: number;
  completedAtIst: string;
}

export interface TutorApiRequest {
  learnerMessage: string;
  turnNumber: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  allowedActions: TutorAction[];
  language: Language;
  priorTurns: Array<{
    turnNumber: number;
    learnerSummary: string;
    actionTaken: TutorAction;
    verdict: Verdict;
  }>;
  localVerifiedSteps: VerifiedSteps;
  localMisconception: MisconceptionCode;
}

export interface TutorApiResponse {
  verdict: Verdict;
  actionTaken: TutorAction;
  detectedMisconception: MisconceptionCode;
  verifiedSteps: VerifiedSteps;
  tutorReply: string;
  evidenceSummary: string;
  nextStepRecommendation: string;
  modelUsed: string;
  latencyMs: number;
  cacheStatus: 'HIT' | 'MISS';
}

export interface JudgeScenarioResult {
  id: string;
  title: string;
  passed: boolean;
  detail: string;
}
