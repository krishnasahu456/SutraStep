import { PRACTICE_ARRAY, PRACTICE_TARGET, UNDERSTANDING_LABEL_DISPLAY } from '../data/conceptCard';
import type { Language, RunState } from '../types/tutor';

export function buildStudySummaryText(state: RunState, language: Language): string {
  const isHi = language === 'hi';
  const header = isHi
    ? '=== SutraStep अध्ययन सारांश ==='
    : '=== SutraStep Study Summary ===';
  const problemLine = isHi
    ? `समस्या: [${PRACTICE_ARRAY.join(', ')}] में लक्ष्य ${PRACTICE_TARGET} खोजना`
    : `Problem: Find target ${PRACTICE_TARGET} in [${PRACTICE_ARRAY.join(', ')}]`;
  const labelText = state.summary
    ? UNDERSTANDING_LABEL_DISPLAY[state.summary.label][language]
    : isHi
      ? 'अभ्यास प्रगति पर'
      : 'In Progress';

  const metricsLine = isHi
    ? `स्थिति: ${labelText} | प्रयास: ${state.turns}/3 | संकेत: ${state.hintsUsed}`
    : `Outcome: ${labelText} | Turns: ${state.turns}/3 | Hints: ${state.hintsUsed}`;

  const turnsBlock = state.messages
    .map((m) =>
      isHi
        ? `प्रयास ${m.turnNumber} (${m.timestampIst}):\n- छात्र: ${m.learnerText}\n- ट्यूटर (${m.actionTaken}): ${m.tutorReply}`
        : `Turn ${m.turnNumber} (${m.timestampIst}):\n- Learner: ${m.learnerText}\n- Tutor (${m.actionTaken}): ${m.tutorReply}`,
    )
    .join('\n\n');

  const summaryBlock = state.summary
    ? isHi
      ? `\n\nप्रमाण: ${state.summary.evidence}\nअगला कदम: ${state.summary.nextStep}`
      : `\n\nEvidence: ${state.summary.evidence}\nNext Step: ${state.summary.nextStep}`
    : '';

  return `${header}\n${problemLine}\n${metricsLine}\n\n${turnsBlock}${summaryBlock}`.trim();
}
