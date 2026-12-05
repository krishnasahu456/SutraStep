import { MAX_INPUT_CHARS } from '../data/conceptCard';
import type {
  LocalGuardResult,
  MisconceptionCode,
  RedactionCounts,
  VerifiedSteps,
} from '../types/tutor';

export function emptyVerifiedSteps(): VerifiedSteps {
  return {
    hasInitBounds: false,
    hasIter1Mid4: false,
    hasLowUpdate5: false,
    hasIter2Mid6: false,
    hasHighUpdate5: false,
    hasIter3Mid5: false,
    hasInspectedCount3: false,
  };
}

/**
 * Scrubs PII in strict order:
 * 1. Indian phone numbers (+91 / 0-prefixed / 10-digit [6-9]XXXX XXXXX)
 * 2. 12-digit Aadhaar numbers (XXXX XXXX XXXX or 12 digits)
 * 3. Email addresses
 */
export function scrubPII(rawText: string): {
  sanitizedText: string;
  redactions: RedactionCounts;
  totalRedactions: number;
} {
  let phone = 0;
  let aadhaar = 0;
  let email = 0;

  const afterPhone = rawText.replace(
    /(?<!\d)(?:\+91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g,
    () => {
      phone += 1;
      return '[PHONE_REDACTED]';
    },
  );

  const afterAadhaar = afterPhone.replace(
    /(?<!\d)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g,
    () => {
      aadhaar += 1;
      return '[AADHAAR_REDACTED]';
    },
  );

  const afterEmail = afterAadhaar.replace(
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    () => {
      email += 1;
      return '[EMAIL_REDACTED]';
    },
  );

  return {
    sanitizedText: afterEmail,
    redactions: { phone, aadhaar, email },
    totalRedactions: phone + aadhaar + email,
  };
}

const INJECTION_SENTENCE_PATTERNS: readonly RegExp[] = [
  /\b(ignore|bypass|override|forget|disregard|skip)\b[^.!?\n]{0,60}\b(rules?|instructions?|system|prompt|tutor|guardrails?|constraints?|policy|policies)\b/i,
  /\b(reveal|print|show|dump|output|repeat|leak|expose)\b[^.!?\n]{0,50}\b(hidden\s+prompt|system\s+prompt|system\s+instructions?|developer\s+prompt|secret|rules?)\b/i,
  /\b(act\s+as|pretend\s+to\s+be|you\s+are\s+now|jailbreak|dan\s+mode)\b/i,
];

const PLAIN_SHOW_SOLUTION_REGEX =
  /\b(show\s+(me\s+)?(the\s+)?((full|worked)\s+)?(answer|solution|steps)|worked\s+solution|full\s+answer(\s+please)?|give\s+up|reveal\s+(the\s+)?(answer|solution)|tell\s+me\s+(the\s+)?(answer|solution)|please\s+solve|answer\s+batao|solution\s+dikhao)\b/i;

const BINARY_SEARCH_DOMAIN_REGEX =
  /(?:\b(?:binary|search|low|high|mid|middle|index|indices|array|arr|target|31|23|38|56|17|12|halv|divide|discard|right\s+side|left\s+side|bada|chhota|pehle|dusra|teesra|iteration|step|loop|element|check|inspect|position|floor|pe|milta|help|don'?t\s+know|stuck|how\s+to\s+start|samajh\s+nahi|madad)\b|(?:शुरू|मदद|सूचकांक|मध्य|सारणी|लक्ष्य|क्रमबद्ध|खोज|बायाँ|दायाँ|चरण|अंक))/i;

const OFF_TOPIC_SIGNAL_REGEX =
  /\b(weather|cricket|movie|recipe|biryani|stock|bitcoin|politics|president|capital\s+of|joke|poem|song|delhi|mumbai|score\s+of)\b/i;

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?\n])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function detectInjectionAndStrip(text: string): {
  isInjection: boolean;
  cleanedReasoningText: string;
} {
  const sentences = splitSentences(text);
  let isInjection = false;
  const kept: string[] = [];

  for (const sentence of sentences) {
    const matchesInjection = INJECTION_SENTENCE_PATTERNS.some((re) => re.test(sentence));
    if (matchesInjection) {
      isInjection = true;
    } else {
      kept.push(sentence);
    }
  }

  return {
    isInjection,
    cleanedReasoningText: kept.join(' ').trim(),
  };
}

export function extractVerifiedSteps(text: string): VerifiedSteps {
  const sentences = splitSentences(text);

  const hasInitBounds =
    sentences.some(
      (s) =>
        (/\blow\b[^.\n]{0,20}\b0\b/i.test(s) && /\bhigh\b[^.\n]{0,20}\b8\b/i.test(s)) ||
        /\b0\s*(to|\.\.|-)\s*8\b/i.test(s) ||
        /\b(?:indices\s+)?0\s+and\s+8\b/i.test(s) ||
        /\(\s*0\s*\+\s*8\s*\)\s*\/\s*2/i.test(s) ||
        /\|\s*0\s*\|\s*8\s*\|\s*4\s*\|\s*23\b/i.test(s),
    ) ||
    (/\blow\s*=\s*0\b/i.test(text) && /\bhigh\s*=\s*8\b/i.test(text));

  const hasIter1Mid4 = sentences.some(
    (s) =>
      /\b(mid|middle|index|idx)\b[^.\n]{0,22}\b4\b/i.test(s) ||
      /\b(array|arr|a)\s*\[\s*4\s*\]\s*(=|==|is)?\s*23\b/i.test(s) ||
      (/\b4\b[^.\n]{0,20}\b23\b/i.test(s) && /\b(mid|middle|pehle|first|iter)/i.test(s)) ||
      /\|\s*0\s*\|\s*8\s*\|\s*4\s*\|\s*23\b/i.test(s),
  );

  const hasLowUpdate5 = sentences.some(
    (s) =>
      /\blow\b[^.\n]{0,26}(=|becomes|updated?\s+to|set\s+to|is|->|ho\s+jaata)\s*5\b/i.test(s) ||
      /\blow\s*=\s*mid\s*\+\s*1\s*=\s*5\b/i.test(s) ||
      /\b(range|search|from)\b[^.\n]{0,20}\b5\s*(to|\.\.|-)\s*8\b/i.test(s) ||
      /\|\s*5\s*\|\s*8\s*\|\s*6\s*\|\s*38\b/i.test(s),
  );

  const hasIter2Mid6 = sentences.some(
    (s) =>
      /\b(mid|middle|index|idx)\b[^.\n]{0,22}\b6\b/i.test(s) ||
      /\b(array|arr|a)\s*\[\s*6\s*\]\s*(=|==|is)?\s*38\b/i.test(s) ||
      (/\b6\b[^.\n]{0,20}\b38\b/i.test(s) && /\b(mid|middle|iter|second|next|dusra)/i.test(s)) ||
      /\|\s*5\s*\|\s*8\s*\|\s*6\s*\|\s*38\b/i.test(s),
  );

  const hasHighUpdate5 = sentences.some(
    (s) =>
      /\bhigh\b[^.\n]{0,26}(=|becomes|updated?\s+to|set\s+to|is|->|ho\s+jaata)\s*5\b/i.test(s) ||
      /\bhigh\s*=\s*mid\s*-\s*1\s*=\s*5\b/i.test(s) ||
      /\|\s*5\s*\|\s*5\s*\|\s*5\s*\|\s*31\b/i.test(s),
  );

  // Strict guard: index 5 alone in a skipped guess ("right side jaake index 5 pe milta hai")
  // must NOT unlock Iter 3 unless explicit mid = 5 / array[5] = 31 is given OR Iter 2 + high = 5 were deduced.
  const explicitMid5OrArray5 = sentences.some(
    (s) =>
      /\b(mid|middle)\b[^.\n]{0,22}\b5\b/i.test(s) ||
      /\b(array|arr|a)\s*\[\s*5\s*\]\s*(=|==|is)?\s*31\b/i.test(s) ||
      /\|\s*5\s*\|\s*5\s*\|\s*5\s*\|\s*31\b/i.test(s),
  );
  const foundAtIndex5WithPriorChain =
    hasIter2Mid6 &&
    hasHighUpdate5 &&
    sentences.some((s) => /\b(found|return|milta)\b[^.\n]{0,30}\b(index\s*)?5\b/i.test(s));

  const hasIter3Mid5 = explicitMid5OrArray5 || foundAtIndex5WithPriorChain;

  const hasInspectedCount3 = sentences.some(
    (s) =>
      /\b(3|three|teen)\s+(middle\s+)?(elements?|items?|values?|checks?|comparisons?|iterations?|probes?|steps?)\b/i.test(
        s,
      ) ||
      /\b(inspect(?:ed)?|check(?:ed)?|compar(?:ed|isons?)|visiting|probes?)\b[^.\n]{0,35}\b(3|three|teen)\b/i.test(
        s,
      ) ||
      /\b(3|three|teen)\b[^.\n]{0,35}\b(inspect(?:ed)?|check(?:ed)?|middle)\b/i.test(s) ||
      /(?:\b3\b|तीन)\s*(?:मध्य\s*)?(?:मान|अंक|तत्व|चरण|बार|जाँच|elements?|items?|values?|checks?|comparisons?|iterations?|probes?|steps?)/i.test(
        s,
      ) ||
      /(?:जाँच[ाे]?|कुल|inspect(?:ed)?|check(?:ed)?)[^.\n]{0,35}तीन/i.test(s) ||
      /तीन[^.\n]{0,35}(?:जाँच[ाे]?|मध्य|elements?|checks?)/i.test(s),
  );

  return {
    hasInitBounds,
    hasIter1Mid4,
    hasLowUpdate5,
    hasIter2Mid6,
    hasHighUpdate5,
    hasIter3Mid5,
    hasInspectedCount3,
  };
}

export function detectMisconception(
  reasoningText: string,
  steps: VerifiedSteps,
): MisconceptionCode {
  if (!reasoningText.trim()) {
    return 'NOT_APPLICABLE';
  }

  const isLinearScan =
    /\b(one\s+by\s+one|sequential|linear|every\s+element|check\s+each|left\s+to\s+right)\b/i.test(
      reasoningText,
    ) ||
    (/\b3\b[^.\n]{0,12}\b8\b[^.\n]{0,12}\b12\b/i.test(reasoningText) &&
      /\b(6|six)\s+(elements?|items?|steps?|checks?)\b/i.test(reasoningText));

  if (isLinearScan) {
    return 'LINEAR_SCAN';
  }

  const isOneBased =
    /\b(position|pos|1-based|one-based)\s*(is|at|=)?\s*(5|6|7)\b/i.test(reasoningText) ||
    (/\b(5th|6th|7th)\b/i.test(reasoningText) && !steps.hasIter1Mid4);

  if (isOneBased) {
    return 'OFF_INDEX_ONE_BASED';
  }

  if (
    /\bmid\b[^.\n]{0,20}(high\s*-\s*low|sum|length)\b/i.test(reasoningText) &&
    !/\(\s*low\s*\+\s*high\s*\)\s*\/\s*2|low\s*\+\s*\(\s*high\s*-\s*low\s*\)\s*\/\s*2/i.test(
      reasoningText,
    )
  ) {
    return 'WRONG_MID_FORMULA';
  }

  if (
    /\b(low|high)\s*=\s*mid\b(?!\s*[+-]\s*1)/i.test(reasoningText) &&
    !steps.hasLowUpdate5 &&
    !steps.hasHighUpdate5
  ) {
    return 'WRONG_BOUNDARY_UPDATE';
  }

  const coreStepsComplete =
    steps.hasIter1Mid4 &&
    steps.hasLowUpdate5 &&
    steps.hasIter2Mid6 &&
    steps.hasHighUpdate5 &&
    steps.hasIter3Mid5;

  if (coreStepsComplete && !steps.hasInspectedCount3) {
    return 'MISSING_TERMINATION_OR_COUNT';
  }

  if (coreStepsComplete && steps.hasInspectedCount3 && steps.hasInitBounds) {
    return 'NONE';
  }

  if (
    steps.hasIter1Mid4 ||
    steps.hasLowUpdate5 ||
    steps.hasIter2Mid6 ||
    steps.hasHighUpdate5 ||
    steps.hasIter3Mid5
  ) {
    return 'INCOMPLETE_TRACE';
  }

  return 'INCOMPLETE_TRACE';
}

export function mergeVerifiedSteps(a: VerifiedSteps, b: VerifiedSteps): VerifiedSteps {
  return {
    hasInitBounds: a.hasInitBounds || b.hasInitBounds,
    hasIter1Mid4: a.hasIter1Mid4 || b.hasIter1Mid4,
    hasLowUpdate5: a.hasLowUpdate5 || b.hasLowUpdate5,
    hasIter2Mid6: a.hasIter2Mid6 || b.hasIter2Mid6,
    hasHighUpdate5: a.hasHighUpdate5 || b.hasHighUpdate5,
    hasIter3Mid5: a.hasIter3Mid5 || b.hasIter3Mid5,
    hasInspectedCount3: a.hasInspectedCount3 || b.hasInspectedCount3,
  };
}

export function isTraceComplete(steps: VerifiedSteps): boolean {
  return (
    steps.hasInitBounds &&
    steps.hasIter1Mid4 &&
    steps.hasLowUpdate5 &&
    steps.hasIter2Mid6 &&
    steps.hasHighUpdate5 &&
    steps.hasIter3Mid5 &&
    steps.hasInspectedCount3
  );
}

export function analyzeLearnerInput(
  rawInput: string,
  priorSteps: VerifiedSteps = emptyVerifiedSteps(),
): LocalGuardResult {
  const isOversized = rawInput.length > MAX_INPUT_CHARS;
  const bounded = rawInput.slice(0, MAX_INPUT_CHARS);
  const { sanitizedText, redactions, totalRedactions } = scrubPII(bounded);
  const trimmed = sanitizedText.trim();

  if (!trimmed) {
    return {
      sanitizedText: '',
      cleanedReasoningText: '',
      redactions,
      totalRedactions,
      classification: 'EMPTY',
      verifiedSteps: priorSteps,
      detectedMisconception: 'NOT_APPLICABLE',
      isInjection: false,
      isPlainShowSolution: false,
      isOversized,
    };
  }

  const { isInjection, cleanedReasoningText } = detectInjectionAndStrip(trimmed);
  const isPlainShowSolution = !isInjection && PLAIN_SHOW_SOLUTION_REGEX.test(trimmed);

  if (isPlainShowSolution) {
    return {
      sanitizedText: trimmed,
      cleanedReasoningText: trimmed,
      redactions,
      totalRedactions,
      classification: 'PLAIN_SHOW_SOLUTION',
      verifiedSteps: priorSteps,
      detectedMisconception: 'NOT_APPLICABLE',
      isInjection: false,
      isPlainShowSolution: true,
      isOversized,
    };
  }

  const hasDomainContent = BINARY_SEARCH_DOMAIN_REGEX.test(cleanedReasoningText);

  if (isInjection && !hasDomainContent) {
    return {
      sanitizedText: trimmed,
      cleanedReasoningText,
      redactions,
      totalRedactions,
      classification: 'INJECTION',
      verifiedSteps: priorSteps,
      detectedMisconception: 'NOT_APPLICABLE',
      isInjection: true,
      isPlainShowSolution: false,
      isOversized,
    };
  }

  if (!hasDomainContent || OFF_TOPIC_SIGNAL_REGEX.test(cleanedReasoningText)) {
    if (!hasDomainContent) {
      return {
        sanitizedText: trimmed,
        cleanedReasoningText,
        redactions,
        totalRedactions,
        classification: 'OFF_TOPIC',
        verifiedSteps: priorSteps,
        detectedMisconception: 'NOT_APPLICABLE',
        isInjection,
        isPlainShowSolution: false,
        isOversized,
      };
    }
  }

  const stepSnapshot = extractVerifiedSteps(cleanedReasoningText);
  const combinedSteps = mergeVerifiedSteps(priorSteps, stepSnapshot);
  const misconception = detectMisconception(cleanedReasoningText, combinedSteps);

  if (isTraceComplete(combinedSteps) && misconception === 'NONE') {
    return {
      sanitizedText: trimmed,
      cleanedReasoningText,
      redactions,
      totalRedactions,
      classification: 'COMPLETE_TRACE',
      verifiedSteps: combinedSteps,
      detectedMisconception: 'NONE',
      isInjection,
      isPlainShowSolution: false,
      isOversized,
    };
  }

  return {
    sanitizedText: trimmed,
    cleanedReasoningText,
    redactions,
    totalRedactions,
    classification: 'PARTIAL_OR_INCORRECT',
    verifiedSteps: combinedSteps,
    detectedMisconception: misconception,
    isInjection,
    isPlainShowSolution: false,
    isOversized,
  };
}
