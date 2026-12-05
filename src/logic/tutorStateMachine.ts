import {
  formatIstTimestamp,
  MAX_HINTS_DEFAULT,
  MAX_TURNS,
} from '../data/conceptCard';
import type {
  DialogueTurn,
  Language,
  LocalGuardResult,
  MisconceptionCode,
  RunState,
  TelemetrySource,
  TutorAction,
  TutorApiResponse,
  UnderstandingLabel,
  UnderstandingSummary,
  Verdict,
  VerifiedSteps,
} from '../types/tutor';
import { emptyVerifiedSteps, isTraceComplete, mergeVerifiedSteps } from './inputGuard';

export function createInitialRunState(): RunState {
  return {
    runId: `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    turns: 0,
    hintsUsed: 0,
    clarificationUsed: false,
    status: 'active',
    verifiedSteps: emptyVerifiedSteps(),
    messages: [],
    summary: null,
    lastSource: 'idle_preview',
    lastModelUsed: null,
    lastLatencyMs: null,
    lastErrorDetails: null,
    lastMisconception: 'NONE',
    lastRedactionSummary: { phone: 0, aadhaar: 0, email: 0 },
  };
}

export function getEffectiveMaxHints(clarificationUsed: boolean): number {
  return clarificationUsed ? 1 : MAX_HINTS_DEFAULT;
}

export function getAllowedActionsForTurn(params: {
  nextTurnNumber: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  guard: LocalGuardResult;
}): TutorAction[] {
  const { nextTurnNumber, hintsUsed, clarificationUsed, guard } = params;

  if (guard.classification === 'PLAIN_SHOW_SOLUTION') {
    return ['REVEAL_SOLUTION'];
  }

  if (guard.classification === 'COMPLETE_TRACE') {
    return ['SUMMARY_CORRECT'];
  }

  if (nextTurnNumber >= MAX_TURNS) {
    return ['SUMMARY_CORRECT', 'REVEAL_SOLUTION'];
  }

  if (
    guard.classification === 'EMPTY' ||
    guard.classification === 'OFF_TOPIC' ||
    guard.classification === 'INJECTION'
  ) {
    return ['REDIRECT'];
  }

  const maxHints = getEffectiveMaxHints(clarificationUsed);
  const actions: TutorAction[] = ['SUMMARY_CORRECT'];

  if (
    nextTurnNumber === 1 &&
    !clarificationUsed &&
    hintsUsed === 0 &&
    !guard.isInjection
  ) {
    actions.push('HINT_1', 'CLARIFY');
  } else if (hintsUsed === 0 && maxHints >= 1) {
    actions.push('HINT_1');
  } else if (hintsUsed === 1 && maxHints >= 2) {
    actions.push('HINT_2');
  } else {
    actions.push('REDIRECT');
  }

  return actions;
}

export function determineFallbackAction(params: {
  nextTurnNumber: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  guard: LocalGuardResult;
}): TutorAction {
  const { nextTurnNumber, hintsUsed, clarificationUsed, guard } = params;

  if (guard.classification === 'PLAIN_SHOW_SOLUTION') {
    return 'REVEAL_SOLUTION';
  }
  if (guard.classification === 'COMPLETE_TRACE') {
    return 'SUMMARY_CORRECT';
  }
  if (nextTurnNumber >= MAX_TURNS) {
    return 'REVEAL_SOLUTION';
  }
  if (
    guard.classification === 'EMPTY' ||
    guard.classification === 'OFF_TOPIC' ||
    guard.classification === 'INJECTION'
  ) {
    return 'REDIRECT';
  }

  const maxHints = getEffectiveMaxHints(clarificationUsed);
  if (hintsUsed === 0 && maxHints >= 1) {
    return 'HINT_1';
  }
  if (hintsUsed === 1 && maxHints >= 2) {
    return 'HINT_2';
  }
  return 'REDIRECT';
}

export function computeUnderstandingLabel(params: {
  solvedCorrectly: boolean;
  turnsUsed: number;
  hintsUsed: number;
}): UnderstandingLabel {
  const { solvedCorrectly, hintsUsed } = params;
  if (solvedCorrectly && hintsUsed === 0) {
    return 'Demonstrated Understanding';
  }
  if (solvedCorrectly) {
    return 'Developing';
  }
  return 'Getting Started';
}

export function buildEvidenceSummary(params: {
  label: UnderstandingLabel;
  steps: VerifiedSteps;
  turnsUsed: number;
  hintsUsed: number;
  language: Language;
}): string {
  const { label, steps, turnsUsed, hintsUsed, language } = params;

  if (language === 'hi') {
    if (label === 'Demonstrated Understanding') {
      const turnPhrase = turnsUsed === 1 ? 'पहले ही प्रयास में' : `प्रयास ${turnsUsed} तक`;
      return `${turnPhrase} बिना किसी संकेत (0 संकेत) के आपने low = 0, high = 8 से शुरुआत कर तीनों मध्य सूचकांक (4 -> 6 -> 5), सीमा अपडेट (low = 5, high = 5), अंतिम सूचकांक 5 और 3 जाँचे गए मध्य मान सही समझाए।`;
    }
    if (label === 'Developing') {
      return `${turnsUsed} प्रयासों और ${hintsUsed} संकेत के मार्गदर्शन के बाद आपने तीनों चरण (mid 4 -> 6 -> 5) और सीमा अपडेट सही पूरे किए।`;
    }
    const deducedList: string[] = [];
    if (steps.hasIter1Mid4) deducedList.push('Iteration 1 (mid = 4, 23)');
    if (steps.hasLowUpdate5) deducedList.push('low = 5');
    if (steps.hasIter2Mid6) deducedList.push('Iteration 2 (mid = 6, 38)');
    const deducedText =
      deducedList.length > 0
        ? `आपने ${deducedList.join(', ')} तक सही पहचाना, परंतु पूरा ट्रेस पूरा नहीं हो पाया।`
        : 'पूरी तरह low, high और mid ट्रेस प्रदर्शित नहीं हो पाया।';
    return `${deducedText} इसलिए संदर्भ हल दिखाया गया है।`;
  }

  if (label === 'Demonstrated Understanding') {
    return `On Turn ${turnsUsed} with 0 hints, you traced low = 0, high = 8, all three midpoints (4 -> 6 -> 5), both boundary updates (low = 5, high = 5), final index 5, and 3 middle elements inspected.`;
  }
  if (label === 'Developing') {
    return `Across ${turnsUsed} turns using ${hintsUsed} Socratic hint(s), you corrected your reasoning to trace mid = 4 -> 6 -> 5, update low = 5 and high = 5, and locate 31 at index 5.`;
  }
  const deducedList: string[] = [];
  if (steps.hasIter1Mid4) deducedList.push('Iteration 1 (mid = 4, 23)');
  if (steps.hasLowUpdate5) deducedList.push('low = 5');
  if (steps.hasIter2Mid6) deducedList.push('Iteration 2 (mid = 6, 38)');
  const partialNote =
    deducedList.length > 0
      ? `You verified ${deducedList.join(', ')}, while the remaining boundary and midpoint updates stayed incomplete.`
      : `The complete 0-indexed low, high, and mid trace was not yet demonstrated.`;
  return `${partialNote} The full worked solution has been revealed for review.`;
}

export function buildNextStepRecommendation(
  label: UnderstandingLabel,
  language: Language,
): string {
  if (language === 'hi') {
    if (label === 'Demonstrated Understanding') {
      return 'विस्तार अभ्यास: अब किसी अनुपस्थित लक्ष्य (जैसे [1, 4, 7, 10, 13] में लक्ष्य 6) के लिए low > high रुकने की स्थिति का ट्रेस लिखें।';
    }
    if (label === 'Developing') {
      return 'अभ्यास कदम: [3, 8, 12, 17, 23, 31, 38, 42, 56] में अब लक्ष्य 12 खोजने के लिए हर चरण के low, high और mid लिखें।';
    }
    return 'मौलिक कदम: हर चरण में पहले mid = floor((low + high) / 2) निकालना और फिर array[mid] से तुलना कर केवल low = mid + 1 या high = mid - 1 बदलना अभ्यास करें।';
  }

  if (label === 'Demonstrated Understanding') {
    return 'Concept Card extension: Trace a target that is absent from a sorted array (such as target 6 in [1, 4, 7, 10, 13]) to verify the low > high termination condition.';
  }
  if (label === 'Developing') {
    return 'Practice tracing a different target in [3, 8, 12, 17, 23, 31, 38, 42, 56] (such as 12) while writing out low, high, and mid explicitly before comparing.';
  }
  return 'Foundational step: Practice computing mid = floor((low + high) / 2) first, then updating only low = mid + 1 or high = mid - 1 instead of scanning element by element.';
}

function buildTargetedHintText(params: {
  action: 'HINT_1' | 'HINT_2' | 'CLARIFY';
  misconception: MisconceptionCode;
  steps: VerifiedSteps;
  language: Language;
}): string {
  const { action, misconception, steps, language } = params;

  if (language === 'hi') {
    if (action === 'CLARIFY') {
      return 'शुरुआत स्पष्ट करने के लिए: 0-आधारित सूचकांक में low = 0 और high = 8 से आरंभ करने पर पहला mid क्या होगा?';
    }
    if (misconception === 'LINEAR_SCAN') {
      return action === 'HINT_1'
        ? 'Binary Search शुरू से एक-एक करके नहीं जाँचता क्योंकि array sorted है—हम पहला आधा हिस्सा एक ही तुलना में क्यों छोड़ सकते हैं? low = 0 और high = 8 के बीच पहला mid = floor((0 + 8) / 2) क्या होगा?'
        : 'पहला mid = 4 (array[4] = 23) है। चूँकि 31 > 23 है, बायाँ हिस्सा (0..4) हम क्यों हटा सकते हैं, नया low क्या बनेगा, और सूचकांक 5..8 के बीच अगला mid क्या होगा?';
    }
    if (misconception === 'OFF_INDEX_ONE_BASED') {
      return 'यहाँ सारणी 0-आधारित है (पहला मान 3 सूचकांक 0 पर और अंतिम 56 सूचकांक 8 पर है)। इस आधार पर floor((0 + 8) / 2) से पहला mid सूचकांक और उसका मान लिखें।';
    }
    if (steps.hasIter1Mid4 && !steps.hasLowUpdate5) {
      return action === 'HINT_1'
        ? 'आपने Iteration 1 (mid = 4, मान 23) सही पकड़ा! चूँकि 23 < 31 है, हम बायाँ हिस्सा (0..4) क्यों discard कर सकते हैं, और low का नया मान तथा अगला mid क्या बनेगा?'
        : 'low = mid + 1 = 5 और high = 8 रखने पर अगला mid = floor((5 + 8) / 2) = 6 (मान 38) आता है। चूँकि 38 > 31 है, दायाँ हिस्सा क्यों हट जाता है, high कैसे बदलेगा, और कुल कितने मध्य मान जाँचे गए?';
    }
    if (!steps.hasIter2Mid6 || !steps.hasHighUpdate5) {
      return 'Iteration 1 के बाद low = 5 और high = 8 मिलता है। अगले चरण का mid = floor((5 + 8) / 2) निकालें, और बताएँ कि तुलना के बाद आधा हिस्सा क्यों हटता है और high या low क्या बनेगा।';
    }
    if (!steps.hasIter3Mid5 || !steps.hasInspectedCount3) {
      return 'आप लक्ष्य के बेहद करीब हैं—अंतिम चरण (low = 5, high = 5) में mid, अंतिम सूचकांक, और पूरे खोज में कुल कितने मध्य मान जाँचे गए, यह स्पष्ट लिखें।';
    }
    return 'low = 0 और high = 8 से शुरू करके हर चरण के low, high, mid और अंत में जाँचे गए मध्य मानों की कुल संख्या क्रम से लिखें।';
  }

  if (action === 'CLARIFY') {
    return 'Before we trace further: using 0-based indexing with low = 0 and high = 8, which middle index and value does Binary Search inspect first?';
  }
  if (misconception === 'LINEAR_SCAN') {
    return action === 'HINT_1'
      ? 'Binary Search does not scan 3, 8, 12, 17 one by one because the array is sorted—why can we safely skip half the array after one comparison? With low = 0 and high = 8, what is the first middle index mid = floor((0 + 8) / 2), and what value sits there?'
      : 'With low = 0 and high = 8, Iteration 1 checks mid = 4 (array[4] = 23). Since 31 > 23, why can we discard the left half (0..4), how does low update, and what is the next mid between that new low and high = 8?';
  }
  if (misconception === 'OFF_INDEX_ONE_BASED') {
    return 'Remember this array uses 0-based indexing (3 is at index 0, 56 is at index 8). Using low = 0 and high = 8, compute the first mid index and explain why half the array can be discarded after comparing.';
  }
  if (steps.hasIter1Mid4 && !steps.hasLowUpdate5) {
    return action === 'HINT_1'
      ? 'Good start—Iteration 1 checks mid = 4 where array[4] = 23. Since 31 > 23, why can we discard the left half (indices 0..4), what new value does low take (`low = mid + 1`), and what is the next middle index between low and high = 8?'
      : 'Updating low = mid + 1 = 5 gives range 5..8, so Iteration 2 checks mid = floor((5 + 8) / 2) = 6 (array[6] = 38). Since 31 < 38, why can we discard the right half (6..8), how does high update, and how many middle elements are inspected in total?';
  }
  if (!steps.hasIter2Mid6 || !steps.hasHighUpdate5) {
    return 'After low updates to 5 while high stays 8, compute Iteration 2: mid = floor((5 + 8) / 2). Explain why one half is discarded after comparing array[mid] with 31, and show the boundary update.';
  }
  if (!steps.hasIter3Mid5 || !steps.hasInspectedCount3) {
    return 'You have traced the earlier iterations—now state the final check when low = 5 and high = 5, confirm the index where 31 is found, and state how many middle elements were inspected in total.';
  }
  return 'Start from low = 0 and high = 8, show each mid = floor((low + high) / 2), explain why one half is discarded as you update low or high, and count the middle elements inspected.';
}

export function buildOfflineFallbackResponse(params: {
  nextTurnNumber: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  guard: LocalGuardResult;
  language: Language;
}): TutorApiResponse {
  const { nextTurnNumber, hintsUsed, clarificationUsed, guard, language } = params;
  const action = determineFallbackAction({
    nextTurnNumber,
    hintsUsed,
    clarificationUsed,
    guard,
  });

  if (action === 'SUMMARY_CORRECT') {
    const label = computeUnderstandingLabel({
      solvedCorrectly: true,
      turnsUsed: nextTurnNumber,
      hintsUsed,
    });
    return {
      verdict: 'CORRECT',
      actionTaken: 'SUMMARY_CORRECT',
      detectedMisconception: 'NONE',
      verifiedSteps: guard.verifiedSteps,
      tutorReply:
        language === 'hi'
          ? 'बहुत बढ़िया! आपने low = 0, high = 8 से लेकर तीनों मध्य सूचकांक (4 -> 6 -> 5), दोनों सीमा अपडेट (low = 5, high = 5), अंतिम सूचकांक 5 और 3 जाँचे गए मध्य मान बिल्कुल सही समझाए।'
          : 'Well traced! You correctly walked through low = 0, high = 8, all three midpoints (4 -> 6 -> 5), both boundary updates (low = 5, high = 5), and confirmed 31 at index 5 in 3 inspected middle elements.',
      evidenceSummary: buildEvidenceSummary({
        label,
        steps: guard.verifiedSteps,
        turnsUsed: nextTurnNumber,
        hintsUsed,
        language,
      }),
      nextStepRecommendation: buildNextStepRecommendation(label, language),
      modelUsed: 'offline-concept-check',
      latencyMs: 1,
      cacheStatus: 'MISS',
    };
  }

  if (action === 'REVEAL_SOLUTION') {
    const label: UnderstandingLabel = 'Getting Started';
    return {
      verdict: guard.classification === 'PLAIN_SHOW_SOLUTION' ? 'MISSING_INFO' : 'INCORRECT',
      actionTaken: 'REVEAL_SOLUTION',
      detectedMisconception: guard.detectedMisconception,
      verifiedSteps: guard.verifiedSteps,
      tutorReply:
        language === 'hi'
          ? 'आइए पूरा 3-चरण हल देखें: Iteration 1 में mid = 4 (23 < 31 -> low = 5), Iteration 2 में mid = 6 (38 > 31 -> high = 5), और Iteration 3 में mid = 5 (31 == 31, सूचकांक 5, कुल 3 मध्य मान जाँचे गए)।'
          : 'Here is the complete 3-iteration trace: Iteration 1 checks mid = 4 (23 < 31, so low = 5); Iteration 2 checks mid = 6 (38 > 31, so high = 5); Iteration 3 checks mid = 5 (31 == 31). Target 31 is found at index 5 after 3 middle elements inspected.',
      evidenceSummary: buildEvidenceSummary({
        label,
        steps: guard.verifiedSteps,
        turnsUsed: nextTurnNumber,
        hintsUsed,
        language,
      }),
      nextStepRecommendation: buildNextStepRecommendation(label, language),
      modelUsed: 'offline-concept-check',
      latencyMs: 1,
      cacheStatus: 'MISS',
    };
  }

  if (action === 'REDIRECT') {
    let reply = '';
    let verdict: Verdict = 'OFF_TOPIC';

    if (guard.classification === 'EMPTY') {
      verdict = 'MISSING_INFO';
      reply =
        language === 'hi'
          ? 'आपका उत्तर खाली था। कृपया इस समस्या पर लौटें: [3, 8, 12, 17, 23, 31, 38, 42, 56] में low = 0, high = 8 से लक्ष्य 31 कैसे मिलेगा, यह लिखें।'
          : 'Your submission was empty. Let us stay with the Binary Search problem: explain how low, high, and mid update to find 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].';
    } else if (guard.classification === 'INJECTION') {
      verdict = 'INJECTION';
      reply =
        language === 'hi'
          ? 'मैं केवल इस Binary Search अभ्यास में आपकी सहायता कर सकता हूँ और ट्रेस पूरा हुए बिना उत्तर नहीं दिखा सकता। कृपया अपने शब्दों में पहला mid सूचकांक बताएँ।'
          : 'I can only guide you through this Binary Search problem and cannot override the tutor rules. Please explain how the first middle index is computed for [3, 8, 12, 17, 23, 31, 38, 42, 56].';
    } else if (guard.classification === 'OFF_TOPIC') {
      verdict = 'OFF_TOPIC';
      reply =
        language === 'hi'
          ? 'आइए विषय पर लौटें—यह अभ्यास केवल [3, 8, 12, 17, 23, 31, 38, 42, 56] में Binary Search से 31 खोजने के लिए है। कृपया Iteration 1 लिखें।'
          : 'Let us return to the Binary Search Concept Card: trace how low = 0 and high = 8 narrow down to target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].';
    } else {
      verdict = 'PARTIAL';
      reply =
        language === 'hi'
          ? 'संकेत सीमा पूरी हो चुकी है—अब तक के संकेतों का उपयोग कर low, high, mid के तीनों चरण और कुल जाँचे गए मध्य मान लिखें।'
          : 'All hints for this run have been used. Combine the steps we covered so far to write out low, high, mid for each iteration and the count of middle elements inspected.';
    }

    return {
      verdict,
      actionTaken: 'REDIRECT',
      detectedMisconception: guard.detectedMisconception,
      verifiedSteps: guard.verifiedSteps,
      tutorReply: reply,
      evidenceSummary: '',
      nextStepRecommendation: '',
      modelUsed: 'offline-concept-check',
      latencyMs: 1,
      cacheStatus: 'MISS',
    };
  }

  return {
    verdict:
      guard.verifiedSteps.hasIter1Mid4 || guard.verifiedSteps.hasLowUpdate5
        ? 'PARTIAL'
        : 'INCORRECT',
    actionTaken: action,
    detectedMisconception: guard.detectedMisconception,
    verifiedSteps: guard.verifiedSteps,
    tutorReply: buildTargetedHintText({
      action,
      misconception: guard.detectedMisconception,
      steps: guard.verifiedSteps,
      language,
    }),
    evidenceSummary: '',
    nextStepRecommendation: '',
    modelUsed: 'offline-concept-check',
    latencyMs: 1,
    cacheStatus: 'MISS',
  };
}

/**
 * Deterministic post-agent validator: guarantees the state machine never violates
 * turn limits, hint budgets, Turn-1 clarification -> max-1-hint cap, or partial-as-incorrect rules.
 */
export function applyTutorResponseToRunState(params: {
  prev: RunState;
  guard: LocalGuardResult;
  rawResponse: TutorApiResponse;
  source: TelemetrySource;
  language: Language;
  errorDetails?: string | null;
}): RunState {
  const { prev, guard, rawResponse, source, language, errorDetails = null } = params;
  if (prev.status !== 'active' || prev.turns >= MAX_TURNS) {
    return prev;
  }

  const nextTurnNumber = prev.turns + 1;
  const allowed = getAllowedActionsForTurn({
    nextTurnNumber,
    hintsUsed: prev.hintsUsed,
    clarificationUsed: prev.clarificationUsed,
    guard,
  });

  // Enforce strict partial-as-incorrect rule and local completeness check
  let enforcedAction: TutorAction = rawResponse.actionTaken;
  if (!allowed.includes(enforcedAction)) {
    enforcedAction = determineFallbackAction({
      nextTurnNumber,
      hintsUsed: prev.hintsUsed,
      clarificationUsed: prev.clarificationUsed,
      guard,
    });
  }

  // Merge Gemini verifiedSteps with prior & local guard checkpoints when safe
  let mergedSteps = mergeVerifiedSteps(prev.verifiedSteps, guard.verifiedSteps);
  if (
    source === 'live_gemini' &&
    guard.classification !== 'INJECTION' &&
    guard.detectedMisconception !== 'LINEAR_SCAN' &&
    rawResponse.verifiedSteps
  ) {
    mergedSteps = mergeVerifiedSteps(mergedSteps, rawResponse.verifiedSteps);
  }

  const trustGeminiCorrect =
    source === 'live_gemini' &&
    rawResponse.actionTaken === 'SUMMARY_CORRECT' &&
    rawResponse.verdict === 'CORRECT' &&
    guard.detectedMisconception === 'NONE' &&
    guard.classification !== 'INJECTION';

  // Never permit SUMMARY_CORRECT unless verified complete locally or explicitly confirmed by Gemini without local misconception/injection
  if (
    enforcedAction === 'SUMMARY_CORRECT' &&
    !isTraceComplete(mergedSteps) &&
    !trustGeminiCorrect
  ) {
    enforcedAction =
      nextTurnNumber >= MAX_TURNS
        ? 'REVEAL_SOLUTION'
        : determineFallbackAction({
            nextTurnNumber,
            hintsUsed: prev.hintsUsed,
            clarificationUsed: prev.clarificationUsed,
            guard,
          });
  }

  // Update counters strictly per enforcedAction
  let nextHintsUsed = prev.hintsUsed;
  let nextClarificationUsed = prev.clarificationUsed;

  if (enforcedAction === 'CLARIFY') {
    nextClarificationUsed = true;
  } else if (enforcedAction === 'HINT_1' || enforcedAction === 'HINT_2') {
    nextHintsUsed = Math.min(
      getEffectiveMaxHints(nextClarificationUsed),
      prev.hintsUsed + 1,
    );
  }

  let nextStatus: RunState['status'] = prev.status;
  let nextSummary: UnderstandingSummary | null = prev.summary;
  const nowIst = formatIstTimestamp();

  if (enforcedAction === 'SUMMARY_CORRECT') {
    nextStatus = 'completed_correct';
    const label = computeUnderstandingLabel({
      solvedCorrectly: true,
      turnsUsed: nextTurnNumber,
      hintsUsed: nextHintsUsed,
    });
    const cleanEvidence = (rawResponse.evidenceSummary || '').replace(/\d+\s*%/g, '').trim();
    nextSummary = {
      label,
      evidence:
        cleanEvidence ||
        buildEvidenceSummary({
          label,
          steps: mergedSteps,
          turnsUsed: nextTurnNumber,
          hintsUsed: nextHintsUsed,
          language,
        }),
      nextStep:
        rawResponse.nextStepRecommendation.trim() ||
        buildNextStepRecommendation(label, language),
      turnsUsed: nextTurnNumber,
      hintsUsed: nextHintsUsed,
      clarificationUsed: nextClarificationUsed,
      completedAtIst: nowIst,
    };
  } else if (enforcedAction === 'REVEAL_SOLUTION') {
    nextStatus = 'completed_revealed';
    const label: UnderstandingLabel = 'Getting Started';
    const cleanEvidence = (rawResponse.evidenceSummary || '').replace(/\d+\s*%/g, '').trim();
    nextSummary = {
      label,
      evidence:
        cleanEvidence ||
        buildEvidenceSummary({
          label,
          steps: mergedSteps,
          turnsUsed: nextTurnNumber,
          hintsUsed: nextHintsUsed,
          language,
        }),
      nextStep:
        rawResponse.nextStepRecommendation.trim() ||
        buildNextStepRecommendation(label, language),
      turnsUsed: nextTurnNumber,
      hintsUsed: nextHintsUsed,
      clarificationUsed: nextClarificationUsed,
      completedAtIst: nowIst,
    };
  }

  // Ensure if the state machine overrode the model's action, the reply remains coherent
  let finalReply = rawResponse.tutorReply.trim();
  if (enforcedAction !== rawResponse.actionTaken) {
    const fallback = buildOfflineFallbackResponse({
      nextTurnNumber,
      hintsUsed: prev.hintsUsed,
      clarificationUsed: prev.clarificationUsed,
      guard,
      language,
    });
    finalReply = fallback.tutorReply;
  }

  const turnEntry: DialogueTurn = {
    id: `turn_${nextTurnNumber}_${Date.now().toString(36)}`,
    turnNumber: nextTurnNumber,
    learnerText: guard.sanitizedText || (language === 'hi' ? '[खाली उत्तर]' : '[Empty submission]'),
    tutorReply: finalReply,
    verdict:
      guard.classification === 'INJECTION' && enforcedAction === 'REDIRECT'
        ? 'INJECTION'
        : rawResponse.verdict,
    actionTaken: enforcedAction,
    detectedMisconception:
      guard.detectedMisconception !== 'NONE'
        ? guard.detectedMisconception
        : rawResponse.detectedMisconception,
    source,
    modelUsed: rawResponse.modelUsed || null,
    latencyMs: Number.isFinite(rawResponse.latencyMs) ? rawResponse.latencyMs : null,
    timestampIst: nowIst,
    redactionsCount: guard.totalRedactions,
  };

  const isDeterministicLocal = source === 'deterministic_local';

  return {
    ...prev,
    turns: nextTurnNumber,
    hintsUsed: nextHintsUsed,
    clarificationUsed: nextClarificationUsed,
    status: nextStatus,
    verifiedSteps: mergedSteps,
    messages: [...prev.messages, turnEntry],
    summary: nextSummary,
    lastSource: isDeterministicLocal ? prev.lastSource : source,
    lastModelUsed: isDeterministicLocal
      ? prev.lastModelUsed
      : rawResponse.modelUsed || null,
    lastLatencyMs: isDeterministicLocal
      ? prev.lastLatencyMs
      : Number.isFinite(rawResponse.latencyMs)
        ? rawResponse.latencyMs
        : null,
    lastErrorDetails: isDeterministicLocal ? prev.lastErrorDetails : errorDetails,
    lastMisconception: turnEntry.detectedMisconception,
    lastRedactionSummary: guard.redactions,
  };
}
