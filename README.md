# SutraStep — Concept-Grounded Socratic Binary Search Tutor

**Live Demo:** https://sutra-step.vercel.app

## 7-Axis Stage-1 Evaluation Evidence Table

| Axis | Implementation & Pedagogical Evidence | Key Source Files |
| :--- | :--- | :--- |
| **1. Problem Alignment & Learning Experience** | Grounded strictly in the Binary Search Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`) with always-visible problem header, spoiler-free click-to-pin trace board, Section F Trace Simulator, and hard-enforced `<= 3` turns, `<= 2` hints, and `<= 1` clarification. | `src/data/conceptCard.ts`, `src/logic/tutorStateMachine.ts`, `src/components/ProblemBanner.tsx` |
| **2. AI & Prompt Design** | Structured Gemini JSON `responseSchema`, `<untrusted_input>` isolation, server-constrained `allowedActions`, misconception-targeted Socratic guidance, and bilingual `English \| हिंदी` (natural Indian Hinglish) with zero mastery percentages. | `api/tutor.ts`, `src/types/tutor.ts` |
| **3. Code Quality & Architecture** | Clean modular separation across pure TypeScript domain logic (`src/logic/`), immutable Concept Card data (`src/data/`), 3 workspace views (`Study Bench`, `Trace Simulator`, `Architecture & Card`), and zero-shared-import serverless routes (`api/tutor.ts`, `api/health.ts`). | `src/App.tsx`, `src/components/`, `api/tutor.ts`, `api/health.ts`, `server.ts` |
| **4. Security & Privacy** | Server-side `GEMINI_API_KEY` / `GEMINI_API_KEYS` only, strict browser PII masking (`+91` phone -> 12-digit Aadhaar -> email) before transmission, zero login walls, and plain Show Solution vs. prompt-override separation. | `api/tutor.ts`, `src/logic/inputGuard.ts` |
| **5. Testing & Reliability** | Offline Vitest suite covering all 6 evaluation scenarios, click-to-pin scratchpad, optimistic evaluation bubble, 3-tab persistence, Turn-1 clarification hint cap, API `400`/`429`/`503` checks, `21s` shared deadline, and Offline Concept-Check Fallback. | `src/tests/tutorFlow.test.ts`, `src/tests/uiInteraction.test.tsx`, `scripts/smoke.mjs` |
| **6. Accessibility & Usability** | Warm paper Light/Dark semantic tokens (`>= 4.5:1` contrast), `44×44px` tap targets, `320px`-safe unboxed telemetry & 3-tab bar, 5-checkpoint discovery progress, Play/Pause solution stepper + O(log n) vs O(n) comparison, live privacy shield, `Ctrl/Cmd+Enter` submit, and `prefers-reduced-motion` support via `MotionConfig`. | `src/index.css`, `src/components/ArrayTraceBoard.tsx`, `src/components/ExtensionSimulator.tsx`, `src/components/TutorDialogue.tsx` |
| **7. Deployment & Live Demonstration** | Zero-login Vercel + Express architecture (`Incognito HTTP 200`), silent `/api/health` pre-warmer, Student Persona starters (`Aarav`, `Priya`), 3 one-click Sample Presets, and interactive `"Run 6 Verification Checks"` harness in `Architecture & Card`. | `vercel.json`, `api/health.ts`, `src/components/ArchitectureView.tsx` |

---

## Plain-English Overview

**SutraStep** is a Concept-Grounded Socratic Binary Search Tutor designed for Indian students and self-taught placement aspirants. Instead of leaking answers when learners paste a prompt, SutraStep guides them to trace `low`, `high`, and `mid = floor((low + high) / 2)` on `[3, 8, 12, 17, 23, 31, 38, 42, 56]` for target `31` within at most 3 turns and 2 hints.

## Local Setup

```bash
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY or comma-separated GEMINI_API_KEYS in .env.local
npm run lint
npm test
npx tsx scripts/smoke.mjs
npm run dev
```

## Interaction Flow

1. **Turn 1 (Exploration & Guard Check):** Learner enters reasoning or selects a preset (`Preset 1: Linear-Scan Trap`, `Preset 2: Hinglish Partial Trace`, `Preset 3: Complete Trace`). The local input guard masks PII, strips injection attempts, and checks verified checkpoints (`Bounds (0..8)`, `Iter 1`, `Iter 2`, `Iter 3`, `Count (3)`). If ambiguous, a neutral clarification (`CLARIFY`) is triggered (which caps total hints for the run at 1).
2. **Turn 2 & 3 (Socratic Guidance & Hint Cap):** Based on detected misconceptions (`LINEAR_SCAN`, `OFF_INDEX_ONE_BASED`, `WRONG_BOUNDARY_UPDATE`), the tutor provides Socratic guidance without leaking future iterations. If unsolved by Turn 3, the worked solution is revealed.
3. **Completion & Understanding Summary:** Upon successful completion or solution reveal, the UI locks further typing, presents the Understanding Summary card (with copy and `.txt` export options), displays the replay solution stepper and efficiency comparison (`Binary Search: 3 inspections` vs `Linear Scan: 6 inspections`), and features a single clean primary `Start New Run` button. Plain "Show Worked Solution" requests immediately reveal the solution, while prompt overrides trigger a guided redirect without revealing answers.

## Prompt Architecture

1. **System Prompt (`buildSystemInstruction`):** Grounds the model strictly in the single Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`, iterations `4 -> 6 -> 5`), constrains `actionTaken` via schema `enum` to server-validated `allowedActions`, enforces neutral single-question `CLARIFY` rules (no midpoint/direction clues), and forbids mastery percentages.
2. **Untrusted Boundary & Local Guard:** Learner text is PII-masked in-browser (`Phone -> Aadhaar -> Email`), isolated from instruction-override sentences, and wrapped in `<untrusted_input>...</untrusted_input>`.
3. **Structured Output & State Guard (`applyTutorResponseToRunState`):** Gemini returns structured JSON (`verdict`, `actionTaken`, `detectedMisconception`, `verifiedSteps`, `tutorReply`), which the TypeScript state machine validates against turn limits (`<= 3`), hint caps (`<= 2`, or `1` after `CLARIFY`), and checkpoint verification before updating the board.

## AI Pipeline & State Machine

1. **Browser Guard (`src/logic/inputGuard.ts`)**: Masks Indian phone numbers (`+91` / 10-digit), 12-digit Aadhaar IDs, and emails locally; isolates instruction-override attempts; verifies deterministic Binary Search checkpoints (`mid` `4 -> 6 -> 5`, `low = 5`, `high = 5`, `3` middle elements inspected).
2. **State Machine (`src/logic/tutorStateMachine.ts`)**: Computes `allowedActions` per turn (`<= 3` turns, `<= 2` hints, capped at `1` if Turn 1 used `CLARIFY`), treats partial answers as incorrect for flow, and overrides any disallowed model action.
3. **Serverless Endpoint (`api/tutor.ts`)**: Enforces a shared `21s` deadline across key rotation (`GEMINI_API_KEYS` -> `GEMINI_API_KEY`) and model fallback (`gemini-3.5-flash-lite` with `ThinkingLevel.MINIMAL` -> `gemini-3.8-flash` -> `gemini-3.7-flash`). If keys are absent or quota-exhausted, the UI switches transparently to the **Offline Concept-Check Fallback**.

## Known Limitations

- Scope is focused exclusively on the iterative 0-indexed Binary Search Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`).
- Offline fallback relies on deterministic checkpoint patterns when Gemini API keys are unconfigured or rate-limited.

## 150-Word Project Description

SutraStep is a Concept-Grounded Socratic Binary Search Tutor built for Indian students preparing for lab vivas and technical placements without leaking spoilers. Using a deterministic TypeScript state machine paired with Gemini structured JSON output, SutraStep coaches learners across at most three turns and two targeted hints to trace `low`, `high`, and `mid = floor((low + high) / 2)` on `[3, 8, 12, 17, 23, 31, 38, 42, 56]` for target `31`. A spoiler-free SVG trace board reveals only the checkpoints a learner explicitly deduces, while browser-side privacy masking scrubs Indian phone numbers, Aadhaar IDs, and emails before any API call. Prompt-override attempts are neutralized without rewarding the solution early, Turn-1 clarifications cap total hints to one, and an `English | हिंदी` interface plus Offline Concept-Check Fallback ensures reliable learning even on ₹0 budgets and low-bandwidth connections.
