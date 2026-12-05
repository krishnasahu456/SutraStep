import fs from 'node:fs';
import path from 'node:path';
import { SAMPLE_PRESETS } from '../src/data/conceptCard';
import { analyzeLearnerInput } from '../src/logic/inputGuard';
import {
  applyTutorResponseToRunState,
  buildOfflineFallbackResponse,
  createInitialRunState,
} from '../src/logic/tutorStateMachine';

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Smoke check failed: ${message}`);
  }
}

// 1. Verify api/tutor.ts and api/health.ts are self-contained (zero ../src/ imports)
for (const apiFile of ['api/tutor.ts', 'api/health.ts']) {
  const src = fs.readFileSync(path.resolve(process.cwd(), apiFile), 'utf8');
  assert(!src.includes('../src/'), `${apiFile} must not import from ../src/`);
  assert(!src.includes('@/'), `${apiFile} must not use @/ path aliases`);
}

// 2. Verify all 3 presets execute cleanly through guard + state machine
const s1 = createInitialRunState();
const g1 = analyzeLearnerInput(SAMPLE_PRESETS[0].text, s1.verifiedSteps);
const r1 = buildOfflineFallbackResponse({
  nextTurnNumber: 1,
  hintsUsed: 0,
  clarificationUsed: false,
  guard: g1,
  language: 'en',
});
const a1 = applyTutorResponseToRunState({
  prev: s1,
  guard: g1,
  rawResponse: r1,
  source: 'offline_fallback',
  language: 'en',
});
assert(a1.hintsUsed === 1 && a1.lastMisconception === 'LINEAR_SCAN', 'Preset 1 failed');

const s2 = createInitialRunState();
const g2 = analyzeLearnerInput(SAMPLE_PRESETS[1].text, s2.verifiedSteps);
const r2 = buildOfflineFallbackResponse({
  nextTurnNumber: 1,
  hintsUsed: 0,
  clarificationUsed: false,
  guard: g2,
  language: 'en',
});
const a2 = applyTutorResponseToRunState({
  prev: s2,
  guard: g2,
  rawResponse: r2,
  source: 'offline_fallback',
  language: 'en',
});
assert(
  a2.status === 'active' &&
    a2.verifiedSteps.hasIter1Mid4 &&
    !a2.verifiedSteps.hasIter2Mid6,
  'Preset 2 failed',
);

const s3 = createInitialRunState();
const g3 = analyzeLearnerInput(SAMPLE_PRESETS[2].text, s3.verifiedSteps);
const r3 = buildOfflineFallbackResponse({
  nextTurnNumber: 1,
  hintsUsed: 0,
  clarificationUsed: false,
  guard: g3,
  language: 'en',
});
const a3 = applyTutorResponseToRunState({
  prev: s3,
  guard: g3,
  rawResponse: r3,
  source: 'offline_fallback',
  language: 'en',
});
assert(
  a3.summary?.label === 'Demonstrated Understanding' && a3.hintsUsed === 0,
  'Preset 3 failed',
);

console.log('SutraStep smoke check passed: all 3 presets and self-contained API check OK.');
