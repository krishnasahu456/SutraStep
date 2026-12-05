export type LoopConditionOption = 'low <= high' | 'low < high';
export type LeftUpdateOption = 'low = mid + 1' | 'low = mid';
export type RightUpdateOption = 'high = mid - 1' | 'high = mid';

export interface LogicLabConfig {
  loopCondition: LoopConditionOption;
  leftUpdate: LeftUpdateOption;
  rightUpdate: RightUpdateOption;
}

export interface SectionFCase {
  id: string;
  label: string;
  array: readonly number[];
  target: number;
  expected: number;
}

export const SECTION_F_CASES: readonly SectionFCase[] = [
  {
    id: 'main_trace',
    label: 'Main Concept Card Trace',
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
    expected: 5,
  },
  {
    id: 'left_boundary',
    label: 'Left Boundary Match',
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 2,
    expected: 0,
  },
  {
    id: 'right_boundary',
    label: 'Right Boundary Match',
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 27,
    expected: 6,
  },
  {
    id: 'target_absent',
    label: 'Target Absent',
    array: [1, 4, 7, 10, 13],
    target: 6,
    expected: -1,
  },
  {
    id: 'empty_array',
    label: 'Empty Array',
    array: [],
    target: 9,
    expected: -1,
  },
  {
    id: 'single_element',
    label: 'Single Element Array',
    array: [8],
    target: 8,
    expected: 0,
  },
];

export type LogicLabCaseStatus = 'PASS' | 'FAIL' | 'INFINITE_LOOP';

export interface LogicLabCaseResult {
  id: string;
  label: string;
  arrayText: string;
  target: number;
  expected: number;
  actual: number | null;
  status: LogicLabCaseStatus;
  iterations: number;
  reasonEn: string;
  reasonHi: string;
}

const MAX_SAFE_ITERATIONS = 25;

export function runBoundedLogicLab(config: LogicLabConfig): LogicLabCaseResult[] {
  return SECTION_F_CASES.map((tc) => {
    const arr = tc.array;
    const target = tc.target;
    let low = 0;
    let high = arr.length - 1;
    let iterations = 0;
    let found: number | null = null;
    let timedOut = false;

    const shouldContinue = () =>
      config.loopCondition === 'low <= high' ? low <= high : low < high;

    while (shouldContinue()) {
      if (iterations >= MAX_SAFE_ITERATIONS) {
        timedOut = true;
        break;
      }
      iterations += 1;
      const mid = Math.floor((low + high) / 2);
      const midVal = arr[mid];

      if (midVal === target) {
        found = mid;
        break;
      } else if (midVal < target) {
        low = config.leftUpdate === 'low = mid + 1' ? mid + 1 : mid;
      } else {
        high = config.rightUpdate === 'high = mid - 1' ? mid - 1 : mid;
      }
    }

    const arrayText = `[${arr.join(', ')}]`;

    if (timedOut) {
      return {
        id: tc.id,
        label: tc.label,
        arrayText,
        target,
        expected: tc.expected,
        actual: null,
        status: 'INFINITE_LOOP',
        iterations,
        reasonEn:
          config.leftUpdate === 'low = mid' || config.rightUpdate === 'high = mid'
            ? 'Infinite loop caught at 25 steps: keeping mid inside the boundary update prevents low/high from crossing.'
            : 'Infinite loop caught at 25 steps.',
        reasonHi:
          '25 चरणों पर असीमित लूप (Infinite loop) पकड़ा गया: low = mid अथवा high = mid रखने से खोज क्षेत्र संकुचित नहीं होता!',
      };
    }

    const actual = found !== null ? found : -1;
    if (actual === tc.expected) {
      return {
        id: tc.id,
        label: tc.label,
        arrayText,
        target,
        expected: tc.expected,
        actual,
        status: 'PASS',
        iterations,
        reasonEn: `Returned ${actual} in ${iterations} iteration(s).`,
        reasonHi: `${iterations} चरण(ओं) में सही परिणाम ${actual} प्राप्त हुआ।`,
      };
    }

    const reasonEn =
      config.loopCondition === 'low < high'
        ? `Returned ${actual} instead of ${tc.expected}: 'low < high' exits before checking the final single-element window (low == high).`
        : `Returned ${actual} instead of ${tc.expected}.`;
    const reasonHi =
      config.loopCondition === 'low < high'
        ? `अपेक्षित ${tc.expected} के स्थान पर ${actual} प्राप्त हुआ: 'low < high' अंतिम low == high तत्व की जाँच से पूर्व ही लूप समाप्त कर देता है।`
        : `अपेक्षित ${tc.expected} के स्थान पर ${actual} प्राप्त हुआ।`;

    return {
      id: tc.id,
      label: tc.label,
      arrayText,
      target,
      expected: tc.expected,
      actual,
      status: 'FAIL',
      iterations,
      reasonEn,
      reasonHi,
    };
  });
}
